import dotenv from "dotenv";
import { embedTexts } from "../src/lib/zyrangg";
import { getPineconeIndex } from "../src/lib/pinecone";
import { RAG_CONFIG } from "../src/lib/config";

dotenv.config({ path: ".env.local" });

async function main() {
  const question =
    process.argv.slice(2).join(" ") ||
    "Which article is about the coronavirus pandemic and the brain?";

  console.log("Question:", question);

  const [queryEmbedding] = await embedTexts([question]);

  const index = getPineconeIndex();

  const result = await index.query({
    vector: queryEmbedding,
    topK: RAG_CONFIG.top_k,
    includeMetadata: true,
  });

  console.log(`\nTop ${result.matches?.length ?? 0} matches:\n`);

  for (const match of result.matches ?? []) {
    const metadata = match.metadata as any;

    console.log("==============================");
    console.log("Score:", match.score);
    console.log("Article ID:", metadata.article_id);
    console.log("Title:", metadata.title);
    console.log("Authors:", metadata.authors);
    console.log("Chunk index:", metadata.chunk_index);
    console.log("Chunk preview:");
    console.log(String(metadata.chunk ?? "").slice(0, 600));
    console.log();
  }
}

main().catch((err) => {
  console.error("Retrieval test failed:");
  console.error(err);
  process.exit(1);
});

export {};
