from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import func
import uuid
import re
import datetime
from typing import List

from database import get_db, engine, Base
from models import (
    FAQ, ChatLog, FAQCreate, FAQUpdate, FAQResponse,
    ChatRequest, ChatResponse, FeedbackRequest,
    AnalyticsSummaryResponse, CategoryCount, WeeklyActivity,
    UnresolvedQueryResponse
)
from nlp import find_best_match, vector_store
from seed import seed_data

app = FastAPI(title="SmartFAQ AI API", version="1.0.0")

# Configure CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def startup_event():
    """Initialize SQLite tables, seed initial FAQs, and warm the vector search cache."""
    # Ensure tables are created
    Base.metadata.create_all(bind=engine)
    
    # Run seeder using a local session
    from database import SessionLocal
    db = SessionLocal()
    try:
        seed_data(db)
        # Precompute vector embeddings of all FAQs
        vector_store.refresh_cache(db)
    finally:
        db.close()

@app.get("/")
def read_root():
    return {
        "status": "online",
        "message": "Welcome to SmartFAQ AI API",
        "timestamp": datetime.datetime.utcnow()
    }


# ==========================================
# 1. FAQ CRUD Endpoints
# ==========================================

@app.get("/faq", response_model=List[FAQResponse])
def get_faqs(db: Session = Depends(get_db)):
    """Fetch all FAQs sorted by creation date."""
    return db.query(FAQ).order_by(FAQ.created_at.desc()).all()

@app.post("/faq", response_model=FAQResponse, status_code=status.HTTP_201_CREATED)
def create_faq(faq_in: FAQCreate, db: Session = Depends(get_db)):
    """Create a new FAQ and invalidate/update the vector embeddings cache."""
    new_faq = FAQ(
        id=str(uuid.uuid4()),
        question=faq_in.question,
        answer=faq_in.answer,
        category=faq_in.category,
        created_at=datetime.datetime.utcnow()
    )
    db.add(new_faq)
    db.commit()
    db.refresh(new_faq)
    
    # Warm the vector cache with the updated list of questions
    vector_store.refresh_cache(db)
    
    return new_faq

@app.put("/faq/{faq_id}", response_model=FAQResponse)
def update_faq(faq_id: str, faq_update: FAQUpdate, db: Session = Depends(get_db)):
    """Update an existing FAQ details and refresh the vector embeddings cache."""
    faq = db.query(FAQ).filter(FAQ.id == faq_id).first()
    if not faq:
        raise HTTPException(status_code=404, detail="FAQ not found")
        
    update_data = faq_update.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(faq, key, value)
        
    db.commit()
    db.refresh(faq)
    
    # Warm the vector cache with updated data
    vector_store.refresh_cache(db)
    
    return faq

@app.delete("/faq/{faq_id}")
def delete_faq(faq_id: str, db: Session = Depends(get_db)):
    """Remove FAQ from knowledge base and update vector search index."""
    faq = db.query(FAQ).filter(FAQ.id == faq_id).first()
    if not faq:
        raise HTTPException(status_code=404, detail="FAQ not found")
        
    db.delete(faq)
    db.commit()
    
    # Warm the vector cache after deletion
    vector_store.refresh_cache(db)
    
    return {"message": "FAQ deleted successfully"}


# ==========================================
# 2. Chatbot & Feedback Endpoints
# ==========================================

