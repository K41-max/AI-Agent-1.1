// app/api/mock-exam/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { nemotron, MODEL } from "@/lib/nemotron";
import type { MockExamPayload } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

// 模試生成（問題はレスポンスで返し、DBにはメタだけ保存）
export async function POST(req: NextRequest) {
  const { subject, examType, questionCount, timeLimitMinutes } =
    await req.json();

  const prompt = `あなたは日本の大学受験の専門家です。${subject}の${
    examType === "common" ? "共通テスト" : "2次試験"
  }形式の本番模試を作成してください。問題数${questionCount ?? 10}問、制限時間${
    timeLimitMinutes ?? 60
  }分。
以下のJSON形式のみで返答してください（前後に説明文やマークダウンを付けない）：
{"title":"...","timeLimitMinutes":${timeLimitMinutes ?? 60},"questions":[{"id":1,"question":"...","choices":["A","B","C","D"],"answer":"...","points":10}]}`;

  const res = await nemotron.chat.completions.create({
    model: MODEL,
    messages: [{ role: "user", content: prompt }],
    temperature: 1.0,
    top_p: 0.95,
  });

  const raw = res.choices[0]?.message?.content ?? "";
  const cleaned = raw.replace(/```json|```/g, "").trim();

  let payload: MockExamPayload;
  try {
    payload = JSON.parse(cleaned);
  } catch {
    return NextResponse.json(
      { error: "模試のJSON解析に失敗しました", raw },
      { status: 500 }
    );
  }

  const supabase = await createServerSupabase();
  const { data: subjectRow } = await supabase
    .from("subjects")
    .select("id")
    .eq("name", subject)
    .eq("exam_type", examType)
    .maybeSingle();

  if (subjectRow) {
    await supabase.from("mock_exams").insert({
      subject_id: subjectRow.id,
      exam_type: examType,
      title: payload.title,
      total_questions: payload.questions.length,
      time_limit_minutes: payload.timeLimitMinutes,
      taken_at: null,
    });
  }

  return NextResponse.json({ exam: payload });
}

// 採点（ユーザー回答を受け取り、Nemotronで採点→DB更新）
export async function PUT(req: NextRequest) {
  const { subject, examType, answers, payload } = await req.json();

  const gradingPrompt = `以下は模試の問題と解答、そして受験者の回答です。各問の正誤を判定し、合計点を計算してください。JSONのみで返してください：
{"correct": [true,false,...], "score": 80, "feedback": "..."}

模試: ${JSON.stringify(payload)}
受験者の回答: ${JSON.stringify(answers)}`;

  const res = await nemotron.chat.completions.create({
    model: MODEL,
    messages: [{ role: "user", content: gradingPrompt }],
    temperature: 0.3,
  });

  const raw = res.choices[0]?.message?.content ?? "";
  const cleaned = raw.replace(/```json|```/g, "").trim();

  let result: { correct: boolean[]; score: number; feedback: string };
  try {
    result = JSON.parse(cleaned);
  } catch {
    return NextResponse.json({ error: "採点結果の解析に失敗", raw }, { status: 500 });
  }

  const correctCount = result.correct.filter(Boolean).length;

  const supabase = await createServerSupabase();
  const { data: subjectRow } = await supabase
    .from("subjects")
    .select("id")
    .eq("name", subject)
    .eq("exam_type", examType)
    .maybeSingle();

  if (subjectRow) {
    await supabase.from("mock_exams").insert({
      subject_id: subjectRow.id,
      exam_type: examType,
      title: payload.title,
      total_questions: payload.questions.length,
      correct_count: correctCount,
      score: result.score,
      time_limit_minutes: payload.timeLimitMinutes,
      taken_at: new Date().toISOString(),
    });

    await supabase.from("pdca_logs").insert({
      phase: "check",
      subject_id: subjectRow.id,
      content: result.feedback,
      metric: { score: result.score, correctCount },
    });
  }

  return NextResponse.json({ result });
}
