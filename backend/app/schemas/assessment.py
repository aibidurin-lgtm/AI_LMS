import uuid
from datetime import datetime

from pydantic import BaseModel


class GenerateTestRequest(BaseModel):
    topic_id: uuid.UUID
    difficulty: str = "medium"
    num_questions: int = 10
    question_types: list[str] = ["mcq"]
    time_limit_minutes: int | None = 30


class AssessmentResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    topic_id: uuid.UUID
    title: str
    difficulty: str
    total_questions: int
    time_limit_minutes: int | None
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}


class TestQuestion(BaseModel):
    id: uuid.UUID
    question_type: str
    question_text: str
    options: dict | list | None = None
    max_score: int


class TestResponse(BaseModel):
    assessment: AssessmentResponse
    questions: list[TestQuestion]
    attempt_id: uuid.UUID


class AnswerSubmission(BaseModel):
    question_id: uuid.UUID
    answer: str


class SubmitTestRequest(BaseModel):
    attempt_id: uuid.UUID
    answers: list[AnswerSubmission]


class AnswerResult(BaseModel):
    question_id: uuid.UUID
    is_correct: bool | None
    score: float
    max_score: float
    feedback: str


class TestResult(BaseModel):
    attempt_id: uuid.UUID
    assessment_id: uuid.UUID
    total_score: float
    max_score: float
    percentage: float
    time_taken_seconds: int | None
    answers: list[AnswerResult]


class SaveAnswerRequest(BaseModel):
    attempt_id: uuid.UUID
    question_id: uuid.UUID
    answer: str


class UserAnalytics(BaseModel):
    total_tests: int
    average_score: float
    total_attempts: int
    topic_performance: list[dict]
    recent_results: list[dict]


class AdminAnalytics(BaseModel):
    total_users: int
    total_attempts: int
    average_score: float
    topic_stats: list[dict]
