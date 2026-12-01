// lib/agent-tools.ts（tools配列のみ差し替え。executeToolは前回のまま）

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
                subject: {
                  type: "string",
                  description: "科目名（上記の正確な表記）",
                },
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

// executeTool は前回のコードのまま変更なし
