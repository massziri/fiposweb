import { contactLogo } from './contactLogo.js';

export const logoCid = 'fiposweb-euro-dore';
export { contactLogo };

export function contactHtml({ name, email, message, received }) {
  const esc = (v) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const mailto = `mailto:${encodeURIComponent(email).replace(/%40/g, '@')}`;
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"></head><body bgcolor="#061228" style="margin:0;background:#061228;color:#f2f7ff;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:16px 10px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;border:1px solid #20456b;border-radius:16px;overflow:hidden;">
<tr><td bgcolor="#061228" style="padding:16px 22px;border-bottom:1px solid #20456b;"><table role="presentation" cellspacing="0" cellpadding="0"><tr>
<td style="padding-right:12px;"><img src="cid:${logoCid}" width="48" height="48" alt="€" style="display:block;border:0;border-radius:50%;color:#e3ba6d;"></td>
<td style="font-size:24px;line-height:1.1;font-weight:bold;color:#f2f7ff;white-space:nowrap;">FIPOS<span style="color:#45ccff;">WEB</span></td>
</tr></table></td></tr>
<tr><td bgcolor="#0a2247" style="padding:22px;color:#f2f7ff;">
<h1 style="margin:0 0 6px;font-size:22px;line-height:1.25;color:#f2f7ff;">Nouvelle demande de devis</h1>
<p style="margin:0 0 18px;color:#b7c8e1;font-size:13px;line-height:1.5;">Reçue le ${esc(received)} (heure du Maroc)</p>
<p style="margin:0 0 6px;font-size:14px;line-height:1.5;"><strong>Nom :</strong> ${esc(name)}</p>
<p style="margin:0 0 18px;font-size:14px;line-height:1.5;"><strong>E-mail :</strong> <a href="${mailto}" style="color:#7cdcff;overflow-wrap:anywhere;">${esc(email)}</a></p>
<div style="padding:12px 14px;border-left:3px solid #45ccff;background:#07152c;color:#f2f7ff;font-size:14px;line-height:1.6;overflow-wrap:anywhere;">${esc(message).replace(/\r\n|\r|\n/g, '<br>')}</div>
<p style="margin:18px 0 0;"><a href="${mailto}" style="display:inline-block;background:#45ccff;color:#061228;text-decoration:none;font-size:14px;font-weight:bold;padding:12px 16px;border-radius:8px;">Répondre au client</a></p>
</td></tr>
<tr><td bgcolor="#061228" style="padding:14px 22px;border-top:1px solid #20456b;font-size:12px;line-height:1.5;"><a href="https://fiposweb.vercel.app/" style="color:#b7c8e1;text-decoration:none;">fiposweb.vercel.app</a></td></tr>
</table></td></tr></table></body></html>`;
}
