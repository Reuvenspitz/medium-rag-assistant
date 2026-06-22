const EMBEDDING_MODEL = "NBUECSE-text-embedding-3-small";
const CHAT_MODEL = "NBUECSE-gpt-5-mini";

function getZyranggConfig() {
  const apiKey = process.env.ZYRANGG_API_KEY;
  const baseUrl = process.env.ZYRANGG_BASE_URL;

  if (!apiKey) {
    throw new Error("Missing ZYRANGG_API_KEY in environment variables");
  }

  if (!baseUrl) {
    throw new Error("Missing ZYRANGG_BASE_URL in environment variables");
  }

  return {
    apiKey,
    baseUrl: baseUrl.replace(/\/$/, ""),
  };
}

export async function embedTexts(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) {
    return [];
  }

  const { apiKey, baseUrl } = getZyranggConfig();

  const response = await fetch(`${baseUrl}/v1/embeddings`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: EMBEDDING_MODEL,
      input: texts,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `ZYRANGG embeddings request failed: ${response.status} ${errorText}`
    );
  }

  const data = await response.json();

  if (!Array.isArray(data.data)) {
    throw new Error("Unexpected embeddings response format from ZYRANGG");
  }

  return data.data.map((item: any) => item.embedding);
}

export async function chatWithContext(
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  const { apiKey, baseUrl } = getZyranggConfig();

  const response = await fetch(`${baseUrl}/v1/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: CHAT_MODEL,
      messages: [
        {
          role: "system",
          content: systemPrompt,
        },
        {
          role: "user",
          content: userPrompt,
        },
      ],
      temperature: 1,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `ZYRANGG chat request failed: ${response.status} ${errorText}`
    );
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;

  if (typeof content !== "string") {
    throw new Error("Unexpected chat response format from ZYRANGG");
  }

  return content;
}
