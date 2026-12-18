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

## Prompt 4 — Verificar contra la especificación de roles

> «¿cumple esto?: … ROL Poblador: … indica cuánta agua requiere su hogar (expresada en litros) y decide el nivel de servicio según las modalidades tarifarias: adquirir solo agua (cuyo costo depende del volumen solicitado y el precio por litro vigente) o sumar el servicio de mantenimiento y limpieza de cilindro (sujeto a un monto fijo adicional) … consultar posteriormente si fue aceptado o rechazado, así como la fecha y hora programada para la entrega. ROL Distribuidor: … definiendo cuánto cuesta el litro de agua y cuál es el monto fijo por mantenimiento … decidiendo en cada caso si acepta o rechaza el pedido asignando una fecha y hora de atención para aquellos que sean aprobados … módulo de reportes … litros entregados y el monto facturado … filtrados según las necesidades de seguimiento.»

**Interpretación:** auditar el prototipo requisito por requisito y corregir las brechas.

### 4.1 Auditoría

| Requisito | Antes | Después |
|---|---|---|
| Identificación, ubicación y contacto | ✅ | ✅ |
| Cantidad **en litros** | ❌ por cilindros | ✅ litros (atajos 200/500/1000/2000 L, ±100 L o escribir) |
| Precio **por litro** vigente | ❌ por cilindro | ✅ `config.precio_litro`, congelado en cada pedido |
| Limpieza como **monto fijo** | ❌ por cilindro | ✅ `config.monto_limpieza`, se suma una vez |
| Ver total, pagar por adelantado, registrar la transacción | ✅ | ✅ |
| **Confirmación** del registro | Implícita | ✅ Mensaje “Pedido #N registrado” al enviar |
| Saber si fue aceptado o rechazado | ✅ | ✅ (con motivo de rechazo en el historial) |
| **Fecha y hora** de entrega | ❌ solo fecha, asignada al armar la ruta | ✅ el distribuidor asigna fecha **y hora** al **aceptar**; el poblador las ve |
| Tarifas: precio del litro y monto fijo | ❌ | ✅ |
| Aceptar/rechazar asignando fecha y hora | ❌ | ✅ panel “¿Cuándo lo atenderás?” (Hoy/Mañana + horas frecuentes u otra hora) |
| Ruta optimizada por proximidad | ✅ | ✅ ahora respeta la hora asignada: por hora y, dentro de cada hora, por cercanía |
| Reportes en pantalla y PDF con litros y facturado | ✅ | ✅ + litros pendientes, ticket promedio, % de rechazo |
| Reportes **filtrados** | Solo fechas | ✅ fechas + estado (el filtro también se aplica al PDF) |

### 4.2 Cambios

- Migración `0003_litros_y_horario.sql`: tarifas por litro y limpieza fija; `pedidos.hora_programada`; `validar_pedido` exige fecha y hora al aceptar (y rechaza fechas pasadas); `programar_ruta` solo ordena pedidos aceptados para esa fecha; reporte con nuevos indicadores.
- Interfaz: pantalla “Pedir agua” en litros con selección de modalidad; tarjetas de aceptación con fecha/hora; ruta y hoja de ruta con la hora de cada parada; filtros por estado en reportes; tarifas con equivalencias (por cilindro de 200 L y por m³) y un ejemplo de cálculo.

### 4.3 Iteraciones

| # | Qué pasó | Cambio aplicado |
|---|---|---|
| 1 | El pedido demo “por validar” (933333333) había sido cancelado desde la web publicada. | Se conservó como historial y se creó un pedido nuevo por validar para la demo. |
| 2 | Prueba E2E: la confirmación “Pedido #N registrado” no aparecía. Next.js 16 conserva el estado de pantallas ya visitadas, así que el valor inicial no se recalculaba. | El aviso se lee en un `useEffect`, que se vuelve a ejecutar cada vez que la pantalla se muestra. |
| 3 | Prueba E2E completa | ✅ 600 L + limpieza = S/ 24.00 + S/ 15.00 = S/ 39.00 → registro confirmado → aceptado para hoy 10:00 → el poblador ve fecha y hora → ruta de 4 paradas por hora y cercanía → entrega con higiene → reporte filtrado por estado → PDFs → tarifas guardadas. |

