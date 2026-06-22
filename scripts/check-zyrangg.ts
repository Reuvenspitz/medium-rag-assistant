import dotenv from "dotenv";
import { embedTexts, chatWithContext } from "../src/lib/zyrangg";

dotenv.config({ path: ".env.local" });

async function main() {
  console.log("Testing embedding...");

  const embeddings = await embedTexts([
    "This is a small test sentence for the Medium RAG assignment.",
  ]);

  console.log("Embedding count:", embeddings.length);
  console.log("Embedding dimension:", embeddings[0]?.length);

  console.log("Testing chat...");

  const answer = await chatWithContext(
    "You are a helpful assistant. Answer briefly.",
    "Say hello in one short sentence."
  );

  console.log("Chat answer:", answer);
}

main().catch((err) => {
  console.error("ZYRANGG check failed:");
  console.error(err);
  process.exit(1);
});

export {};
