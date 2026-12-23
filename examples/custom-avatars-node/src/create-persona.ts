import { anam } from "./anam.ts";

const [avatarId] = process.argv.slice(2);
if (!avatarId) {
  console.error("Usage: pnpm create-persona <avatar-id>");
  process.exit(1);
}

const persona = await anam<{ id: string }>("/v1/personas", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    name: "Sam",
    avatarId,
    avatarModel: "cara-4.1-express",
    voiceId: "6bfbe25a-979d-40f3-a92b-5394170af54b", // Cara
    llmId: "65421f1c-c7de-4bc4-ac27-d171c16ef41f", // Qwen 3.8 27b
    systemPrompt:
      "You are Sam, a friendly guide. Speak in one or two short sentences, with no lists or markdown.",
    initialMessage: "Hi, I'm Sam. What would you like to know?",
  }),
});

console.log(`Persona ID: ${persona.id}`);
