import dotenv from "dotenv";
import { getPineconeIndex } from "../src/lib/pinecone";

dotenv.config({ path: ".env.local" });

async function main() {
  const index = getPineconeIndex();
  const stats = await index.describeIndexStats();

  console.log("Pinecone connection works.");
  console.log(JSON.stringify(stats, null, 2));
}

main().catch((err) => {
  console.error("Pinecone check failed:");
  console.error(err);
  process.exit(1);
});

export {};
