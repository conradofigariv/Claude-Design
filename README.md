# Handoff: Dashboard Inventario de Transformadores

## Overview
Dashboard operativo en tema oscuro para visualizar el inventario de transformadores de una distribuidora eléctrica. Muestra KPIs principales, promedios de stock por nivel de tensión, salud del inventario (gauge) y variación neta mensual (histórico de 16 meses). Incluye filtros globales (año, mes, potencia, relación, fases, zona) y un indicador de datos en vivo.

## About the Design Files
Los archivos en este bundle son **referencias de diseño creadas en HTML + React (vía Babel standalone)** — prototipos que muestran el look y comportamiento intencional, no código de producción para copiar directamente. La tarea es **recrear estos diseños en el entorno del codebase destino** (React, Vue, Angular, etc.) usando sus patrones y librerías establecidas. Si no hay un entorno aún, elegir el framework más apropiado e implementar ahí.

Recomendación: si el codebase usa React, la traducción es casi directa (los componentes están escritos en JSX idiomático). Si usa otra librería, mantener la estructura componente-por-componente.

## Fidelity
**Alta fidelidad (hifi).** Los colores, tipografías, espaciados, animaciones y micro-interacciones están definidos con precisión. Recrear pixel-perfect usando las librerías existentes del codebase (tokens, componentes de UI, sistema de grilla, animaciones).

## Screens / Views

Hay una sola vista compuesta por 5 zonas verticales:

### 1. TopBar
- **Altura**: ~60px, padding `20px 28px 0`
- **Izquierda**: eyebrow "OPERACIONES / INVENTARIO" (11px, 600, letter-spacing .12em, color `--fg-muted`) + H1 "Resumen del inventario de transformadores" (20px, 600, letter-spacing -.01em)
- **Derecha**: botón "Alarmas" (ghost, con pill rojo mostrando cuenta "3") + botón "Actualizar" (primary con accent índigo, gira 360° al click)

### 2. Barra de filtros
- Padding `16px 28px 0`, flex wrap, gap 8px
- 6 chips de filtro: Año · Mes · Potencia · Relación · Fases · Zona. Cada chip: label pequeño (11px, muted) + value (13px) + chevron. Estado activo: fondo `--bg-3`, borde `--line-strong`, chevron rotado 180°, ring expandible al click.
- A la derecha: indicador "Datos en vivo · hace 2 min" con dot verde que pulsa (animación infinita 2s).

### 3. Grid de 4 KPIs
- Grid `repeat(4, minmax(0, 1fr))`, gap `var(--gap)` (16px confortable, 12px compact)
- Cada tarjeta: 
  - Label (11px, uppercase, .08em tracking, color `--fg-dim`)
  - Pill de delta a la derecha (MoM)
  - Valor grande (34px, 600, letter-spacing -.02em) + sub-label (12px muted)
  - Sparkline debajo (120×34 viewBox, se dibuja con stroke-dasharray en 900ms)
  - Tone por KPI: Stock Bruto = `--fg`, Pendientes de Retiro = `--neg`, Stock Neto = `--pos`, Variación Neta = `--neg`
- Hover: lift -2px, borde más fuerte, sombra `0 8px 24px -12px oklch(0 0 0 / .5)`

Datos mock:
- Stock Bruto 67 · spark `[42, 48, 55, 51, 58, 63, 61, 65, 67]` · delta `+3.1% MoM`
- Pendientes de Retiro 0 · spark `[3, 2, 1, 2, 1, 0, 1, 0, 0]` · delta `Sin cola`
- Stock Neto 67 · spark `[39, 46, 54, 49, 57, 63, 60, 65, 67]` · delta `+2.8% MoM`
- Variación Neta Mensual −144 · spark `[80, 40, 120, -40, 200, 60, -30, -90, -144]` · delta `−66% MoM`

### 4. Promedios por tensión + Salud del inventario (dos columnas 1fr 1fr)

**Card "Promedios por tensión"** (left):
- Header: title "PROMEDIOS POR TENSIÓN" + subtitle "Stock real vs. meta histórica" + pill "Móvil 12m"
- 3 filas, cada una con grid `40px 1fr auto`:
  - Chip cuadrado 40×40, radius 10, con icono rayo. Hue varía: indigo (265), blue (230), violet (305). Fondo `oklch(0.72 0.16 <hue> / 0.16)`, color `oklch(0.72 0.16 <hue>)`, borde a 33% alpha.
  - Centro: label + sub + barra de progreso 4px (progresa de 0 a `min(100, value/(target*1.15)*100)%` con gradient)
  - Derecha: valor (22px, 600) + "meta XXX" (11px mono)
- Filas:
  - Stock Real Promedio · Todas las tensiones · valor 237.2 · meta 237 · indigo
  - Promedio 13.2 / 0.4 kV · Red de baja tensión · valor 204.4 · meta 204 · blue
  - Promedio 33 / 0.4 kV · Red de alta tensión · valor 32.8 · meta 33 · violet
