import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new Database(path.join(DATA_DIR, 'inventario.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS colors (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT NOT NULL UNIQUE COLLATE NOCASE,
  hex        TEXT NOT NULL DEFAULT '#808080',
  material   TEXT NOT NULL DEFAULT '',
  unit       TEXT NOT NULL DEFAULT 'kg',
  stock      REAL NOT NULL DEFAULT 0,
  min_stock  REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS tags (
  uid        TEXT PRIMARY KEY,
  color_id   INTEGER NOT NULL REFERENCES colors(id) ON DELETE CASCADE,
  label      TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS movements (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  color_id   INTEGER NOT NULL REFERENCES colors(id) ON DELETE CASCADE,
  type       TEXT NOT NULL CHECK (type IN ('entrada','salida','ajuste')),
  quantity   REAL NOT NULL,
  note       TEXT NOT NULL DEFAULT '',
  source     TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual','nfc')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_movements_color ON movements(color_id);
CREATE INDEX IF NOT EXISTS idx_movements_date  ON movements(created_at);
CREATE INDEX IF NOT EXISTS idx_tags_color      ON tags(color_id);
`);

// ---- Colores ----

export function listColors() {
  return db.prepare(`
    SELECT c.*, COUNT(t.uid) AS tag_count
    FROM colors c LEFT JOIN tags t ON t.color_id = c.id
    GROUP BY c.id
    ORDER BY c.name COLLATE NOCASE
  `).all();
}

export function getColor(id) {
  const color = db.prepare('SELECT * FROM colors WHERE id = ?').get(id);
  if (!color) return null;
  color.tags = db.prepare('SELECT uid, label, created_at FROM tags WHERE color_id = ? ORDER BY created_at').all(id);
  return color;
}

export function createColor({ name, hex, material, unit, stock, min_stock }) {
  const info = db.prepare(`
    INSERT INTO colors (name, hex, material, unit, stock, min_stock)
    VALUES (@name, @hex, @material, @unit, @stock, @min_stock)
  `).run({ name, hex, material, unit, stock, min_stock });
  if (stock > 0) {
    db.prepare(`
      INSERT INTO movements (color_id, type, quantity, note, source)
      VALUES (?, 'entrada', ?, 'Stock inicial', 'manual')
    `).run(info.lastInsertRowid, stock);
  }
  return getColor(info.lastInsertRowid);
}

export function updateColor(id, { name, hex, material, unit, min_stock }) {
  const info = db.prepare(`
    UPDATE colors SET name = @name, hex = @hex, material = @material,
                      unit = @unit, min_stock = @min_stock
    WHERE id = @id
  `).run({ id, name, hex, material, unit, min_stock });
  return info.changes ? getColor(id) : null;
}

export function deleteColor(id) {
  return db.prepare('DELETE FROM colors WHERE id = ?').run(id).changes > 0;
}

// ---- Chips NFC ----

export function getTag(uid) {
  return db.prepare(`
    SELECT t.uid, t.label, t.created_at, c.*
    FROM tags t JOIN colors c ON c.id = t.color_id
    WHERE t.uid = ?
  `).get(uid);
}

export function assignTag({ uid, color_id, label }) {
  db.prepare(`
    INSERT INTO tags (uid, color_id, label) VALUES (@uid, @color_id, @label)
    ON CONFLICT(uid) DO UPDATE SET color_id = @color_id, label = @label
  `).run({ uid, color_id, label });
  return getTag(uid);
}

export function deleteTag(uid) {
  return db.prepare('DELETE FROM tags WHERE uid = ?').run(uid).changes > 0;
}

// ---- Movimientos ----

const insertMovement = db.transaction(({ color_id, type, quantity, note, source }) => {
  const color = db.prepare('SELECT stock FROM colors WHERE id = ?').get(color_id);
  if (!color) throw Object.assign(new Error('El color no existe'), { status: 404 });

  let newStock;
  if (type === 'entrada')      newStock = color.stock + quantity;
  else if (type === 'salida')  newStock = color.stock - quantity;
  else /* ajuste */            newStock = quantity;

  if (newStock < 0) {
    throw Object.assign(
      new Error(`Stock insuficiente: hay ${color.stock} disponibles`),
      { status: 409 }
    );
  }

  db.prepare('UPDATE colors SET stock = ROUND(?, 3) WHERE id = ?').run(newStock, color_id);
  const info = db.prepare(`
    INSERT INTO movements (color_id, type, quantity, note, source)
    VALUES (@color_id, @type, @quantity, @note, @source)
  `).run({ color_id, type, quantity, note, source });

  return db.prepare(`
    SELECT m.*, c.name AS color_name, c.hex, c.unit, c.stock AS stock_after
    FROM movements m JOIN colors c ON c.id = m.color_id
    WHERE m.id = ?
  `).get(info.lastInsertRowid);
});

export function createMovement(data) {
  return insertMovement(data);
}

export function listMovements({ color_id, type, limit = 100 } = {}) {
  const where = [];
  const params = { limit };
  if (color_id) { where.push('m.color_id = @color_id'); params.color_id = color_id; }
  if (type)     { where.push('m.type = @type');         params.type = type; }
  return db.prepare(`
    SELECT m.*, c.name AS color_name, c.hex, c.unit
    FROM movements m JOIN colors c ON c.id = m.color_id
    ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
    ORDER BY m.created_at DESC, m.id DESC
    LIMIT @limit
  `).all(params);
}

// ---- Dashboard ----

export function getDashboard() {
  const totals = db.prepare(`
    SELECT COUNT(*) AS total_colors,
           COALESCE(SUM(stock <= min_stock AND min_stock > 0), 0) AS low_stock_count
    FROM colors
  `).get();

  const today = db.prepare(`
    SELECT COALESCE(SUM(CASE WHEN type = 'entrada' THEN 1 ELSE 0 END), 0) AS entradas_hoy,
           COALESCE(SUM(CASE WHEN type = 'salida'  THEN 1 ELSE 0 END), 0) AS salidas_hoy
    FROM movements
    WHERE date(created_at) = date('now')
  `).get();

  const lowStock = db.prepare(`
    SELECT * FROM colors
    WHERE min_stock > 0 AND stock <= min_stock
    ORDER BY (stock / min_stock) ASC
  `).all();

  const newColors = db.prepare(`
    SELECT * FROM colors
    WHERE created_at >= datetime('now', '-30 days')
    ORDER BY created_at DESC
  `).all();

  const topConsumed = db.prepare(`
    SELECT c.id, c.name, c.hex, c.unit, SUM(m.quantity) AS consumed
    FROM movements m JOIN colors c ON c.id = m.color_id
    WHERE m.type = 'salida' AND m.created_at >= datetime('now', '-30 days')
    GROUP BY c.id
    ORDER BY consumed DESC
    LIMIT 5
  `).all();

  const recentMovements = listMovements({ limit: 10 });

  return { ...totals, ...today, lowStock, newColors, topConsumed, recentMovements };
}

export default db;
