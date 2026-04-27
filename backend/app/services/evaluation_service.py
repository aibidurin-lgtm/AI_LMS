from app.services.ai_service import evaluate_descriptive, fallback_code_evaluation


async def evaluate_answer(
    question_type: str,
    question_text: str,
    correct_answer: str,
    user_answer: str,
    max_score: int = 1,
) -> dict:
    if question_type in ("mcq", "true_false", "code_output"):
        is_correct = user_answer.strip().upper() == correct_answer.strip().upper()
        return {
            "score": max_score if is_correct else 0,
            "max_score": max_score,
            "is_correct": is_correct,
            "feedback": "Correct!" if is_correct else f"Incorrect. Expected: {correct_answer}",
        }

    if question_type == "fill_blank":
        is_correct = user_answer.strip().lower() == correct_answer.strip().lower()
        return {
            "score": max_score if is_correct else 0,
            "max_score": max_score,
            "is_correct": is_correct,
            "feedback": "Correct!" if is_correct else f"Expected: {correct_answer}",
        }

    if question_type == "coding":
        result = await fallback_code_evaluation(
            question=question_text,
            expected_answer=correct_answer,
            student_answer=user_answer,
            max_score=max_score,
        )
        result["is_correct"] = result.get("score", 0) >= max_score * 0.7
        return result

    result = await evaluate_descriptive(
        question=question_text,
        expected_answer=correct_answer,
        student_answer=user_answer,
        max_score=max_score,
    )
    result["is_correct"] = result.get("score", 0) >= max_score * 0.7
    return result
