import { contactLogo } from './contactLogo.js';

export const logoCid = 'fiposweb-euro-dore';
export { contactLogo };

/*
 * Courriel de notification : thème clair, une seule carte de 600 px.
 * Pas de couleur de fond ni de couleur de texte sur <body> : à la réponse,
 * le client de messagerie ne récupère donc ni fond sombre ni texte blanc
 * (cause du texte invisible dans la zone de rédaction).
 */
export function contactHtml({ name, email, message, received }) {
  const esc = (v) =>
    v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const mailto = `mailto:${encodeURIComponent(email).replace(/%40/g, '@')}`;
  const texte = esc(message).replace(/\r\n|\r|\n/g, '<br>');
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body>
<div style="max-width:600px;margin:0 auto;padding:16px;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.55;color:#1b2a3a;">
<div style="background:#061228;border-radius:10px 10px 0 0;padding:16px 18px;">
<table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr>
<td style="padding-right:10px;"><img src="cid:${logoCid}" width="40" height="40" alt="€" style="display:block;border:0;border-radius:50%;"></td>
<td style="font-size:22px;font-weight:bold;color:#ffffff;">FIPOS<span style="color:#45ccff;">WEB</span></td>
</tr></table>
</div>
<div style="border:1px solid #d7e1ec;border-top:0;border-radius:0 0 10px 10px;padding:18px;">
<p style="margin:0 0 4px;font-size:17px;font-weight:bold;color:#0a2247;">Nouvelle demande de devis</p>
<p style="margin:0 0 16px;font-size:13px;color:#5b7288;">Reçue le ${esc(received)} (heure du Maroc)</p>
<p style="margin:0 0 6px;"><b>Nom :</b> ${esc(name)}</p>
<p style="margin:0 0 16px;"><b>E-mail :</b> <a href="${mailto}" style="color:#1383ee;">${esc(email)}</a></p>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse;">
<tr><td style="padding:12px 14px;background:#f2f7ff;border-left:3px solid #1383ee;border-radius:0 8px 8px 0;color:#1b2a3a;">${texte}</td></tr>
</table>
<p style="margin:16px 0 0;"><a href="${mailto}" style="display:inline-block;background:#1383ee;color:#ffffff;text-decoration:none;font-weight:bold;padding:10px 16px;border-radius:6px;">Répondre au client</a></p>
</div>
<p style="margin:14px 0 0;font-size:12px;color:#5b7288;">FIPOSWEB — <a href="https://fiposweb.vercel.app/" style="color:#1383ee;">fiposweb.vercel.app</a></p>
</div>
</body></html>`;
}
