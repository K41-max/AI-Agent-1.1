// app/api/upload/route.ts
import { NextRequest, NextResponse } from "next/server";
import { nemotron, MODEL } from "@/lib/nemotron";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const form = await req.formData();
  const file = form.get("image");

  if (!(file instanceof Blob)) {
    return NextResponse.json({ message: "画像がありません" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const base64 = buffer.toString("base64");
  const mime = file.type || "image/jpeg";

  const res = await nemotron.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: "この画像に写っている問題文や解答を、テキストとして書き起こしてください。数式はLaTeXで。",
          },
          {
            type: "image_url",
            image_url: { url: `data:${mime};base64,${base64}` },
          },
        ] as never,
      },
    ],
    temperature: 1.0,
    top_p: 0.95,
  });

  return NextResponse.json({
    message: res.choices[0]?.message?.content ?? "認識できませんでした",
  });
}