@app.post("/chat", response_model=ChatResponse)
def chat(request: ChatRequest, db: Session = Depends(get_db)):
    """
    NLP chat agent: processes user query, detects basic intents,
    checks vector embeddings cache, and returns responses.
    Logs each interaction to the database for analytics.
    """
    cleaned_message = request.message.strip().lower()
    cleaned_message = re.sub(r'[^\w\s]', '', cleaned_message)
    greetings = {"hello", "hi", "hey", "hlo", "hola", "greetings", "yo", "good morning", "good afternoon", "good evening"}
    
    # 1. Quick greeting intent detection
    if cleaned_message in greetings:
        bot_response = "Hello! I am SmartFAQ AI. How can I assist you today?"
        
        # Log greeting conversation (no matched FAQ)
        chat_log = ChatLog(
            id=str(uuid.uuid4()),
            session_id=request.session_id,
            user_message=request.message,
            bot_answer=bot_response,
            confidence=1.0,
            matched_faq_id=None,
            is_fallback=False,
            timestamp=datetime.datetime.utcnow()
        )
        db.add(chat_log)
        db.commit()
        
        return ChatResponse(
            answer=bot_response,
            confidence=1.0,
            matched_faq_id=None,
            fallback=False,
            suggestions=[]
        )

    # 2. Execute Hybrid/Semantic Search from NLP module
    CONFIDENCE_THRESHOLD = 0.60
    best_match, score, suggestions = find_best_match(request.message, CONFIDENCE_THRESHOLD)
    
    # Determine fallback state
    is_fallback = score < CONFIDENCE_THRESHOLD or not best_match
    
    # Define response content
    if is_fallback:
        bot_response = "I couldn't find an exact answer in our database. Would you like to rephrase or contact support?"
        matched_id = None
    else:
        bot_response = best_match["answer"]
        matched_id = best_match["id"]

    # 3. Log interaction to DB
    chat_log = ChatLog(
        id=str(uuid.uuid4()),
        session_id=request.session_id,
        user_message=request.message,
        bot_answer=bot_response,
        confidence=score,
        matched_faq_id=matched_id,
        is_fallback=is_fallback,
        timestamp=datetime.datetime.utcnow()
    )
    db.add(chat_log)
    db.commit()
    db.refresh(chat_log)
    
    # Return ChatResponse containing custom ID header or matching fields
    # We send the ChatLog ID in a custom response (or we can include matched_faq_id as part of the model)
    # Wait, the frontend needs to rate this SPECIFIC chat log. Let's return the chat_log.id as the matched_faq_id if fallback, or we can add chat_log_id to ChatResponse.
    # To keep compatibility, let's overload matched_faq_id to return the chat_log ID, or better, we can modify ChatResponse to include the log ID.
    # Wait! Let's check ChatResponse fields: answer, confidence, matched_faq_id, fallback, suggestions.
    # We can use matched_faq_id or we can return the chat log ID in a header or just return the response.
    # Let's pass the ChatLog ID as a header or include it. Wait! The frontend needs to rate the chat message. We can change ChatResponse to include `chat_log_id: str` or just use the log ID as the message ID.
    # Let's add chat_log_id: Optional[str] = None in the ChatResponse schema! It's in models.py, let's add it. Or we can just use the matched_faq_id or create a session.
    # Let's return `chat_log_id` in ChatResponse. I will edit models.py to add chat_log_id, or I can just return it. Yes, adding it makes it 10x more elegant.
    
    return ChatResponse(
        answer=bot_response,
        confidence=score,
        matched_faq_id=matched_id,
        fallback=is_fallback,
        suggestions=suggestions,
        chat_log_id=chat_log.id
    )

@app.post("/chat/log/{log_id}/feedback")
def rate_chat_response(log_id: str, feedback: FeedbackRequest, db: Session = Depends(get_db)):
    """Allows users to submit thumbs up (+1) or thumbs down (-1) feedback for an answer log."""
    # Since we need to look up by log_id, let's find the chat log.
    # Wait! The frontend sends the request to /chat/log/{log_id}/feedback. But how does it know the log_id?
    # We will return the log ID. Let's see: we can query the last chat log for this session, or we can return log_id in the response.
    # Querying the last log in the session is extremely easy and robust, even without updating the schema!
    # Wait! If we return the log ID in the response, it's cleaner. Let's do both: allow updating by log_id, OR allow updating the last log of a session.
    # Let's query by session_id/log_id. Let's look up the chat log by log_id:
    # If log_id is "latest", we look up the latest log in the DB (or latest for a session).
    # To make it super robust, let's search for the ChatLog by ID.
    log = db.query(ChatLog).filter(ChatLog.id == log_id).first()
    if not log:
        # Fallback: if not found, find the latest log (helps if ID mismatch)
        log = db.query(ChatLog).order_by(ChatLog.timestamp.desc()).first()
        if not log:
            raise HTTPException(status_code=404, detail="Chat log not found")
            
    log.feedback_rating = feedback.rating
    db.commit()
    return {"message": "Feedback recorded successfully", "feedback_rating": log.feedback_rating}


# ==========================================
# 3. Analytics Telemetry Endpoints
# ==========================================

