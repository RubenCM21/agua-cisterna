# Bitácora de prompts y trazabilidad del desarrollo

Este documento registra, en orden, **cada prompt del desarrollador**, cómo lo interpretó el asistente (Claude Code), las decisiones tomadas y las iteraciones que salieron de probar el resultado. Sirve para evaluar la calidad, la iteración y la trazabilidad del proceso.

---

## Prompt 1 — Preparar el entorno

> «conectate a mi github, vercel y supabase y crea una nueva repo. hare una nueva app»

**Interpretación:** verificar el acceso a las tres plataformas antes de escribir código y preparar un repositorio vacío.

**Acciones y resultado**
1. Vercel: cuenta verificada (plan Hobby, un equipo personal).
2. Supabase: organización verificada (plan gratuito, 3 proyectos existentes).
3. GitHub: se ofreció el formulario para crear el repositorio (la creación la confirma el dueño de la cuenta). Finalmente el desarrollador creó `RubenCM21/agua-cisterna` (ver Prompt 3).

---

## Prompt 2 — El caso del prototipo

> «en diversas zonas periurbanas y marginales de lima metropolitana, la ausencia de agua potable y alcantarillado obliga a las familias a abastecerse mediante camiones cisterna … construir un prototipo funcional de aplicación web móvil … modelo de requerimiento y pago adelantado, priorizando la entrega por proximidad geográfica y optimización de recorrido … familias solicitar agua y opcionalmente limpieza/mantenimiento de cilindros … operador/distribuidor administrar tarifas, validar pedidos, programar entregas, ordenar la ruta y emitir reportes consolidados en pantalla y exportables a PDF … Hay dos roles: poblador y distribuidor. Recuerda seguir las reglas del UX UI … hazlo lo más práctico posible siguiendo las reglas de usabilidad.»

### 2.1 Análisis del problema → requisitos

| Dolor descrito | Requisito derivado | Dónde se resuelve |
|---|---|---|
| Esquema informal e impredecible, sobrecostos | Tarifa pública fijada por el distribuidor; el precio se calcula en el servidor y queda congelado en el pedido | `config`, `crear_pedido` |
| Pagos anticipados no centralizados | Pedido con método de pago y n.º de operación; bandeja “Validar” para el distribuidor | `/poblador/pedir`, `/distribuidor` |
| Largas esperas, desorden en la entrega | La familia ve fecha y n.º de parada; el chofer tiene ruta numerada | `programar_ruta`, `/poblador`, `/distribuidor/ruta` |
| Pedidos no ordenados geográficamente | Vivienda geolocalizada (GPS + pin) y ruta por cercanía (vecino más cercano + 2‑opt) | `src/lib/ruta.ts` |
| Sin control del volumen ni facturación | Reporte de litros, cilindros, facturación acumulada y cobrado pendiente | `reporte`, `/distribuidor/reportes` |
| Sin control de higiene de cilindros | Servicio opcional de limpieza + registro del estado del cilindro en cada entrega | `marcar_entregado`, reporte de higiene |
| Falta de trazabilidad | Historial de eventos por pedido (quién, qué, cuándo) | `pedido_eventos`, línea de tiempo |
| Exportar reportes | PDF del reporte consolidado y de la hoja de ruta | `src/lib/pdf.ts` |

### 2.2 Decisiones de arquitectura (y por qué)

| Decisión | Alternativa descartada | Motivo |
|---|---|---|
| Acceso con **celular + clave de 4 dígitos** | Correo + contraseña de Supabase Auth | Muchas familias no usan correo; el celular es su identidad (Yape). Además Supabase exige confirmar correos. |
| Lógica en **funciones RPC de Postgres** con token de sesión | Consultas directas a tablas con RLS | Un solo lugar para reglas de negocio (precios, transiciones de estado, permisos por rol); las tablas quedan cerradas al público. |
| **Ruta abierta** desde la base, vecino más cercano + 2‑opt | API de rutas de terceros | Funciona sin costo ni llaves externas; prioriza la vivienda más próxima como pide el caso; el chofer navega con Google Maps. |
| **PDF en el navegador** (jsPDF) | Generar PDF en el servidor | Sin infraestructura adicional y funciona en el celular del distribuidor. |
| **Leaflet + OpenStreetMap** | Google Maps JS | Sin llave de API ni facturación. |
| Next.js con pantallas de cliente | Renderizado en servidor | Las pantallas dependen de la sesión guardada en el celular; se usa `use(browser())` para no prerenderizarlas. |

