// components/MockExam.tsx
"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { MockExamPayload } from "@/lib/types";

type Phase = "setup" | "loading" | "exam" | "grading" | "result";

export default function MockExam() {
  const [phase, setPhase] = useState<Phase>("setup");
  const [subject, setSubject] = useState("数学");
  const [examType, setExamType] = useState<"common" | "secondary">("common");
  const [questionCount, setQuestionCount] = useState(10);
  const [timeLimit, setTimeLimit] = useState(60);

  const [payload, setPayload] = useState<MockExamPayload | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [remaining, setRemaining] = useState(0);
  const [result, setResult] = useState<{
    correct: boolean[];
    score: number;
    feedback: string;
  } | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const progress = useMemo(() => {
    if (!payload) return 0;
    const answered = Object.keys(answers).length;
    return Math.round((answered / payload.questions.length) * 100);
  }, [answers, payload]);

  async function generate() {
    setPhase("loading");
    const res = await fetch("/api/mock-exam", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subject, examType, questionCount, timeLimitMinutes: timeLimit }),
    });
    const json = await res.json();
    if (json.exam) {
      setPayload(json.exam);
      setAnswers({});
      setRemaining(json.exam.timeLimitMinutes * 60);
      setPhase("exam");
    } else {
      alert(json.error ?? "生成に失敗しました");
      setPhase("setup");
    }
  }

  // タイマー
  useEffect(() => {
    if (phase !== "exam") return;
    timerRef.current = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          clearInterval(timerRef.current!);
          submit();
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [phase]);

  async function submit() {
    if (!payload) return;
    setPhase("grading");
    const res = await fetch("/api/mock-exam", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subject, examType, answers, payload }),
    });
    const json = await res.json();
    if (json.result) {
      setResult(json.result);
      setPhase("result");
    } else {
      alert(json.error ?? "採点に失敗しました");
      setPhase("exam");
    }
  }

  if (phase === "setup") {
    return (
      <div className="mx-auto max-w-md space-y-3 p-4">
        <h2 className="text-lg font-bold">本番形式模試</h2>
        <label className="block text-sm">
          科目
          <input
            className="mt-1 w-full rounded border px-3 py-2"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
        </label>
        <label className="block text-sm">
          形式
          <select
            className="mt-1 w-full rounded border px-3 py-2"
            value={examType}
            onChange={(e) => setExamType(e.target.value as "common" | "secondary")}
          >
            <option value="common">共通テスト</option>
            <option value="secondary">2次試験</option>
          </select>
        </label>
        <label className="block text-sm">
          問題数
          <input
            type="number"
            className="mt-1 w-full rounded border px-3 py-2"
            value={questionCount}
            onChange={(e) => setQuestionCount(Number(e.target.value))}
          />
        </label>
        <label className="block text-sm">
          制限時間（分）
          <input
            type="number"
            className="mt-1 w-full rounded border px-3 py-2"
            value={timeLimit}
            onChange={(e) => setTimeLimit(Number(e.target.value))}
          />
        </label>
        <button onClick={generate} className="rounded bg-black px-4 py-2 text-white">
          模試を生成
        </button>
      </div>
    );
  }

  if (phase === "loading") {
    return <p className="p-4 text-sm text-gray-500">模試を生成中…</p>;
  }

  if (phase === "grading") {
    return <p className="p-4 text-sm text-gray-500">採点中…</p>;
  }

  if (phase === "result" && result) {
    return (
      <div className="mx-auto max-w-2xl space-y-3 p-4">
        <h2 className="text-lg font-bold">結果</h2>
        <p>
          スコア: <span className="text-2xl font-bold">{result.score}</span>
        </p>
        <p className="text-sm whitespace-pre-wrap">{result.feedback}</p>
        <button
          onClick={() => {
            setPhase("setup");
            setPayload(null);
            setResult(null);
          }}
          className="rounded border px-4 py-2"
        >
          もう一度受ける
        </button>
      </div>
    );
  }

  if (!payload) return null;

  const mm = Math.floor(remaining / 60);
  const ss = remaining % 60;

  return (
    <div className="mx-auto max-w-2xl space-y-4 p-4">
      <div className="sticky top-0 z-10 flex items-center justify-between rounded bg-white/90 p-2 backdrop-blur">
        <h2 className="font-bold">{payload.title}</h2>
        <span className="text-red-600 font-mono">
          {String(mm).padStart(2, "0")}:{String(ss).padStart(2, "0")}
        </span>
      </div>
      <div className="h-1 w-full rounded bg-gray-200">
        <div className="h-1 rounded bg-blue-600" style={{ width: `${progress}%` }} />
      </div>
      {payload.questions.map((q) => (
        <div key={q.id} className="rounded border p-4">
          <p className="mb-2 font-medium">
            Q{q.id}. {q.question}
          </p>
          {q.choices && q.choices.length > 0 ? (
            <div className="space-y-1">
              {q.choices.map((c, i) => (
                <label key={i} className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name={`q-${q.id}`}
                    value={c}
                    checked={answers[q.id] === c}
                    onChange={() =>
                      setAnswers((prev) => ({ ...prev, [q.id]: c }))
                    }
                  />
                  {c}
                </label>
              ))}
            </div>
          ) : (
            <textarea
              className="w-full rounded border px-3 py-2 text-sm"
              rows={3}
              value={answers[q.id] ?? ""}
              onChange={(e) =>
                setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
              }
            />
          )}
        </div>
      ))}
      <button onClick={submit} className="rounded bg-black px-4 py-2 text-white">
        提出する
      </button>
    </div>
  );
}
