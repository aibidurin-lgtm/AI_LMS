import json
import logging

from openai import AsyncOpenAI

from app.config import settings
from app.prompts.templates import EVALUATE_CODE_PROMPT, EVALUATE_DESCRIPTIVE_PROMPT, PROMPT_MAP

logger = logging.getLogger(__name__)

client: AsyncOpenAI | None = None


def get_openai_client() -> AsyncOpenAI:
    global client
    if client is None:
        client = AsyncOpenAI(api_key=settings.openai_api_key)
    return client


def _parse_json_response(text: str) -> dict:
    text = text.strip()
    if text.startswith("```json"):
        text = text[7:]
    if text.startswith("```"):
        text = text[3:]
    if text.endswith("```"):
        text = text[:-3]
    return json.loads(text.strip())


async def generate_questions(
    topic: str, difficulty: str, question_type: str, num_questions: int
) -> list[dict]:
    prompt_template = PROMPT_MAP.get(question_type)
    if not prompt_template:
        raise ValueError(f"Unsupported question type: {question_type}")

    prompt = prompt_template.format(
        topic=topic, difficulty=difficulty, num_questions=num_questions
    )

    ai_client = get_openai_client()
    max_retries = 3

    for attempt in range(max_retries):
        try:
            response = await ai_client.chat.completions.create(
                model=settings.openai_model,
                messages=[
                    {
                        "role": "system",
                        "content": (
                            "You are a question generation assistant."
                            " Return ONLY valid JSON."
                        ),
                    },
                    {"role": "user", "content": prompt},
                ],
                temperature=0.7,
                max_tokens=4000,
            )

            content = response.choices[0].message.content or ""
            logger.info(
                "AI response for question generation (attempt %d): %s",
                attempt + 1,
                content[:200],
            )

            data = _parse_json_response(content)
            questions = data.get("questions", [])

            if not questions:
                raise ValueError("No questions in response")

            return questions

        except (json.JSONDecodeError, ValueError, KeyError) as e:
            logger.warning("Failed to parse AI response (attempt %d): %s", attempt + 1, e)
            if attempt == max_retries - 1:
                raise ValueError(f"Failed to generate valid questions after {max_retries} attempts")

    return []


async def evaluate_descriptive(
    question: str, expected_answer: str, student_answer: str, max_score: int = 10
) -> dict:
    prompt = EVALUATE_DESCRIPTIVE_PROMPT.format(
        question=question,
        expected_answer=expected_answer,
        student_answer=student_answer,
        max_score=max_score,
    )

    ai_client = get_openai_client()

    for attempt in range(3):
        try:
            response = await ai_client.chat.completions.create(
                model=settings.openai_model,
                messages=[
                    {
                        "role": "system",
                        "content": (
                            "You are an answer evaluation assistant."
                            " Return ONLY valid JSON."
                        ),
                    },
                    {"role": "user", "content": prompt},
                ],
                temperature=0.3,
                max_tokens=500,
            )

            content = response.choices[0].message.content or ""
            logger.info(
                "AI eval response (attempt %d): %s",
                attempt + 1, content[:200],
            )
            return _parse_json_response(content)

        except (json.JSONDecodeError, ValueError) as e:
            logger.warning(
                "Failed to parse eval response (attempt %d): %s",
                attempt + 1, e,
            )
            if attempt == 2:
                return {
                    "score": 0,
                    "max_score": max_score,
                    "feedback": "Evaluation failed. Please contact admin.",
                }

    return {"score": 0, "max_score": max_score, "feedback": "Evaluation unavailable."}


async def fallback_code_evaluation(
    question: str, expected_answer: str, student_answer: str, max_score: int = 10
) -> dict:
    prompt = EVALUATE_CODE_PROMPT.format(
        question=question,
        expected_answer=expected_answer,
        student_answer=student_answer,
        max_score=max_score,
    )

    ai_client = get_openai_client()

    for attempt in range(3):
        try:
            response = await ai_client.chat.completions.create(
                model=settings.openai_model,
                messages=[
                    {
                        "role": "system",
                        "content": (
                            "You are a code evaluation assistant."
                            " Return ONLY valid JSON."
                        ),
                    },
                    {"role": "user", "content": prompt},
                ],
                temperature=0.3,
                max_tokens=500,
            )

            content = response.choices[0].message.content or ""
            logger.info(
                "AI code eval response (attempt %d): %s",
                attempt + 1, content[:200],
            )
            return _parse_json_response(content)

        except (json.JSONDecodeError, ValueError) as e:
            logger.warning(
                "Failed to parse code eval response (attempt %d): %s",
                attempt + 1, e,
            )
            if attempt == 2:
                return {
                    "score": 0,
                    "max_score": max_score,
                    "feedback": "Code evaluation failed. Please contact admin.",
                }

    return {"score": 0, "max_score": max_score, "feedback": "Code evaluation unavailable."}
