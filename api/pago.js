// Crea un cobro de Mercado Pago (Checkout Pro) para un contrato de Payaso Malabarín.
// El Access Token vive en la variable de entorno MP_ACCESS_TOKEN de Vercel; nunca en la página.
const SITE = 'https://payaso-malabarin.vercel.app';

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Usa POST' });

  const token = process.env.MP_ACCESS_TOKEN;
  if (!token) return res.status(500).json({ error: 'Falta configurar MP_ACCESS_TOKEN en Vercel' });

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  body = body || {};

  const monto = Math.round(Number(body.monto));
  if (!Number.isFinite(monto) || monto < 10 || monto > 100000) {
    return res.status(400).json({ error: 'Monto inválido' });
  }
  const clean = (s, n) => String(s || '').replace(/[^\p{L}\p{N} .,#:()%\-]/gu, '').slice(0, n).trim();
  const folio = clean(body.folio, 20);
  const concepto = clean(body.concepto, 40) || 'Pago';
  const festejado = clean(body.festejado, 40);
  const code = String(body.c || '').replace(/[^A-Za-z0-9_\-]/g, '').slice(0, 6000);

  const back = SITE + '/contrato/?' + (code ? 'c=' + code + '&' : '') + 'pago=';
  const pref = {
    items: [{
      id: folio || 'show',
      title: `Show Payaso Malabarín · ${concepto}${festejado ? ' · ' + festejado : ''}${folio ? ' · Folio ' + folio : ''}`,
      quantity: 1,
      currency_id: 'MXN',
      unit_price: monto
    }],
    external_reference: folio || undefined,
    statement_descriptor: 'MALABARIN',
    back_urls: { success: back + 'ok', pending: back + 'pendiente', failure: back + 'error' },
    auto_return: 'approved'
  };

  try {
    const r = await fetch('https://api.mercadopago.com/checkout/preferences', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify(pref)
    });
    const data = await r.json();
    if (!r.ok || !data.init_point) {
      return res.status(502).json({ error: 'Mercado Pago no aceptó el cobro', detalle: data && (data.message || data.error) });
    }
    return res.status(200).json({ url: data.init_point });
  } catch (e) {
    return res.status(502).json({ error: 'No se pudo conectar con Mercado Pago' });
  }
};
