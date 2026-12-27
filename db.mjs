import { createClient } from "@libsql/client/http";
export const schema = `
CREATE TABLE IF NOT EXISTS host_devices(party TEXT,device TEXT,PRIMARY KEY(party,device));CREATE INDEX IF NOT EXISTS host_by_device ON host_devices(device);
CREATE TABLE IF NOT EXISTS users(login TEXT PRIMARY KEY,salt TEXT,pass BLOB);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,owner TEXT REFERENCES users(login),expires INTEGER);
CREATE TABLE IF NOT EXISTS parties(id TEXT PRIMARY KEY,owner TEXT REFERENCES users(login),link TEXT UNIQUE,rev INTEGER,body TEXT);
CREATE INDEX IF NOT EXISTS owned ON parties(owner);CREATE TABLE IF NOT EXISTS bottle_votes(sku TEXT,owner TEXT,score INTEGER,PRIMARY KEY(sku,owner));
 CREATE TABLE IF NOT EXISTS bottle_cache(type TEXT PRIMARY KEY,ts INTEGER,items TEXT);
 CREATE TABLE IF NOT EXISTS bottle_quotes(id TEXT PRIMARY KEY,owner TEXT,state TEXT,type TEXT,name TEXT,ml INTEGER,price INTEGER,source TEXT);CREATE TABLE IF NOT EXISTS reach(day TEXT,channel TEXT,action TEXT,n INTEGER,PRIMARY KEY(day,channel,action));CREATE INDEX IF NOT EXISTS expiry ON sessions(expires);CREATE INDEX IF NOT EXISTS quotes_by_user ON bottle_quotes(owner,state,type);CREATE TABLE IF NOT EXISTS limits(id TEXT PRIMARY KEY,n INTEGER,until INTEGER);`
  .split(";")
  .map((s) => s.trim())
  .filter(Boolean);
let db, ready;
export function remote() {
  const url = process.env.TURSO_DATABASE_URL?.trim(),
    authToken = process.env.TURSO_AUTH_TOKEN?.trim();
  if (!url || !authToken || !/^(libsql|https):\/\//.test(url))
    throw Error("Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN");
  return createClient({ url, authToken });
}
export function configure(client) {
  db = client;
  ready = null;
}
export async function init() {
  db ??= remote();
  ready ??= db.batch(schema, "write").catch((e) => {
    ready = null;
    throw e;
  });
  await ready;
}
export function q(sql) {
  const exec = (args) => db.execute({ sql, args });
  return {
    get: async (...args) => (await exec(args)).rows[0],
    all: async (...args) => (await exec(args)).rows,
    run: async (...args) => ({ changes: (await exec(args)).rowsAffected }),
  };
}
