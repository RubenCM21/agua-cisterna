# AguaYa — Agua potable por camión cisterna

Prototipo funcional de **aplicación web móvil** para ordenar el abastecimiento de agua potable por camión cisterna en zonas periurbanas de Lima Metropolitana, bajo un modelo de **pedido + pago adelantado**, con **entrega priorizada por cercanía** y **ruta optimizada**.

## Roles

| Rol | Qué puede hacer |
|---|---|
| **Poblador** (familia) | Crear cuenta con celular + clave de 4 dígitos y marcar su vivienda en el mapa (GPS en un toque). Pedir cilindros de agua y, opcionalmente, **limpieza de cilindros**. Pagar por Yape/Plin/transferencia y registrar el n.º de operación. Seguir el estado de su pedido (línea de tiempo), ver fecha y número de parada. Cancelar mientras no esté validado. |
| **Distribuidor** | Validar o rechazar pagos (con motivo). Armar la **ruta del día** ordenada por cercanía (vecino más cercano + mejora 2‑opt), ajustarla, guardarla y navegarla en Google Maps. Registrar cada entrega con el **estado de higiene del cilindro**. Administrar **tarifas** (precio por cilindro, litros por cilindro, limpieza, número Yape) y el punto de salida del camión. Ver **reportes consolidados** (volumen despachado, facturación acumulada, cobrado pendiente, higiene, entregas por día) y **exportarlos a PDF**, además de la **hoja de ruta en PDF**. |

## Flujo del pedido (trazable)

`por_validar → confirmado → programado → entregado` (o `rechazado` / `cancelado`).
Cada cambio queda registrado en la tabla `pedido_eventos` con fecha y usuario, y el poblador lo ve como línea de tiempo.

## Cuentas de prueba

| Rol | Celular | Clave |
|---|---|---|
| Distribuidor | 999000000 | 1234 |
| Poblador (pago por validar) | 933333333 | 1234 |
| Pobladores (pagos confirmados) | 911111111 · 922222222 · 944444444 | 1234 |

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

Base de datos: aplica `supabase/migrations/*.sql` y luego `supabase/seed.sql` en un proyecto Supabase.

## Documentación del proceso

- [`docs/PROMPTS.md`](docs/PROMPTS.md): bitácora de prompts, decisiones e iteraciones (trazabilidad del desarrollo).
- [`docs/UX.md`](docs/UX.md): decisiones de usabilidad.
- [`docs/capturas/`](docs/capturas): capturas de la prueba de punta a punta y PDFs de ejemplo.
