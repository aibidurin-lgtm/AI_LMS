"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { isLoggedIn } from "@/lib/auth";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    if (isLoggedIn()) {
      router.replace("/dashboard");
    }
  }, [router]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-indigo-50 to-white px-4">
      <div className="text-center max-w-2xl">
        <h1 className="text-5xl font-bold text-gray-900 mb-4">
          AI-<span className="text-indigo-600">LMS</span>
        </h1>
        <p className="text-xl text-gray-600 mb-2">
          AI-Powered Assessment System
        </p>
        <p className="text-gray-500 mb-8 max-w-md mx-auto">
          Select a topic, take AI-generated assessments, get instant scores, and
          track your learning progress.
        </p>
        <div className="flex gap-4 justify-center">
          <Link
            href="/signup"
            className="px-6 py-3 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors shadow-sm"
          >
            Get Started
          </Link>
          <Link
            href="/login"
            className="px-6 py-3 bg-white text-gray-700 rounded-lg font-medium border border-gray-300 hover:bg-gray-50 transition-colors"
          >
            Sign In
          </Link>
        </div>
      </div>
      <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-3xl w-full">
        <FeatureCard
          title="AI Questions"
          desc="Dynamically generated questions across Python, Cloud, Shell, and AI topics."
        />
        <FeatureCard
          title="Instant Scoring"
          desc="MCQ auto-grading and AI-powered evaluation for coding and descriptive answers."
        />
        <FeatureCard
          title="Track Progress"
          desc="View your scores, topic-wise performance, and learning history."
        />
      </div>
    </div>
  );
}

function FeatureCard({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
      <h3 className="font-semibold text-gray-900 mb-1">{title}</h3>
      <p className="text-sm text-gray-500">{desc}</p>
    </div>
  );
}
