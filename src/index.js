import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import {
  initClient,
  getBalance,
  transferHbar,
  transferTokenFungible,
} from "./hedera.js";
import { parseIntent } from "./intent.js";

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

// Initialize Hedera client at startup (sẽ log warning nếu thiếu ENV)
try {
  initClient();
  console.log("Hedera client initialized");
} catch (e) {
  console.warn("Hedera client not initialized yet:", e.message);
}

// Health
app.get("/api/health", (_, res) =>
  res.json({ ok: true, network: process.env.HEDERA_NETWORK || "testnet" })
);

// Balance
app.get("/api/balance", async (req, res) => {
  try {
    const accountId = req.query.accountId || process.env.HEDERA_OPERATOR_ID;
    if (!accountId)
      throw new Error("No accountId provided and HEDERA_OPERATOR_ID missing");
    const balance = await getBalance(accountId);
    res.json({ accountId, balance });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// Transfer HBAR
app.post("/api/transfer/hbar", async (req, res) => {
  try {
    const { toAccountId, amount } = req.body;
    if (!toAccountId || !amount)
      throw new Error("toAccountId and amount are required");
    const result = await transferHbar(toAccountId, amount);
    res.json(result);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// Transfer Token
app.post("/api/transfer/token", async (req, res) => {
  try {
    const { tokenId, toAccountId, amount } = req.body;
    if (!tokenId || !toAccountId || !amount)
      throw new Error("tokenId, toAccountId, amount are required");
    const result = await transferTokenFungible(tokenId, toAccountId, amount);
    res.json(result);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// Natural-language intent parsing
app.post("/api/parse", async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) throw new Error("message is required");
    const parsed = await parseIntent(message);
    res.json(parsed);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () =>
  console.log(`Backend running on http://localhost:${PORT}`)
);
