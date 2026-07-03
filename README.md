# Kopla Inventario

Sistema de inventario de colores para Kopla Manufactures. Pensado para operarse
desde el celular: cada contenedor/rollo lleva un **chip NFC**; al escanearlo se
registra una entrada o salida en dos toques. Todo también se puede hacer
manualmente desde cualquier dispositivo.

## Qué hace

- **Inicio:** resumen del inventario — colores totales, alertas de stock bajo,
  entradas/salidas de hoy, colores más gastados y colores nuevos (últimos 30 días).
- **Escanear:** lee el chip NFC con el celular (Web NFC). Si el chip ya está
  vinculado, abre directo el registro de entrada/salida de ese color. Si es un
  chip nuevo, permite vincularlo a un color en el momento. Incluye búsqueda
  manual como alternativa.
- **Colores:** catálogo con muestra de color, material, unidad, stock actual y
  stock mínimo (dispara la alerta de "stock bajo").
- **Movimientos:** historial completo de entradas, salidas y ajustes, con
  filtros y origen (NFC o manual).

## Requisitos

- Node.js 18 o superior.
- Para NFC: **Chrome en Android** y servir la app por **HTTPS** (la Web NFC API
  no funciona en HTTP ni en iPhone; en iPhone se usa el flujo manual).
- Chips NFC recomendados: NTAG213 / NTAG215 / NTAG216 (etiquetas adhesivas
  baratas). Solo se usa el número de serie del chip, no hace falta escribirles nada.

## Cómo correrlo

```bash
npm install
npm start            # http://localhost:3000
```

Opcional, para probar con datos de ejemplo:

```bash
npm run seed
```

La base de datos es un archivo SQLite en `data/inventario.db` (se crea sola).
Para respaldarla basta copiar ese archivo.

## Despliegue (para que sea "online" y funcione el NFC)

Cualquier servicio que corra Node sirve. Dos opciones simples:

1. **Railway / Render / Fly.io:** conecta este repo, comando de inicio
   `npm start`, y agrega un volumen/disco persistente montado en `data/`
   (variable `DATA_DIR` si quieres otra ruta). El HTTPS viene incluido, que es
   lo que necesita el NFC.
2. **VPS propio:** `npm start` detrás de Caddy o Nginx con certificado
   (Let's Encrypt).

En el celular: abre la URL en Chrome, menú → **"Agregar a pantalla de inicio"**.
Queda instalada como app.

## Flujo de trabajo diario

1. Llega material nuevo → pestaña **Escanear** → acercar el chip → si es nuevo,
   vincularlo al color (o crear el color primero en **Colores**) → registrar
   **Entrada** con la cantidad.
2. Se usa material → escanear el chip del contenedor → **Salida** con la
   cantidad gastada.
3. Conteo físico / corrección → **Ajuste** con el stock real.
4. El tablero de **Inicio** muestra qué colores están por agotarse (stock ≤
   stock mínimo), cuáles son nuevos y cuáles se gastan más.

## API

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/dashboard` | Resumen para el tablero |
| GET/POST | `/api/colors` | Listar / crear colores |
| GET/PUT/DELETE | `/api/colors/:id` | Ver / editar / eliminar un color |
| GET | `/api/tags/:uid` | Color vinculado a un chip (404 si no existe) |
| POST | `/api/tags` | Vincular chip `{uid, color_id}` |
| DELETE | `/api/tags/:uid` | Desvincular chip |
| GET | `/api/movements?type=&color_id=&limit=` | Historial |
| POST | `/api/movements` | Registrar `{color_id, type: entrada\|salida\|ajuste, quantity, note?, source?}` |

Notas de negocio: una `salida` mayor al stock disponible se rechaza (HTTP 409);
`ajuste` fija el stock total al valor dado; el stock inicial de un color nuevo
queda registrado como su primera entrada.
