import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import { parse } from "csv-parse";
import { chunkText } from "../src/lib/chunk";
import { embedTexts } from "../src/lib/zyrangg";
import { getPineconeIndex } from "../src/lib/pinecone";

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
  chunk_index: number;
};

function getArgValue(name: string): string | undefined {
  const prefix = `--${name}=`;
  const arg = process.argv.find((x) => x.startsWith(prefix));
  return arg ? arg.slice(prefix.length) : undefined;
}

const limitArg = getArgValue("limit");
const fullRun = process.argv.includes("--full");

const articleLimit = fullRun
  ? Number.POSITIVE_INFINITY
  : limitArg
    ? Number(limitArg)
    : 5;

const EMBEDDING_BATCH_SIZE = 32;
const UPSERT_BATCH_SIZE = 100;

async function flushBatch(batch: PendingChunk[]) {
  if (batch.length === 0) return;

  console.log(`Embedding batch of ${batch.length} chunks...`);

  const embeddings = await embedTexts(batch.map((item) => item.chunk));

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
    },
  }));

  const index = getPineconeIndex();

  for (let i = 0; i < vectors.length; i += UPSERT_BATCH_SIZE) {
    const subBatch = vectors.slice(i, i + UPSERT_BATCH_SIZE);
    await index.upsert({ records: subBatch });
    console.log(`Upserted ${subBatch.length} vectors to Pinecone.`);
  }
}

async function main() {
  if (!fullRun && !limitArg) {
    console.log("No --limit provided. Defaulting to --limit=5 for safety.");
  }

  console.log("Article limit:", Number.isFinite(articleLimit) ? articleLimit : "FULL DATASET");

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

    const articleId = String(articleCount);
    const title = row.title ?? "";
    const authors = row.authors ?? "";
    const url = row.url ?? "";
    const timestamp = row.timestamp ?? "";
    const tags = row.tags ?? "";
    const text = row.text ?? "";

    const chunks = chunkText(text);

    console.log(`Article ${articleId}: "${title}" -> ${chunks.length} chunks`);

    for (const chunk of chunks) {
      const id = `article-${articleId}-chunk-${chunk.chunkIndex}`;

      pending.push({
        id,
        article_id: articleId,
        title,
        authors,
        url,
        timestamp,
        tags,
        chunk: chunk.text,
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
  console.error("Ingestion failed:");
  console.error(err);
  process.exit(1);
});

export {};
