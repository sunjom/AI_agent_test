"use client";

import type { CSSProperties, FormEvent } from "react";
import { useState } from "react";

type GenerateResponse = {
  summary: string;
  generatedRoot: string;
  previewPath: string;
  files: Array<{
    path: string;
    content: string;
  }>;
  model: string;
};

const initialPrompt = `Project: Bakery brand landing page

Goal:
- Build a polished bakery introduction page inside this Next.js project.
- The result should feel warm, premium, handcrafted, and visually rich rather than text-heavy.
- Make it look like a real small-brand marketing page, not a plain demo.

Required output:
- Create a real multi-file implementation in this project.
- Use \`app/generated/page.tsx\` as the main preview entry.
- Split code across reusable files in:
  - \`app/generated\`
  - \`components/generated\`
  - \`lib/generated\` if needed

Design direction:
- Brand name: Morning Crumb
- Tone: warm, elegant, cozy, inviting
- Language: Korean
- Visual mood: cream, toasted brown, butter yellow, deep forest green
- Avoid flat text-only sections
- Use cards, section contrast, strong hierarchy, and responsive layout
- Add subtle hover states and tasteful visual accents

Page sections:
1. Hero section
   - Strong headline
   - Supporting copy
   - Primary CTA
   - Secondary CTA
   - Highlight cards or visual feature blocks

2. Brand story
   - Explain the bakery identity
   - Describe what makes it special

3. Signature menu
   - At least 6 menu items
   - Include category, short description, and price
   - Add interactive category filters

4. Store atmosphere
   - Show 3 strengths or experience points
   - Present them as styled cards, not plain paragraphs

5. Customer reviews
   - 3 review cards with distinct presentation

6. Visit information
   - Address
   - Hours
   - Contact
   - Helpful store notes

Implementation rules:
- Use TypeScript and Next.js App Router.
- Prefer CSS Modules or plain CSS that works in this repo.
- Do not use Tailwind, shadcn, or external UI libraries.
- Make sure imports are complete and valid.
- Make the generated code pass TypeScript type checking.
- Use accessible HTML structure.
- Keep components clean and production-minded.

Important quality bar:
- Do not generate a plain page with stacked text blocks only.
- The UI should feel designed.
- Make the hero and menu sections especially attractive.

Return format:
- Return files only.
- Return complete file contents with no markdown fences.`;

export function GeneratorForm() {
  const [prompt, setPrompt] = useState(initialPrompt);
  const [result, setResult] = useState<GenerateResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsPending(true);
    setError(null);

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ prompt })
      });

      const data = (await response.json()) as GenerateResponse & { error?: string };

      if (!response.ok) {
        throw new Error(data.error ?? "Code generation request failed.");
      }

      setResult(data);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "An unknown error occurred.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <section style={styles.shell}>
      <div style={styles.header}>
        <p style={styles.kicker}>Groq Playground</p>
        <h2 style={styles.title}>Prompt-based code generation</h2>
        <p style={styles.description}>
          Submit a structured prompt and let Groq draft the file. In production, this is where you would add persistence, tests, and patch loops.
        </p>
      </div>

      <form onSubmit={onSubmit} style={styles.form}>
        <label style={styles.label}>
          Prompt
          <textarea
            name="prompt"
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            rows={14}
            style={styles.textarea}
          />
        </label>

        <button type="submit" disabled={isPending} style={styles.button}>
          {isPending ? "Generating..." : "Generate code"}
        </button>
      </form>

      {error ? <p style={styles.error}>{error}</p> : null}

      {result ? (
        <div style={styles.outputCard}>
          <div style={styles.outputHeader}>
            <strong>Generated output</strong>
            <span>{result.model}</span>
          </div>
          <div style={styles.outputBody}>
            <p style={styles.summary}>{result.summary}</p>
            <p style={styles.meta}>
              Files written to <code>{result.generatedRoot}</code>
            </p>
            <p style={styles.meta}>
              Preview at <code>{result.previewPath}</code>
            </p>
            <ul style={styles.fileList}>
              {result.files.map((file) => (
                <li key={file.path}>
                  <strong>{file.path}</strong>
                  <pre style={styles.pre}>{file.content}</pre>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </section>
  );
}

const styles: Record<string, CSSProperties> = {
  shell: {
    display: "grid",
    gap: "1.25rem",
    padding: "1.5rem",
    background: "var(--surface)",
    border: "1px solid var(--border)",
    borderRadius: "28px",
    boxShadow: "var(--shadow)",
    backdropFilter: "blur(12px)"
  },
  header: {
    display: "grid",
    gap: "0.5rem"
  },
  kicker: {
    margin: 0,
    color: "var(--accent)",
    textTransform: "uppercase",
    letterSpacing: "0.18em",
    fontSize: "0.78rem"
  },
  title: {
    margin: 0,
    fontSize: "clamp(2rem, 4vw, 3.4rem)",
    lineHeight: 1
  },
  description: {
    margin: 0,
    color: "var(--muted)",
    maxWidth: "58ch",
    lineHeight: 1.6
  },
  form: {
    display: "grid",
    gap: "1rem"
  },
  label: {
    display: "grid",
    gap: "0.6rem",
    fontWeight: 600
  },
  textarea: {
    width: "100%",
    borderRadius: "18px",
    border: "1px solid var(--border)",
    padding: "1rem",
    background: "var(--surface-strong)",
    lineHeight: 1.6,
    resize: "vertical"
  },
  button: {
    width: "fit-content",
    border: 0,
    borderRadius: "999px",
    background: "linear-gradient(135deg, var(--accent) 0%, #134e4a 100%)",
    color: "white",
    padding: "0.9rem 1.4rem",
    cursor: "pointer"
  },
  error: {
    margin: 0,
    color: "#b91c1c",
    fontWeight: 600
  },
  outputCard: {
    borderRadius: "22px",
    border: "1px solid var(--border)",
    background: "#151714",
    color: "#f8fafc",
    overflow: "hidden"
  },
  outputHeader: {
    display: "flex",
    justifyContent: "space-between",
    gap: "1rem",
    padding: "1rem 1.25rem",
    borderBottom: "1px solid rgba(255,255,255,0.12)"
  },
  outputBody: {
    display: "grid",
    gap: "1rem",
    padding: "1.25rem"
  },
  summary: {
    margin: 0,
    lineHeight: 1.6
  },
  meta: {
    margin: 0,
    color: "rgba(248,250,252,0.8)"
  },
  fileList: {
    margin: 0,
    paddingLeft: "1.2rem",
    display: "grid",
    gap: "1rem"
  },
  pre: {
    margin: 0,
    padding: "1rem",
    overflowX: "auto",
    borderRadius: "16px",
    background: "rgba(255,255,255,0.04)",
    fontFamily: "Consolas, Monaco, monospace",
    fontSize: "0.92rem",
    lineHeight: 1.6
  }
};
