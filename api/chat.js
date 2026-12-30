import process from "node:process";

const GROQ_ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: { message: "Method not allowed" } });
  }

  const apiKey = process.env.GROQ_API_KEY || process.env.VITE_GROQ_API_KEY;
  if (!apiKey || apiKey === "your-groq-api-key" || apiKey === "your_groq_api_key_here") {
    return res.status(500).json({
      error: { message: "GROQ_API_KEY is not configured on the server." }
    });
  }

  try {
    const { messages, tools, tool_choice } = req.body || {};
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: { message: "Invalid request: messages array is required." } });
    }

    const upstream = await fetch(GROQ_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "openai/gpt-oss-120b",
        max_tokens: 512,
        messages,
        tools,
        tool_choice: tool_choice || "auto"
      })
    });

    const payload = await upstream.json().catch(() => ({}));
    return res.status(upstream.status).json(payload);
  } catch (err) {
    return res.status(502).json({
      error: { message: err.message || "Failed to reach Groq API." }
    });
  }
}
