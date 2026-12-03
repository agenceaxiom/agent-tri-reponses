// La grille : elle compare ce que l'agent a répondu à ce que Simon a décidé.
// Aucun modèle d'IA ici : c'est du code simple, donc la note est toujours la même
// pour les mêmes réponses.

export const CATEGORIES = ["interesse", "stop", "question", "hors_sujet"] as const;
export type Categorie = (typeof CATEGORIES)[number];

export type Cas = {
  id: number;
  entreprise: string;
  secteur: string;
  texte: string;
  attendu: Categorie;
};

export type Resultat = {
  justes: number;
  total: number;
  stopRates: number; // un vrai « stop » que l'agent n'a pas classé « stop » : doit rester à 0
  erreurs: { id: number; attendu: Categorie; obtenu: string }[];
};

// predictions : pour chaque id de cas, la catégorie choisie par l'agent
export function noter(cas: Cas[], predictions: Map<number, string>): Resultat {
  let justes = 0;
  let stopRates = 0;
  const erreurs: Resultat["erreurs"] = [];

  for (const c of cas) {
    const obtenu = predictions.get(c.id) ?? "(aucune réponse)";
    if (obtenu === c.attendu) {
      justes++;
    } else {
      erreurs.push({ id: c.id, attendu: c.attendu, obtenu });
      if (c.attendu === "stop") stopRates++;
    }
  }
  return { justes, total: cas.length, stopRates, erreurs };
}
