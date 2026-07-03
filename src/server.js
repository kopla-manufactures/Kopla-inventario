import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as store from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

function validateColorBody(body, { partial = false } = {}) {
  const errors = [];
  const name = (body.name ?? '').trim();
  if (!name) errors.push('El nombre es obligatorio');
  const hex = (body.hex ?? '#808080').trim();
  if (!HEX_RE.test(hex)) errors.push('El color debe ser un hex válido, ej. #FF0000');
  const unit = (body.unit ?? 'kg').trim() || 'kg';
  const material = (body.material ?? '').trim();
  const min_stock = Number(body.min_stock ?? 0);
  if (Number.isNaN(min_stock) || min_stock < 0) errors.push('El stock mínimo debe ser un número ≥ 0');
  const result = { name, hex, unit, material, min_stock };
  if (!partial) {
    const stock = Number(body.stock ?? 0);
    if (Number.isNaN(stock) || stock < 0) errors.push('El stock inicial debe ser un número ≥ 0');
    result.stock = stock;
  }
  return { errors, data: result };
}

// ---- Colores ----

app.get('/api/colors', (req, res) => {
  res.json(store.listColors());
});

app.get('/api/colors/:id', (req, res) => {
  const color = store.getColor(req.params.id);
  if (!color) return res.status(404).json({ error: 'Color no encontrado' });
  res.json(color);
});

app.post('/api/colors', (req, res) => {
  const { errors, data } = validateColorBody(req.body);
  if (errors.length) return res.status(400).json({ error: errors.join('. ') });
  try {
    res.status(201).json(store.createColor(data));
  } catch (e) {
    if (String(e.message).includes('UNIQUE')) {
      return res.status(409).json({ error: `Ya existe un color llamado "${data.name}"` });
    }
    throw e;
  }
});

app.put('/api/colors/:id', (req, res) => {
  const { errors, data } = validateColorBody(req.body, { partial: true });
  if (errors.length) return res.status(400).json({ error: errors.join('. ') });
  try {
    const color = store.updateColor(req.params.id, data);
    if (!color) return res.status(404).json({ error: 'Color no encontrado' });
    res.json(color);
  } catch (e) {
    if (String(e.message).includes('UNIQUE')) {
      return res.status(409).json({ error: `Ya existe un color llamado "${data.name}"` });
    }
    throw e;
  }
});

app.delete('/api/colors/:id', (req, res) => {
  if (!store.deleteColor(req.params.id)) {
    return res.status(404).json({ error: 'Color no encontrado' });
  }
  res.status(204).end();
});

// ---- Chips NFC ----

app.get('/api/tags/:uid', (req, res) => {
  const tag = store.getTag(req.params.uid);
  if (!tag) return res.status(404).json({ error: 'Chip no vinculado a ningún color' });
  res.json(tag);
});

app.post('/api/tags', (req, res) => {
  const uid = (req.body.uid ?? '').trim();
  const color_id = Number(req.body.color_id);
  const label = (req.body.label ?? '').trim();
  if (!uid) return res.status(400).json({ error: 'Falta el UID del chip' });
  if (!color_id || !store.getColor(color_id)) {
    return res.status(400).json({ error: 'Color inválido' });
  }
  res.status(201).json(store.assignTag({ uid, color_id, label }));
});

app.delete('/api/tags/:uid', (req, res) => {
  if (!store.deleteTag(req.params.uid)) {
    return res.status(404).json({ error: 'Chip no encontrado' });
  }
  res.status(204).end();
});

// ---- Movimientos ----

app.get('/api/movements', (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 100, 500);
  res.json(store.listMovements({
    color_id: req.query.color_id ? Number(req.query.color_id) : undefined,
    type: ['entrada', 'salida', 'ajuste'].includes(req.query.type) ? req.query.type : undefined,
    limit
  }));
});

app.post('/api/movements', (req, res) => {
  const color_id = Number(req.body.color_id);
  const type = req.body.type;
  const quantity = Number(req.body.quantity);
  const note = (req.body.note ?? '').trim();
  const source = req.body.source === 'nfc' ? 'nfc' : 'manual';

  if (!color_id) return res.status(400).json({ error: 'Falta el color' });
  if (!['entrada', 'salida', 'ajuste'].includes(type)) {
    return res.status(400).json({ error: 'Tipo inválido: usa entrada, salida o ajuste' });
  }
  if (Number.isNaN(quantity) || quantity < 0 || (type !== 'ajuste' && quantity <= 0)) {
    return res.status(400).json({ error: 'La cantidad debe ser un número mayor que 0' });
  }

  try {
    res.status(201).json(store.createMovement({ color_id, type, quantity, note, source }));
  } catch (e) {
    if (e.status) return res.status(e.status).json({ error: e.message });
    throw e;
  }
});

// ---- Dashboard ----

app.get('/api/dashboard', (req, res) => {
  res.json(store.getDashboard());
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
});

app.listen(PORT, () => {
  console.log(`Kopla Inventario corriendo en http://localhost:${PORT}`);
});
