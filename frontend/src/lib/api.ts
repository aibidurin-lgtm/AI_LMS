import axios from "axios";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

const api = axios.create({
  baseURL: API_BASE,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== "undefined") {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  skill_level: string;
  created_at: string;
}

export interface Domain {
  id: string;
  name: string;
  description: string;
  is_active: boolean;
  modules: Module[];
}

export interface Module {
  id: string;
  name: string;
  description: string;
  domain_id: string;
  is_active: boolean;
  topics: Topic[];
}

export interface Topic {
  id: string;
  name: string;
  description: string;
  module_id: string;
  difficulty: string;
  is_active: boolean;
}

export interface TestQuestion {
  id: string;
  question_type: string;
  question_text: string;
  options: string[] | null;
  max_score: number;
}

export interface Assessment {
  id: string;
  user_id: string;
  topic_id: string;
  title: string;
  difficulty: string;
  total_questions: number;
  time_limit_minutes: number | null;
  status: string;
}

export interface TestResponse {
  assessment: Assessment;
  questions: TestQuestion[];
  attempt_id: string;
}

export interface AnswerResult {
  question_id: string;
  is_correct: boolean | null;
  score: number;
  max_score: number;
  feedback: string;
}

export interface TestResult {
  attempt_id: string;
  assessment_id: string;
  total_score: number;
  max_score: number;
  percentage: number;
  time_taken_seconds: number | null;
  answers: AnswerResult[];
}

export interface UserAnalytics {
  total_tests: number;
  average_score: number;
  total_attempts: number;
  topic_performance: { topic: string; attempts: number; average_score: number }[];
  recent_results: {
    score_id: string;
    assessment_title: string;
    total_score: number;
    max_score: number;
    percentage: number;
    time_taken_seconds: number | null;
    completed_at: string | null;
  }[];
}

export interface AdminAnalytics {
  total_users: number;
  total_attempts: number;
  average_score: number;
  topic_stats: { topic: string; attempts: number; average_score: number }[];
}

export const authApi = {
  signup: (data: { name: string; email: string; password: string; skill_level?: string }) =>
    api.post("/auth/signup", data),
  login: (data: { email: string; password: string }) => api.post("/auth/login", data),
  me: () => api.get("/auth/me"),
};

export const topicsApi = {
  getDomains: () => api.get<Domain[]>("/topics/domains"),
  getTopics: () => api.get<Topic[]>("/topics"),
  createDomain: (data: { name: string; description?: string }) =>
    api.post("/topics/domains", data),
  createModule: (data: { name: string; description?: string; domain_id: string }) =>
    api.post("/topics/modules", data),
  createTopic: (data: {
    name: string;
    description?: string;
    module_id: string;
    difficulty?: string;
  }) => api.post("/topics", data),
  updateTopic: (id: string, data: { is_active?: boolean; difficulty?: string }) =>
    api.patch(`/topics/${id}`, data),
};

export const assessmentApi = {
  generateTest: (data: {
    topic_id: string;
    difficulty?: string;
    num_questions?: number;
    question_types?: string[];
    time_limit_minutes?: number | null;
  }) => api.post<TestResponse>("/assessments/generate-test", data),
  getTest: (id: string) => api.get<TestResponse>(`/assessments/test/${id}`),
  saveAnswer: (data: { attempt_id: string; question_id: string; answer: string }) =>
    api.post("/assessments/save-answer", data),
  submitTest: (data: {
    attempt_id: string;
    answers: { question_id: string; answer: string }[];
  }) => api.post<TestResult>("/assessments/submit-test", data),
};

export const resultsApi = {
  getUserResults: (userId: string) => api.get(`/results/${userId}`),
  getMyAnalytics: () => api.get<UserAnalytics>("/results/analytics/me"),
  getAdminAnalytics: () => api.get<AdminAnalytics>("/results/analytics/admin"),
};

export default api;
