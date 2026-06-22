import fs from "fs";
import path from "path";
import { parse } from "csv-parse";

const terms = process.argv.slice(2).map((x) => x.toLowerCase());

if (terms.length === 0) {
  console.error("Usage: npx tsx scripts/search-csv.ts bubonic plague");
  process.exit(1);
}

async function main() {
  const csvPath = path.join(process.cwd(), "data", "medium-english-50mb.csv");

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

  let count = 0;

  for await (const row of parser) {
    const title = String(row.title ?? "");
    const authors = String(row.authors ?? "");
    const tags = String(row.tags ?? "");
    const text = String(row.text ?? "");

    const haystack = `${title}\n${authors}\n${tags}\n${text}`.toLowerCase();

    const matched = terms.some((term) => haystack.includes(term));

    if (!matched) continue;

    count += 1;

    const indices = terms
      .map((term) => haystack.indexOf(term))
      .filter((index) => index >= 0);

    const firstIndex = indices.length > 0 ? Math.max(0, Math.min(...indices) - 250) : 0;

    const excerpt = text.slice(firstIndex, firstIndex + 900);

    console.log("\n============================================================");
    console.log("Match #", count);
    console.log("Title:", title);
    console.log("Authors:", authors);
    console.log("Tags:", tags);
    console.log("URL:", row.url ?? "");
    console.log("Excerpt:");
    console.log(excerpt.replace(/\s+/g, " ").trim());

    if (count >= 20) break;
  }

  console.log("\nTotal shown:", count);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

export {};
