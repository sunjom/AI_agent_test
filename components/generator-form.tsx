"use client";

import type { CSSProperties, FormEvent } from "react";
import { useState } from "react";

type GenerateResponse = {
  code: string;
  model: string;
};

const initialPrompt = `Feature: React component for filtering GitHub PR review issues by severity
Stack: Next.js App Router, TypeScript
Requirements:
- review summary card
- severity filter tabs
- issue list rendering
- typed props
Output: one TSX file`;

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
          <pre style={styles.pre}>{result.code}</pre>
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
  pre: {
    margin: 0,
    padding: "1.25rem",
    overflowX: "auto",
    fontFamily: "Consolas, Monaco, monospace",
    fontSize: "0.92rem",
    lineHeight: 1.6
  }
};
