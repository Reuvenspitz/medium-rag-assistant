import { Pinecone } from "@pinecone-database/pinecone";

let pineconeClient: Pinecone | null = null;

export function getPineconeClient() {
  if (!process.env.PINECONE_API_KEY) {
    throw new Error("Missing PINECONE_API_KEY in environment variables");
  }

  if (!pineconeClient) {
    pineconeClient = new Pinecone({
      apiKey: process.env.PINECONE_API_KEY,
    });
  }

  return pineconeClient;
}

export function getPineconeIndex() {
  const indexName = process.env.PINECONE_INDEX_NAME;

  if (!indexName) {
    throw new Error("Missing PINECONE_INDEX_NAME in environment variables");
  }

  const pc = getPineconeClient();
  return pc.index(indexName);
}

export function getPineconeStore() {
  const index = getPineconeIndex();
  const namespace = process.env.PINECONE_NAMESPACE;

  if (!namespace) {
    return index;
  }

  return index.namespace(namespace);
}