---

## Prompt 5 — Rediseño visual

> «Podrías mejorar el diseño, se ve muy básico, ahora sí tómate tu tiempo»

**Interpretación:** crear una identidad visual propia y coherente (no solo retocar colores) sin perder la usabilidad para el público objetivo ni romper el flujo probado.

### 5.1 Sistema de diseño

| Elemento | Antes | Después |
|---|---|---|
| Marca | Emoji 💧 + texto | Logo propio (gota con ola, SVG) y logotipo “Agua**Ya**” |
| Tipografía | Fuente del sistema | Plus Jakarta Sans (legible, cálida, con cifras tabulares para montos y litros) |
| Color | `sky` de Tailwind | Paleta “océano” (azul profundo → cian) definida como tokens en `globals.css` |
| Iconos | Emojis | Set coherente (lucide): cada estado del pedido tiene su icono |
| Cabeceras | Barra azul plana | Degradado con ola y burbujas; muestran resúmenes contextuales (KPIs del día, tarifas vigentes, filtros de periodo) |
| Navegación | Barra pegada al borde | Barra flotante al alcance del pulgar; “Pedir agua” destacado |
| Carga | Spinner | Esqueletos con la forma del contenido |
| Mapa | Gotas con emoji | Marcadores propios (casa, camión, paradas numeradas) y ruta punteada con halo |
| PDF | Banda azul simple | Cabecera con la marca, franja cian y filas alternadas |

### 5.2 Pantallas con mejoras de experiencia, no solo de estilo

- **Portada:** ilustración propia del camión cisterna llegando al asentamiento; pasos numerados; señales de confianza.
- **Pedir agua:** un **tanque animado** que se llena según los litros (hace tangible una cifra abstracta); modalidades como tarjetas con precio visible; tarjeta de pago oscura que concentra la acción (monto + número Yape + Copiar).
- **Mi pedido:** tarjeta principal tipo **ticket** con fecha y hora en bloques grandes; línea de tiempo con iconos y pulso en el paso actual.
- **Pedidos (distribuidor):** resumen del día en la cabecera (por validar, entregas hoy, litros hoy); tarjetas con avatar de iniciales; panel de aceptación con chips de fecha y hora.
- **Ruta:** paradas como línea de tiempo vertical con la hora de cada una; hoja inferior para registrar la higiene con iconos de estado.
- **Reportes:** gráfico de barras de litros por día (una serie, un tono, tooltip y vista en tabla, según la guía de visualización de datos); barra de higiene con iconos + etiqueta (nunca solo color).
- **Tarifas:** vista previa “Así verá el poblador tus precios”.

### 5.3 Iteraciones (revisión visual con capturas)

| # | Qué se vio | Cambio |
|---|---|---|
| 1 | La hoja blanca de la portada tapaba las ruedas del camión. | Margen inferior en la ilustración. |
| 2 | El texto de ayuda de litros se partía (“~200 / L”). | Texto más corto: “Un cilindro común ≈ 200 L”. |
| 3 | El botón Plin seleccionado tenía poco contraste. | Degradado más oscuro (teal-600 → cyan-700). |
| 4 | Los 6 indicadores de Reportes ocupaban demasiado alto. | Tarjetas horizontales compactas (icono + cifra + etiqueta). |
| 5 | En Tarifas, “1,000 L” se partía en dos líneas. | Vista previa convertida en tabla de 3 columnas. |
| 6 | En el mapa de ruta solo se dibujaba el primer tramo. | La línea se recrea al cambiar el recorrido y el renderizador usa más margen. |
| 7 | En escritorio la ilustración terminaba en un corte recto. | Difuminado horizontal con `mask-image` en pantallas anchas. |
| 8 | La prueba E2E usaba nombres de botón con “✓”. | Se actualizaron los selectores; el flujo completo vuelve a pasar. |

---

## Cómo continuar esta bitácora

Agrega cada nuevo prompt como una sección `## Prompt N`, con: el texto del prompt, la interpretación, las decisiones y las iteraciones que generó.
