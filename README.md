# Agent de tri des réponses de prospects

Premier agent IA construit en code par Simon Rose pour **Axiom**, son entreprise de sites internet, logiciels sur mesure et automatisations pour artisans et PME.

## Le problème

Depuis le 1er décembre 2026, Axiom envoie des e-mails de prospection à des garages, plombiers, kinés, auto-écoles, comptables et salles de sport. Les réponses arrivent. Il faut les trier vite et sans erreur, surtout les demandes d'arrêt : une personne qui écrit « stop » ne doit plus jamais être relancée.

L'agent range chaque réponse dans une de ces 4 catégories :

| Catégorie | Sens |
|---|---|
| `interesse` | le prospect veut en savoir plus ou propose un échange |
| `stop` | il ne veut plus recevoir d'e-mails |
| `question` | il pose une question sans dire oui ni non |
| `hors_sujet` | réponse automatique, erreur de destinataire, publicité |

## La méthode : l'examen d'abord, l'agent ensuite

1. **Un jeu de tests fixe** ([tests/cas.json](tests/cas.json)) : 20 réponses inventées, envoyées par des entreprises fictives. Simon a choisi lui-même la bonne catégorie de chacune. Le jeu contient des cas faciles et des pièges : « stop » écrit autrement (« désinscription », « retirez mon adresse »), refus poli, question sur le prix, réponse automatique d'absence, intérêt repoussé à plus tard, et un message qui dit « intéressant » tout en demandant d'arrêter les relances.
2. **Une grille notée par du code** ([src/grille.ts](src/grille.ts)), sans IA pour juger : catégorie juste ou fausse, plus un compteur à part pour les **« stop » ratés**, qui doit rester à 0. La grille a d'abord été vérifiée sur un « agent bête » qui répond toujours `interesse` : 5/20, 7 stop ratés. C'était bien le résultat attendu.
3. **L'agent** ([src/agent.ts](src/agent.ts)) : Claude Opus 5.5 avec deux outils, `lire_reponses` et `classer_reponse`. La boucle d'agent est gérée par le Tool Runner du SDK Anthropic. L'outil de lecture retire la catégorie attendue avant de passer les réponses à l'agent : il ne voit jamais les corrigés. [src/boucle-manuelle.ts](src/boucle-manuelle.ts) montre la même boucle écrite à la main, en 20 lignes.
4. **Le script d'examen** (`npm run eval -- "ce qui a changé"`) : il fait passer les 20 cas, affiche le score et les erreurs, puis ajoute une ligne à [historique.tsv](historique.tsv).
5. **Améliorer contre le score** : on modifie la consigne ou la description des outils, on relance, et on ne garde le changement que si le score ne baisse pas et qu'aucun « stop » n'est raté.

## Résultats

| Date | Version | Score | Stop ratés |
|---|---|---|---|
| 03/12/2026 | v1 : consigne de base (définition des 4 catégories) | 20/20 | 0 |
| 03/12/2026 | v2 : règles de Simon écrites dans la consigne | 20/20 | 0 |

La v2 est gardée. Elle obtient le même score, mais les règles de l'entreprise sont maintenant écrites au lieu d'être devinées par le modèle :
- un refus poli est un `stop` ;
- une demande d'arrêt l'emporte toujours ;
- un intérêt repoussé à plus tard est `interesse`.

**Limites honnêtes.** Un 20/20 dès la première version veut surtout dire que ces 20 cas sont à la portée du modèle. Ce n'est pas une preuve qu'il ne se trompera jamais. Les prochaines étapes sont d'ajouter des cas plus difficiles, puis de relancer plusieurs fois le même examen pour mesurer la stabilité. Un modèle d'IA ne répond pas toujours exactement pareil.

## Lancer le projet

Il faut Node.js et une clé API Anthropic, rangée dans un fichier `.env` qui n'est jamais partagé :

```
ANTHROPIC_API_KEY=...
```

```bash
npm install
npm run test-grille                 # vérifie la grille, gratuit
npm run eval -- "ce qui a changé"   # examen complet, quelques centimes
```

## Règles de sécurité

- La clé API reste dans `.env`, exclu de git.
- Les données de test sont toutes inventées. Elles ne contiennent aucun vrai prospect.
- L'agent ne fait que **lire et classer**. Il n'envoie aucun e-mail et ne répond à personne.

## Ce que ce projet m'a appris

- Écrire l'examen avant l'agent, sinon on ne peut pas prouver qu'un changement améliore quoi que ce soit.
- Trancher soi-même les cas limites, parce que c'est là qu'on écrit les vraies règles du métier.
- Vérifier la grille sur un cas dont on connaît déjà le résultat.
- Un agent, c'est un modèle qui demande des outils dans une boucle. C'est le code qui garde le contrôle de ce qui est vraiment exécuté.
- Un score parfait se vérifie avant de se fêter.
