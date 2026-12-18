# AguaYa — Agua potable por camión cisterna

Prototipo funcional de **aplicación web móvil** para ordenar el abastecimiento de agua potable por camión cisterna en zonas periurbanas de Lima Metropolitana, bajo un modelo de **pedido + pago adelantado**, con **entrega priorizada por cercanía** y **ruta optimizada**.

## Roles

| Rol | Qué puede hacer |
|---|---|
| **Poblador** (familia) | Se identifica con nombre, celular (contacto) y clave de 4 dígitos, y ubica su vivienda en el mapa (GPS en un toque) con dirección y referencia. Indica **cuántos litros** necesita y elige la modalidad: **solo agua** (litros × precio por litro vigente) o **agua + limpieza de cilindro** (monto fijo adicional). Ve el **total calculado**, **paga por adelantado** (Yape/Plin/transferencia) y registra el n.º de operación. Recibe la **confirmación del registro** y luego consulta si su pedido fue **aceptado o rechazado** (con motivo), con la **fecha y hora de entrega** y su n.º de parada. |
| **Distribuidor** | Configura las **tarifas vigentes**: precio por litro y monto fijo de limpieza. Revisa los pedidos pagados y los **acepta asignando fecha y hora de atención** o los **rechaza** con motivo. Organiza las entregas aprobadas de cada día en una **ruta optimizada**: respeta la hora asignada y, dentro de cada hora, ordena por **proximidad entre viviendas** (vecino más cercano + 2‑opt); puede ajustarla y navegarla en Google Maps. Registra cada entrega con el **estado de higiene del cilindro**. **Reportes** en pantalla y en **PDF**, filtrados por **rango de fechas y estado**: litros entregados, monto facturado (agua / limpieza), litros y cobros pendientes, ticket promedio, % de rechazo, higiene y entregas por día. También descarga la **hoja de ruta en PDF**. |

## Flujo del pedido (trazable)

`por_validar` (registrado y pagado) → `confirmado` (aceptado, con fecha y hora) → `programado` (en la ruta, con n.º de parada) → `entregado`; o `rechazado` (con motivo) / `cancelado`.
Cada cambio queda registrado en la tabla `pedido_eventos` con fecha y usuario, y el poblador lo ve como línea de tiempo.

## Cuentas de prueba

| Rol | Celular | Clave |
|---|---|---|
| Distribuidor | 999000000 | 1234 |
| Poblador (pedido por validar) | 933333333 | 1234 |
| Pobladores (pedidos aceptados para hoy) | 911111111 · 922222222 · 944444444 | 1234 |

## Tecnología

- **Next.js 16** (App Router) + React 19 + Tailwind CSS 4 — interfaz *mobile‑first*.
- **Supabase (Postgres)** — toda la lógica de negocio en funciones RPC (`supabase/migrations`).
- **Leaflet + OpenStreetMap** — mapas para ubicar viviendas y ver la ruta.
- **jsPDF + autotable** — reportes y hoja de ruta exportables a PDF.
- Despliegue en **Vercel**.

## Seguridad

- Las tablas tienen RLS activo **sin políticas** y sin permisos para `anon`: nadie las lee directamente.
- La app solo llama funciones `SECURITY DEFINER` que validan un **token de sesión** (30 días) y el **rol** antes de actuar. Los montos se calculan en el servidor con la tarifa vigente (el cliente no puede alterar el precio).
- Las claves se guardan con `bcrypt` (`pgcrypto`).
- El asesor de Supabase marca estas funciones como “ejecutables por anon”: es intencional, porque son la API pública de la app y cada una verifica la sesión.

## Ejecutar en local

```bash
npm install
```

```bash
cp .env.example .env.local   # completa URL y publishable key de Supabase
```

```bash
npm run dev
```

Base de datos: aplica en orden `supabase/migrations/0001…0003` y luego `supabase/seed.sql` en un proyecto Supabase.

## Documentación del proceso

- [`docs/PROMPTS.md`](docs/PROMPTS.md): bitácora de prompts, decisiones e iteraciones (trazabilidad del desarrollo).
- [`docs/UX.md`](docs/UX.md): decisiones de usabilidad.
- [`docs/capturas/`](docs/capturas): capturas de la prueba de punta a punta y PDFs de ejemplo.
