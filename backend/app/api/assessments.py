import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.middleware.auth import get_current_user
from app.models.assessment import Assessment, Attempt
from app.models.question import Question
from app.models.user import User
from app.schemas.assessment import (
    AssessmentResponse,
    GenerateTestRequest,
    SaveAnswerRequest,
    SubmitTestRequest,
    TestQuestion,
    TestResponse,
    TestResult,
)
from app.services.assessment_service import (
    create_assessment,
    save_answer,
    submit_and_evaluate,
)

router = APIRouter(prefix="/api/assessments", tags=["Assessments"])


@router.post("/generate-test", response_model=TestResponse)
async def generate_test(
    data: GenerateTestRequest,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    try:
        assessment, questions, attempt = await create_assessment(
            db=db,
            user_id=user.id,
            topic_id=data.topic_id,
            difficulty=data.difficulty,
            num_questions=data.num_questions,
            question_types=data.question_types,
            time_limit_minutes=data.time_limit_minutes,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    test_questions = [
        TestQuestion(
            id=q.id,
            question_type=q.question_type,
            question_text=q.question_text,
            options=q.options,
            max_score=q.max_score,
        )
        for q in questions
    ]

    return TestResponse(
        assessment=AssessmentResponse.model_validate(assessment),
        questions=test_questions,
        attempt_id=attempt.id,
    )


@router.get("/test/{assessment_id}", response_model=TestResponse)
async def get_test(
    assessment_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Assessment).where(
            Assessment.id == assessment_id,
            Assessment.user_id == user.id,
        )
    )
    assessment = result.scalar_one_or_none()
    if not assessment:
        raise HTTPException(status_code=404, detail="Assessment not found")

    question_ids = [uuid.UUID(qid) for qid in assessment.question_ids]
    questions = []
    for qid in question_ids:
        q_result = await db.execute(select(Question).where(Question.id == qid))
        q = q_result.scalar_one_or_none()
        if q:
            questions.append(q)

    attempt_result = await db.execute(
        select(Attempt).where(
            Attempt.assessment_id == assessment_id,
            Attempt.user_id == user.id,
        ).order_by(Attempt.started_at.desc())
    )
    attempt = attempt_result.scalar_one_or_none()
    if not attempt:
        raise HTTPException(status_code=404, detail="No attempt found")

    test_questions = [
        TestQuestion(
            id=q.id,
            question_type=q.question_type,
            question_text=q.question_text,
            options=q.options,
            max_score=q.max_score,
        )
        for q in questions
    ]

    return TestResponse(
        assessment=AssessmentResponse.model_validate(assessment),
        questions=test_questions,
        attempt_id=attempt.id,
    )


@router.post("/save-answer")
async def save_answer_endpoint(
    data: SaveAnswerRequest,
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    await save_answer(db, data.attempt_id, data.question_id, data.answer)
    return {"status": "saved"}


@router.post("/submit-test", response_model=TestResult)
async def submit_test(
    data: SubmitTestRequest,
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    try:
        result = await submit_and_evaluate(
            db=db,
            attempt_id=data.attempt_id,
            answers_data=[
                {"question_id": str(a.question_id), "answer": a.answer}
                for a in data.answers
            ],
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    return TestResult(**result)
