// app/api/progress/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import type { ProgressSummary } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const subjectName = searchParams.get("subject");
  const examType = searchParams.get("examType") ?? "common";

  const supabase = await createServerSupabase();

  let query = supabase
    .from("subjects")
    .select("id, name, exam_type, target_score")
    .eq("exam_type", examType);

  if (subjectName) {
    query = query.eq("name", subjectName);
  }

  const { data: subjects, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!subjects || subjects.length === 0) {
    return NextResponse.json({ summaries: [] });
  }

  const summaries: ProgressSummary[] = [];

  for (const subject of subjects) {
    const { data: exams } = await supabase
      .from("mock_exams")
      .select("score, correct_count, total_questions, taken_at")
      .eq("subject_id", subject.id)
      .order("taken_at", { ascending: false })
      .limit(5);

    const { data: sessions } = await supabase
      .from("study_sessions")
      .select("status")
      .eq("subject_id", subject.id);

    const done = sessions?.filter((s) => s.status === "done").length ?? 0;
    const total = sessions?.length ?? 0;
    const accuracy =
      exams && exams.length > 0
        ? exams.reduce(
            (acc, e) =>
              acc + (e.correct_count ?? 0) / Math.max(1, e.total_questions ?? 1),
            0
          ) / exams.length
        : null;

    summaries.push({
      subject: subject.name,
      examType: subject.exam_type,
      sessionCompletionRate: total ? done / total : 0,
      recentAverageAccuracy: accuracy,
      recentExams: exams ?? [],
    });
  }

  return NextResponse.json({ summaries });
}
