// Tri automatique du matin (lancé chaque jour par macOS, voir README).
// - Lit seulement les messages reçus depuis hier, en LECTURE SEULE.
// - S'il n'y a rien de nouveau, Claude n'est pas appelé : 0 centime.
// - Écrit un petit rapport dans tri/AAAA-MM-JJ.txt (dossier exclu de git) et affiche une notification sur le Mac.
// - N'envoie rien et ne modifie rien dans la boîte.
import { mkdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { trier } from "./agent.ts";
import { lireBoite } from "./boite.ts";

const aujourdhui = new Date();
const hier = new Date(aujourdhui);
hier.setDate(hier.getDate() - 1);

const lues = await lireBoite(hier);
const choix = lues.length > 0 ? await trier(async () => lues) : new Map<number, string>();

const lignes = lues.map((r) => {
  const extrait = r.texte.replace(/\s+/g, " ").slice(0, 80);
  return `${(choix.get(r.id) ?? "(non classé)").padEnd(11)} ${r.entreprise} : ${extrait}`;
});
const compte = (c: string) => lues.filter((r) => choix.get(r.id) === c).length;
const resume =
  lues.length === 0
    ? "Aucune nouvelle réponse depuis hier."
    : `${lues.length} réponse(s) : ${compte("stop")} stop, ${compte("interesse")} intéressé(s), ${compte("question")} question(s), ${compte("hors_sujet")} hors sujet.`;

const date = aujourdhui.toISOString().slice(0, 10);
mkdirSync("tri", { recursive: true });
const rapport = [`Tri du ${date} (réponses reçues depuis le ${hier.toLocaleDateString("fr-FR")})`, resume, "", ...lignes];
if (compte("stop") > 0) rapport.push("", "⚠️ Demande(s) d'arrêt : à retirer du suivi et des relances AVANT la séance d'envoi.");
writeFileSync(`tri/${date}.txt`, rapport.join("\n") + "\n");
console.log(rapport.join("\n"));

// Notification macOS (le texte passe en argument, il n'est jamais interprété comme du code)
try {
  execFileSync("osascript", [
    "-e", "on run argv",
    "-e", 'display notification (item 1 of argv) with title "Tri des réponses Axiom"',
    "-e", "end run",
    compte("stop") > 0 ? `⚠️ ${resume}` : resume,
  ]);
} catch {
  // pas grave si la notification échoue : le rapport est dans tri/
}
