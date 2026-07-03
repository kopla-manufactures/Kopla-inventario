/* Datos de ejemplo para probar el sistema: node scripts/seed.js */
import { createColor, createMovement, listColors } from '../src/db.js';

if (listColors().length > 0) {
  console.log('La base ya tiene colores; no se agregan datos de ejemplo.');
  process.exit(0);
}

const colores = [
  { name: 'Rojo carmín',   hex: '#c0392b', material: 'PLA',    unit: 'kg', stock: 4.5, min_stock: 1 },
  { name: 'Azul cobalto',  hex: '#2255aa', material: 'PLA',    unit: 'kg', stock: 0.8, min_stock: 1 },
  { name: 'Negro mate',    hex: '#1a1a1a', material: 'PETG',   unit: 'kg', stock: 6,   min_stock: 2 },
  { name: 'Blanco hueso',  hex: '#f2ede4', material: 'PLA',    unit: 'kg', stock: 3,   min_stock: 1 },
  { name: 'Verde oliva',   hex: '#6b8e23', material: 'Resina', unit: 'L',  stock: 2,   min_stock: 0.5 }
];

for (const c of colores) createColor(c);

const byName = Object.fromEntries(listColors().map((c) => [c.name, c]));
const rojo = byName['Rojo carmín'];
const negro = byName['Negro mate'];
createMovement({ color_id: rojo.id,  type: 'salida', quantity: 0.5, note: 'Pedido #101', source: 'manual' });
createMovement({ color_id: negro.id, type: 'salida', quantity: 1,   note: 'Pedido #102', source: 'manual' });

console.log('Datos de ejemplo creados: 5 colores y 2 salidas.');
