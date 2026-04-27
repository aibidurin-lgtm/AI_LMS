"use client";

import { useEffect, useState } from "react";
import AuthGuard from "@/components/AuthGuard";
import Navbar from "@/components/Navbar";
import { resultsApi } from "@/lib/api";
import type { UserAnalytics } from "@/lib/api";

export default function ResultsPage() {
  return (
    <AuthGuard>
      <ResultsContent />
    </AuthGuard>
  );
}

function ResultsContent() {
  const [analytics, setAnalytics] = useState<UserAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    resultsApi
      .getMyAnalytics()
      .then((res) => setAnalytics(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
        </div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-16 text-center text-gray-500">
          Failed to load analytics.
        </div>
      </div>
    );
  }

  const scorePct = analytics.average_score;
  const scoreColor =
    scorePct >= 80 ? "text-green-600" : scorePct >= 50 ? "text-yellow-600" : "text-red-600";

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">My Results</h1>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <StatCard label="Total Tests" value={analytics.total_tests} />
          <StatCard label="Total Attempts" value={analytics.total_attempts} />
          <StatCard
            label="Average Score"
            value={`${analytics.average_score}%`}
            className={scoreColor}
          />
        </div>

        {analytics.topic_performance.length > 0 && (
          <section className="mb-8">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">
              Topic-wise Performance
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {analytics.topic_performance.map((tp) => (
                <div
                  key={tp.topic}
                  className="bg-white rounded-lg border border-gray-200 p-4"
                >
                  <div className="font-medium text-gray-900">{tp.topic}</div>
                  <div className="mt-2 flex justify-between text-sm">
                    <span className="text-gray-500">{tp.attempts} attempts</span>
                    <span
                      className={`font-medium ${
                        tp.average_score >= 80
                          ? "text-green-600"
                          : tp.average_score >= 50
                            ? "text-yellow-600"
                            : "text-red-600"
                      }`}
                    >
                      {tp.average_score}%
                    </span>
                  </div>
                  <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full ${
                        tp.average_score >= 80
                          ? "bg-green-500"
                          : tp.average_score >= 50
                            ? "bg-yellow-500"
                            : "bg-red-500"
                      }`}
                      style={{ width: `${Math.min(tp.average_score, 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section>
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Recent Tests</h2>
          {analytics.recent_results.length === 0 ? (
            <p className="text-gray-500 text-sm">No tests taken yet.</p>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Test
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Score
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Percentage
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Date
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {analytics.recent_results.map((r) => (
                    <tr key={r.score_id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm text-gray-900">
                        {r.assessment_title}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {r.total_score}/{r.max_score}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`text-sm font-medium ${
                            r.percentage >= 80
                              ? "text-green-600"
                              : r.percentage >= 50
                                ? "text-yellow-600"
                                : "text-red-600"
                          }`}
                        >
                          {r.percentage}%
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-500">
                        {r.completed_at
                          ? new Date(r.completed_at).toLocaleDateString()
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

function StatCard({
  label,
  value,
  className = "",
}: {
  label: string;
  value: string | number;
  className?: string;
}) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-5">
      <div className="text-sm text-gray-500">{label}</div>
      <div className={`text-2xl font-bold mt-1 ${className || "text-gray-900"}`}>
        {value}
      </div>
    </div>
  );
}
