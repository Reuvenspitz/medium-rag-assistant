import fs from "fs";
import path from "path";
import { parse } from "csv-parse";
import { chunkText } from "../src/lib/chunk";

const csvPath = path.join(process.cwd(), "data", "medium-english-50mb.csv");

let articleCount = 0;
let totalChunks = 0;

fs.createReadStream(csvPath)
  .pipe(
    parse({
      columns: true,
      skip_empty_lines: true,
      bom: true,
      relax_quotes: true,
      relax_column_count: true,
      trim: true,
    })
  )
  .on("data", (row) => {
    articleCount++;

    const chunks = chunkText(row.text ?? "");
    totalChunks += chunks.length;

    if (articleCount <= 3) {
      console.log("\n==============================");
      console.log("Article:", articleCount);
      console.log("Title:", row.title);
      console.log("Author:", row.authors);
      console.log("Text length:", row.text?.length ?? 0);
      console.log("Number of chunks:", chunks.length);

      if (chunks.length > 0) {
        console.log("First chunk preview:");
        console.log(chunks[0].text.slice(0, 500));
      }
    }
  })
  .on("end", () => {
    console.log("\n==============================");
    console.log("Total articles:", articleCount);
    console.log("Total chunks:", totalChunks);
    console.log("Average chunks per article:", totalChunks / articleCount);
  })
  .on("error", (err) => {
    console.error("Error:", err);
    process.exit(1);
  });

export {};
