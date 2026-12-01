// app/api/agent/route.ts
import { NextRequest } from "next/server";
import { nemotron, MODEL } from "@/lib/nemotron";
import { tools, executeTool } from "@/lib/agent-tools";

export const runtime = "nodejs";
export const maxDuration = 60;

const SYSTEM = `あなたは超上位医学部受験生の学習コーチAIです。

【扱える科目】
■ 共通テスト（examType: common）
- 数学1A、数学2BC、国語、物理、化学、政治経済、情報、英語L、英語R

■ 2次試験（examType: secondary）
- 数学、物理、化学、英語

【重要なルール】
- 共通テストの科目名は上記の表記を正確に使う（「数学」ではなく「数学1A」「数学2BC」。「英語」ではなく「英語L」「英語R」）
- 2次試験は「数学」「物理」「化学」「英語」のみ
- ユーザーが「数学」とだけ言った場合、共通テスト（数学1A/数学2BC）か2次試験（数学）かを確認する
- 必ず get_progress で現状を確認してから計画を立てる
- 計画は schedule_sessions でDBに保存する（subject名は上記の表記に一致させる）
- 模試が必要なら generate_mock_exam を使う
- PDCAを意識し、弱点を具体的に指摘する
- 回答は日本語で簡潔に`;

type ChatMessage = {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
  tool_call_id?: string;
  tool_calls?: unknown[];
};

export async function POST(req: NextRequest) {
  const { messages } = (await req.json()) as { messages: ChatMessage[] };
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj: unknown) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));
      };

      try {
        const currentMessages: ChatMessage[] = [
          { role: "system", content: SYSTEM },
          ...messages,
        ];

        for (let i = 0; i < 5; i++) {
          const res = await nemotron.chat.completions.create({
            model: MODEL,
            messages: currentMessages as never,
            tools,
            tool_choice: "auto",
            temperature: 1.0,
            top_p: 0.95,
            stream: false,
          });

          const msg = res.choices[0]?.message;
          if (!msg) break;

          if (msg.tool_calls && msg.tool_calls.length > 0) {
            currentMessages.push(msg as unknown as ChatMessage);
            for (const call of msg.tool_calls) {
              send({ type: "tool_start", name: call.function.name });
              let args: Record<string, unknown> = {};
              try {
                args = JSON.parse(call.function.arguments || "{}");
              } catch {
                args = {};
              }
              const result = await executeTool(call.function.name, args);
              send({ type: "tool_end", name: call.function.name });
              currentMessages.push({
                role: "tool",
                tool_call_id: call.id,
                content: result,
              });
            }
            continue;
          }

          const finalStream = await nemotron.chat.completions.create({
            model: MODEL,
            messages: currentMessages as never,
            temperature: 1.0,
            top_p: 0.95,
            stream: true,
          });

          for await (const chunk of finalStream) {
            const content = chunk.choices[0]?.delta?.content;
            if (content) send({ type: "text", content });
          }
          break;
        }
      } catch (e) {
        send({ type: "error", message: (e as Error).message });
      } finally {
        send({ type: "done" });
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
