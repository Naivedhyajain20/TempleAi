export function schema(postgres) {
  const identity = postgres
    ? "SERIAL PRIMARY KEY"
    : "INTEGER PRIMARY KEY AUTOINCREMENT";
  return ` CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,name TEXT,email TEXT UNIQUE,phone TEXT UNIQUE,password TEXT);
 CREATE TABLE IF NOT EXISTS demo_passes(owner TEXT PRIMARY KEY, data TEXT, expires BIGINT);
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,owner TEXT,expires BIGINT);
 CREATE TABLE IF NOT EXISTS auth_failures(bucket TEXT PRIMARY KEY,failures INTEGER,expires BIGINT);
 CREATE TABLE IF NOT EXISTS codes(phone TEXT PRIMARY KEY,code TEXT,expires BIGINT,tries INTEGER);
 CREATE TABLE IF NOT EXISTS passes(number ${identity},owner TEXT,label TEXT,"partySize" INTEGER,lane TEXT,stage TEXT,qr TEXT UNIQUE,created BIGINT);
 CREATE UNIQUE INDEX IF NOT EXISTS active ON passes(owner) WHERE stage IN ('waiting','called');
 CREATE UNIQUE INDEX IF NOT EXISTS only_one_called ON passes(stage) WHERE stage='called';
 CREATE INDEX IF NOT EXISTS passes_by_owner ON passes(owner,number DESC);
 CREATE INDEX IF NOT EXISTS passes_by_creation ON passes(created);
 CREATE INDEX IF NOT EXISTS passes_by_stage ON passes(stage,number);
 CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY,v TEXT);
 CREATE TABLE IF NOT EXISTS readings(zone TEXT,captured_at TEXT,people INTEGER,PRIMARY KEY(zone,captured_at));
 CREATE INDEX IF NOT EXISTS recent ON readings(captured_at DESC);
 CREATE TABLE IF NOT EXISTS enquiries(${postgres ? "row_id SERIAL PRIMARY KEY," : ""}name TEXT,email TEXT,message TEXT,created BIGINT);
 CREATE TABLE IF NOT EXISTS history(${postgres ? "row_id SERIAL PRIMARY KEY," : ""}action TEXT,created BIGINT);
`;
}
