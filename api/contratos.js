// Contratos de Payaso Malabarín guardados en la nube (Upstash Redis, conectado desde Vercel → Storage).
// Protegido con el PIN de la variable ADMIN_PIN. Cada contrato se guarda por folio; gana la versión más nueva (campo upd).
const crypto = require('crypto');
const KEY = 'malabarin:contratos';

function cfg() {
  return {
    url: process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN,
    pin: process.env.ADMIN_PIN
  };
}
async function redis(c, cmd) {
  const r = await fetch(c.url, { method: 'POST', headers: { Authorization: 'Bearer ' + c.token, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd) });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error(j.error || 'redis ' + r.status);
  return j.result;
}
function samePin(a, b) {
  const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || ''));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}
async function all(c) {
  const flat = (await redis(c, ['HGETALL', KEY])) || [];
  const out = [];
  for (let i = 0; i < flat.length; i += 2) { try { out.push(JSON.parse(flat[i + 1])); } catch (e) {} }
  return out;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const c = cfg();
  if (!c.url || !c.token) return res.status(503).json({ error: 'nube', msg: 'Falta conectar la base de datos (Vercel → Storage → Upstash Redis).' });
  if (!c.pin) return res.status(503).json({ error: 'pin', msg: 'Falta la variable ADMIN_PIN en Vercel.' });
  if (!samePin(req.headers['x-pin'], c.pin)) return res.status(401).json({ error: 'auth', msg: 'PIN incorrecto' });

  try {
    if (req.method === 'GET') return res.status(200).json({ contratos: await all(c), ahora: Date.now() });
    if (req.method !== 'POST') return res.status(405).json({ error: 'Usa GET o POST' });

    let body = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
    const items = Array.isArray(body && body.items) ? body.items.slice(0, 2000) : [];
    const valid = items.filter(x => x && typeof x === 'object' && typeof x.folio === 'string' && /^[\w\-]{1,40}$/.test(x.folio));
    if (valid.length) {
      const folios = valid.map(x => x.folio);
      const cur = (await redis(c, ['HMGET', KEY, ...folios])) || [];
      const args = [];
      valid.forEach((x, i) => {
        let old = null; try { old = cur[i] ? JSON.parse(cur[i]) : null; } catch (e) {}
        const upd = Number(x.upd) || 1;
        if (!old || upd > (Number(old.upd) || 0)) {
          const rec = x.deleted ? { folio: x.folio, deleted: true, upd } : { ...x, upd };
          const s = JSON.stringify(rec);
          if (s.length < 60000) args.push(x.folio, s);
        }
      });
      if (args.length) await redis(c, ['HSET', KEY, ...args]);
    }
    return res.status(200).json({ contratos: await all(c), ahora: Date.now() });
  } catch (e) {
    return res.status(502).json({ error: 'nube', msg: 'No se pudo conectar con la base de datos' });
  }
};
