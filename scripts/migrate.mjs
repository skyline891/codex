import fs from "node:fs/promises";
import path from "node:path";
import postgres from "postgres";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL is required. Copy .env.example to .env.local or export the variable.");
  process.exit(1);
}

const sql = postgres(databaseUrl, { max: 1 });

async function applyMigration(fileName) {
  const [existing] = await sql`
    SELECT file_name
    FROM schema_migrations
    WHERE file_name = ${fileName}
  `;
  if (existing) {
    console.log(`Skipped ${fileName} (already applied)`);
    return;
  }

  const migration = await fs.readFile(path.join(process.cwd(), "db", fileName), "utf8");
  await sql.begin(async (tx) => {
    await tx.unsafe(migration);
    await tx`
      INSERT INTO schema_migrations (file_name)
      VALUES (${fileName})
    `;
  });
  console.log(`Applied ${fileName}`);
}

try {
  await sql`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      file_name text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )
  `;

  const files = (await fs.readdir(path.join(process.cwd(), "db")))
    .filter((fileName) => /^\d+_.*\.sql$/.test(fileName))
    .sort();

  for (const fileName of files) {
    await applyMigration(fileName);
  }

  if (process.env.SEED_DEMO_DATA === "true") {
    const seed = await fs.readFile(path.join(process.cwd(), "db", "seed_demo.sql"), "utf8");
    await sql.unsafe(seed);
    console.log("Applied db/seed_demo.sql");
  }
} finally {
  await sql.end();
}
