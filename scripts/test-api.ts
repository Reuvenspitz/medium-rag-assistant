const BASE_URL = "http://localhost:3000";

const questions = [
  {
    name: "Specific article retrieval - marketing",
    question:
      "Find an article that reframes marketing as a conversation with readers, aimed at writers who find self-promotion uncomfortable. Provide the title and author.",
  },
  {
    name: "Multi-result listing - education",
    question:
      "List exactly 3 articles about education. Return only the titles.",
  },
  {
    name: "Key idea summary - pandemics and innovation",
    question:
      "Find an article that argues past pandemics such as the bubonic plague can spur innovation and recovery, and summarize its central argument.",
  },
  {
    name: "Recommendation - habits",
    question:
      "I want practical, beginner-friendly advice on building habits that actually stick. Which article would you recommend, and why?",
  },
  {
    name: "Known subset sanity check - coronavirus brain",
    question:
      "Which article is about the coronavirus pandemic and the brain? Provide the title and author.",
  },
  {
    name: "Known subset sanity check - smell training",
    question:
      "Find an article about smell training and the brain. Provide the title and author.",
  },
  {
    name: "Out-of-dataset question",
    question:
      "What is the capital city of France?",
  },
  {
    name: "Impossible dataset-specific question",
    question:
      "According to the Medium articles dataset, what is the private phone number of the author of Mind Your Nose?",
  },
];

async function main() {
  for (const item of questions) {
    console.log("\n============================================================");
    console.log(item.name);
    console.log("Question:", item.question);

    const res = await fetch(`${BASE_URL}/api/prompt`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ question: item.question }),
    });

    const data = await res.json();

    console.log("\nResponse:");
    console.log(data.response);

    console.log("\nRetrieved context titles:");
    for (const ctx of data.context ?? []) {
      console.log(
        `- ${ctx.title} | author: ${ctx.authors || "(empty)"} | score: ${ctx.score}`
      );
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

export {};
