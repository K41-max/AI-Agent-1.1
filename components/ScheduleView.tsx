// components/ScheduleView.tsx
"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Session = {
  id: string;
  title: string;
  start_at: string;
  end_at: string;
  status: string;
};

export default function ScheduleView() {
  const [sessions, setSessions] = useState<Session[]>([]);

  useEffect(() => {
    const supabase = createClient();

    async function load() {
      const { data } = await supabase
        .from("study_sessions")
        .select("id, title, start_at, end_at, status")
        .order("start_at", { ascending: true })
        .limit(30);
      setSessions(data ?? []);
    }
    load();

    const channel = supabase
      .channel("study_sessions_changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "study_sessions" },
        (payload) => {
          setSessions((prev) => {
            if (payload.eventType === "INSERT")
              return [...prev, payload.new as Session];
            if (payload.eventType === "UPDATE")
              return prev.map((s) =>
                s.id === (payload.new as Session).id
                  ? (payload.new as Session)
                  : s
              );
            if (payload.eventType === "DELETE")
              return prev.filter((s) => s.id !== (payload.old as Session).id);
            return prev;
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <div className="mx-auto max-w-2xl p-4">
      <h2 className="mb-3 text-lg font-bold">時間割</h2>
      <ul className="space-y-2">
        {sessions.length === 0 && (
          <li className="text-sm text-gray-400">まだセッションがありません</li>
        )}
        {sessions.map((s) => (
          <li key={s.id} className="rounded border p-3">
            <p className="font-medium">{s.title}</p>
            <p className="text-sm text-gray-500">
              {new Date(s.start_at).toLocaleString("ja-JP")} 〜{" "}
              {new Date(s.end_at).toLocaleTimeString("ja-JP", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
            <span
              className={`text-xs ${
                s.status === "done" ? "text-green-600" : "text-gray-400"
              }`}
            >
              {s.status}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
