# Decisiones de UX/UI

Usuarios objetivo: familias de asentamientos humanos (celulares de gama baja, datos móviles limitados, alfabetización digital variable) y un distribuidor que opera desde el camión.

| Principio | Cómo se aplica |
|---|---|
| **Lenguaje del usuario** (Nielsen #2) | Español simple y local: “cilindros”, “Yape”, “número de operación”, “Mz. / Lt. / AA.HH.”, “referencia”. Sin jerga técnica. |
| **Visibilidad del estado** (#1) | Línea de tiempo de 4 pasos en el pedido; insignias de color por estado; la familia ve fecha y n.º de parada; las listas se refrescan solas cada 30 s. |
| **Prevención de errores** (#5) | Litros con atajos (200/500/1000/2000 L) y botones ±100 L, con límites mínimo/máximo visibles; teclado numérico en celular/clave/operación; el total se calcula a la vista antes de pagar; un pedido activo a la vez (se avisa antes de llenar nada); confirmación antes de cancelar; rechazo con motivos rápidos. |
| **Reconocer antes que recordar** (#6) | Acceso con celular + clave de 4 dígitos (sin correo). Número Yape con botón “Copiar”. Resumen del pedido antes de enviarlo. |
| **Flexibilidad y eficiencia** (#7) | GPS en un toque con ajuste manual del pin; atajos “Hoy / Mañana / 7 días / Este mes”; la ruta se optimiza sola y se puede reordenar con ▲▼; botón “Navegar” abre Google Maps. |
| **Diseño minimalista** (#8) | Una tarea por pantalla, flujos de 2 pasos con barra de progreso, una acción principal por vista. |
| **Ayuda a recuperarse de errores** (#9) | Mensajes del servidor en lenguaje claro (“Ese celular ya está registrado. Usa ‘Ingresar’”), errores junto al campo, aviso de sin conexión. |
| **Accesibilidad** | Objetivos táctiles ≥ 48 px, texto base 16–18 px, contraste AA, foco visible, `aria-live` en el contador, roles `tablist`/`dialog`, etiquetas en todos los campos, iconos acompañados de texto. |
| **Estética y diseño minimalista** | Sistema de diseño propio (tokens de color, tipografía, radios y sombras), iconos coherentes con texto, jerarquía clara: una cifra protagonista por tarjeta. |
| **Visualizar lo abstracto** | El tanque se llena según los litros pedidos; la fecha y hora se muestran como un ticket; la ruta como línea de paradas. |
| **Movimiento con propósito** | Animaciones cortas de aparición y del agua; se desactivan con `prefers-reduced-motion`. |
| **Ergonomía móvil** | Navegación inferior al alcance del pulgar; botones principales a todo el ancho; hoja inferior (bottom sheet) para registrar la entrega con una mano. |
