import uuid
from datetime import datetime

from pydantic import BaseModel


class QuestionGenRequest(BaseModel):
    topic_id: uuid.UUID
    difficulty: str = "medium"
    question_type: str = "mcq"
    num_questions: int = 5


class QuestionResponse(BaseModel):
    id: uuid.UUID
    topic_id: uuid.UUID
    question_type: str
    difficulty: str
    question_text: str
    options: dict | list | None = None
    max_score: int
    created_at: datetime

    model_config = {"from_attributes": True}


class QuestionWithAnswer(QuestionResponse):
    correct_answer: str
    explanation: str


class AIGeneratedQuestion(BaseModel):
    type: str
    question: str
    options: list[str] | None = None
    answer: str
    explanation: str
