// lib/agent-tools.ts
import { createServerSupabase } from "@/lib/supabase/server";
import { nemotron, MODEL } from "@/lib/nemotron";

export const tools = [
  {
    type: "function" as const,
    function: {
      name: "get_progress",
      description: "指定科目の達成率・模試成績・弱点をDBから取得する",
      parameters: {
        type: "object",
        properties: {
          subject: {
            type: "string",
            description:
              "科目名。共通テストは 数学1A/数学2BC/国語/物理/化学/政治経済/情報/英語L/英語R、2次試験は 数学/物理/化学/英語",
          },
          examType: {
            type: "string",
            enum: ["common", "secondary"],
            description: "common=共通テスト, secondary=2次試験",
          },
        },
        required: ["subject", "examType"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "schedule_sessions",
      description: "指定された時間枠に学習セッションを組み、DBに保存する",
      parameters: {
        type: "object",
        properties: {
          slots: {
            type: "array",
            items: {
              type: "object",
              properties: {
                subject: { type: "string" },
                title: { type: "string" },
                startAt: { type: "string", description: "ISO8601形式" },
                endAt: { type: "string", description: "ISO8601形式" },
              },
              required: ["subject", "title", "startAt", "endAt"],
            },
          },
        },
        required: ["slots"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "generate_mock_exam",
      description: "指定科目・形式の本番形式模試を生成する",
      parameters: {
        type: "object",
        properties: {
          subject: {
            type: "string",
            description:
              "科目名。共通テストは 数学1A/数学2BC/国語/物理/化学/政治経済/情報/英語L/英語R、2次試験は 数学/物理/化学/英語",
          },
          examType: { type: "string", enum: ["common", "secondary"] },
          questionCount: { type: "number" },
          timeLimitMinutes: { type: "number" },
        },
        required: ["subject", "examType"],
      },
    },
  },
];

export async function executeTool(
  name: string,
  args: Record<string, unknown>
): Promise<string> {
  const supabase = await createServerSupabase();

  if (name === "get_progress") {
    const subjectName = args.subject as string;
    const examType = (args.examType as string) ?? "common";

    const { data: subject } = await supabase
      .from("subjects")
      .select("id, name, exam_type")
      .eq("name", subjectName)
      .eq("exam_type", examType)
      .maybeSingle();

    if (!subject) {
      return JSON.stringify({
        error: `科目「${subjectName}(${examType})」が見つかりません`,
      });
    }

    const { data: exams } = await supabase
      .from("mock_exams")
      .select("score, correct_count, total_questions, taken_at")
      .eq("subject_id", subject.id)
      .order("taken_at", { ascending: false })
      .limit(5);

    const { data: sessions } = await supabase
      .from("study_sessions")
      .select("status, actual_minutes")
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

    return JSON.stringify({
      subject: subject.name,
      examType: subject.exam_type,
      sessionCompletionRate: total ? done / total : 0,
      recentAverageAccuracy: accuracy,
      recentExams: exams,
    });
  }

  if (name === "schedule_sessions") {
    const slots = args.slots as Array<{
      subject: string;
      title: string;
      startAt: string;
      endAt: string;
    }>;

    const rows: Array<{
      subject_id: string;
      title: string;
      start_at: string;
      end_at: string;
    }> = [];

    for (const slot of slots) {
      const { data: subject } = await supabase
        .from("subjects")
        .select("id")
        .eq("name", slot.subject)
        .limit(1)
        .maybeSingle();
      if (!subject) continue;
      rows.push({
        subject_id: subject.id,
        title: slot.title,
        start_at: slot.startAt,
        end_at: slot.endAt,
      });
    }

    if (rows.length === 0) {
      return JSON.stringify({ error: "有効なスロットがありません" });
    }

    const { error } = await supabase.from("study_sessions").insert(rows);
    return error
      ? JSON.stringify({ error: error.message })
      : JSON.stringify({ inserted: rows.length });
  }

  if (name === "generate_mock_exam") {
    const subject = args.subject as string;
    const examType = args.examType as string;
    const questionCount = (args.questionCount as number) ?? 10;
    const timeLimit = (args.timeLimitMinutes as number) ?? 60;

    const prompt = `あなたは日本の大学受験の専門家です。${subject}の${
      examType === "common" ? "共通テスト" : "2次試験"
    }形式の本番模試を作成してください。問題数${questionCount}問、制限時間${timeLimit}分。
以下のJSON形式のみで返答してください（前後に説明文を付けない）：
{"title":"...","timeLimitMinutes":${timeLimit},"questions":[{"id":1,"question":"...","choices":["A","B","C","D"],"answer":"...","points":10}]}`;

    const res = await nemotron.chat.completions.create({
      model: MODEL,
      messages: [{ role: "user", content: prompt }],
      temperature: 1.0,
      top_p: 0.95,
    });

    return res.choices[0]?.message?.content ?? "";
  }

  return JSON.stringify({ error: `未知のツール: ${name}` });
}
