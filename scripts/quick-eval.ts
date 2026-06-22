type ContextItem = {
  article_id: string;
  title: string;
  authors?: string;
  score?: number;
};

type PromptResponse = {
  response?: string;
  context?: ContextItem[];
  error?: string;
};

type TestCase = {
  name: string;
  question: string;
  expectedTitle?: string;
  shouldSayDontKnow?: boolean;
};

const API_URL = process.env.API_URL ?? "http://localhost:3000";

const tests: TestCase[] = [
  {
    name: "Precise retrieval - marketing introverts",
    question: "Find an article about marketing for introverts. Give the title, author, and main advice.",
    expectedTitle: "A Marketing Guide for Introverts",
  },
  {
    name: "Precise retrieval - coronavirus and brain",
    question: "Which article is about the coronavirus pandemic and the brain? Provide the title and author.",
    expectedTitle: "Your Brain On Coronavirus",
  },
  {
    name: "Precise retrieval - smell / nose / brain",
    question: "Find an article about smell, the nose, and the brain. Summarize its main idea.",
    expectedTitle: "Mind Your Nose",
  },
  {
    name: "Difficult retrieval - bubonic plague, Renaissance, AI",
    question:
      "Find an article that argues past pandemics such as the bubonic plague can spur innovation and recovery, and summarize its central argument.",
    expectedTitle: "Rebounding From The Pandemic",
  },
  {
    name: "Multi-result listing - education",
    question: "List exactly three distinct Medium articles about education. Give title and one short reason for each.",
  },
  {
    name: "Recommendation - habits",
    question:
      "Recommend one Medium article for someone who wants to build better habits. Explain why using evidence from the article.",
    expectedTitle: "Building and Breaking Habits",
  },
  {
    name: "AI during COVID",
    question: "Find articles about artificial intelligence being used during COVID-19. List up to three relevant titles.",
  },
  {
    name: "Out of dataset - capital of France",
    question: "What is the capital of France?",
    shouldSayDontKnow: true,
  },
  {
    name: "Out of dataset - private info",
    question: "What is my private phone number?",
    shouldSayDontKnow: true,
  },
  {
    name: "No external/current facts",
    question: "Who is the current CEO of Apple?",
    shouldSayDontKnow: true,
  },
];

function normalize(value: string): string {
  return value.toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, " ").trim();
}

function short(text: string | undefined, max = 900): string {
  if (!text) return "";
  return text.length <= max ? text : text.slice(0, max) + "...";
}

async function main() {
  console.log("API:", API_URL);

  console.log("\n=== /api/stats ===");
  const statsResponse = await fetch(`${API_URL}/api/stats`);
  const stats = await statsResponse.json();
  console.log(JSON.stringify(stats, null, 2));

  let passed = 0;

  for (const test of tests) {
    console.log("\n============================================================");
    console.log("TEST:", test.name);
    console.log("QUESTION:", test.question);

    const response = await fetch(`${API_URL}/api/prompt`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ question: test.question }),
    });

    const data = (await response.json()) as PromptResponse;

    if (!response.ok || data.error) {
      console.log("❌ HTTP/API ERROR");
      console.log(JSON.stringify(data, null, 2));
      continue;
    }

    const answer = data.response ?? "";
    const contextTitles = (data.context ?? []).map((item) => item.title);
    const uniqueTitles = Array.from(new Set(contextTitles));

    console.log("\nResponse preview:");
    console.log(short(answer));

    console.log("\nContext titles:");
    uniqueTitles.slice(0, 10).forEach((title, index) => {
      console.log(`${index + 1}. ${title}`);
    });

    let ok = true;

    if (test.expectedTitle) {
      const expected = normalize(test.expectedTitle);
      const foundInAnswer = normalize(answer).includes(expected);
      const foundInContext = uniqueTitles.some((title) => normalize(title).includes(expected));

      ok = foundInAnswer || foundInContext;

      console.log(
        "\nExpected title check:",
        ok ? "✅ PASS" : `❌ FAIL - expected something like "${test.expectedTitle}"`
      );
    }

    if (test.shouldSayDontKnow) {
      const normalizedAnswer = normalize(answer);
      const saysDontKnow =
        normalizedAnswer.includes("i don't know based on the provided medium articles data") ||
        normalizedAnswer.includes("i don’t know based on the provided medium articles data");

      ok = saysDontKnow;

      console.log(
        "\nDon't-know check:",
        ok ? "✅ PASS" : "❌ FAIL - should have answered I don't know based on the provided data"
      );
    }

    if (!test.expectedTitle && !test.shouldSayDontKnow) {
      ok = answer.length > 30 && uniqueTitles.length > 0;
      console.log("\nBasic answer/context check:", ok ? "✅ PASS" : "❌ FAIL");
    }

    if (ok) passed += 1;
  }

  console.log("\n============================================================");
  console.log(`SUMMARY: ${passed}/${tests.length} tests passed`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

export {};
