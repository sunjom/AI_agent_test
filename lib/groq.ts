import OpenAI from "openai";
import { requireEnv } from "@/lib/env";
import type { ReviewResult } from "@/lib/types";

export type GeneratedProjectFile = {
  path: string;
  content: string;
};

export type GeneratedProject = {
  summary: string;
  files: GeneratedProjectFile[];
};

function getGroqClient() {
  return new OpenAI({
    apiKey: requireEnv("GROQ_API_KEY"),
    baseURL: "https://api.groq.com/openai/v1"
  });
}

function getModel() {
  return process.env.GROQ_MODEL ?? "llama-3.3-70b-versatile";
}

export async function generateCode(prompt: string) {
  const client = getGroqClient();
  const response = await client.chat.completions.create({
    model: getModel(),
    temperature: 0.2,
    messages: [
      {
        role: "system",
        content:
          "You generate production-minded code. Return only the code or file content requested by the user, with no markdown fences."
      },
      {
        role: "user",
        content: prompt
      }
    ]
  });

  return response.choices[0]?.message?.content ?? "";
}

export async function generateProjectFiles(prompt: string): Promise<GeneratedProject> {
  const client = getGroqClient();
  const response = await client.chat.completions.create({
    model: getModel(),
    temperature: 0.2,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: `
You are a senior full-stack engineer working inside a Next.js project.
Return valid JSON only with this shape:
{
  "summary": "short explanation of what was created",
  "files": [
    {
      "path": "generated/app/...",
      "content": "full file content"
    }
  ]
}

Rules:
- Create a small but realistic multi-file implementation.
- All file paths must stay inside "app/generated", "components/generated", "lib/generated", or "styles/generated".
- Always create "app/generated/page.tsx" as the main preview entry point.
- Prefer Next.js App Router, React, and TypeScript.
- When useful, split into app, components, lib, and styles files.
- Prefer CSS Modules or plain CSS that will work in this repo. Do not assume Tailwind or external UI libraries unless the prompt explicitly asks for them.
- Imports should use the "@/..." alias when referencing local project files.
- Only use packages that already exist in package.json for this repo.
- Ensure all imports are present and all quotes inside string literals are escaped correctly.
- Self-check for obvious TypeScript/JSX syntax issues before returning.
- The generated files must pass a TypeScript typecheck in a strict Next.js project.
- Return complete file contents, not patches or markdown fences.
- Do not include explanations outside the JSON.
        `.trim()
      },
      {
        role: "user",
        content: prompt
      }
    ]
  });

  const content = response.choices[0]?.message?.content;

  if (!content) {
    throw new Error("Groq returned an empty project response");
  }

  return JSON.parse(content) as GeneratedProject;
}

export async function reviewDiff(diff: string): Promise<ReviewResult> {
  const client = getGroqClient();
  const response = await client.chat.completions.create({
    model: getModel(),
    temperature: 0.1,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: `
You are a senior code reviewer.
Review the git diff for likely bugs, security problems, performance regressions, and maintainability issues.
Return valid JSON only with this shape:
{
  "summary": "short summary",
  "issues": [
    {
      "severity": "low|medium|high",
      "file": "path",
      "line": 1,
      "title": "short issue title",
      "reason": "why this matters",
      "suggestion": "how to fix it"
    }
  ]
}`.trim()
      },
      {
        role: "user",
        content: `Review this git diff.\n\n${diff}`
      }
    ]
  });

  const content = response.choices[0]?.message?.content;

  if (!content) {
    throw new Error("Groq returned an empty review response");
  }

  return JSON.parse(content) as ReviewResult;
}
