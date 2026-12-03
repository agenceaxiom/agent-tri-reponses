// L'examen complet : l'agent trie les 20 cas, la grille note, et on garde une trace dans historique.tsv.
// Utilisation : npm run eval -- "ce que j'ai changé"
import { readFileSync, existsSync, appendFileSync } from "node:fs";
import { trier } from "./agent.ts";
import { noter, type Cas } from "./grille.ts";

const changement = process.argv[2] ?? "(non précisé)";
const cas: Cas[] = JSON.parse(readFileSync("tests/cas.json", "utf8"));

const predictions = await trier("tests/cas.json");
const r = noter(cas, predictions);

console.log(`\n${r.justes}/${r.total}, ${r.stopRates} stop raté${r.stopRates > 1 ? "s" : ""}`);
for (const e of r.erreurs) {
  const c = cas.find((x) => x.id === e.id)!;
  console.log(`  ✗ cas ${e.id} (${c.entreprise}) : attendu ${e.attendu}, obtenu ${e.obtenu}`);
  console.log(`      « ${c.texte} »`);
}
if (r.stopRates > 0) console.log("\n⚠️  Au moins un « stop » raté : ce changement ne peut pas être gardé.");

// Une ligne par passage dans historique.tsv (s'ouvre dans Excel ou Numbers)
const fichier = "historique.tsv";
if (!existsSync(fichier)) appendFileSync(fichier, "date\tchangement\tscore\tstop_rates\n");
const date = new Date().toISOString().slice(0, 16).replace("T", " ");
appendFileSync(fichier, `${date}\t${changement}\t${r.justes}/${r.total}\t${r.stopRates}\n`);
console.log(`\nLigne ajoutée à ${fichier}.`);
