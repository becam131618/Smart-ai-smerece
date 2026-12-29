"use server";
import { checkMarkets } from "./market-check";

import { transaction } from "./db";
import { checkOllama, messages } from "./ollama-check";

export async function probeLocalAI() {
  const allowed = await transaction(async (_, user) => user?.permissions.includes("tools.use"));
  return messages[allowed ? await checkOllama() : "denied"];
}

export async function probeMarkets() {
  const allowed = await transaction(async (_, user) => user?.permissions.includes("tools.use"));
  if (!allowed) return null;
  return { rows: await checkMarkets(), at: new Date().toISOString() };
}