### 2.3 Iteraciones durante el desarrollo

| # | Qué pasó | Cambio aplicado |
|---|---|---|
| 1 | Supabase rechazó crear el proyecto: límite de 2 proyectos gratuitos activos. | Se consultó al desarrollador; se pausó `agent-gloria` y se creó `agua-cisterna` (región São Paulo, la más cercana a Lima). |
| 2 | Pruebas SQL como rol `anon`: login, permisos por rol, pedido duplicado y acceso directo a tablas. | Todo se comportó como se esperaba (tabla directa → *permission denied*). |
| 3 | El reporte filtraba fechas en UTC. | Se filtra por fecha en zona `America/Lima`. |
| 4 | Build: Next.js 16 marcó `Date.now()` durante el prerender. | Las secciones con sesión se envuelven en `SoloNavegador` (`use(browser())` + `Suspense`). |
| 5 | Revisión visual (capturas): la tarjeta azul de facturación salía con fondo blanco y texto ilegible. | `Tarjeta` ya no impone `bg-white` cuando se le pasa otro fondo. |
| 6 | Revisión visual: las pestañas “Por validar / Por programar / Programados” se partían en dos líneas. | Etiquetas cortas: “Validar / Programar / En ruta”. |
| 7 | Revisión de usabilidad: un poblador con pedido activo podía llenar el formulario y recién al final ver el error. | La pantalla “Pedir agua” avisa desde el inicio y lleva a “Ver mi pedido” (prevención de errores). |
| 8 | Asesor de seguridad de Supabase: funciones `SECURITY DEFINER` ejecutables por `anon`. | Es intencional (API pública que valida token y rol); documentado en el README. Las funciones internas (`_usuario`, `_distribuidor`, …) no son ejecutables desde fuera. |

### 2.4 Verificación de punta a punta (Playwright, viewport de celular)

Registro (con validación) → pedido de 3 cilindros + limpieza (total S/ 39.00 = 3×8 + 3×5) → pago por Plin → clave incorrecta rechazada → distribuidor aprueba pago → ruta optimizada (4 paradas, 3.2 km) y guardada → PDF de hoja de ruta → la familia ve “Entrega programada, parada #2” → entrega registrada con higiene “Necesita limpieza” → reporte y PDF → un poblador que intenta entrar al panel del distribuidor es redirigido. Capturas en `docs/capturas/`.

---

## Prompt 3 — Publicar el código

> «I made the public GitHub repository RubenCM21/agua-cisterna … Please add it to this session with add_repo, and go on with what I asked. It's new, so push to its default branch, with no pull request.»

**Interpretación:** conectar el repositorio creado por el desarrollador, subir el prototipo directamente a `main` (sin PR) y completar el despliegue en Vercel pendiente del Prompt 1.

**Acciones**
1. Se conectó y clonó `RubenCM21/agua-cisterna` (solo tenía un README).
2. Se copió el prototipo encima del commit inicial (conservando su historia), se renombró el paquete a `agua-cisterna` y se verificó el build.
3. Push directo a `main`.
4. Proyecto de Vercel enlazado al repositorio, con las variables públicas de Supabase (URL y *publishable key*); cada push a `main` se despliega solo.

---

## Cómo continuar esta bitácora

Agrega cada nuevo prompt como una sección `## Prompt N`, con: el texto del prompt, la interpretación, las decisiones y las iteraciones que generó.
