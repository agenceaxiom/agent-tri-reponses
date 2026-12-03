// La boucle d'un agent, écrite à la main, pour comprendre le mécanisme.
// (Le vrai agent, dans agent.ts, laisse le Tool Runner faire cette boucle.)
import Anthropic from "@anthropic-ai/sdk";
const client = new Anthropic(); // lit ANTHROPIC_API_KEY dans .env
const outils: Anthropic.Tool[] = [{
  name: "classer_reponse", description: "Range une réponse de prospect dans une catégorie.",
  input_schema: { type: "object", required: ["categorie"],
    properties: { categorie: { type: "string", enum: ["interesse", "stop", "question", "hors_sujet"] } } },
}];
const messages: Anthropic.MessageParam[] = [{ role: "user", content: "Classe cette réponse : « Désinscription »" }];
while (true) {
  const r = await client.messages.create({ model: "claude-opus-5-5", max_tokens: 4000, tools: outils, messages });
  messages.push({ role: "assistant", content: r.content });          // 1. on garde ce que Claude a dit
  if (r.stop_reason !== "tool_use") break;                           // 2. plus d'outil demandé : fini
  const resultats: Anthropic.ToolResultBlockParam[] = [];
  for (const b of r.content) if (b.type === "tool_use") {            // 3. Claude demande un outil…
    console.log("Claude appelle", b.name, b.input);                  //    … c'est NOTRE code qui l'exécute
    resultats.push({ type: "tool_result", tool_use_id: b.id, content: "Classement enregistré." });
  }
  messages.push({ role: "user", content: resultats });               // 4. on lui renvoie le résultat, et on recommence
}
