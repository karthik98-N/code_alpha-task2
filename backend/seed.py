import uuid
import datetime
from sqlalchemy.orm import Session
from database import engine, SessionLocal, Base
from models import FAQ

DUMMY_FAQS = [
    {
        "question": "What is your refund policy?",
        "answer": "You can request a **full refund** within **30 days** of your purchase. Please [contact support](mailto:support@example.com) to initiate the process.",
        "category": "Refunds"
    },
    {
        "question": "How do I track my order?",
        "answer": "Once your order has shipped, you will receive an email with a tracking link. You can also view the status in your account dashboard under 'Orders'.",
        "category": "Shipping"
    },
    {
        "question": "Do you offer technical support?",
        "answer": "Yes, our technical support team is available **24/7** via chat and email. You can open a ticket in the support section.",
        "category": "Support"
    },
    {
        "question": "How do I reset my password?",
        "answer": "1. Click on **Forgot Password** on the login page.\n2. Enter your registered email address.\n3. Click the reset link sent to your inbox to choose a new password.",
        "category": "Account"
    },
    {
        "question": "What payment methods do you accept?",
        "answer": "We accept major credit cards and digital wallets:\n- **Visa / MasterCard / American Express**\n- **PayPal**\n- **Apple Pay / Google Pay**",
        "category": "Payments"
    }
]

def seed_data(db: Session):
    """Create all database tables and seed with initial FAQs if the database is empty."""
    # Ensure tables exist
    Base.metadata.create_all(bind=engine)
    
    faq_count = db.query(FAQ).count()
    if faq_count > 0:
        print(f"Database already contains {faq_count} FAQs. Skipping seed.")
        return
        
    print("Seeding SQLite database with initial FAQs...")
    for faq_data in DUMMY_FAQS:
        faq = FAQ(
            id=str(uuid.uuid4()),
            question=faq_data["question"],
            answer=faq_data["answer"],
            category=faq_data["category"],
            created_at=datetime.datetime.utcnow()
        )
        db.add(faq)
    db.commit()
    print("Seeding complete!")

if __name__ == "__main__":
    db = SessionLocal()
    try:
        seed_data(db)
    finally:
        db.close()
