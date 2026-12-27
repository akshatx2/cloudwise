import crypto from "node:crypto";
import { Pool } from "pg";
import type { EstimateResult, SavedScenario, WorkloadInput } from "./types";

declare global {
  // Reuse connection pool across serverless warm invocations
  // eslint-disable-next-line no-var
  var __cloudwisePgPool: Pool | undefined;
  // eslint-disable-next-line no-var
  var __cloudwiseSchemaReady: Promise<void> | undefined;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

function getPool(): Pool {
  if (!isDatabaseConfigured()) {
    throw new Error(
      "DATABASE_URL is not configured. Add your free Neon or Supabase Postgres connection string to .env.local or Vercel environment variables."
    );
  }
  if (!global.__cloudwisePgPool) {
    global.__cloudwisePgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_URL?.includes("localhost")
        ? false
        : { rejectUnauthorized: false },
      max: 5,
    });
  }
  return global.__cloudwisePgPool;
}

async function ensureSchema(): Promise<void> {
  if (!global.__cloudwiseSchemaReady) {
    const pool = getPool();
    global.__cloudwiseSchemaReady = pool
      .query(`
        CREATE TABLE IF NOT EXISTS scenarios (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          workload JSONB NOT NULL,
          result JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `)
      .then(() => undefined);
  }
  await global.__cloudwiseSchemaReady;
}

export async function listScenarios(limit = 50): Promise<SavedScenario[]> {
  await ensureSchema();
  const pool = getPool();
  const { rows } = await pool.query(
    `SELECT id, name, workload, result, created_at
     FROM scenarios
     ORDER BY created_at DESC
     LIMIT $1`,
    [limit]
  );

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    workload: row.workload as WorkloadInput,
    result: row.result as EstimateResult,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  }));
}

export async function getScenarioById(id: string): Promise<SavedScenario | null> {
  await ensureSchema();
  const pool = getPool();
  const { rows } = await pool.query(
    `SELECT id, name, workload, result, created_at
     FROM scenarios
     WHERE id = $1`,
    [id]
  );

  if (rows.length === 0) return null;
  const row = rows[0];
  return {
    id: row.id,
    name: row.name,
    workload: row.workload as WorkloadInput,
    result: row.result as EstimateResult,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  };
}

export async function createScenario(
  name: string,
  workload: WorkloadInput,
  result: EstimateResult
): Promise<SavedScenario> {
  await ensureSchema();
  const pool = getPool();
  const id = crypto.randomBytes(5).toString("hex"); // 10-char short shareable ID

  const { rows } = await pool.query(
    `INSERT INTO scenarios (id, name, workload, result)
     VALUES ($1, $2, $3::jsonb, $4::jsonb)
     RETURNING id, name, workload, result, created_at`,
    [id, name, JSON.stringify(workload), JSON.stringify(result)]
  );

  const row = rows[0];
  return {
    id: row.id,
    name: row.name,
    workload: row.workload as WorkloadInput,
    result: row.result as EstimateResult,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  };
}

export async function deleteScenario(id: string): Promise<boolean> {
  await ensureSchema();
  const pool = getPool();
  const { rowCount } = await pool.query(
    `DELETE FROM scenarios WHERE id = $1`,
    [id]
  );
  return (rowCount ?? 0) > 0;
}
