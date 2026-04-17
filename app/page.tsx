import type { CSSProperties } from "react";
import { GeneratorForm } from "@/components/generator-form";

const features = [
  "Call Groq through an OpenAI-compatible client",
  "Receive GitHub pull request events through a webhook",
  "Queue review jobs with BullMQ",
  "Process diffs in a dedicated worker and post PR comments"
];

export default function HomePage() {
  return (
    <main style={styles.page}>
      <section style={styles.hero}>
        <div style={styles.copy}>
          <p style={styles.eyebrow}>24/7 Review Flow</p>
          <h1 style={styles.heading}>Groq-powered code generation and PR review starter</h1>
          <p style={styles.lead}>
            Real-time generation happens in the web form, while asynchronous review runs through a GitHub webhook and BullMQ worker.
          </p>
          <p style={styles.note}>
            Generated pages are written into <code>app/generated</code> and can be previewed at <code>/generated</code>.
          </p>
          <ul style={styles.list}>
            {features.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
        </div>

        <div style={styles.panel}>
          <GeneratorForm />
        </div>
      </section>
    </main>
  );
}

const styles: Record<string, CSSProperties> = {
  page: {
    padding: "32px",
    minHeight: "100vh"
  },
  hero: {
    maxWidth: "1280px",
    margin: "0 auto",
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
    gap: "28px",
    alignItems: "start"
  },
  copy: {
    padding: "24px 8px",
    display: "grid",
    gap: "1rem"
  },
  eyebrow: {
    margin: 0,
    textTransform: "uppercase",
    letterSpacing: "0.2em",
    fontSize: "0.8rem",
    color: "var(--accent)"
  },
  heading: {
    margin: 0,
    fontSize: "clamp(2.8rem, 7vw, 5.8rem)",
    lineHeight: 0.95,
    maxWidth: "10ch"
  },
  lead: {
    margin: 0,
    maxWidth: "58ch",
    color: "var(--muted)",
    lineHeight: 1.7,
    fontSize: "1.05rem"
  },
  note: {
    margin: 0,
    color: "var(--text)",
    lineHeight: 1.6,
    padding: "0.9rem 1rem",
    borderRadius: "16px",
    background: "rgba(255, 255, 255, 0.65)",
    border: "1px solid var(--border)",
    width: "fit-content"
  },
  list: {
    margin: "0.5rem 0 0",
    paddingLeft: "1.1rem",
    lineHeight: 1.9
  },
  panel: {
    minWidth: 0
  }
};
