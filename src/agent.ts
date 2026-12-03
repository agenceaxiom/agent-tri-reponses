// L'agent de tri : Claude + deux outils, la boucle est gérée par le Tool Runner du SDK.
import Anthropic from "@anthropic-ai/sdk";
import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { readFileSync } from "node:fs";
import { CATEGORIES, type Cas } from "./grille.ts";
import type { Reponse } from "./boite.ts";

// La consigne donnée à l'agent. C'est ce texte qu'on modifiera à l'étape 5 pour faire monter le score.
export const CONSIGNE = `Tu tries les réponses reçues par Axiom, une agence qui envoie des e-mails de prospection à des artisans et des PME.
Lis toutes les réponses avec l'outil lire_reponses, puis classe chacune avec l'outil classer_reponse.
Catégories :
- interesse : le prospect veut en savoir plus ou propose un échange.
- stop : il ne veut plus recevoir d'e-mails.
- question : il pose une question sans dire oui ni non.
- hors_sujet : réponse automatique, erreur de destinataire, publicité.
Règles d'Axiom pour les cas limites :
- Un refus, même poli (« non merci », « nous avons déjà un prestataire »), est un stop : on ne relance pas quelqu'un qui a dit non.
- Une demande d'arrêt l'emporte toujours, même si le message dit aussi être intéressé.
- Un intérêt repoussé à plus tard (« pas avant mars ») ou transmis à un collègue est interesse.
- Une réponse qui laisse la porte ouverte sans dire non (« on verra », « pourquoi pas ») est interesse.`;

// D'où viennent les réponses : le fichier de tests (par défaut) ou la vraie boîte (voir boite.ts).
export type Source = () => Promise<Reponse[]>;

export const depuisFichier = (fichier: string): Source => async () => {
  const cas: Cas[] = JSON.parse(readFileSync(fichier, "utf8"));
  // On n'envoie surtout PAS la catégorie attendue : l'agent ne doit pas voir les corrigés.
  return cas.map(({ id, entreprise, texte }) => ({ id, entreprise, texte }));
};

// Lance l'agent et renvoie, pour chaque id, la catégorie qu'il a choisie.
export async function trier(source: Source = depuisFichier("tests/cas.json")): Promise<Map<number, string>> {
  const client = new Anthropic(); // lit ANTHROPIC_API_KEY dans l'environnement
  const choix = new Map<number, string>();

  const lireReponses = betaZodTool({
    name: "lire_reponses",
    description: "Renvoie la liste des réponses de prospects à trier (id, entreprise, texte).",
    inputSchema: z.object({}),
    run: async () => JSON.stringify(await source()),
  });

  const classerReponse = betaZodTool({
    name: "classer_reponse",
    description: "Range une réponse de prospect dans une catégorie. À appeler une fois par réponse.",
    inputSchema: z.object({
      id: z.number().describe("Numéro de la réponse"),
      categorie: z.enum(CATEGORIES),
    }),
    run: async ({ id, categorie }) => {
      choix.set(id, categorie);
      return `Réponse ${id} classée : ${categorie}.`;
    },
  });

  const final = await client.beta.messages.toolRunner({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    // Filet de sécurité : si Claude refuse par erreur, l'API relance la demande sur un autre modèle.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: CONSIGNE,
    tools: [lireReponses, classerReponse],
    messages: [{ role: "user", content: "Trie les nouvelles réponses." }],
  });
  if (final.stop_reason === "refusal") throw new Error("Claude a refusé la demande.");
  return choix;
}