- Footer: "Planilla · 20/03/26" (izq) · "Vista · GerenteNorte" (der), 11px, color `--fg-faint`

**Card "Salud del inventario"** (right):
- Header: title + subtitle "Stock actual vs. promedio histórico" + pill rojo "Bajo el umbral"
- Gauge SVG (viewBox 280×190):
  - Arco de 240° (desde -210° a 30°)
  - 3 segmentos: rojo (0–33%), ámbar (33–66%), verde (66–100%)
  - Track gris `--bg-3` de fondo, strokes de 14px
  - 9 ticks radiales
  - Aguja que barre desde 0% hasta el valor real en 1.4s (ease-out cubic). Sombra drop-shadow blanca sutil.
  - Pivote: círculo 7px con fondo `--bg-0` y borde 2px `--fg`
  - Texto central: valor `%` grande (30px, 600, tabular-nums) + estado "CRÍTICO" (11px, muted)
- Leyenda inferior con tres cuadrados (crítico/medio/sano)
- Valor mock: **28.2%**

### 5. Card "Variación neta mensual"
- Header: title + subtitle "Stock neto vs. mes anterior · últimos 16 meses" + leyenda (verde ingreso / rojo retiro)
- Gráfico de barras SVG (viewBox 1000×280, preserveAspectRatio none)
- Ejes:
  - Grid horizontal a -scale, -scale/2, 0, +scale/2, +scale (dashed 3 4, salvo la línea cero que es sólida y más fuerte)
  - Escala se redondea a múltiplos de 200 arriba del maxAbs
  - Labels del eje Y en JetBrains Mono 10px, muted
- Barras: width `min(slot*0.55, 28)`, radius 3, verdes si val ≥ 0, rojas si < 0
- Crecen desde la línea cero al entrar en viewport (IntersectionObserver), staggered (cada barra comienza a animar a 40% del progreso * (i/n), dura el 60% restante)
- Hover por barra: brightness 1.15, tooltip flotante arriba-derecha con mes + valor
- Labels del eje X: mes + año (10px, Inter), resaltado al hover

16 puntos de datos desde "Dic 2024" a "Mar 2026" (ver `app.jsx` → `VARIACION`).

### Footer meta
- Flex justify-between, padding `18px 28px 0`, 11px, color `--fg-faint`
- Izq: "Actualizado cada 15 min · fuente: SAP PM / GIS"
- Der: "v2.3 · Dashboard Operaciones"

### Panel de Tweaks (opcional, no requerido en producción)
Los archivos incluyen un panel de ajustes para cambiar densidad (compacta/confortable) y toggle de sparklines. Es una herramienta de prototipado — no trasladar a producción salvo que se quiera exponer preferencias.

## Interactions & Behavior

### Animaciones de entrada (al montar)
- Todo usa `easeOutCubic` o `easeOutQuint`. Respetar `prefers-reduced-motion: reduce` (ya implementado — todas las animaciones caen a 0.001ms).
- TopBar: fade + translateY(6px → 0) con 80ms de stagger entre título y botones
- KPIs: fade + translateY(14px → 0), stagger 70ms entre tarjetas, delay base 80ms
- Valores numéricos: count-up de 0 al valor real (1100ms, delay `120 + idx*90`ms). Floats se muestran con 1 decimal; ints con `toLocaleString("es-AR")`.
- Sparklines: stroke-dasharray animado (dur 900ms, delay `200 + idx*90`ms). El fill se desvanece con el mismo progreso. El dot final empieza a "respirar" (radius 2.4→3.4→2.4) cuando p > 0.98.
- Promedios + Salud cards: fade + translateY(16px → 0), delay 450ms / 520ms
- Gauge needle: count-up del valor en 1400ms, delay 300ms. La aguja se recalcula en cada frame según el valor animado.
- Barras de progreso en promedios: animan width desde 0 a `pct%` en 1000ms, delay `300 + idx*120`ms
- Bar chart: fade-in del grid primero (opacidad `min(1, p*2)`), luego barras staggered por índice

### Interacciones (hover/click)
- **KPI cards**: clase `.lift` → translateY(-2px), borde más fuerte, sombra. Transition 250ms cubic-bezier(.2,.7,.2,1).
- **Filtros**: chip activo toggle al click. Ring expansivo se monta 0.45s (`ringOut` keyframe). Chevron rota 180°.
- **Botón Actualizar**: gira 360° al click (`spin` keyframe, 800ms). Sheen animado al hover (gradient que atraviesa).
- **Botón Alarmas**: la campana sacude al hover (`bellShake` keyframe, 550ms).
- **Filas de promedios**: icon-chip escala 1.08 + rota -4° al hover de la fila. Barra glow al hover. Al click, el chip emite un ring pulse.
- **Barras del chart**: brightness 1.15 al hover, tooltip flotante con fade-up.
- **Dot de "datos en vivo"**: pulso continuo `pulseDot` (2s ease-in-out infinite), box-shadow expandible.
- **Último dot de sparkline**: respira con `animate` SVG una vez que la entrada completa.