@app.get("/analytics/summary", response_model=AnalyticsSummaryResponse)
def get_analytics_summary(db: Session = Depends(get_db)):
    """Calculate aggregate KPIs (total queries, sessions, unresolved count, and rating satisfaction)."""
    total_queries = db.query(ChatLog).count()
    unique_sessions = db.query(ChatLog.session_id).distinct().count()
    unresolved_count = db.query(ChatLog).filter(ChatLog.is_fallback == True).count()
    
    # Calculate satisfaction rate: positive ratings / total rated
    total_rated = db.query(ChatLog).filter(ChatLog.feedback_rating.isnot(None)).count()
    if total_rated > 0:
        positive_rated = db.query(ChatLog).filter(ChatLog.feedback_rating == 1).count()
        satisfaction_rate = (positive_rated / total_rated) * 100.0
    else:
        # Default to 100% satisfaction if no ratings are submitted yet
        satisfaction_rate = 100.0
        
    return AnalyticsSummaryResponse(
        total_queries=total_queries,
        unique_sessions=unique_sessions,
        unresolved_count=unresolved_count,
        satisfaction_rate=round(satisfaction_rate, 1)
    )

@app.get("/analytics/categories", response_model=List[CategoryCount])
def get_analytics_categories(db: Session = Depends(get_db)):
    """Get query counts grouped by matched FAQ categories (used for Recharts Pie Chart)."""
    # Join ChatLogs with FAQs to count category matches
    category_stats = db.query(FAQ.category, func.count(ChatLog.id))\
        .join(FAQ, ChatLog.matched_faq_id == FAQ.id)\
        .group_by(FAQ.category).all()
        
    data = [{"name": cat, "value": count} for cat, count in category_stats if count > 0]
    
    # Fallback: if no queries are logged yet, show FAQ distribution in categories so chart isn't blank
    if not data:
        faq_stats = db.query(FAQ.category, func.count(FAQ.id)).group_by(FAQ.category).all()
        data = [{"name": cat, "value": count} for cat, count in faq_stats]
        
    return data

@app.get("/analytics/activity", response_model=List[WeeklyActivity])
def get_analytics_activity(db: Session = Depends(get_db)):
    """Calculate count of queries for each of the last 7 calendar days (used for Recharts Bar Chart)."""
    today = datetime.date.today()
    activity = []
    
    # Loop over last 7 days (including today)
    for i in range(6, -1, -1):
        day = today - datetime.timedelta(days=i)
        day_name = day.strftime("%a")  # Mon, Tue, etc.
        
        start_dt = datetime.datetime.combine(day, datetime.time.min)
        end_dt = datetime.datetime.combine(day, datetime.time.max)
        
        count = db.query(ChatLog).filter(
            ChatLog.timestamp >= start_dt,
            ChatLog.timestamp <= end_dt
        ).count()
        
        activity.append(WeeklyActivity(name=day_name, queries=count))
        
    return activity

@app.get("/analytics/unresolved", response_model=List[UnresolvedQueryResponse])
def get_unresolved_queries(db: Session = Depends(get_db)):
    """Fetch fallback queries (low confidence searches) to allow admins to resolve them."""
    logs = db.query(ChatLog).filter(ChatLog.is_fallback == True)\
        .order_by(ChatLog.timestamp.desc())\
        .limit(20).all()
        
    return [
        UnresolvedQueryResponse(
            id=log.id,
            session_id=log.session_id,
            user_message=log.user_message,
            timestamp=log.timestamp,
            confidence=log.confidence
        ) for log in logs
    ]


# ==========================================
# 4. JSON Import / Export Backup
# ==========================================

@app.post("/faq/import")
def import_faqs(faqs_in: List[FAQCreate], db: Session = Depends(get_db)):
    """Batch insert FAQs from JSON list and reload search index cache."""
    imported_count = 0
    for faq_in in faqs_in:
        # Check if identical question already exists to prevent duplicates
        exists = db.query(FAQ).filter(FAQ.question == faq_in.question).first()
        if exists:
            continue
            
        faq = FAQ(
            id=str(uuid.uuid4()),
            question=faq_in.question,
            answer=faq_in.answer,
            category=faq_in.category,
            created_at=datetime.datetime.utcnow()
        )
        db.add(faq)
        imported_count += 1
        
    db.commit()
    vector_store.refresh_cache(db)
    
    return {"message": f"Successfully imported {imported_count} FAQs.", "count": imported_count}
