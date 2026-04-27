import logging
import uuid
from datetime import datetime, timezone

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.assessment import Answer, Assessment, Attempt, Score
from app.models.question import Question
from app.models.topic import Topic
from app.services import ai_service, cache_service

logger = logging.getLogger(__name__)


async def get_or_generate_questions(
    db: AsyncSession,
    topic_id: uuid.UUID,
    difficulty: str,
    question_type: str,
    num_questions: int,
) -> list[Question]:
    result = await db.execute(
        select(Question)
        .where(
            Question.topic_id == topic_id,
            Question.difficulty == difficulty,
            Question.question_type == question_type,
        )
        .limit(num_questions)
    )
    existing = list(result.scalars().all())

    if len(existing) >= num_questions:
        logger.info("Found %d cached questions in DB", len(existing))
        return existing[:num_questions]

    topic_result = await db.execute(select(Topic).where(Topic.id == topic_id))
    topic = topic_result.scalar_one_or_none()
    if not topic:
        raise ValueError("Topic not found")

    needed = num_questions - len(existing)

    cached = await cache_service.get_cached_questions(topic_id, difficulty, question_type)
    if cached and len(cached) >= needed:
        ai_questions = cached[:needed]
    else:
        ai_questions = await ai_service.generate_questions(
            topic=topic.name,
            difficulty=difficulty,
            question_type=question_type,
            num_questions=needed,
        )
        await cache_service.cache_questions(topic_id, difficulty, question_type, ai_questions)

    new_questions = []
    for q_data in ai_questions:
        question = Question(
            topic_id=topic_id,
            question_type=q_data.get("type", question_type),
            difficulty=difficulty,
            question_text=q_data["question"],
            options=q_data.get("options"),
            correct_answer=q_data["answer"],
            explanation=q_data.get("explanation", ""),
        )
        db.add(question)
        new_questions.append(question)

    await db.flush()
    for q in new_questions:
        await db.refresh(q)

    return existing + new_questions


