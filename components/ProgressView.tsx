// components/ProgressView.tsx
"use client";
import { useEffect, useState } from "react";
import type { ProgressSummary } from "@/lib/types";

export default function ProgressView() {
  const [summaries, setSummaries] = useState<ProgressSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const res = await fetch("/api/progress");
      const json = await res.json();
      setSummaries(json.summaries ?? []);
      setLoading(false);
    }
    load();
  }, []);

  if (loading) return <p className="p-4 text-sm text-gray-500">読み込み中…</p>;
  if (summaries.length === 0)
    return <p className="p-4 text-sm text-gray-500">データがありません</p>;

  return (
    <div className="mx-auto max-w-2xl space-y-3 p-4">
      <h2 className="text-lg font-bold">達成率</h2>
      {summaries.map((s, i) => (
        <div key={i} className="rounded border p-4">
          <div className="mb-2 flex items-baseline justify-between">
            <p className="font-medium">
              {s.subject}{" "}
              <span className="text-xs text-gray-500">
                ({s.examType === "common" ? "共通テスト" : "2次試験"})
              </span>
            </p>
            <span className="text-sm text-gray-600">
              {Math.round(s.sessionCompletionRate * 100)}%
            </span>
          </div>
          <div className="h-2 w-full rounded bg-gray-200">
            <div
              className="h-2 rounded bg-blue-600"
              style={{ width: `${Math.min(100, s.sessionCompletionRate * 100)}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-gray-600">
            直近正答率:{" "}
            {s.recentAverageAccuracy == null
              ? "—"
              : `${Math.round(s.recentAverageAccuracy * 100)}%`}
            （模試{s.recentExams.length}回）
          </p>
        </div>
      ))}
    </div>
  );
}
