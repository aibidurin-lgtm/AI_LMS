"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import AuthGuard from "@/components/AuthGuard";
import Navbar from "@/components/Navbar";
import { topicsApi, assessmentApi } from "@/lib/api";
import type { Domain, Topic } from "@/lib/api";

export default function DashboardPage() {
  return (
    <AuthGuard>
      <DashboardContent />
    </AuthGuard>
  );
}

function DashboardContent() {
  const router = useRouter();
  const [domains, setDomains] = useState<Domain[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null);
  const [difficulty, setDifficulty] = useState("medium");
  const [numQuestions, setNumQuestions] = useState(5);
  const [questionTypes, setQuestionTypes] = useState<string[]>(["mcq"]);
  const [timeLimit, setTimeLimit] = useState<number | null>(30);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    topicsApi
      .getDomains()
      .then((res) => setDomains(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const toggleType = (t: string) => {
    setQuestionTypes((prev) =>
      prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]
    );
  };

  const startTest = async () => {
    if (!selectedTopic) return;
    setGenerating(true);
    try {
      const res = await assessmentApi.generateTest({
        topic_id: selectedTopic.id,
        difficulty,
        num_questions: numQuestions,
        question_types: questionTypes.length > 0 ? questionTypes : ["mcq"],
        time_limit_minutes: timeLimit,
      });
      router.push(`/test?id=${res.data.assessment.id}&attempt=${res.data.attempt_id}`);
    } catch (err) {
      console.error(err);
      alert("Failed to generate test. Please try again.");
    } finally {
      setGenerating(false);
    }
  };

  const qTypes = [
    { key: "mcq", label: "MCQ" },
    { key: "true_false", label: "True/False" },
    { key: "fill_blank", label: "Fill in Blanks" },
    { key: "code_output", label: "Code Output" },
    { key: "coding", label: "Coding" },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Select a Topic</h1>

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
          </div>
        ) : domains.length === 0 ? (
          <p className="text-gray-500 text-center py-16">
            No topics available. Please contact an admin.
          </p>
        ) : (
          <div className="space-y-8">
            {domains.map((domain) => (
              <div key={domain.id}>
                <h2 className="text-lg font-semibold text-gray-800 mb-3">{domain.name}</h2>
                <p className="text-sm text-gray-500 mb-4">{domain.description}</p>
                {domain.modules.map((mod) => (
                  <div key={mod.id} className="mb-4">
                    <h3 className="text-sm font-medium text-gray-600 mb-2 ml-2">
                      {mod.name}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {mod.topics
                        .filter((t) => t.is_active)
                        .map((topic) => (
                          <button
                            key={topic.id}
                            onClick={() => {
                              setSelectedTopic(topic);
                              setShowModal(true);
                            }}
                            className="text-left p-4 bg-white rounded-lg border border-gray-200 shadow-sm hover:border-indigo-300 hover:shadow-md transition-all"
                          >
                            <div className="font-medium text-gray-900">{topic.name}</div>
                            <div className="text-sm text-gray-500 mt-1">
                              {topic.description}
                            </div>
                            <span
                              className={`mt-2 inline-block text-xs px-2 py-0.5 rounded-full ${
                                topic.difficulty === "easy"
                                  ? "bg-green-100 text-green-700"
                                  : topic.difficulty === "hard"
                                    ? "bg-red-100 text-red-700"
                                    : "bg-yellow-100 text-yellow-700"
                              }`}
                            >
                              {topic.difficulty}
                            </span>
                          </button>
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </main>

      {showModal && selectedTopic && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-1">
              Configure Test: {selectedTopic.name}
            </h2>
            <p className="text-sm text-gray-500 mb-4">{selectedTopic.description}</p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Difficulty
                </label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Number of Questions
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={numQuestions}
                  onChange={(e) => setNumQuestions(Number(e.target.value))}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Question Types
                </label>
                <div className="flex flex-wrap gap-2">
                  {qTypes.map((t) => (
                    <button
                      key={t.key}
                      onClick={() => toggleType(t.key)}
                      className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                        questionTypes.includes(t.key)
                          ? "bg-indigo-600 text-white border-indigo-600"
                          : "bg-white text-gray-600 border-gray-300 hover:border-indigo-300"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Time Limit (minutes)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={5}
                    max={120}
                    value={timeLimit ?? ""}
                    onChange={(e) =>
                      setTimeLimit(e.target.value ? Number(e.target.value) : null)
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    placeholder="No limit"
                  />
                  <button
                    onClick={() => setTimeLimit(null)}
                    className="text-xs text-gray-500 hover:text-gray-700 whitespace-nowrap"
                  >
                    No limit
                  </button>
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 py-2 px-4 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={startTest}
                disabled={generating}
                className="flex-1 py-2 px-4 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
              >
                {generating ? "Generating..." : "Start Test"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
