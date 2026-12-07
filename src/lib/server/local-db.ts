import fs from "node:fs/promises";
import path from "node:path";
import { createInitialSeedDatabase, type LocalDatabaseSchema } from "@/lib/seed-data";

const DATA_DIR = path.join(process.cwd(), ".local-data");
const DB_FILE = path.join(DATA_DIR, "db.json");

const globalForDb = globalThis as unknown as {
  __tblDbMutex?: Promise<void>;
};

async function ensureDbFile(): Promise<LocalDatabaseSchema> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(DB_FILE, "utf8");
    return JSON.parse(raw) as LocalDatabaseSchema;
  } catch {
    const initial = createInitialSeedDatabase();
    await atomicWrite(initial);
    return initial;
  }
}

async function atomicWrite(data: LocalDatabaseSchema): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpFile = `${DB_FILE}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(data, null, 2), "utf8");
  await fs.rename(tmpFile, DB_FILE);
}

/**
 * Serializes all read-modify-write operations on the local store to guarantee
 * atomic, race-free bidding, purse deduction, and house allocation.
 */
export async function withLocalDbTransaction<
  R extends { result: unknown; persist: boolean }
>(fn: (db: LocalDatabaseSchema) => R): Promise<R["result"]> {
  const previous = globalForDb.__tblDbMutex ?? Promise.resolve();
  let release!: () => void;
  const currentLock = new Promise<void>((resolve) => {
    release = resolve;
  });
  globalForDb.__tblDbMutex = previous.then(() => currentLock);

  await previous;
  try {
    const db = await ensureDbFile();
    const { result, persist } = fn(db);
    if (persist) {
      await atomicWrite(db);
    }
    return result;
  } finally {
    release();
  }
}

export async function readLocalDb(): Promise<LocalDatabaseSchema> {
  return ensureDbFile();
}

export async function resetLocalDbToSeed(): Promise<LocalDatabaseSchema> {
  return withLocalDbTransaction((db) => {
    const fresh = createInitialSeedDatabase();
    Object.assign(db, fresh);
    return { result: db, persist: true };
  });
}
