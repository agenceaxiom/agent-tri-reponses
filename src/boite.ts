// Lecture de la boîte contact@agence-axiom.com (OVH), en LECTURE SEULE.
// - IMAP sert uniquement à lire : on n'installe rien pour envoyer (pas de SMTP), donc l'agent ne PEUT pas écrire à qui que ce soit.
// - La boîte est ouverte en mode « examen » (readOnly) : aucun message n'est marqué comme lu, déplacé ou supprimé.
// - Les identifiants sont dans .env, que Simon remplit lui-même.
import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";

export type Reponse = { id: number; entreprise: string; texte: string };

// Retire la partie citée (notre e-mail d'origine) pour ne garder que ce que le prospect a écrit.
function sansCitation(texte: string): string {
  const lignes: string[] = [];
  for (const l of texte.split("\n")) {
    if (/^\s*(Le .+a écrit\s*:|On .+wrote:|-{2,}\s*(Message d'origine|Original Message))/i.test(l)) break;
    if (!l.trimStart().startsWith(">")) lignes.push(l);
  }
  return lignes.join("\n").trim().slice(0, 2000);
}

export async function lireBoite(depuis = new Date("2026-12-01")): Promise<Reponse[]> {
  const { IMAP_HOTE = "ssl0.ovh.net", IMAP_UTILISATEUR, IMAP_MOT_DE_PASSE } = process.env;
  if (!IMAP_UTILISATEUR || !IMAP_MOT_DE_PASSE) throw new Error("IMAP_UTILISATEUR et IMAP_MOT_DE_PASSE manquent dans .env");

  const client = new ImapFlow({
    host: IMAP_HOTE, port: 993, secure: true, logger: false,
    auth: { user: IMAP_UTILISATEUR, pass: IMAP_MOT_DE_PASSE },
  });
  await client.connect();
  const verrou = await client.getMailboxLock("INBOX", { readOnly: true });
  const reponses: Reponse[] = [];
  try {
    const uids = (await client.search({ since: depuis }, { uid: true })) || [];
    if (uids.length > 0) {
      for await (const m of client.fetch(uids, { source: true }, { uid: true })) {
        if (!m.source) continue;
        const mail = await simpleParser(m.source);
        const expediteur = mail.from?.value[0];
        if (expediteur?.address?.toLowerCase() === IMAP_UTILISATEUR.toLowerCase()) continue; // nos propres envois
        reponses.push({
          id: m.uid,
          entreprise: expediteur?.name || expediteur?.address?.split("@")[1] || "inconnu",
          texte: `Sujet : ${mail.subject ?? ""}\n${sansCitation(mail.text ?? "")}`,
        });
      }
    }
  } finally {
    verrou.release();
    await client.logout();
  }
  return reponses;
}
