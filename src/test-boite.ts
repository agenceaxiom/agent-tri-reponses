// Vérifie la connexion à la boîte, en lecture seule, sans lire aucun message et sans appeler Claude (gratuit).
import { ImapFlow } from "imapflow";
const { IMAP_HOTE = "ssl0.ovh.net", IMAP_UTILISATEUR, IMAP_MOT_DE_PASSE } = process.env;
if (!IMAP_MOT_DE_PASSE) { console.log("Mot de passe vide dans .env"); process.exit(0); }
const c = new ImapFlow({ host: IMAP_HOTE, port: 993, secure: true, logger: false, auth: { user: IMAP_UTILISATEUR!, pass: IMAP_MOT_DE_PASSE } });
try {
  await c.connect();
  const lock = await c.getMailboxLock("INBOX", { readOnly: true });
  const n = ((await c.search({ since: new Date("2026-12-01") }, { uid: true })) || []).length;
  lock.release(); await c.logout();
  console.log(`Connexion OK (lecture seule). ${n} message(s) dans la boîte de réception depuis le 1/12.`);
} catch (e: any) {
  console.log("Connexion refusée :", e.authenticationFailed ? "identifiant ou mot de passe incorrect" : (e.responseText || e.code || e.message));
}
