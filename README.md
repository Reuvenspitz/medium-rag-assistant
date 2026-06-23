# Medium RAG Assistant

A deployed Retrieval-Augmented Generation assistant over a Medium articles dataset.

The application retrieves relevant article chunks from Pinecone, builds an augmented prompt using the retrieved context, and answers questions strictly based on the provided Medium dataset context.

## Live API

### POST `/api/prompt`

Request:

```json
{
  "question": "Your natural language question here"
}
```

Response:

```json
{
  "response": "Final natural language answer from the model.",
  "context": [
    {
      "article_id": "1234",
      "title": "Sample article title",
      "chunk": "article chunk retrieved",
      "score": 0.1234
    }
  ],
  "Augmented_prompt": {
    "System": "the system prompt used to query the chat model",
    "User": "the user prompt used to query the chat model"
  }
}
```

### GET `/api/stats`

Returns the RAG configuration:

```json
{
  "chunk_size": 384,
  "overlap_ratio": 0.25,
  "top_k": 16
}
```

## RAG Pipeline

1. The user submits a natural language question.
2. The question is embedded using the embedding model.
3. Relevant Medium article chunks are retrieved from Pinecone.
4. The retrieved chunks and metadata are inserted into an augmented prompt.
5. The chat model answers using only the retrieved Medium context.
6. The API returns the answer, retrieved context, and augmented prompt.

## Dataset

The dataset contains approximately 7,600 English Medium articles with metadata such as:

- title
- text
- url
- authors
- timestamp
- tags

The CSV file is not committed to the repository.

## Vector Database

The project uses Pinecone as the vector database.

Current namespace:

```txt
medium-v2-025
```

The indexed vectors use article metadata plus article passages to improve retrieval quality.

## Hyperparameters

| Parameter | Value |
|---|---:|
| chunk_size | 384 |
| overlap_ratio | 0.25 |
| top_k | 16 |

Internally, the system may retrieve a larger candidate pool and rerank or aggregate results before returning the final top context chunks.

## Models

The project uses the llmod.ai API endpoint with the accessible course-provided model aliases:

- `NBUECSE-text-embedding-3-small`
- `NBUECSE-gpt-5-mini`

## Environment Variables

Create `.env.local` locally or configure these in Vercel:

```env
PINECONE_API_KEY=your_pinecone_key
PINECONE_INDEX_NAME=medium-rag-assistant
PINECONE_NAMESPACE=medium-v2-025
ZYRANGG_API_KEY=your_llmod_key
ZYRANGG_BASE_URL=https://api.llmod.ai
```

## Local Development

Install dependencies:

```bash
npm install
```

Run the development server:

```bash
npm run dev
```

Build for production:

```bash
npm run build
```

## API Examples

Example prompt request:

```bash
curl -X POST http://localhost:3000/api/prompt \
  -H "Content-Type: application/json" \
  -d '{"question":"Find an article about marketing for introverts. Give the title, author, and main advice."}'
```

Example stats request:

```bash
curl http://localhost:3000/api/stats
```

## Notes

The assistant is instructed not to use external knowledge. If the answer cannot be determined from the retrieved Medium articles context, it should answer:

```txt
I don’t know based on the provided Medium articles data.
```

## Chunking and Retrieval Experiments

I experimented with several chunking configurations before selecting the final setup.

### Compared configurations

| Version | chunk_size | overlap_ratio | Notes |
|---|---:|---:|---|
| Initial version | 512 | 0.20 | Produced fewer chunks and worked well for broad semantic queries, but sometimes missed specific rare phrases inside longer passages. |
| Final version | 384 | 0.25 | Produced more focused chunks with slightly higher overlap. This improved retrieval for precise factual questions and rare phrase queries. |

### Final choice

The final system uses:

| Parameter | Value |
|---|---:|
| chunk_size | 384 |
| overlap_ratio | 0.25 |
| top_k | 16 |

I selected this configuration because it gave better retrieval for the required question types:

- precise fact retrieval,
- listing multiple relevant articles,
- summarizing a central idea from a retrieved article,
- recommending an article with evidence from the retrieved context.

The smaller chunk size made individual retrieved passages more focused, while the 25% overlap reduced the risk of splitting important context across chunk boundaries.

### Additional retrieval improvements

The indexed text includes article metadata together with each passage, including title, authors, tags, timestamp, and chunk text. This helped retrieval when the user question refers to article-level concepts such as topic, author, or tags.

The API also performs multi-query retrieval and reranking/aggregation over a larger internal candidate pool before returning the final top context chunks. This improved robustness for difficult queries, such as questions that combine a rare phrase with a broader semantic concept.
