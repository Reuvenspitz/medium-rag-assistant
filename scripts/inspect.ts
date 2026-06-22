import fs from "fs";
import path from "path";
import { parse } from "csv-parse";

const csvPath = path.join(process.cwd(), "data", "medium-english-50mb.csv");

if (!fs.existsSync(csvPath)) {
  console.error("CSV file not found at:", csvPath);
  process.exit(1);
}

let count = 0;
const samples: any[] = [];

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
    count++;

    if (samples.length < 3) {
      samples.push({
        title: row.title,
        authors: row.authors,
        url: row.url,
        timestamp: row.timestamp,
        tags: row.tags,
        text_length: row.text ? row.text.length : 0,
        text_preview: row.text ? row.text.slice(0, 300) : "",
      });
    }
  })
  .on("end", () => {
    console.log("Total articles:", count);
    console.log("First 3 samples:");
    console.dir(samples, { depth: null });
  })
  .on("error", (err) => {
    console.error("Error while reading CSV:", err);
    process.exit(1);
  });

export {};
