import { RAG_CONFIG } from "./config";

export type TextChunk = {
  chunkIndex: number;
  text: string;
};

function normalizeText(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]+/g, " ")
    .trim();
}

/**
 * We use words as an approximate token unit.
 * chunk_size=512 means roughly 512 words/tokens per chunk.
 */
export function chunkText(text: string): TextChunk[] {
  const cleanText = normalizeText(text);

  if (!cleanText) {
    return [];
  }

  const words = cleanText.split(/\s+/);

  const chunkSize = RAG_CONFIG.chunk_size;
  const overlapWords = Math.floor(chunkSize * RAG_CONFIG.overlap_ratio);
  const stepSize = chunkSize - overlapWords;

  const chunks: TextChunk[] = [];

  for (let start = 0; start < words.length; start += stepSize) {
    const end = Math.min(start + chunkSize, words.length);
    const chunkWords = words.slice(start, end);

    chunks.push({
      chunkIndex: chunks.length,
      text: chunkWords.join(" "),
    });

    if (end === words.length) {
      break;
    }
  }

  return chunks;
}