### Navegación
No hay navegación multi-página en esta vista. Los filtros son toggles visuales únicamente — en producción deberían disparar data fetch con debounce.

## State Management
- `activeFilter`: string | null — qué chip de filtro está expandido. En producción debería ser un objeto con los valores seleccionados por cada filtro.
- `tweaks`: objeto `{density, showSparklines, barStyle}` — si se porta el panel. Persiste vía localStorage o backend de preferencias.
- `hover` (en BarChart): número | null — índice de barra hovereada. Local al componente.
- `seen` (via IntersectionObserver): boolean one-shot para disparar animaciones cuando el chart entra en viewport.

Todo el resto es derivado / efímero. Para producción integrar:
- Fetch de inventario filtrado (paginación no es necesaria, 16 meses cabe en memoria)
- Poll cada 15 minutos (la UI lo anuncia)
- Loading skeletons en tarjetas mientras llega data
- Empty state si no hay datos para la combinación de filtros

## Design Tokens

### Colores (todos en oklch)
```css
/* Surfaces - cool dark, very low chroma */
--bg-0: oklch(0.16 0.012 265);    /* page bg */
--bg-1: oklch(0.19 0.015 265);    /* card bg */
--bg-2: oklch(0.22 0.018 265);    /* elevated */
--bg-3: oklch(0.26 0.020 265);    /* track / chip bg */
--line: oklch(0.30 0.020 265);    /* default border */
--line-strong: oklch(0.38 0.025 265);

/* Text */
--fg: oklch(0.97 0.005 265);
--fg-dim: oklch(0.78 0.015 265);
--fg-muted: oklch(0.60 0.018 265);
--fg-faint: oklch(0.45 0.020 265);

/* Accents — mantener lightness 0.72 y chroma 0.16 para que "rimen" */
--accent:      oklch(0.72 0.16 265);        /* indigo */
--accent-soft: oklch(0.72 0.16 265 / 0.18);
--pos:         oklch(0.74 0.16 152);        /* green */
--pos-soft:    oklch(0.74 0.16 152 / 0.18);
--neg:         oklch(0.68 0.19 25);         /* red */
--neg-soft:    oklch(0.68 0.19 25 / 0.20);
--warn:        oklch(0.80 0.15 85);         /* amber */
--warn-soft:   oklch(0.80 0.15 85 / 0.18);
```

### Radios
- `--radius-sm: 6px`, `--radius: 10px`, `--radius-lg: 14px`

### Spacing
- `--gap: 16px` (comfortable) / `12px` (compact)
- `--pad: 18px` (comfortable) / `14px` (compact)
- `--card-pad: 20px` (comfortable) / `14px` (compact)
- Padding horizontal de secciones: `28px`

### Tipografía
- **Inter** (400, 500, 600, 700) — texto general
- **JetBrains Mono** (400, 500) — valores numéricos secundarios ("meta 237", etiquetas del eje Y)
- Uso de `font-variant-numeric: tabular-nums` en toda cifra (clase `.num`)
- `font-feature-settings: "cv11","ss01","ss03"` en body

### Shadows
- Card hover: `0 8px 24px -12px oklch(0 0 0 / .5), 0 2px 0 0 oklch(1 0 0 / .03) inset`
- Tooltip: `0 8px 24px -12px oklch(0 0 0 / .6)`

### Easings
- `easeOutCubic` — cards, count-ups, progreso general
- `easeOutQuint` — sparkline draw, bar chart entry
- `cubic-bezier(.2,.7,.2,1)` — hover transitions

## Assets
- Todos los iconos son SVG inline definidos en `app.jsx` → objeto `Icon`: `refresh`, `bell`, `chev`, `bolt`, `heart`, `bars`, `arrow`
- No hay imágenes externas. Fuentes cargadas desde Google Fonts.
- No hay logos ni branding — neutral para cualquier distribuidora.

## Files
- `Dashboard Inventario.html` — shell HTML con tokens CSS, keyframes, imports React/Babel
- `app.jsx` — toda la app React (componentes, data mock, animaciones)
- `tweaks-panel.jsx` — helper del panel de tweaks (opcional, solo para prototipado)

Los datos están hardcoded en `app.jsx`:
- `FILTERS` (línea ~82): filtros globales
- `KPIS` (línea ~93): 4 tarjetas de KPI
- `PROMEDIOS` (línea ~102): 3 filas de promedios
- `VARIACION` (línea ~108): 16 meses del chart
- `GAUGE_VALUE` (línea ~126): valor del gauge

Reemplazar con llamadas a la API real, manteniendo la forma de los objetos.
