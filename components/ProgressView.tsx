// components/ProgressView.tsx（並び替えロジックを追加）
"use client";
import { useEffect, useState } from "react";
import type { ProgressSummary } from "@/lib/types";

const ORDER: Record<string, string[]> = {
  common: [
    "数学1A",
    "数学2BC",
    "国語",
    "物理",
    "化学",
    "政治経済",
    "情報",
    "英語L",
    "英語R",
  ],
  secondary: ["数学", "物理", "化学", "英語"],
};

export default function ProgressView() {
  const [summaries, setSummaries] = useState<ProgressSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const res = await fetch("/api/progress");
      const json = await res.json();
      const list: ProgressSummary[] = json.summaries ?? [];
      list.sort((a, b) => {
        const oa = ORDER[a.examType]?.indexOf(a.subject) ?? 99;
        const ob = ORDER[b.examType]?.indexOf(b.subject) ?? 99;
        if (a.examType !== b.examType) {
          return a.examType === "common" ? -1 : 1;
        }
        return oa - ob;
      });
      setSummaries(list);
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
              style={{
                width: `${Math.min(100, s.sessionCompletionRate * 100)}%`,
              }}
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
