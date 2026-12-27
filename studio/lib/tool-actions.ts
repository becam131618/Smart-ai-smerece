"use server";

import { transaction } from "./db";
import { checkOllama, messages } from "./ollama-check";

export async function probeLocalAI() {
  const allowed = await transaction(async (_, user) => user?.role === "manager");
  return messages[allowed ? await checkOllama() : "denied"];
}
