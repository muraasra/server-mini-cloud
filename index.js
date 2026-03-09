import express from "express";
import cors from "cors";
import morgan from "morgan";
import { promises as fs } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { nanoid } from "nanoid";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Where to store the JSON database on disk
// In production, you can override this with DATA_PATH=/data/db.json (for Fly.io / Railway volumes)
const DATA_PATH = process.env.DATA_PATH || path.join(__dirname, "data", "db.json");

const DEFAULT_DB = {
  users: [],
  folders: [],
  files: [],
  records: [],
  customFields: [],
  logs: [],
  settings: [],
  fileBlobs: []
};

async function ensureDbFile() {
  const dir = path.dirname(DATA_PATH);
  await fs.mkdir(dir, { recursive: true });
  try {
    await fs.access(DATA_PATH);
  } catch {
    await fs.writeFile(DATA_PATH, JSON.stringify(DEFAULT_DB, null, 2), "utf8");
  }
}

async function loadDb() {
  await ensureDbFile();
  const raw = await fs.readFile(DATA_PATH, "utf8");
  try {
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_DB, ...parsed };
  } catch {
    return { ...DEFAULT_DB };
  }
}

async function saveDb(db) {
  await fs.writeFile(DATA_PATH, JSON.stringify(db, null, 2), "utf8");
}

const app = express();
app.use(cors());
app.use(express.json({ limit: "20mb" }));
app.use(morgan("dev"));

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

// Generic CRUD for logical "stores" (users, folders, files, records, customFields, logs, settings, fileBlobs)
const ALLOWED_STORES = new Set([
  "users",
  "folders",
  "files",
  "records",
  "customFields",
  "logs",
  "settings",
  "fileBlobs"
]);

app.get("/api/:store", async (req, res) => {
  const { store } = req.params;
  if (!ALLOWED_STORES.has(store)) return res.status(404).json({ error: "Unknown store" });
  const db = await loadDb();
  res.json(db[store] || []);
});

app.get("/api/:store/:id", async (req, res) => {
  const { store, id } = req.params;
  if (!ALLOWED_STORES.has(store)) return res.status(404).json({ error: "Unknown store" });
  const db = await loadDb();
  const items = db[store] || [];
  const item = items.find((x) => x.id === id);
  if (!item) return res.status(404).json({ error: "Not found" });
  res.json(item);
});

// Create item (id can be provided by client or auto-generated)
app.post("/api/:store", async (req, res) => {
  const { store } = req.params;
  if (!ALLOWED_STORES.has(store)) return res.status(404).json({ error: "Unknown store" });
  const payload = req.body;
  if (payload == null || typeof payload !== "object") {
    return res.status(400).json({ error: "Invalid body" });
  }
  const db = await loadDb();
  const items = db[store] || [];
  const id = payload.id || nanoid();
  const item = { ...payload, id };
  items.push(item);
  db[store] = items;
  await saveDb(db);
  res.status(201).json(item);
});

// Replace / update item
app.put("/api/:store/:id", async (req, res) => {
  const { store, id } = req.params;
  if (!ALLOWED_STORES.has(store)) return res.status(404).json({ error: "Unknown store" });
  const payload = req.body;
  if (payload == null || typeof payload !== "object") {
    return res.status(400).json({ error: "Invalid body" });
  }
  const db = await loadDb();
  const items = db[store] || [];
  const index = items.findIndex((x) => x.id === id);
  if (index === -1) return res.status(404).json({ error: "Not found" });
  const updated = { ...items[index], ...payload, id };
  items[index] = updated;
  db[store] = items;
  await saveDb(db);
  res.json(updated);
});

app.delete("/api/:store/:id", async (req, res) => {
  const { store, id } = req.params;
  if (!ALLOWED_STORES.has(store)) return res.status(404).json({ error: "Unknown store" });
  const db = await loadDb();
  const items = db[store] || [];
  const next = items.filter((x) => x.id !== id);
  if (next.length === items.length) return res.status(404).json({ error: "Not found" });
  db[store] = next;
  await saveDb(db);
  res.status(204).end();
});

// Export complet de la base (équivalent du JSON de sauvegarde)
app.get("/api/export", async (_req, res) => {
  const db = await loadDb();
  res.json(db);
});

// Simple endpoint to replace the whole DB from a JSON backup (similar au fichier d'export actuel)
app.post("/api/import", async (req, res) => {
  const payload = req.body;
  if (!payload || typeof payload !== "object") {
    return res.status(400).json({ error: "Invalid body" });
  }
  const db = { ...DEFAULT_DB };
  for (const key of Object.keys(DEFAULT_DB)) {
    if (Array.isArray(payload[key])) {
      db[key] = payload[key];
    }
  }
  await saveDb(db);
  res.json({ ok: true });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

