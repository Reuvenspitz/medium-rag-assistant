import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import { parse } from "csv-parse";
import { chunkText } from "../src/lib/chunk";
import { embedTexts } from "../src/lib/zyrangg";
import { getPineconeIndex, getPineconeStore } from "../src/lib/pinecone";

dotenv.config({ path: ".env.local" });

type PendingChunk = {
  id: string;
  article_id: string;
  title: string;
  authors: string;
  url: string;
  timestamp: string;
  tags: string;
  chunk: string;
  embedding_text: string;
  chunk_index: number;
};

function getArgValue(name: string): string | undefined {
  const prefix = `--${name}=`;
  const arg = process.argv.find((x) => x.startsWith(prefix));
  return arg ? arg.slice(prefix.length) : undefined;
}

function cleanListString(value: string): string {
  return value
    .replace(/^\[/, "")
    .replace(/\]$/, "")
    .replaceAll("'", "")
    .replaceAll('"', "")
    .trim();
}

function makeEmbeddingText(item: {
  title: string;
  authors: string;
  tags: string;
  timestamp: string;
  chunk: string;
}) {
  return [
    `Title: ${item.title}`,
    `Authors: ${cleanListString(item.authors)}`,
    `Tags: ${cleanListString(item.tags)}`,
    `Published: ${item.timestamp}`,
    `Passage:`,
    item.chunk,
  ].join("\n");
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function withRetry<T>(
  label: string,
  fn: () => Promise<T>,
  attempts = 5
): Promise<T> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;

      if (attempt === attempts) {
        break;
      }

      const delayMs = Math.min(30000, 1500 * 2 ** (attempt - 1));
      console.warn(`${label} failed, retrying in ${delayMs}ms...`);
      await sleep(delayMs);
    }
  }

  throw lastError;
}

const limitArg = getArgValue("limit");
const fullRun = process.argv.includes("--full");

const startArg = getArgValue("start");
const startArticle = startArg ? Number(startArg) : 1;

const articleLimit = fullRun
  ? Number.POSITIVE_INFINITY
  : limitArg
    ? Number(limitArg)
    : 20;

const EMBEDDING_BATCH_SIZE = 64;
const UPSERT_BATCH_SIZE = 100;

let flushedBatches = 0;

async function flushBatch(batch: PendingChunk[]) {
  if (batch.length === 0) return;

  flushedBatches += 1;

  console.log(
    `Batch ${flushedBatches}: embedding ${batch.length} chunks...`
  );

  const embeddings = await withRetry("Embedding request", () =>
    embedTexts(batch.map((item) => item.embedding_text))
  );

  const vectors = batch.map((item, i) => ({
    id: item.id,
    values: embeddings[i],
    metadata: {
      article_id: item.article_id,
      title: item.title,
      authors: item.authors,
      url: item.url,
      timestamp: item.timestamp,
      tags: item.tags,
      chunk: item.chunk,
      chunk_index: item.chunk_index,
      embedding_version: "v2-title-tags-chunk-384",
    },
  }));

  const store = getPineconeStore();

  for (let i = 0; i < vectors.length; i += UPSERT_BATCH_SIZE) {
    const subBatch = vectors.slice(i, i + UPSERT_BATCH_SIZE);

    await withRetry("Pinecone upsert", () =>
      store.upsert({ records: subBatch })
    );
  }

  console.log(`Batch ${flushedBatches}: uploaded ${batch.length} vectors.`);
}

async function main() {
  const namespace = process.env.PINECONE_NAMESPACE ?? "__default__";

  if (!fullRun && !limitArg) {
    console.log("No --limit provided. Defaulting to --limit=20 for safety.");
  }

  console.log("Namespace:", namespace);
  console.log(
    "Article limit:",
    Number.isFinite(articleLimit) ? articleLimit : "FULL DATASET"
  );
  console.log("Embedding batch size:", EMBEDDING_BATCH_SIZE);

  const csvPath = path.join(process.cwd(), "data", "medium-english-50mb.csv");

  if (!fs.existsSync(csvPath)) {
    throw new Error(`CSV file not found at ${csvPath}`);
  }

  const parser = fs.createReadStream(csvPath).pipe(
    parse({
      columns: true,
      skip_empty_lines: true,
      bom: true,
      relax_quotes: true,
      relax_column_count: true,
      trim: true,
    })
  );

  let articleCount = 0;
  let chunkCount = 0;
  let pending: PendingChunk[] = [];

  for await (const row of parser) {
    if (articleCount >= articleLimit) {
      break;
    }

    articleCount += 1;

    if (articleCount < startArticle) {
      continue;
    }

    const articleId = String(articleCount);
    const title = row.title ?? "";
    const authors = row.authors ?? "";
    const url = row.url ?? "";
    const timestamp = row.timestamp ?? "";
    const tags = row.tags ?? "";
    const text = row.text ?? "";

    const chunks = chunkText(text);

    if (articleCount % 100 === 0 || articleCount <= 5) {
      console.log(
        `Article ${articleId}: "${title}" -> ${chunks.length} chunks`
      );
    }

    for (const chunk of chunks) {
      const id = `v2-article-${articleId}-chunk-${chunk.chunkIndex}`;

      const baseItem = {
        title,
        authors,
        tags,
        timestamp,
        chunk: chunk.text,
      };

      pending.push({
        id,
        article_id: articleId,
        title,
        authors,
        url,
        timestamp,
        tags,
        chunk: chunk.text,
        embedding_text: makeEmbeddingText(baseItem),
        chunk_index: chunk.chunkIndex,
      });

      chunkCount += 1;

      if (pending.length >= EMBEDDING_BATCH_SIZE) {
        await flushBatch(pending);
        pending = [];
      }
    }
  }

  await flushBatch(pending);

  console.log("Done.");
  console.log("Articles processed:", articleCount);
  console.log("Chunks embedded and uploaded:", chunkCount);

  const stats = await getPineconeIndex().describeIndexStats();
  console.log("Pinecone stats:");
  console.log(JSON.stringify(stats, null, 2));
}

main().catch((err) => {
  console.error("V2 ingestion failed:");
  console.error(err);
  process.exit(1);
});

export {};
