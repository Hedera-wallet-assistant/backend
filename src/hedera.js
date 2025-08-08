import {
  Client,
  AccountId,
  PrivateKey,
  Hbar,
  AccountBalanceQuery,
  TransferTransaction,
  TokenId,
  TokenAssociateTransaction
} from "@hashgraph/sdk";

let client;

/**
 * Initialize Hedera client based on environment variables.
 */
export function initClient() {
  const network = process.env.HEDERA_NETWORK || "testnet";
  const operatorId = process.env.HEDERA_OPERATOR_ID;
  const operatorKey = process.env.HEDERA_OPERATOR_KEY;

  if (!operatorId || !operatorKey) {
    throw new Error("Missing HEDERA_OPERATOR_ID or HEDERA_OPERATOR_KEY in env");
  }

  client = network === "mainnet" ? Client.forMainnet() : Client.forTestnet();
  client.setOperator(AccountId.fromString(operatorId), PrivateKey.fromString(operatorKey));
  return client;
}

export function getClient() {
  if (!client) return initClient();
  return client;
}

export async function getBalance(accountIdStr) {
  const client = getClient();
  const accountId = AccountId.fromString(accountIdStr);
  const balance = await new AccountBalanceQuery().setAccountId(accountId).execute(client);
  // Convert to JSON-friendly types
  return {
    hbars: balance.hbars.toString(),
    tokens:
      Object.fromEntries(
        Object.entries(balance.tokens?._map || {}).map(([k, v]) => [k, v.toString()])
      )
  };
}

export async function transferHbar(toAccountIdStr, amountHbar) {
  const client = getClient();

  const tx = await new TransferTransaction()
    .addHbarTransfer(process.env.HEDERA_OPERATOR_ID, new Hbar(-Math.abs(Number(amountHbar))))
    .addHbarTransfer(toAccountIdStr, new Hbar(Math.abs(Number(amountHbar))))
    .freezeWith(client)
    .execute(client);

  const receipt = await tx.getReceipt(client);
  return { status: receipt.status.toString(), txId: tx.transactionId.toString() };
}

export async function transferTokenFungible(tokenIdStr, toAccountIdStr, amount) {
  const client = getClient();
  const tokenId = TokenId.fromString(tokenIdStr);

  // If operator isn't associated with the token, you may need:
  // await new TokenAssociateTransaction()
  //   .setAccountId(process.env.HEDERA_OPERATOR_ID)
  //   .setTokenIds([tokenId])
  //   .execute(client);

  const tx = await new TransferTransaction()
    .addTokenTransfer(tokenId, process.env.HEDERA_OPERATOR_ID, -Math.abs(Number(amount)))
    .addTokenTransfer(tokenId, toAccountIdStr, Math.abs(Number(amount)))
    .freezeWith(client)
    .execute(client);

  const receipt = await tx.getReceipt(client);
  return { status: receipt.status.toString(), txId: tx.transactionId.toString() };
}
