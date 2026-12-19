import { DatabaseSync } from "node:sqlite";
import { schema } from "./schema.mjs";

export function sqliteStore(path) {
  const db = new DatabaseSync(path);
  db.exec("PRAGMA journal_mode=WAL; PRAGMA busy_timeout=3000;" + schema(false));
  const queries = {
    one: (sql, ...args) => db.prepare(sql).get(...args),
    all: (sql, ...args) => db.prepare(sql).all(...args),
    run: (sql, ...args) => db.prepare(sql).run(...args),
  };
  // Async handlers share one SQLite connection. Avoid interleaving transactions.
  let tail = Promise.resolve();
  return {
    transaction(write, work) {
      const task = tail.then(async () => {
        db.exec(write ? "BEGIN IMMEDIATE" : "BEGIN");
        try {
          const result = await work(queries);
          db.exec("COMMIT");
          return result;
        } catch (error) {
          if (db.isTransaction) db.exec("ROLLBACK");
          throw error;
        }
      });
      tail = task.catch(() => {});
      return task;
    },
    close: () => tail.then(() => db.close()),
  };
}
