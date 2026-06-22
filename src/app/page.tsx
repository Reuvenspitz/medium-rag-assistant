"use client";

import { useState, type CSSProperties } from "react";

type ContextItem = {
  article_id: string;
  title: string;
  authors?: string;
  url?: string;
  timestamp?: string;
  tags?: string;
  chunk: string;
  score: number;
};

type ApiResponse = {
  response: string;
  context: ContextItem[];
  Augmented_prompt?: {
    System: string;
    User: string;
  };
  error?: string;
};

const exampleQuestions = [
  "Find an article about marketing for introverts. Give the title, author, and main advice.",
  "List exactly three distinct Medium articles about education. Give title and one short reason for each.",
  "Find an article that argues past pandemics such as the bubonic plague can spur innovation and recovery, and summarize its central argument.",
  "Recommend one Medium article for someone who wants to build better habits. Explain why using evidence from the article.",
  "What is the capital of France?",
];

const styles: Record<string, CSSProperties> = {
  page: {
    minHeight: "100vh",
    padding: "48px 20px",
    background:
      "radial-gradient(circle at top, #263248 0, #111827 45%, #020617 100%)",
    color: "#f9fafb",
    fontFamily:
      'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },
  container: {
    maxWidth: 980,
    margin: "0 auto",
  },
  header: {
    marginBottom: 28,
  },
  badge: {
    display: "inline-block",
    padding: "6px 10px",
    borderRadius: 999,
    background: "rgba(59,130,246,0.16)",
    color: "#bfdbfe",
    fontSize: 13,
    marginBottom: 14,
    border: "1px solid rgba(147,197,253,0.25)",
  },
  title: {
    fontSize: "clamp(32px, 6vw, 56px)",
    lineHeight: 1.05,
    margin: "0 0 12px",
    letterSpacing: "-0.04em",
  },
  subtitle: {
    color: "#cbd5e1",
    fontSize: 17,
    lineHeight: 1.65,
    maxWidth: 760,
  },
  card: {
    background: "rgba(15,23,42,0.82)",
    border: "1px solid rgba(148,163,184,0.22)",
    borderRadius: 22,
    padding: 22,
    boxShadow: "0 20px 80px rgba(0,0,0,0.32)",
    backdropFilter: "blur(14px)",
  },
  textarea: {
    width: "100%",
    minHeight: 130,
    resize: "vertical",
    borderRadius: 16,
    border: "1px solid rgba(148,163,184,0.35)",
    background: "rgba(2,6,23,0.78)",
    color: "#f8fafc",
    padding: 16,
    fontSize: 16,
    lineHeight: 1.5,
    outline: "none",
    boxSizing: "border-box",
  },
  buttonRow: {
    display: "flex",
    gap: 12,
    alignItems: "center",
    flexWrap: "wrap",
    marginTop: 14,
  },
  button: {
    border: 0,
    borderRadius: 14,
    padding: "12px 18px",
    background: "#3b82f6",
    color: "white",
    fontWeight: 700,
    cursor: "pointer",
    fontSize: 15,
  },
  secondaryButton: {
    border: "1px solid rgba(148,163,184,0.35)",
    borderRadius: 999,
    padding: "8px 12px",
    background: "rgba(15,23,42,0.65)",
    color: "#cbd5e1",
    cursor: "pointer",
    fontSize: 13,
  },
  sectionTitle: {
    fontSize: 20,
    marginTop: 28,
    marginBottom: 12,
  },
  answer: {
    whiteSpace: "pre-wrap",
    lineHeight: 1.75,
    color: "#e5e7eb",
    background: "rgba(2,6,23,0.55)",
    border: "1px solid rgba(148,163,184,0.16)",
    borderRadius: 18,
    padding: 18,
  },
  contextCard: {
    background: "rgba(2,6,23,0.5)",
    border: "1px solid rgba(148,163,184,0.16)",
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
  },
  contextMeta: {
    color: "#94a3b8",
    fontSize: 13,
    lineHeight: 1.55,
  },
  chunk: {
    color: "#cbd5e1",
    fontSize: 14,
    lineHeight: 1.65,
    marginTop: 10,
  },
  error: {
    color: "#fecaca",
    background: "rgba(127,29,29,0.35)",
    border: "1px solid rgba(248,113,113,0.35)",
    padding: 14,
    borderRadius: 14,
    marginTop: 14,
  },
};

export default function Home() {
  const [question, setQuestion] = useState(exampleQuestions[0]);
  const [data, setData] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(false);

  async function ask(customQuestion?: string) {
    const finalQuestion = (customQuestion ?? question).trim();

    if (!finalQuestion) return;

    setQuestion(finalQuestion);
    setLoading(true);
    setData(null);

    try {
      const response = await fetch("/api/prompt", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ question: finalQuestion }),
      });

      const json = (await response.json()) as ApiResponse;

      if (!response.ok) {
        setData({
          response: "",
          context: [],
          error: json.error ?? "Request failed",
        });
        return;
      }

      setData(json);
    } catch (error) {
      setData({
        response: "",
        context: [],
        error: error instanceof Error ? error.message : "Unexpected error",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        <header style={styles.header}>
          <div style={styles.badge}>Medium RAG Assistant</div>
          <h1 style={styles.title}>Ask questions over Medium articles</h1>
          <p style={styles.subtitle}>
            This assistant retrieves relevant passages from a Medium articles
            dataset using Pinecone, augments the prompt with the retrieved
            context, and answers only from that context.
          </p>
        </header>

        <section style={styles.card}>
          <textarea
            style={styles.textarea}
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Ask a question about the Medium articles dataset..."
          />

          <div style={styles.buttonRow}>
            <button
              style={{
                ...styles.button,
                opacity: loading ? 0.65 : 1,
                cursor: loading ? "not-allowed" : "pointer",
              }}
              onClick={() => ask()}
              disabled={loading}
            >
              {loading ? "Thinking..." : "Ask assistant"}
            </button>
          </div>

          <h2 style={styles.sectionTitle}>Example questions</h2>
          <div style={styles.buttonRow}>
            {exampleQuestions.map((example) => (
              <button
                key={example}
                style={styles.secondaryButton}
                onClick={() => ask(example)}
                disabled={loading}
              >
                {example.length > 62 ? `${example.slice(0, 62)}...` : example}
              </button>
            ))}
          </div>

          {data?.error && <div style={styles.error}>{data.error}</div>}

          {data?.response && (
            <>
              <h2 style={styles.sectionTitle}>Answer</h2>
              <div style={styles.answer}>{data.response}</div>
            </>
          )}

          {data?.context && data.context.length > 0 && (
            <>
              <h2 style={styles.sectionTitle}>Retrieved context</h2>
              {data.context.map((item, index) => (
                <article
                  key={`${item.article_id}-${index}`}
                  style={styles.contextCard}
                >
                  <h3 style={{ margin: "0 0 8px", fontSize: 17 }}>
                    {index + 1}. {item.title}
                  </h3>

                  <div style={styles.contextMeta}>
                    Article ID: {item.article_id}
                    <br />
                    Authors: {item.authors || "Unknown"}
                    <br />
                    Score: {Number(item.score).toFixed(4)}
                    {item.timestamp ? (
                      <>
                        <br />
                        Timestamp: {item.timestamp}
                      </>
                    ) : null}
                    {item.tags ? (
                      <>
                        <br />
                        Tags: {item.tags}
                      </>
                    ) : null}
                    {item.url ? (
                      <>
                        <br />
                        URL:{" "}
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noreferrer"
                          style={{ color: "#93c5fd" }}
                        >
                          {item.url}
                        </a>
                      </>
                    ) : null}
                  </div>

                  <p style={styles.chunk}>{item.chunk}</p>
                </article>
              ))}
            </>
          )}
        </section>
      </div>
    </main>
  );
}
