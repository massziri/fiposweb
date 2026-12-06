const SITE = 'https://fiposweb.vercel.app';
const LOGO = `${SITE}/images/logo-euro.png`;

const esc = (v) =>
  v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* Message reçu par le propriétaire du site quand un visiteur envoie le
   formulaire. Logo servi par une URL https publique : les boîtes Gmail et
   Outlook affichent une image distante, alors qu'une image jointe (cid:)
   y apparaît cassée. Aucun fichier joint : le poids et les filtres anti-spam
   restent au minimum. */
export function contactHtml({ name, email, message, received }) {
  const mailto = `mailto:${encodeURIComponent(email).replace(/%40/g, '@')}`;
  const texte = esc(message).replace(/\r\n|\r|\n/g, '<br>');
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark light"></head>
<body bgcolor="#061228" style="margin:0;padding:0;background:#061228;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#061228;"><tr><td align="center" style="padding:18px 10px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:580px;background:#0a2247;border:1px solid #20456b;border-radius:14px;">
<tr><td style="padding:18px 22px;border-bottom:1px solid #20456b;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td style="padding:0 12px 0 0;"><img src="${LOGO}" width="46" height="46" alt="FIPOSWEB" style="display:block;width:46px;height:46px;border:0;border-radius:50%;"></td>
<td style="font-family:Arial,Helvetica,sans-serif;font-size:22px;font-weight:bold;color:#f2f7ff;white-space:nowrap;">FIPOS<span style="color:#45ccff;">WEB</span></td>
</tr></table>
</td></tr>
<tr><td style="padding:22px;font-family:Arial,Helvetica,sans-serif;">
<h1 style="margin:0 0 6px;font-size:21px;line-height:1.3;color:#f2f7ff;font-weight:bold;">Nouvelle demande de devis</h1>
<p style="margin:0 0 18px;font-size:13px;line-height:1.5;color:#b7c8e1;">Re&ccedil;ue le ${esc(received)} (heure du Maroc)</p>
<p style="margin:0 0 4px;font-size:15px;line-height:1.5;color:#f2f7ff;"><strong>Nom :</strong> ${esc(name)}</p>
<p style="margin:0 0 20px;font-size:15px;line-height:1.5;color:#f2f7ff;"><strong>E-mail :</strong> <a href="${mailto}" style="color:#7cdcff;text-decoration:none;">${esc(email)}</a></p>
<div style="padding:12px 14px;background:#07152c;border-left:3px solid #45ccff;border-radius:0 8px 8px 0;font-size:15px;line-height:1.6;color:#f2f7ff;">${texte}</div>
<p style="margin:20px 0 0;"><a href="${mailto}" style="display:inline-block;background:#45ccff;color:#061228;text-decoration:none;font-size:14px;font-weight:bold;padding:12px 18px;border-radius:8px;">R&eacute;pondre au client</a></p>
</td></tr>
<tr><td style="padding:14px 22px;border-top:1px solid #20456b;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;"><a href="${SITE}/" style="color:#b7c8e1;text-decoration:none;">fiposweb.vercel.app</a></td></tr>
</table></td></tr></table></body></html>`;
}

export function contactText({ name, email, message, received }) {
  return [
    'Nouvelle demande de devis FIPOSWEB',
    `Recue le ${received} (heure du Maroc)`,
    '',
    `Nom : ${name}`,
    `E-mail : ${email}`,
    '',
    message,
    '',
    'Repondre au client en repondant a cet e-mail.',
    `${SITE}/`,
  ].join('\n');
}
