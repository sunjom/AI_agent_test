import OpenAI from "openai";
import { requireEnv } from "@/lib/env";
import type { ReviewResult } from "@/lib/types";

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
