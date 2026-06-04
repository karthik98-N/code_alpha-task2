import re
import nltk
from nltk.corpus import stopwords
from sentence_transformers import SentenceTransformer, util
from rapidfuzz import process, fuzz

try:
    nltk.data.find('corpora/stopwords')
except LookupError:
    nltk.download('stopwords')

stop_words = set(stopwords.words('english'))

print("Loading SentenceTransformer model...")
embedder = SentenceTransformer('all-MiniLM-L6-v2')
print("Model loaded.")

def clean_text(text: str) -> str:
    """Preprocess text: lowercasing, remove special characters, remove stopwords."""
    text = text.lower()
    text = re.sub(r'[^a-z0-9\s]', '', text)
    tokens = text.split()
    tokens = [word for word in tokens if word not in stop_words]
    return ' '.join(tokens)

class VectorStore:
    """In-memory cache for precomputed FAQ embeddings to avoid redundant calculations."""
    def __init__(self, model):
        self.model = model
        self.faqs_cache = []          # List of FAQ dicts
        self.embeddings_cache = None  # Tensor of embeddings

    def refresh_cache(self, db_session):
        """Reload FAQs from DB, clean questions, and compute new embedding matrix."""
        from models import FAQ
        faqs = db_session.query(FAQ).all()
        self.faqs_cache = [{"id": f.id, "question": f.question, "answer": f.answer, "category": f.category} for f in faqs]
        
        if not self.faqs_cache:
            self.embeddings_cache = None
            return
            
        questions = [faq["question"] for faq in self.faqs_cache]
        cleaned_questions = [clean_text(q) for q in questions]
        # Fallback to original question if text cleaning left it empty
        cleaned_questions = [cq if cq else q for cq, q in zip(cleaned_questions, questions)]
        
        # Compute the full matrix of embeddings
        self.embeddings_cache = self.model.encode(cleaned_questions, convert_to_tensor=True)
        print(f"VectorStore: Successfully precomputed embeddings for {len(self.faqs_cache)} FAQs.")

# Global VectorStore instance
vector_store = VectorStore(embedder)

def find_best_match(query: str, threshold: float = 0.60):
    """
    Finds the best FAQ match by combining Fuzzy matching and Semantic Search.
    If the best match score is below the threshold, returns top-3 question recommendations.
    
    Returns:
        (best_match_dict, score, suggestions_list)
    """
    if not vector_store.faqs_cache:
        return None, 0.0, []

    faq_list = vector_store.faqs_cache
    questions = [faq["question"] for faq in faq_list]
    
    # 1. Fuzzy Matching (for handling spelling mistakes / typo correction)
    fuzzy_match = process.extractOne(query, questions, scorer=fuzz.WRatio)
    fuzzy_score = fuzzy_match[1] / 100.0 if fuzzy_match else 0.0
    
    # If it's a very close fuzzy match, return early
    if fuzzy_score >= 0.92 and fuzzy_match:
        idx = fuzzy_match[2]
        return faq_list[idx], fuzzy_score, []

    # 2. Semantic Search (for handling conceptual synonyms)
    cleaned_query = clean_text(query)
    if not cleaned_query:
        cleaned_query = query
        
    query_embedding = vector_store.model.encode(cleaned_query, convert_to_tensor=True)
    
    if vector_store.embeddings_cache is None:
        return None, 0.0, []
        
    # Compute Cosine Similarities against the entire precomputed cache
    cosine_scores = util.cos_sim(query_embedding, vector_store.embeddings_cache)[0]
    
    # Retrieve top 3 recommendations
    k_elements = min(3, len(faq_list))
    top_results = cosine_scores.topk(k=k_elements)
    top_indices = top_results.indices.tolist()
    top_scores = top_results.values.tolist()
    
    best_idx = top_indices[0]
    best_score = float(top_scores[0])
    
    # Take the maximum score between semantic matching and fuzzy matching
    final_score = max(best_score, fuzzy_score)
    if final_score == fuzzy_score and fuzzy_match:
        best_idx = fuzzy_match[2]
        
    best_match = faq_list[best_idx]
    
    # If the match is weak (below threshold), extract the top-K questions as suggestions
    suggestions = []
    if final_score < threshold:
        suggestions = [faq_list[idx]["question"] for idx in top_indices]
        
    return best_match, final_score, suggestions
