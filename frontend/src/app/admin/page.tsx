"use client";

import { useEffect, useState } from "react";
import AuthGuard from "@/components/AuthGuard";
import Navbar from "@/components/Navbar";
import { resultsApi, topicsApi } from "@/lib/api";
import type { AdminAnalytics, Domain } from "@/lib/api";
import { getStoredUser } from "@/lib/auth";

export default function AdminPage() {
  return (
    <AuthGuard>
      <AdminContent />
    </AuthGuard>
  );
}

function AdminContent() {
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [domains, setDomains] = useState<Domain[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"overview" | "topics">("overview");

  const [newDomain, setNewDomain] = useState("");
  const [newModule, setNewModule] = useState({ name: "", domain_id: "" });
  const [newTopic, setNewTopic] = useState({ name: "", module_id: "", difficulty: "medium" });

  const user = getStoredUser();
  const isAdmin = user?.role === "admin";

  useEffect(() => {
    if (!isAdmin) return;
    Promise.all([
      resultsApi.getAdminAnalytics(),
      topicsApi.getDomains(),
    ])
      .then(([analyticsRes, domainsRes]) => {
        setAnalytics(analyticsRes.data);
        setDomains(domainsRes.data);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-16 text-center text-gray-500">
          Admin access required.
        </div>
      </div>
    );
  }

  const addDomain = async () => {
    if (!newDomain.trim()) return;
    try {
      await topicsApi.createDomain({ name: newDomain });
      setNewDomain("");
      const res = await topicsApi.getDomains();
      setDomains(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const addModule = async () => {
    if (!newModule.name.trim() || !newModule.domain_id) return;
    try {
      await topicsApi.createModule(newModule);
      setNewModule({ name: "", domain_id: "" });
      const res = await topicsApi.getDomains();
      setDomains(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const addTopic = async () => {
    if (!newTopic.name.trim() || !newTopic.module_id) return;
    try {
      await topicsApi.createTopic(newTopic);
      setNewTopic({ name: "", module_id: "", difficulty: "medium" });
      const res = await topicsApi.getDomains();
      setDomains(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const toggleTopic = async (topicId: string, isActive: boolean) => {
    try {
      await topicsApi.updateTopic(topicId, { is_active: !isActive });
      const res = await topicsApi.getDomains();
      setDomains(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Admin Dashboard</h1>

        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setTab("overview")}
            className={`px-4 py-2 text-sm rounded-lg ${
              tab === "overview"
                ? "bg-indigo-600 text-white"
                : "bg-white text-gray-600 border border-gray-300"
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setTab("topics")}
            className={`px-4 py-2 text-sm rounded-lg ${
              tab === "topics"
                ? "bg-indigo-600 text-white"
                : "bg-white text-gray-600 border border-gray-300"
            }`}
          >
            Manage Topics
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
          </div>
        ) : tab === "overview" ? (
          <div>
            {analytics && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
                  <div className="bg-white rounded-lg border border-gray-200 p-5">
                    <div className="text-sm text-gray-500">Total Users</div>
                    <div className="text-2xl font-bold text-gray-900 mt-1">
                      {analytics.total_users}
                    </div>
                  </div>
                  <div className="bg-white rounded-lg border border-gray-200 p-5">
                    <div className="text-sm text-gray-500">Total Attempts</div>
                    <div className="text-2xl font-bold text-gray-900 mt-1">
                      {analytics.total_attempts}
                    </div>
                  </div>
                  <div className="bg-white rounded-lg border border-gray-200 p-5">
                    <div className="text-sm text-gray-500">Average Score</div>
                    <div className="text-2xl font-bold text-gray-900 mt-1">
                      {analytics.average_score}%
                    </div>
                  </div>
                </div>

                {analytics.topic_stats.length > 0 && (
                  <div>
                    <h2 className="text-lg font-semibold text-gray-800 mb-4">
                      Topic Statistics
                    </h2>
                    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                              Topic
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                              Attempts
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                              Avg Score
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {analytics.topic_stats.map((ts) => (
                            <tr key={ts.topic}>
                              <td className="px-4 py-3 text-sm text-gray-900">
                                {ts.topic}
                              </td>
                              <td className="px-4 py-3 text-sm text-gray-600">
                                {ts.attempts}
                              </td>
                              <td className="px-4 py-3 text-sm font-medium text-gray-900">
                                {ts.average_score}%
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        ) : (
          <div className="space-y-8">
            <section className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Add Domain</h2>
              <div className="flex gap-3">
                <input
                  value={newDomain}
                  onChange={(e) => setNewDomain(e.target.value)}
                  placeholder="Domain name"
                  className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
                <button
                  onClick={addDomain}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700"
                >
                  Add
                </button>
              </div>
            </section>

            <section className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Add Module</h2>
              <div className="flex gap-3 flex-wrap">
                <select
                  value={newModule.domain_id}
                  onChange={(e) =>
                    setNewModule((p) => ({ ...p, domain_id: e.target.value }))
                  }
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                >
                  <option value="">Select domain</option>
                  {domains.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
                <input
                  value={newModule.name}
                  onChange={(e) =>
                    setNewModule((p) => ({ ...p, name: e.target.value }))
                  }
                  placeholder="Module name"
                  className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
                <button
                  onClick={addModule}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700"
                >
                  Add
                </button>
              </div>
            </section>

            <section className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Add Topic</h2>
              <div className="flex gap-3 flex-wrap">
                <select
                  value={newTopic.module_id}
                  onChange={(e) =>
                    setNewTopic((p) => ({ ...p, module_id: e.target.value }))
                  }
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                >
                  <option value="">Select module</option>
                  {domains.flatMap((d) =>
                    d.modules.map((m) => (
                      <option key={m.id} value={m.id}>
                        {d.name} / {m.name}
                      </option>
                    ))
                  )}
                </select>
                <input
                  value={newTopic.name}
                  onChange={(e) =>
                    setNewTopic((p) => ({ ...p, name: e.target.value }))
                  }
                  placeholder="Topic name"
                  className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
                <select
                  value={newTopic.difficulty}
                  onChange={(e) =>
                    setNewTopic((p) => ({ ...p, difficulty: e.target.value }))
                  }
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
                <button
                  onClick={addTopic}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700"
                >
                  Add
                </button>
              </div>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Current Topics</h2>
              {domains.map((d) => (
                <div key={d.id} className="mb-6">
                  <h3 className="font-medium text-gray-700 mb-2">{d.name}</h3>
                  {d.modules.map((m) => (
                    <div key={m.id} className="ml-4 mb-3">
                      <h4 className="text-sm text-gray-500 mb-1">{m.name}</h4>
                      <div className="space-y-1 ml-4">
                        {m.topics.map((t) => (
                          <div
                            key={t.id}
                            className="flex items-center justify-between py-1.5"
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className={`text-sm ${t.is_active ? "text-gray-900" : "text-gray-400 line-through"}`}
                              >
                                {t.name}
                              </span>
                              <span
                                className={`text-xs px-1.5 py-0.5 rounded-full ${
                                  t.difficulty === "easy"
                                    ? "bg-green-100 text-green-700"
                                    : t.difficulty === "hard"
                                      ? "bg-red-100 text-red-700"
                                      : "bg-yellow-100 text-yellow-700"
                                }`}
                              >
                                {t.difficulty}
                              </span>
                            </div>
                            <button
                              onClick={() => toggleTopic(t.id, t.is_active)}
                              className={`text-xs px-2 py-1 rounded ${
                                t.is_active
                                  ? "text-red-600 hover:bg-red-50"
                                  : "text-green-600 hover:bg-green-50"
                              }`}
                            >
                              {t.is_active ? "Disable" : "Enable"}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
