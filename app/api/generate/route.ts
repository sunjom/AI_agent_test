import { NextRequest, NextResponse } from "next/server";
import { generateCode } from "@/lib/groq";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { prompt?: string };
    const prompt = body.prompt?.trim();

    if (!prompt) {
      return NextResponse.json({ error: "prompt is required" }, { status: 400 });
    }

    const code = await generateCode(prompt);

    return NextResponse.json({
      code,
      model: process.env.GROQ_MODEL ?? "llama-3.3-70b-versatile"
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "generation failed"
      },
      { status: 500 }
    );
  }
}
