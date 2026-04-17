import { NextRequest, NextResponse } from "next/server";
import { prepareGeneratedWorkspace, readGeneratedFiles, writeGeneratedFiles } from "@/lib/generated-workspace";
import { generateProjectFiles } from "@/lib/groq";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { prompt?: string };
    const prompt = body.prompt?.trim();

    if (!prompt) {
      return NextResponse.json({ error: "prompt is required" }, { status: 400 });
    }

    const project = await generateProjectFiles(prompt);

    if (!Array.isArray(project.files) || project.files.length === 0) {
      throw new Error("Groq did not return any files to generate");
    }

    await prepareGeneratedWorkspace();
    const filePaths = await writeGeneratedFiles(project.files);
    const files = await readGeneratedFiles(filePaths);

    return NextResponse.json({
      summary: project.summary,
      files,
      generatedRoot: "app/generated, components/generated, lib/generated, styles/generated",
      previewPath: "/generated",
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
