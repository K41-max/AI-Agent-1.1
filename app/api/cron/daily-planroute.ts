// app/api/cron/daily-plan/route.ts
import { NextRequest, NextResponse } from "next/server";
import { nemotron, MODEL } from "@/lib/nemotron";
import { createServerSupabase } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const auth = req.headers.get("authorization");
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const supabase = await createServerSupabase();

  const { data: exams } = await supabase
    .from("mock_exams")
    .select("subject_id, correct_count, total_questions, taken_at")
    .order("taken_at", { ascending: false })
    .limit(20);

  const { data: sessions } = await supabase
    .from("study_sessions")
    .select("subject_id, status")
    .gte("start_at", new Date(Date.now() - 7 * 864e5).toISOString());

  const summary = { exams, sessions };

  const res = await nemotron.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: "system",
        content:
          'あなたは受験生の学習コーチです。学習履歴から今日の時間割をJSONのみで提案してください。形式: {"slots":[{"subject":"数学","title":"微積の演習","startAt":"ISO8601","endAt":"ISO8601"}]}',
      },
      { role: "user", content: JSON.stringify(summary) },
    ],
    temperature: 1.0,
    top_p: 0.95,
  });

  const content = res.choices[0]?.message?.content ?? "";

  await supabase.from("pdca_logs").insert({
    phase: "plan",
    content,
    metric: summary as never,
  });

  return NextResponse.json({ ok: true, plan: content });
}
