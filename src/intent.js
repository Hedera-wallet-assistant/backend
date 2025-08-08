import OpenAI from "openai";

const client = process.env.OPENAI_API_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;

const RULES = [
  { intent: "balance", patterns: [/balance/i, /số dư/i, /check.*hbar/i] },
  { intent: "transfer_hbar", patterns: [/send .*hbar/i, /chuyển .*hbar/i] },
  { intent: "transfer_token", patterns: [/send .*token/i, /chuyển .*token/i] },
  { intent: "help", patterns: [/help|assist|trợ giúp/i] }
];

export async function parseIntent(message) {
  // 1) Rule-based (nhanh, không tốn phí)
  for (const rule of RULES) {
    if (rule.patterns.some((p) => p.test(message))) return { intent: rule.intent };
  }

  // 2) Fallback OpenAI (nếu có API key)
  if (client) {
    const prompt = `You are an intent classifier for a Hedera wallet assistant.
Message: "${message}"
Return a concise JSON with one of intents: ["balance","transfer_hbar","transfer_token","help"]
and fields possibly needed: toAccountId, amount, tokenId.
JSON only.`;
    const completion = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.1
    });
    try {
      const text = completion.choices[0].message.content.trim();
      return JSON.parse(text);
    } catch {
      return { intent: "help" };
    }
  }

  return { intent: "help" };
}
