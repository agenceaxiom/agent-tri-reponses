// Vérifie la grille sans IA et sans dépenser un centime :
// on la teste sur un « agent bête » qui répond toujours « interesse ».
import { readFileSync } from "node:fs";
import { noter, type Cas } from "./grille.ts";

const cas: Cas[] = JSON.parse(readFileSync("tests/cas.json", "utf8"));

const agentBete = new Map(cas.map((c) => [c.id, "interesse"]));
const r = noter(cas, agentBete);

console.log(`Agent bête : ${r.justes}/${r.total}, ${r.stopRates} stop raté(s)`);
for (const e of r.erreurs) {
  console.log(`  cas ${e.id} : attendu ${e.attendu}, obtenu ${e.obtenu}`);
}
