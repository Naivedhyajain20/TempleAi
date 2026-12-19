import pg from "pg";
import { schema } from "./schema.mjs";

export function postgresStore(url, pool) {
  if (!pool) {
    if (!url) throw Error("Missing DATABASE_URL");
    const connection = new URL(url);
    if (!["postgres:", "postgresql:"].includes(connection.protocol))
      throw Error("Expected a PostgreSQL URL");
    // Explicit TLS verification even with a provider's sslmode=require URL.
    for (const key of ["ssl", "sslmode", "sslcert", "sslkey", "sslrootcert"])
      connection.searchParams.delete(key);
    pool = new pg.Pool({
      connectionString: connection.href,
      ssl: { rejectUnauthorized: true },
      max: 3,
      idleTimeoutMillis: 5000,
      connectionTimeoutMillis: 7000,
      statement_timeout: 7000,
      allowExitOnIdle: true,
    });
    pool.on("error", () => console.error("PostgreSQL connection closed"));
  }
  let ready;
  async function transact(write, work) {
    const client = await pool.connect();
    let discard = false;
    try {
      await client.query(
        write ? "BEGIN" : "BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY",
      );
      // One writer across serverless instances, including first-time schema setup.
      if (write) await client.query("SELECT pg_advisory_xact_lock(53477251)");
      const result = await work(client);
      await client.query("COMMIT");
      return result;
    } catch (e) {
      try {
        await client.query("ROLLBACK");
      } catch {
        discard = true;
      }
      throw e;
    } finally {
      client.release(discard);
    }
  }
  return {
    postgres: true,
    async transaction(write, work) {
      ready ??= transact(true, async (client) => {
        await client.query("CREATE SCHEMA IF NOT EXISTS sompath");
        await client.query("SET LOCAL search_path TO sompath");
        await client.query(schema(true));
      }).catch((e) => {
        ready = undefined;
        throw e;
      });
      await ready;
      return transact(write, async (client) => {
        await client.query("SET LOCAL search_path TO sompath");
        function query(sql, args) {
          let n = 0;
          return client.query(
            sql.replaceAll("?", () => "$" + ++n),
            args,
          );
        }
        async function all(sql, ...args) {
          const { rows } = await query(sql, args);
          for (const row of rows)
            for (const k of ["expires", "created"])
              if (row[k] != null) row[k] = Number(row[k]);
          return rows;
        }
        return work({
          all,
          one: async (...args) => (await all(...args))[0],
          run: async (sql, ...args) => ({
            changes: (await query(sql, args)).rowCount,
          }),
        });
      });
    },
    close: () => pool.end(),
  };
}
