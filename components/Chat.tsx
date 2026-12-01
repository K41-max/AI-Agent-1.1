// components/Chat.tsx
"use client";
import { useState } from "react";

type Msg = { role: "user" | "assistant"; content: string };

export default function Chat() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  async function send() {
    if (!input.trim() || loading) return;
    const userMsg: Msg = { role: "user", content: input };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput("");
    setLoading(true);
    setStatus("");

    const res = await fetch("/api/agent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: next }),
    });

    if (!res.body) {
      setLoading(false);
      return;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let assistant = "";
    setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const text = decoder.decode(value);
      for (const line of text.split("\n\n")) {
        if (!line.startsWith("data: ")) continue;
        try {
          const payload = JSON.parse(line.slice(6));
          if (payload.type === "text") {
            assistant += payload.content;
            setMessages((prev) => {
              const copy = [...prev];
              copy[copy.length - 1] = { role: "assistant", content: assistant };
              return copy;
            });
          } else if (payload.type === "tool_start") {
            setStatus(`🔧 ${payload.name} を実行中…`);
          } else if (payload.type === "tool_end") {
            setStatus("");
          } else if (payload.type === "error") {
            setStatus(`⚠️ ${payload.message}`);
          }
        } catch {
          // ignore parse errors
        }
      }
    }
    setLoading(false);
  }

  return (
    <div className="mx-auto max-w-2xl p-4">
      <div className="mb-4 space-y-3">
        {messages.map((m, i) => (
          <div key={i} className={m.role === "user" ? "text-right" : "text-left"}>
            <span className="inline-block rounded-lg bg-gray-100 px-3 py-2 text-sm whitespace-pre-wrap">
              {m.content}
            </span>
          </div>
        ))}
        {status && <p className="text-xs text-blue-500">{status}</p>}
      </div>
      <div className="flex gap-2">
        <input
          className="flex-1 rounded border px-3 py-2"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder="例: 今週の数学の計画を立てて。弱点は微積です"
        />
        <button
          onClick={send}
          disabled={loading}
          className="rounded bg-black px-4 py-2 text-white disabled:opacity-50"
        >
          送信
        </button>
      </div>
    </div>
  );
}
