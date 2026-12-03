const CONTACT_EMAIL = process.env.CONTACT_EMAIL || 'mohamed-bakori@outlook.com';

export async function POST(req) {
  let data;
  try {
    data = await req.json();
  } catch {
    return Response.json({ message: 'Requête invalide.' }, { status: 400 });
  }
  if (data._honey) return Response.json({ message: 'OK' });

  const payload = {
    name: String(data.name || '').slice(0, 200),
    email: String(data.email || '').slice(0, 200),
    message: String(data.message || '').slice(0, 3000),
    _subject: `Demande de devis FIPOSWEB — ${String(data.name || 'Visiteur').slice(0, 80)}`,
    _template: 'table',
  };

  try {
    const res = await fetch(`https://formsubmit.co/ajax/${CONTACT_EMAIL}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    return Response.json(json, { status: res.status });
  } catch {
    return Response.json({ message: 'Service indisponible.' }, { status: 502 });
  }
}
