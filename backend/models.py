import uuid
import datetime
from sqlalchemy import Column, String, DateTime, Float, Boolean, Integer
from pydantic import BaseModel, Field
from typing import Optional, List
from database import Base

# ==========================================
# 1. SQLAlchemy ORM Models (Database Tables)
# ==========================================

class FAQ(Base):
    __tablename__ = "faqs"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    question = Column(String, nullable=False)
    answer = Column(String, nullable=False)
    category = Column(String, default="General", index=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)


class ChatLog(Base):
    __tablename__ = "chat_logs"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    session_id = Column(String, nullable=False, index=True)
    user_message = Column(String, nullable=False)
    bot_answer = Column(String, nullable=False)
    confidence = Column(Float, nullable=False)
    matched_faq_id = Column(String, nullable=True)
    is_fallback = Column(Boolean, default=False)
    feedback_rating = Column(Integer, nullable=True)  # 1 = Thumbs Up, -1 = Thumbs Down, None = Unrated
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)


# ==========================================
# 2. Pydantic Validation Schemas
# ==========================================

class FAQBase(BaseModel):
    question: str
    answer: str
    category: str = "General"

class FAQCreate(FAQBase):
    pass

class FAQUpdate(BaseModel):
    question: Optional[str] = None
    answer: Optional[str] = None
    category: Optional[str] = None

class FAQResponse(FAQBase):
    id: str
    created_at: datetime.datetime
    
    class Config:
        from_attributes = True

class ChatRequest(BaseModel):
    message: str
    session_id: str

class ChatResponse(BaseModel):
    answer: str
    confidence: float
    matched_faq_id: Optional[str] = None
    fallback: bool = False
    suggestions: List[str] = [] # Top 3 alternative question suggestions if fallback triggered
    chat_log_id: Optional[str] = None


class FeedbackRequest(BaseModel):
    rating: int = Field(..., description="1 for thumbs up, -1 for thumbs down")

# --- Analytics Response Schemas ---

class AnalyticsSummaryResponse(BaseModel):
    total_queries: int
    unique_sessions: int
    unresolved_count: int
    satisfaction_rate: float # Percentage of positive feedback ratings

class CategoryCount(BaseModel):
    name: str
    value: int

class WeeklyActivity(BaseModel):
    name: str # Day of week (e.g. Mon, Tue)
    queries: int

class UnresolvedQueryResponse(BaseModel):
    id: str
    session_id: str
    user_message: str
    timestamp: datetime.datetime
    confidence: float