async def create_assessment(
    db: AsyncSession,
    user_id: uuid.UUID,
    topic_id: uuid.UUID,
    difficulty: str,
    num_questions: int,
    question_types: list[str],
    time_limit_minutes: int | None,
) -> tuple[Assessment, list[Question], Attempt]:
    topic_result = await db.execute(select(Topic).where(Topic.id == topic_id))
    topic = topic_result.scalar_one_or_none()
    if not topic:
        raise ValueError("Topic not found")

    all_questions: list[Question] = []
    per_type = max(1, num_questions // len(question_types))

    for q_type in question_types:
        questions = await get_or_generate_questions(
            db, topic_id, difficulty, q_type, per_type
        )
        all_questions.extend(questions)

    all_questions = all_questions[:num_questions]

    assessment = Assessment(
        user_id=user_id,
        topic_id=topic_id,
        title=f"{topic.name} - {difficulty.title()} Assessment",
        difficulty=difficulty,
        total_questions=len(all_questions),
        time_limit_minutes=time_limit_minutes,
        status="active",
        question_ids=[str(q.id) for q in all_questions],
    )
    db.add(assessment)
    await db.flush()
    await db.refresh(assessment)

    attempt = Attempt(
        assessment_id=assessment.id,
        user_id=user_id,
        status="in_progress",
    )
    db.add(attempt)
    await db.flush()
    await db.refresh(attempt)

    return assessment, all_questions, attempt


async def save_answer(
    db: AsyncSession,
    attempt_id: uuid.UUID,
    question_id: uuid.UUID,
    user_answer: str,
) -> Answer:
    result = await db.execute(
        select(Answer).where(
            Answer.attempt_id == attempt_id,
            Answer.question_id == question_id,
        )
    )
    existing = result.scalar_one_or_none()

    if existing:
        existing.user_answer = user_answer
        await db.flush()
        return existing

    answer = Answer(
        attempt_id=attempt_id,
        question_id=question_id,
        user_answer=user_answer,
    )
    db.add(answer)
    await db.flush()
    await db.refresh(answer)
    return answer


async def submit_and_evaluate(
    db: AsyncSession,
    attempt_id: uuid.UUID,
    answers_data: list[dict],
) -> dict:
    attempt_result = await db.execute(select(Attempt).where(Attempt.id == attempt_id))
    attempt = attempt_result.scalar_one_or_none()
    if not attempt:
        raise ValueError("Attempt not found")

    assessment_result = await db.execute(
        select(Assessment).where(Assessment.id == attempt.assessment_id)
    )
    assessment = assessment_result.scalar_one_or_none()
    if not assessment:
        raise ValueError("Assessment not found")

    total_score = 0.0
    max_score = 0.0
    answer_results = []

    for ans_data in answers_data:
        question_id = uuid.UUID(str(ans_data["question_id"]))
        user_answer = ans_data["answer"]

        q_result = await db.execute(select(Question).where(Question.id == question_id))
        question = q_result.scalar_one_or_none()
        if not question:
            continue

        is_correct = None
        score = 0.0
        q_max_score = float(question.max_score)
        feedback = ""

        if question.question_type in ("mcq", "true_false"):
            is_correct = user_answer.strip().upper() == question.correct_answer.strip().upper()
            score = q_max_score if is_correct else 0.0
            feedback = question.explanation if not is_correct else "Correct!"

        elif question.question_type == "fill_blank":
            is_correct = user_answer.strip().lower() == question.correct_answer.strip().lower()
            score = q_max_score if is_correct else 0.0
            feedback = (
                f"Expected: {question.correct_answer}" if not is_correct else "Correct!"
            )

        elif question.question_type == "code_output":
            is_correct = user_answer.strip().upper() == question.correct_answer.strip().upper()
            score = q_max_score if is_correct else 0.0
            feedback = question.explanation if not is_correct else "Correct!"

        elif question.question_type == "coding":
            try:
                eval_result = await ai_service.fallback_code_evaluation(
                    question=question.question_text,
                    expected_answer=question.correct_answer,
                    student_answer=user_answer,
                    max_score=question.max_score,
                )
                score = float(eval_result.get("score", 0))
                feedback = eval_result.get("feedback", "")
                is_correct = score >= q_max_score * 0.7
            except Exception as e:
                logger.error("Code evaluation failed: %s", e)
                feedback = "Evaluation failed"

        answer_obj = await save_answer(db, attempt_id, question_id, user_answer)
        answer_obj.is_correct = is_correct
        answer_obj.score = score
        answer_obj.max_score = q_max_score
        answer_obj.feedback = feedback
        answer_obj.evaluated_at = datetime.now(timezone.utc)

        total_score += score
        max_score += q_max_score
        answer_results.append({
            "question_id": str(question_id),
            "is_correct": is_correct,
            "score": score,
            "max_score": q_max_score,
            "feedback": feedback,
        })

    now = datetime.now(timezone.utc)
    time_taken = int((now - attempt.started_at).total_seconds()) if attempt.started_at else None

    attempt.status = "completed"
    attempt.completed_at = now
    attempt.time_taken_seconds = time_taken

    percentage = (total_score / max_score * 100) if max_score > 0 else 0

    score_obj = Score(
        attempt_id=attempt_id,
        user_id=attempt.user_id,
        total_score=total_score,
        max_score=max_score,
        percentage=round(percentage, 2),
        time_taken_seconds=time_taken,
    )
    db.add(score_obj)
    await db.flush()

    return {
        "attempt_id": str(attempt_id),
        "assessment_id": str(attempt.assessment_id),
        "total_score": total_score,
        "max_score": max_score,
        "percentage": round(percentage, 2),
        "time_taken_seconds": time_taken,
        "answers": answer_results,
    }


async def get_user_results(db: AsyncSession, user_id: uuid.UUID) -> list[dict]:
    result = await db.execute(
        select(Score)
        .where(Score.user_id == user_id)
        .order_by(Score.created_at.desc())
    )
    scores = result.scalars().all()

    results = []
    for s in scores:
        attempt_result = await db.execute(select(Attempt).where(Attempt.id == s.attempt_id))
        attempt = attempt_result.scalar_one_or_none()
        if not attempt:
            continue

        assessment_result = await db.execute(
            select(Assessment).where(Assessment.id == attempt.assessment_id)
        )
        assessment = assessment_result.scalar_one_or_none()

        results.append({
            "score_id": str(s.id),
            "assessment_title": assessment.title if assessment else "Unknown",
            "total_score": s.total_score,
            "max_score": s.max_score,
            "percentage": s.percentage,
            "time_taken_seconds": s.time_taken_seconds,
            "completed_at": s.created_at.isoformat() if s.created_at else None,
        })

    return results


async def get_user_analytics(db: AsyncSession, user_id: uuid.UUID) -> dict:
    scores_result = await db.execute(
        select(Score).where(Score.user_id == user_id)
    )
    scores = list(scores_result.scalars().all())

    total_tests = len(scores)
    avg_score = sum(s.percentage for s in scores) / total_tests if total_tests > 0 else 0

    attempts_result = await db.execute(
        select(func.count()).select_from(Attempt).where(Attempt.user_id == user_id)
    )
    total_attempts = attempts_result.scalar() or 0

    topic_perf: dict[str, list[float]] = {}
    for s in scores:
        attempt_r = await db.execute(select(Attempt).where(Attempt.id == s.attempt_id))
        attempt = attempt_r.scalar_one_or_none()
        if not attempt:
            continue
        assess_r = await db.execute(
            select(Assessment).where(Assessment.id == attempt.assessment_id)
        )
        assessment = assess_r.scalar_one_or_none()
        if assessment:
            topic_r = await db.execute(
                select(Topic).where(Topic.id == assessment.topic_id)
            )
            topic = topic_r.scalar_one_or_none()
            topic_name = topic.name if topic else "Unknown"
            if topic_name not in topic_perf:
                topic_perf[topic_name] = []
            topic_perf[topic_name].append(s.percentage)

    topic_performance = [
        {
            "topic": name,
            "attempts": len(perfs),
            "average_score": round(sum(perfs) / len(perfs), 2),
        }
        for name, perfs in topic_perf.items()
    ]

    recent = await get_user_results(db, user_id)

    return {
        "total_tests": total_tests,
        "average_score": round(avg_score, 2),
        "total_attempts": total_attempts,
        "topic_performance": topic_performance,
        "recent_results": recent[:10],
    }


async def get_admin_analytics(db: AsyncSession) -> dict:
    from app.models.user import User

    users_count = await db.execute(select(func.count()).select_from(User))
    total_users = users_count.scalar() or 0

    attempts_count = await db.execute(select(func.count()).select_from(Attempt))
    total_attempts = attempts_count.scalar() or 0

    scores_result = await db.execute(select(Score))
    scores = list(scores_result.scalars().all())
    avg_score = sum(s.percentage for s in scores) / len(scores) if scores else 0

    topic_stats_raw: dict[str, list[float]] = {}
    for s in scores:
        attempt_r = await db.execute(select(Attempt).where(Attempt.id == s.attempt_id))
        attempt = attempt_r.scalar_one_or_none()
        if not attempt:
            continue
        assess_r = await db.execute(
            select(Assessment).where(Assessment.id == attempt.assessment_id)
        )
        assessment = assess_r.scalar_one_or_none()
        if assessment:
            topic_r = await db.execute(
                select(Topic).where(Topic.id == assessment.topic_id)
            )
            topic = topic_r.scalar_one_or_none()
            topic_name = topic.name if topic else "Unknown"
            if topic_name not in topic_stats_raw:
                topic_stats_raw[topic_name] = []
            topic_stats_raw[topic_name].append(s.percentage)

    topic_stats = [
        {
            "topic": name,
            "attempts": len(perfs),
            "average_score": round(sum(perfs) / len(perfs), 2),
        }
        for name, perfs in topic_stats_raw.items()
    ]

    return {
        "total_users": total_users,
        "total_attempts": total_attempts,
        "average_score": round(avg_score, 2),
        "topic_stats": topic_stats,
    }
