"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import AuthGuard from "@/components/AuthGuard";
import { assessmentApi } from "@/lib/api";
import type { TestQuestion, TestResult } from "@/lib/api";

export default function TestPage() {
  return (
    <AuthGuard>
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
          </div>
        }
      >
        <TestContent />
      </Suspense>
    </AuthGuard>
  );
}

function TestContent() {
  const router = useRouter();
  const params = useSearchParams();
  const assessmentId = params.get("id");
  const attemptId = params.get("attempt");

  const [questions, setQuestions] = useState<TestQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<TestResult | null>(null);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!assessmentId) return;
    assessmentApi
      .getTest(assessmentId)
      .then((res) => {
        setQuestions(res.data.questions);
        setTitle(res.data.assessment.title);
        if (res.data.assessment.time_limit_minutes) {
          setTimeLeft(res.data.assessment.time_limit_minutes * 60);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [assessmentId]);

  const submitTest = useCallback(async () => {
    if (!attemptId || submitting) return;
    setSubmitting(true);
    if (timerRef.current) clearInterval(timerRef.current);
    try {
      const answersList = questions.map((q) => ({
        question_id: q.id,
        answer: answers[q.id] || "",
      }));
      const res = await assessmentApi.submitTest({
        attempt_id: attemptId,
        answers: answersList,
      });
      setResult(res.data);
    } catch (err) {
      console.error(err);
      alert("Failed to submit test.");
    } finally {
      setSubmitting(false);
    }
  }, [attemptId, submitting, questions, answers]);

  useEffect(() => {
    if (timeLeft === null || timeLeft <= 0) return;
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          submitTest();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [timeLeft === null, submitTest]);

  const saveCurrentAnswer = async (qId: string, answer: string) => {
    setAnswers((prev) => ({ ...prev, [qId]: answer }));
    if (attemptId) {
      assessmentApi.saveAnswer({ attempt_id: attemptId, question_id: qId, answer }).catch(() => {});
    }
  };

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto" />
          <p className="mt-3 text-gray-500">Loading test...</p>
        </div>
      </div>
    );
  }

  if (result) {
    return <TestResultView result={result} title={title} onDashboard={() => router.push("/dashboard")} />;
  }

  const current = questions[currentIdx];
  if (!current) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-3 flex justify-between items-center">
          <h1 className="text-lg font-semibold text-gray-900 truncate">{title}</h1>
          <div className="flex items-center gap-4">
            {timeLeft !== null && (
              <span
                className={`text-sm font-mono font-medium px-3 py-1 rounded-full ${
                  timeLeft < 60 ? "bg-red-100 text-red-700" : "bg-gray-100 text-gray-700"
                }`}
              >
                {formatTime(timeLeft)}
              </span>
            )}
            <span className="text-sm text-gray-500">
              {currentIdx + 1} / {questions.length}
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6">
        <div className="flex gap-2 mb-6 flex-wrap">
          {questions.map((q, i) => (
            <button
              key={q.id}
              onClick={() => setCurrentIdx(i)}
              className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${
                i === currentIdx
                  ? "bg-indigo-600 text-white"
                  : answers[q.id]
                    ? "bg-green-100 text-green-700 border border-green-300"
                    : "bg-white text-gray-600 border border-gray-300 hover:border-indigo-300"
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-xs px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded-full capitalize">
              {current.question_type.replace("_", " ")}
            </span>
            <span className="text-xs text-gray-400">
              {current.max_score} {current.max_score === 1 ? "point" : "points"}
            </span>
          </div>

          <div className="text-gray-900 mb-6 whitespace-pre-wrap">{current.question_text}</div>

          <QuestionInput
            question={current}
            value={answers[current.id] || ""}
            onChange={(val) => saveCurrentAnswer(current.id, val)}
          />
        </div>

        <div className="flex justify-between mt-6">
          <button
            onClick={() => setCurrentIdx((p) => Math.max(0, p - 1))}
            disabled={currentIdx === 0}
            className="px-4 py-2 text-sm border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-30"
          >
            Previous
          </button>
          <div className="flex gap-3">
            {currentIdx < questions.length - 1 ? (
              <button
                onClick={() => setCurrentIdx((p) => Math.min(questions.length - 1, p + 1))}
                className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
              >
                Next
              </button>
            ) : (
              <button
                onClick={submitTest}
                disabled={submitting}
                className="px-6 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 font-medium"
              >
                {submitting ? "Submitting..." : "Submit Test"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function QuestionInput({
  question,
  value,
  onChange,
}: {
  question: TestQuestion;
  value: string;
  onChange: (val: string) => void;
}) {
  if (
    question.question_type === "mcq" ||
    question.question_type === "code_output"
  ) {
    const options = Array.isArray(question.options) ? question.options : [];
    return (
      <div className="space-y-2">
        {options.map((opt, i) => {
          const letter = String.fromCharCode(65 + i);
          return (
            <label
              key={i}
              className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                value === letter
                  ? "border-indigo-500 bg-indigo-50"
                  : "border-gray-200 hover:border-gray-300"
              }`}
            >
              <input
                type="radio"
                name={`q-${question.id}`}
                checked={value === letter}
                onChange={() => onChange(letter)}
                className="text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-sm text-gray-700">{opt}</span>
            </label>
          );
        })}
      </div>
    );
  }

  if (question.question_type === "true_false") {
    return (
      <div className="flex gap-3">
        {["True", "False"].map((opt) => (
          <button
            key={opt}
            onClick={() => onChange(opt)}
            className={`flex-1 py-3 rounded-lg border text-sm font-medium transition-colors ${
              value === opt
                ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                : "border-gray-200 text-gray-600 hover:border-gray-300"
            }`}
          >
            {opt}
          </button>
        ))}
      </div>
    );
  }

  if (question.question_type === "fill_blank") {
    return (
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Type your answer..."
        className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-indigo-500 focus:ring-indigo-500"
      />
    );
  }

  return (
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      rows={8}
      placeholder="Write your code/answer here..."
      className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-mono focus:border-indigo-500 focus:ring-indigo-500"
    />
  );
}

function TestResultView({
  result,
  title,
  onDashboard,
}: {
  result: TestResult;
  title: string;
  onDashboard: () => void;
}) {
  const pct = result.percentage;
  const color = pct >= 80 ? "text-green-600" : pct >= 50 ? "text-yellow-600" : "text-red-600";
  const bg = pct >= 80 ? "bg-green-50" : pct >= 50 ? "bg-yellow-50" : "bg-red-50";

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <div className={`rounded-xl ${bg} p-8 text-center mb-8`}>
          <h1 className="text-xl font-bold text-gray-900 mb-2">{title}</h1>
          <div className={`text-5xl font-bold ${color} mb-2`}>{pct}%</div>
          <p className="text-gray-600">
            {result.total_score} / {result.max_score} points
          </p>
          {result.time_taken_seconds && (
            <p className="text-sm text-gray-500 mt-1">
              Time: {Math.floor(result.time_taken_seconds / 60)}m{" "}
              {result.time_taken_seconds % 60}s
            </p>
          )}
        </div>

        <div className="space-y-3">
          {result.answers.map((a, i) => (
            <div
              key={a.question_id}
              className={`p-4 rounded-lg border ${
                a.is_correct
                  ? "border-green-200 bg-green-50"
                  : a.is_correct === false
                    ? "border-red-200 bg-red-50"
                    : "border-gray-200 bg-white"
              }`}
            >
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-gray-700">Question {i + 1}</span>
                <span className="text-sm">
                  {a.score}/{a.max_score}
                </span>
              </div>
              {a.feedback && (
                <p className="text-sm text-gray-600 mt-1">{a.feedback}</p>
              )}
            </div>
          ))}
        </div>

        <div className="flex gap-3 mt-8">
          <button
            onClick={onDashboard}
            className="flex-1 py-2.5 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}
