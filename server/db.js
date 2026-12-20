'use strict';
/* Baza podataka. Na Renderu: pravi Postgres preko paketa "pg" (DATABASE_URL).
   PSQL_TEST=1 služi samo za lokalno testiranje bez npm paketa (poziva psql). */
const { execFile } = require('node:child_process');

function literal(v) {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') { if (!Number.isFinite(v)) throw new Error('bad number'); return String(v); }
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  if (Buffer.isBuffer(v)) return "'\\x" + v.toString('hex') + "'::bytea";
  if (v instanceof Date) return "'" + v.toISOString() + "'";
  return "'" + String(v).replace(/'/g, "''") + "'";
}
function psqlQuery(text, params = []) {
  const sql = text.replace(/\$(\d+)/g, (_, n) => literal(params[Number(n) - 1]));
  const wantsRows = /^\s*(select|with)\b/i.test(sql) || /\breturning\b/i.test(sql);
  const full = wantsRows ? `with t as (${sql}) select coalesce(json_agg(t),'[]'::json) from t` : sql;
  return new Promise((resolve, reject) => {
    execFile('psql', ['-X', '-q', '-At', '-v', 'ON_ERROR_STOP=1', process.env.DATABASE_URL, '-c', full], { maxBuffer: 64 << 20 }, (err, out, errOut) => {
      if (err) { const e = new Error(errOut || err.message); e.code = (/ERROR:\s+(\w+)/.exec(errOut) || [])[1]; return reject(e); }
      const rows = wantsRows ? JSON.parse(out.trim() || '[]') : [];
      resolve({ rows, rowCount: rows.length });
    });
  });
}

let pool = null;
function getPool() {
  if (!pool) {
    const { Pool } = require('pg');
    const url = process.env.DATABASE_URL;
    // Renderova interna adresa (npr. dpg-abc123-a) nema tačku u imenu i ne treba SSL; vanjska treba.
    let host = ''; try { host = new URL(url).hostname; } catch { /* ostaje prazno */ }
    const noSsl = !host || !host.includes('.') || /^(localhost|127\.0\.0\.1)$/.test(host) || process.env.PGSSL === 'off';
    // Neon (besplatni plan) uspava bazu kad nema prometa: veze koje miruju zatvaramo nakon 60 s,
    // a prekinutu vezu samo zabilježimo da server ne padne.
    pool = new Pool({ connectionString: url, max: 5, idleTimeoutMillis: 60000, connectionTimeoutMillis: 15000, ssl: noSsl ? false : { rejectUnauthorized: false } });
    pool.on('error', e => console.error('Baza: veza prekinuta', e && e.message));
  }
  return pool;
}

const testMode = process.env.PSQL_TEST === '1';
async function query(text, params) { return testMode ? psqlQuery(text, params) : getPool().query(text, params); }
/** Više upita u jednoj transakciji. */
async function tx(fn) {
  if (testMode) return fn({ query: psqlQuery });
  const client = await getPool().connect();
  try { await client.query('BEGIN'); const r = await fn(client); await client.query('COMMIT'); return r; }
  catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; }
  finally { client.release(); }
}
module.exports = { query, tx };
