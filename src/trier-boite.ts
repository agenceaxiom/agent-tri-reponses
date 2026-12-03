// Trie les vraies réponses reçues sur contact@agence-axiom.com depuis le 1/12/2026.
// LECTURE SEULE : rien n'est envoyé, rien n'est modifié dans la boîte, rien n'est enregistré sur le disque.
import { trier } from "./agent.ts";
import { lireBoite, type Reponse } from "./boite.ts";

let lues: Reponse[] = [];
const choix = await trier(async () => (lues = await lireBoite()));

if (lues.length === 0) console.log("Aucune réponse dans la boîte depuis le 1/12/2026.");
for (const r of lues) {
  const extrait = r.texte.replace(/\s+/g, " ").slice(0, 80);
  console.log(`${(choix.get(r.id) ?? "(non classé)").padEnd(11)} ${r.entreprise} : ${extrait}`);
}
const stops = lues.filter((r) => choix.get(r.id) === "stop").length;
if (stops > 0) console.log(`\n${stops} demande(s) d'arrêt : à retirer du suivi et des relances (à faire par toi ou le pôle Commercial).`);
