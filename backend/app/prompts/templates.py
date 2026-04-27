MCQ_PROMPT = """Generate {num_questions} {difficulty}-level multiple choice questions about {topic}.

Requirements:
- Each question must have exactly 4 options labeled A, B, C, D
- Include the correct answer letter
- Include a brief explanation for the correct answer
- Avoid duplicate or very similar questions
- Questions should test practical understanding

Return ONLY valid JSON in this exact format:
{{
  "questions": [
    {{
      "type": "mcq",
      "question": "Your question here?",
      "options": ["A) Option 1", "B) Option 2", "C) Option 3", "D) Option 4"],
      "answer": "A",
      "explanation": "Brief explanation why A is correct"
    }}
  ]
}}"""

TRUE_FALSE_PROMPT = """Generate {num_questions} {difficulty}-level \
true/false questions about {topic}.

Requirements:
- Each question should be a clear statement
- Include the correct answer (True or False)
- Include a brief explanation
- Avoid ambiguous statements

Return ONLY valid JSON in this exact format:
{{
  "questions": [
    {{
      "type": "true_false",
      "question": "Statement to evaluate",
      "options": ["True", "False"],
      "answer": "True",
      "explanation": "Brief explanation"
    }}
  ]
}}"""

FILL_BLANK_PROMPT = """Generate {num_questions} {difficulty}-level \
fill-in-the-blank questions about {topic}.

Requirements:
- Use ___ to indicate the blank
- The answer should be a single word or short phrase
- Include a brief explanation

Return ONLY valid JSON in this exact format:
{{
  "questions": [
    {{
      "type": "fill_blank",
      "question": "The ___ keyword is used to define a function in Python.",
      "options": null,
      "answer": "def",
      "explanation": "The def keyword defines a function in Python"
    }}
  ]
}}"""

CODE_OUTPUT_PROMPT = """Generate {num_questions} {difficulty}-level \
code output prediction questions about {topic}.

Requirements:
- Show a short code snippet (max 10-15 lines)
- Ask what the output will be
- Provide 4 options for the output
- Include explanation

Return ONLY valid JSON in this exact format:
{{
  "questions": [
    {{
      "type": "code_output",
      "question": "What is the output of the following code?\\n```\\nprint(2 ** 3)\\n```",
      "options": ["A) 6", "B) 8", "C) 9", "D) 5"],
      "answer": "B",
      "explanation": "2 ** 3 is 2 raised to the power 3 which equals 8"
    }}
  ]
}}"""

CODING_PROMPT = """Generate {num_questions} {difficulty}-level short coding questions about {topic}.

Requirements:
- Each question should require writing a small function (max 10-15 lines)
- Include the expected solution
- Include test cases to verify the solution
- Include explanation

Return ONLY valid JSON in this exact format:
{{
  "questions": [
    {{
      "type": "coding",
      "question": "Write a function that returns the sum of two numbers.",
      "options": null,
      "answer": "def add(a, b):\\n    return a + b",
      "explanation": "Simple function that uses the + operator to add two numbers"
    }}
  ]
}}"""

EVALUATE_DESCRIPTIVE_PROMPT = """Evaluate the following student answer for the given question.

Question: {question}
Expected Answer: {expected_answer}
Student Answer: {student_answer}

Evaluate based on:
1. Accuracy (how correct is the answer)
2. Completeness (does it cover all key points)
3. Clarity (is it well-explained)

Return ONLY valid JSON:
{{
  "score": <score out of {max_score}>,
  "max_score": {max_score},
  "feedback": "Detailed feedback explaining the score"
}}"""

EVALUATE_CODE_PROMPT = """Evaluate the following student code answer.

Question: {question}
Expected Solution: {expected_answer}
Student Code: {student_answer}

Evaluate based on:
1. Correctness (does it solve the problem)
2. Code quality (readability, efficiency)
3. Edge case handling

Return ONLY valid JSON:
{{
  "score": <score out of {max_score}>,
  "max_score": {max_score},
  "feedback": "Detailed feedback about the code"
}}"""

PROMPT_MAP = {
    "mcq": MCQ_PROMPT,
    "true_false": TRUE_FALSE_PROMPT,
    "fill_blank": FILL_BLANK_PROMPT,
    "code_output": CODE_OUTPUT_PROMPT,
    "coding": CODING_PROMPT,
}
