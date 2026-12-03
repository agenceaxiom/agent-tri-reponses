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
| 03/12/2026 | v2, sur un jeu durci à 30 cas | 29/30 | 0 |
| 03/12/2026 | v3 : « porte ouverte sans dire non » = `interesse` | 30/30 | 0 |
| 03/12/2026 | v3, test de stabilité : 3 passages de plus | 30/30, 30/30, 30/30 | 0 |

La v2 est gardée. Elle obtient le même score, mais les règles de l'entreprise sont maintenant écrites au lieu d'être devinées par le modèle :
- un refus poli est un `stop` ;
- une demande d'arrêt l'emporte toujours ;
- un intérêt repoussé à plus tard est `interesse`.

**Le jeu durci.** Comme le 20/20 dès la v1 montrait que l'examen était trop facile, 10 cas plus durs ont été ajoutés : un « stop » caché à la fin d'un long message, de l'ironie, une réponse en anglais, un e-mail non distribué, « On verra. », et un faux « arrêtez » (« Arrêtez pas de m'écrire, ça m'intéresse »). La v2 a obtenu 29/30 : elle a classé « On verra. » en `question`. La règle manquante a été ajoutée dans la v3, qui obtient 30/30.

**Stabilité.** Un modèle d'IA ne répond pas toujours exactement pareil. La v3 a donc été relancée 3 fois de plus sur les 30 cas. Résultat : 4 passages sur 4 à 30/30, sans aucun stop raté.

**Limites honnêtes.** 30 cas inventés ne remplacent pas des centaines de vraies réponses. Le score dit que l'agent applique correctement les règles écrites, pas qu'il ne se trompera jamais sur un cas imprévu. La suite logique : transformer chaque vraie réponse difficile en nouveau cas de test, anonymisé et validé par Simon.

## Lancer le projet

Il faut Node.js et une clé API Anthropic, rangée dans un fichier `.env` qui n'est jamais partagé :

```
ANTHROPIC_API_KEY=...
```

```bash
npm install
npm run test-grille                 # vérifie la grille, gratuit
npm run eval -- "ce qui a changé"   # examen complet, quelques centimes
npm run test-boite                  # vérifie l'accès à la boîte, gratuit
npm run trier-boite                 # trie les vraies réponses, quelques centimes
npm run tri-du-matin                # trie les réponses reçues depuis hier et écrit un rapport
```

## Branchement sur la vraie boîte

`npm run trier-boite` lit la boîte contact d'Axiom (hébergée chez OVH) par IMAP, puis affiche la catégorie de chaque réponse dans le terminal. Seule la source de l'outil `lire_reponses` change : le reste de l'agent est identique. Premier passage, le 03/12/2026 : 4 messages, dont 3 rapports techniques DMARC classés `hors_sujet` et 1 demande d'arrêt classée `stop`.

## Tri automatique chaque matin

Chaque jour à 8 h, avant la séance d'envoi du pôle Commercial, macOS lance `npm run tri-du-matin` grâce à un agent `launchd` (`~/Library/LaunchAgents/com.agence-axiom.tri-reponses.plist`). Le script :
- lit seulement les réponses reçues depuis la veille, en lecture seule ;
- n'appelle pas Claude s'il n'y a rien de nouveau, donc 0 centime ;
- écrit un rapport dans `tri/AAAA-MM-JJ.txt` (dossier exclu de git) et affiche une notification sur le Mac, avec un ⚠️ s'il y a une demande d'arrêt.

Si le Mac est en veille à 8 h, le tri se lance au réveil. Pour l'arrêter :

```bash
launchctl bootout gui/$(id -u)/com.agence-axiom.tri-reponses
```

## Règles de sécurité

- La clé API reste dans `.env`, exclu de git.
- Les données de test sont toutes inventées. Elles ne contiennent aucun vrai prospect.
- L'agent ne fait que **lire et classer**. Il n'envoie aucun e-mail et ne répond à personne. Aucun outil d'envoi n'est installé, et la boîte est ouverte en lecture seule : aucun message n'est marqué comme lu, déplacé ou supprimé.
- Les vraies réponses ne sont jamais versionnées. Le tri du matin garde seulement l'expéditeur, la catégorie et les 80 premiers caractères de chaque réponse, dans `tri/`, sur le Mac, et ce dossier est exclu de git.

## Ce que ce projet m'a appris

- Écrire l'examen avant l'agent, sinon on ne peut pas prouver qu'un changement améliore quoi que ce soit.
- Trancher soi-même les cas limites, parce que c'est là qu'on écrit les vraies règles du métier.
- Vérifier la grille sur un cas dont on connaît déjà le résultat.
- Un agent, c'est un modèle qui demande des outils dans une boucle. C'est le code qui garde le contrôle de ce qui est vraiment exécuté.
- Un score parfait se vérifie avant de se fêter.
