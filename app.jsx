/* global React, ReactDOM, TweaksPanel, useTweaks, TweakSection, TweakRadio, TweakToggle, TweakSelect */
const { useState, useMemo, useEffect, useRef, useLayoutEffect } = React;

/* ============================================================
   ANIMATION UTILS
   ============================================================ */
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeOutQuint = (t) => 1 - Math.pow(1 - t, 5);
const easeOutBack  = (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

/** Animate a numeric value from 0 (or from prev) to `target` over `dur` ms. */
function useCountUp(target, dur = 900, delay = 0) {
  const [v, setV] = useState(0);
  const fromRef = useRef(0);
  useEffect(() => {
    let raf, to;
    const from = fromRef.current;
    const start = () => {
      const t0 = performance.now();
      const step = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        const k = easeOutCubic(p);
        setV(from + (target - from) * k);
        if (p < 1) raf = requestAnimationFrame(step);
        else fromRef.current = target;
      };
      raf = requestAnimationFrame(step);
    };
    to = setTimeout(start, delay);
    return () => { clearTimeout(to); cancelAnimationFrame(raf); };
  }, [target, dur, delay]);
  return v;
}

/** Returns a progress 0→1 over dur ms after mount, delayed by `delay`. */
function useEnter(dur = 600, delay = 0) {
  const [p, setP] = useState(0);
  useEffect(() => {
    let raf, to;
    to = setTimeout(() => {
      const t0 = performance.now();
      const step = (now) => {
        const k = Math.min(1, (now - t0) / dur);
        setP(k);
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }, delay);
    return () => { clearTimeout(to); cancelAnimationFrame(raf); };
  }, []);
  return p;
}

/** IntersectionObserver-based "in view" flag (one-shot). */
function useInView(opts = { threshold: 0.15 }) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!ref.current || seen) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setSeen(true); io.disconnect(); }
    }, opts);
    io.observe(ref.current);
    return () => io.disconnect();
  }, [seen]);
  return [ref, seen];
}

/** Reveal wrapper — fades + slides up when mounted. */
function Reveal({ delay = 0, y = 10, children, style }) {
  const p = useEnter(500, delay);
  return (
    <div style={{
      opacity: p,
      transform: `translateY(${(1 - p) * y}px)`,
      transition: "opacity .05s linear",
      willChange: "transform, opacity",
      ...style,
    }}>{children}</div>
  );
}

/* ============================================================
   DATA
   ============================================================ */
const FILTERS = [
  { key: "anio",     label: "Año",      value: "2025" },
  { key: "mes",      label: "Mes",      value: "Marzo" },
  { key: "potencia", label: "Potencia", value: "Todas" },
  { key: "relacion", label: "Relación", value: "Todas" },
  { key: "fases",    label: "Fases",    value: "Trifásico" },
  { key: "zona",     label: "Zona",     value: "Norte" },
];

const KPIS = [
  { key: "bruto",    label: "Stock Bruto",           value: 67,   tone: "fg",  sub: "Total registrado", spark: [42, 48, 55, 51, 58, 63, 61, 65, 67] },
  { key: "retiro",   label: "Pendientes de Retiro",  value: 0,    tone: "neg", sub: "En cola",           spark: [3, 2, 1, 2, 1, 0, 1, 0, 0] },
  { key: "neto",     label: "Stock Neto",            value: 67,   tone: "pos", sub: "Disponible",        spark: [39, 46, 54, 49, 57, 63, 60, 65, 67] },
  { key: "variacion",label: "Variación Neta Mensual",value: -144, tone: "neg", sub: "vs. mes anterior",  spark: [80, 40, 120, -40, 200, 60, -30, -90, -144] },
];

const PROMEDIOS = [
  { label: "Stock Real Promedio", sub: "Todas las tensiones", value: 237.2, target: 237, color: "indigo" },
  { label: "Promedio 13.2 / 0.4 kV", sub: "Red de baja tensión", value: 204.4, target: 204, color: "blue" },
  { label: "Promedio 33 / 0.4 kV",  sub: "Red de alta tensión", value: 32.8, target: 33, color: "violet" },
];

const VARIACION = [
  { mes: "Dic 2024", val: 0 },
  { mes: "Ene 2025", val: 397 },
  { mes: "Feb 2025", val: -68 },
  { mes: "Mar 2025", val: 301 },
  { mes: "Abr 2025", val: -178 },
  { mes: "May 2025", val: 580 },
  { mes: "Jun 2025", val: 484 },
  { mes: "Jul 2025", val: 372 },
  { mes: "Ago 2025", val: 521 },
  { mes: "Sep 2025", val: -145 },
  { mes: "Oct 2025", val: 257 },
  { mes: "Nov 2025", val: -320 },
  { mes: "Dic 2025", val: -412 },
  { mes: "Ene 2026", val: -388 },
  { mes: "Feb 2026", val: -65 },
  { mes: "Mar 2026", val: -144 },
];

const GAUGE_VALUE = 28.2;

/* ============================================================
   ICONS
   ============================================================ */
const Icon = {
  refresh: (p) => (
    <svg viewBox="0 0 16 16" fill="none" width="14" height="14" {...p}>
      <path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2.5v3h-3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  bell: (p) => (
    <svg viewBox="0 0 16 16" fill="none" width="14" height="14" {...p}>
      <path d="M4 6.5a4 4 0 1 1 8 0V10l1.2 1.8H2.8L4 10V6.5ZM6.5 13.5a1.5 1.5 0 0 0 3 0" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  chev: (p) => (
    <svg viewBox="0 0 16 16" fill="none" width="10" height="10" {...p}>
      <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  bolt: (p) => (
    <svg viewBox="0 0 16 16" fill="none" width="14" height="14" {...p}>
      <path d="M9 1.5 3.5 9h3.5L6 14.5 12.5 7H9V1.5Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" fill="currentColor" fillOpacity=".12"/>
    </svg>
  ),
  heart: (p) => (
    <svg viewBox="0 0 16 16" fill="none" width="14" height="14" {...p}>
      <path d="M8 13.5s-5-3-5-7a2.5 2.5 0 0 1 5-.8 2.5 2.5 0 0 1 5 .8c0 4-5 7-5 7Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/>
    </svg>
  ),
  bars: (p) => (
    <svg viewBox="0 0 16 16" fill="none" width="14" height="14" {...p}>
      <path d="M3 13V8M8 13V3M13 13V6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
    </svg>
  ),
  arrow: (p) => (
    <svg viewBox="0 0 12 12" width="10" height="10" fill="none" {...p}>
      <path d="M3 3h6v6M3 9l6-6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
};

/* ============================================================
   PRIMITIVES
   ============================================================ */
function Card({ title, subtitle, right, children, pad = true, style }) {
  return (
    <section style={{
      background: "var(--bg-1)",
      border: "1px solid var(--line)",
      borderRadius: "var(--radius-lg)",
      display: "flex",
      flexDirection: "column",
      minWidth: 0,
      overflow: "hidden",
      ...style,
    }}>
      {(title || right) && (
        <header style={{
          display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12,
          padding: "14px var(--card-pad) 0",
        }}>
          <div style={{ minWidth: 0 }}>
            {title && <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: ".08em", textTransform: "uppercase", color: "var(--fg-dim)" }}>{title}</div>}
            {subtitle && <div style={{ fontSize: 12, color: "var(--fg-muted)", marginTop: 3 }}>{subtitle}</div>}
          </div>
          {right && <div>{right}</div>}
        </header>
      )}
      <div style={{ padding: pad ? "var(--card-pad)" : 0, flex: 1, minWidth: 0 }}>
        {children}
      </div>
    </section>
  );
}

function Pill({ tone = "muted", children }) {
  const map = {
    muted: { bg: "var(--bg-3)", fg: "var(--fg-dim)", br: "var(--line)" },
    pos:   { bg: "var(--pos-soft)", fg: "var(--pos)", br: "transparent" },
    neg:   { bg: "var(--neg-soft)", fg: "var(--neg)", br: "transparent" },
    warn:  { bg: "var(--warn-soft)", fg: "var(--warn)", br: "transparent" },
    acc:   { bg: "var(--accent-soft)", fg: "var(--accent)", br: "transparent" },
  };
  const s = map[tone] || map.muted;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 4,
      padding: "2px 8px", borderRadius: 999,
      background: s.bg, color: s.fg, border: `1px solid ${s.br}`,
      fontSize: 11, fontWeight: 500, letterSpacing: ".02em",
    }}>{children}</span>
  );
}

/* ============================================================
   FILTERS
   ============================================================ */
function FilterChip({ label, value, active, onClick }) {
  const [pulse, setPulse] = useState(false);
  return (
    <button
      onClick={() => { setPulse(false); requestAnimationFrame(() => setPulse(true)); onClick(); setTimeout(() => setPulse(false), 500); }}
      className={"press" + (active ? " filter-chip-active" : "")}
      style={{
        display: "inline-flex", alignItems: "center", gap: 8,
        padding: "8px 12px",
        background: active ? "var(--bg-3)" : "var(--bg-1)",
        border: `1px solid ${active ? "var(--line-strong)" : "var(--line)"}`,
        borderRadius: 8,
        color: "var(--fg)",
        fontSize: 13,
        position: "relative",
      }}
    >
      <span style={{ color: "var(--fg-muted)", fontSize: 11, fontWeight: 500 }}>{label}</span>
      <span style={{ fontWeight: 500 }}>{value}</span>
      <Icon.chev style={{ color: "var(--fg-faint)", transform: active ? "rotate(180deg)" : "none", transition: "transform .25s" }} />
      <span className={"chip-ring" + (pulse ? " on" : "")} />
    </button>
  );
}

function TopBar() {
  const [spinning, setSpinning] = useState(false);
  return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "20px 28px 0",
    }}>
      <Reveal delay={0} y={6}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: ".12em", textTransform: "uppercase", color: "var(--fg-muted)" }}>Operaciones / Inventario</div>
          <h1 style={{ margin: "4px 0 0", fontSize: 20, fontWeight: 600, letterSpacing: "-.01em" }}>
            Resumen del inventario de transformadores
          </h1>
        </div>
      </Reveal>
      <Reveal delay={80} y={6}>
        <div style={{ display: "flex", gap: 10 }}>
          <button className="press bell-wrap" style={btnGhost}>
            <Icon.bell /> Alarmas <Pill tone="neg">3</Pill>
          </button>
          <button
            className={"press sheen spin-on-click" + (spinning ? " spinning" : "")}
            style={btnPrimary}
            onClick={() => { setSpinning(false); requestAnimationFrame(() => setSpinning(true)); setTimeout(() => setSpinning(false), 800); }}
          >
            <Icon.refresh /> Actualizar
          </button>
        </div>
      </Reveal>
    </div>
  );
}

const btnGhost = {
  display: "inline-flex", alignItems: "center", gap: 8,
  padding: "8px 14px", background: "var(--bg-1)",
  border: "1px solid var(--line)", borderRadius: 8,
  color: "var(--fg)", fontSize: 13,
};
const btnPrimary = {
  display: "inline-flex", alignItems: "center", gap: 8,
  padding: "8px 14px", background: "var(--accent-soft)",
  border: "1px solid oklch(0.72 0.16 265 / 0.45)", borderRadius: 8,
  color: "var(--fg)", fontSize: 13, fontWeight: 500,
};

/* ============================================================
   KPI CARD WITH SPARKLINE
   ============================================================ */
function Sparkline({ data, tone = "acc", height = 34, delay = 0 }) {
  const w = 120;
  const h = height;
  const pathRef = useRef(null);
  const [len, setLen] = useState(0);
  const p = useEnter(900, delay);

  if (!data || !data.length) return <div style={{ height }} />;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const step = w / (data.length - 1);
  const pts = data.map((v, i) => [i * step, h - ((v - min) / range) * (h - 4) - 2]);
  const path = pts.map((pp, i) => `${i === 0 ? "M" : "L"}${pp[0].toFixed(1)},${pp[1].toFixed(1)}`).join(" ");
  const area = `${path} L${w},${h} L0,${h} Z`;
  const color = tone === "pos" ? "var(--pos)" : tone === "neg" ? "var(--neg)" : "var(--accent)";
  const fill = tone === "pos" ? "var(--pos-soft)" : tone === "neg" ? "var(--neg-soft)" : "var(--accent-soft)";

  useLayoutEffect(() => {
    if (pathRef.current) setLen(pathRef.current.getTotalLength());
  }, [path]);

  const last = pts[pts.length - 1];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={h} preserveAspectRatio="none" style={{ display: "block", overflow: "visible" }}>
      <path d={area} fill={fill} opacity={easeOutCubic(p)} />
      <path ref={pathRef} d={path} fill="none" stroke={color} strokeWidth="1.5"
        strokeLinejoin="round" strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        strokeDasharray={len}
        strokeDashoffset={len * (1 - easeOutQuint(p))}
      />
      <circle cx={last[0]} cy={last[1]} r={p > 0.98 ? 2.4 : 0} fill={color}>
        {p > 0.98 && <animate attributeName="r" values="2.4;3.4;2.4" dur="2s" repeatCount="indefinite" />}
      </circle>
    </svg>
  );
}

function KpiCard({ label, value, tone, sub, spark, delta, idx = 0 }) {
  const valColor = tone === "pos" ? "var(--pos)" : tone === "neg" ? "var(--neg)" : "var(--fg)";
  const animatedVal = useCountUp(value, 1100, 120 + idx * 90);
  const display = Math.abs(value) < 10 ? animatedVal.toFixed(1) : Math.round(animatedVal).toLocaleString("es-AR");
  return (
    <Reveal delay={80 + idx * 70} y={14}>
      <div className="lift" style={{
        background: "var(--bg-1)",
        border: "1px solid var(--line)",
        borderRadius: "var(--radius-lg)",
        padding: "16px 18px",
        display: "flex", flexDirection: "column", gap: 10,
        position: "relative", overflow: "hidden",
        cursor: "pointer",
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: ".08em", textTransform: "uppercase", color: "var(--fg-dim)" }}>{label}</div>
          {delta && <Pill tone={delta.tone}>{delta.label}</Pill>}
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
          <div className="num" style={{ fontSize: 34, fontWeight: 600, letterSpacing: "-.02em", color: valColor, lineHeight: 1 }}>
            {display}
          </div>
          <div style={{ fontSize: 12, color: "var(--fg-muted)" }}>{sub}</div>
        </div>
        <div style={{ marginTop: 2 }}>
          <Sparkline data={spark} tone={tone === "fg" ? "acc" : tone} delay={200 + idx * 90} />
        </div>
      </div>
    </Reveal>
  );
}

/* ============================================================
   PROMEDIO ROW
   ============================================================ */
function PromedioRow({ label, sub, value, target, color, idx = 0 }) {
  const pct = Math.min(100, (value / (target * 1.15)) * 100);
  const hue = color === "indigo" ? 265 : color === "blue" ? 230 : 305;
  const chip = `oklch(0.72 0.16 ${hue})`;
  const chipSoft = `oklch(0.72 0.16 ${hue} / 0.16)`;
  const [hover, setHover] = useState(false);
  const animated = useCountUp(value, 1100, 250 + idx * 120);
  const barP = useEnter(1000, 300 + idx * 120);
  const [clicked, setClicked] = useState(false);
  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={() => { setClicked(true); setTimeout(() => setClicked(false), 500); }}
      style={{
      display: "grid",
      gridTemplateColumns: "40px 1fr auto",
      gap: 14,
      alignItems: "center",
      padding: "12px 0",
      borderBottom: "1px solid var(--line)",
      cursor: "pointer",
      transition: "background .2s",
      background: hover ? "oklch(1 0 0 / .015)" : "transparent",
    }}>
      <div style={{
        width: 40, height: 40, borderRadius: 10,
        background: chipSoft, color: chip,
        display: "grid", placeItems: "center",
        border: `1px solid ${chip}33`,
        transform: hover ? "scale(1.08) rotate(-4deg)" : "scale(1)",
        transition: "transform .35s cubic-bezier(.2,.8,.2,1)",
        boxShadow: clicked ? `0 0 0 8px ${chip}00` : `0 0 0 0 ${chip}55`,
        animation: clicked ? "ringOut .5s ease-out" : "none",
      }}>
        <Icon.bolt />
      </div>
      <div style={{ minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 6 }}>
          <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: ".06em", textTransform: "uppercase", color: "var(--fg-dim)" }}>{label}</div>
          <div style={{ fontSize: 11, color: "var(--fg-muted)" }}>· {sub}</div>
        </div>
        <div style={{ height: 4, background: "var(--bg-3)", borderRadius: 999, overflow: "hidden", position: "relative" }}>
          <div style={{
            width: `${pct * easeOutCubic(barP)}%`, height: "100%",
            background: `linear-gradient(90deg, ${chip}, oklch(0.78 0.16 ${hue}))`,
            borderRadius: 999,
            boxShadow: hover ? `0 0 12px ${chip}80` : "none",
            transition: "box-shadow .25s",
          }} />
        </div>
      </div>
      <div style={{ textAlign: "right" }}>
        <div className="num" style={{ fontSize: 22, fontWeight: 600, letterSpacing: "-.02em", color: "var(--fg)" }}>
          {animated.toFixed(1)}
        </div>
        <div className="num mono" style={{ fontSize: 11, color: "var(--fg-faint)" }}>meta {target}</div>
      </div>
    </div>
  );
}

/* ============================================================
   GAUGE
   ============================================================ */
function Gauge({ value }) {
  const animatedValue = useCountUp(value, 1400, 300);
  const cx = 140, cy = 130, r = 95;
  const startA = -210;
  const endA   =  30;
  const sweep  = endA - startA;

  const polar = (angDeg, radius = r) => {
    const a = (angDeg * Math.PI) / 180;
    return [cx + radius * Math.cos(a), cy + radius * Math.sin(a)];
  };

  const arc = (from, to, radius = r) => {
    const [x1, y1] = polar(from, radius);
    const [x2, y2] = polar(to, radius);
    const large = Math.abs(to - from) > 180 ? 1 : 0;
    return `M${x1},${y1} A${radius},${radius} 0 ${large} 1 ${x2},${y2}`;
  };

  const valAngle = startA + (animatedValue / 100) * sweep;

  const seg1 = [startA, startA + sweep * 0.33];
  const seg2 = [seg1[1], startA + sweep * 0.66];
  const seg3 = [seg2[1], endA];

  const needle = () => {
    const [nx, ny] = polar(valAngle, r - 12);
    return `M${cx},${cy} L${nx},${ny}`;
  };

  return (
    <svg viewBox="0 0 280 190" width="100%" style={{ display: "block", maxHeight: 220 }}>
      <path d={arc(startA, endA, r)} fill="none" stroke="var(--bg-3)" strokeWidth="14" strokeLinecap="round"/>
      <path d={arc(seg1[0], seg1[1], r)} fill="none" stroke="var(--neg)" strokeWidth="14" strokeLinecap="round" opacity=".85"/>
      <path d={arc(seg2[0], seg2[1], r)} fill="none" stroke="var(--warn)" strokeWidth="14" opacity=".85"/>
      <path d={arc(seg3[0], seg3[1], r)} fill="none" stroke="var(--pos)" strokeWidth="14" strokeLinecap="round" opacity=".85"/>

      {Array.from({ length: 9 }).map((_, i) => {
        const a = startA + (i / 8) * sweep;
        const [x1, y1] = polar(a, r - 22);
        const [x2, y2] = polar(a, r - 28);
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--fg-faint)" strokeWidth="1"/>;
      })}

      <path d={needle()} stroke="var(--fg)" strokeWidth="2.5" strokeLinecap="round"
        style={{ filter: "drop-shadow(0 0 4px oklch(1 0 0 / .25))" }}/>
      <circle cx={cx} cy={cy} r="7" fill="var(--bg-0)" stroke="var(--fg)" strokeWidth="2"/>

      <text x={cx} y={cy + 38} textAnchor="middle" fill="var(--fg)" fontFamily="Inter" fontWeight="600" fontSize="30" letterSpacing="-1" style={{ fontVariantNumeric: "tabular-nums" }}>
        {animatedValue.toFixed(1)}%
      </text>
      <text x={cx} y={cy + 56} textAnchor="middle" fill="var(--fg-muted)" fontFamily="Inter" fontSize="11" letterSpacing=".1em">
        CRÍTICO
      </text>
    </svg>
  );
}

/* ============================================================
   VARIACION BAR CHART
   ============================================================ */
function BarChart({ data }) {
  const [hover, setHover] = useState(null);
  const [ref, seen] = useInView({ threshold: 0.2 });
  const p = useEnter(1200, seen ? 0 : 10000); // start only when seen
  const anim = seen ? easeOutQuint(p) : 0;

  const maxAbs = Math.max(...data.map(d => Math.abs(d.val)), 600);
  const scale = Math.ceil(maxAbs / 200) * 200;
  const H = 280;
  const padTop = 20, padBottom = 38, padLeft = 48, padRight = 16;
  const innerH = H - padTop - padBottom;
  const zeroY = padTop + innerH / 2;
  const W = 1000;
  const innerW = W - padLeft - padRight;
  const slot = innerW / data.length;
  const barW = Math.min(slot * 0.55, 28);

  const yFor = (v) => zeroY - (v / scale) * (innerH / 2);
  const gridLines = [-scale, -scale / 2, 0, scale / 2, scale];

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: "block" }} preserveAspectRatio="none">
        {gridLines.map((g, i) => {
          const y = yFor(g);
          const isZero = g === 0;
          return (
            <g key={i}>
              <line x1={padLeft} x2={W - padRight} y1={y} y2={y}
                stroke={isZero ? "var(--line-strong)" : "var(--line)"}
                strokeDasharray={isZero ? "" : "3 4"} strokeWidth={isZero ? 1 : 1}
                opacity={Math.min(1, p * 2)} />
              <text x={padLeft - 8} y={y + 3} textAnchor="end" fontSize="10" fill="var(--fg-muted)" fontFamily="JetBrains Mono" style={{ fontVariantNumeric: "tabular-nums", opacity: Math.min(1, p * 2) }}>
                {g}
              </text>
            </g>
          );
        })}

        {data.map((d, i) => {
          const stagger = Math.min(1, Math.max(0, (anim - (i / data.length) * 0.4) / 0.6));
          const animVal = d.val * easeOutCubic(stagger);
          const x = padLeft + slot * i + slot / 2 - barW / 2;
          const y = animVal >= 0 ? yFor(animVal) : zeroY;
          const h = Math.max(0.5, Math.abs(yFor(animVal) - zeroY));
          const pos = d.val >= 0;
          const isHover = hover === i;
          const color = pos ? "var(--pos)" : "var(--neg)";
          return (
            <g key={i} className="bar-row" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} style={{ cursor: "pointer" }}>
              <rect x={padLeft + slot * i} y={padTop} width={slot} height={innerH} fill="transparent" />
              <rect className="bar" x={x} y={y} width={barW} height={h} rx="3"
                fill={color} opacity={isHover ? 1 : 0.85}
                style={{ transition: "opacity .2s, filter .2s" }} />
              {isHover && stagger > 0.99 && (
                <text x={x + barW / 2} y={pos ? y - 6 : y + h + 12} textAnchor="middle" fontSize="11"
                  fill={color} fontFamily="JetBrains Mono" fontWeight="500"
                  style={{ fontVariantNumeric: "tabular-nums", animation: "fadeInUp .2s ease" }}>
                  {d.val > 0 ? `+${d.val}` : d.val}
                </text>
              )}
              <text x={padLeft + slot * i + slot / 2} y={H - 14} textAnchor="middle" fontSize="10"
                fill={isHover ? "var(--fg)" : "var(--fg-muted)"} fontFamily="Inter"
                style={{ transition: "fill .2s" }}>
                {d.mes.replace(" ", "\u00A0")}
              </text>
            </g>
          );
        })}
      </svg>

      {hover !== null && (
        <div className="tooltip-pop" style={{
          position: "absolute",
          top: 8, right: 8,
          background: "var(--bg-2)",
          border: "1px solid var(--line-strong)",
          borderRadius: 8,
          padding: "10px 14px",
          fontSize: 12,
          pointerEvents: "none",
          minWidth: 160,
          boxShadow: "0 8px 24px -12px oklch(0 0 0 / .6)",
        }}>
          <div style={{ fontSize: 11, color: "var(--fg-muted)", marginBottom: 4, letterSpacing: ".04em" }}>{data[hover].mes}</div>
          <div className="num" style={{
            fontSize: 20, fontWeight: 600, letterSpacing: "-.02em",
            color: data[hover].val >= 0 ? "var(--pos)" : "var(--neg)",
          }}>
            {data[hover].val > 0 ? "+" : ""}{data[hover].val}
          </div>
          <div style={{ fontSize: 11, color: "var(--fg-faint)", marginTop: 2 }}>unidades</div>
        </div>
      )}
    </div>
  );
}

/* ============================================================
   APP
   ============================================================ */
function App() {
  const [tweaks, setTweak] = useTweaks(/*EDITMODE-BEGIN*/{
    "density": "comfortable",
    "showSparklines": true,
    "barStyle": "filled"
  }/*EDITMODE-END*/);

  const [activeFilter, setActiveFilter] = useState("mes");

  useEffect(() => {
    document.documentElement.dataset.density = tweaks.density;
  }, [tweaks.density]);

  return (
    <div data-screen-label="Dashboard Inventario" style={{ padding: "0 0 40px", maxWidth: 1440, margin: "0 auto" }}>
      <TopBar />

      {/* Filter bar */}
      <div style={{
        display: "flex", flexWrap: "wrap", gap: 8,
        padding: "16px 28px 0",
      }}>
        {FILTERS.map(f => (
          <FilterChip key={f.key} {...f}
            active={activeFilter === f.key}
            onClick={() => setActiveFilter(activeFilter === f.key ? null : f.key)} />
        ))}
        <div style={{ flex: 1 }} />
        <div style={{ display: "inline-flex", alignItems: "center", gap: 10, padding: "8px 12px",
          background: "var(--bg-1)", border: "1px solid var(--line)", borderRadius: 8, fontSize: 12, color: "var(--fg-muted)" }}>
          <span className="live-dot" />
          Datos en vivo · hace 2 min
        </div>
      </div>

      {/* KPI grid */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
        gap: "var(--gap)",
        padding: "16px 28px 0",
      }}>
        {KPIS.map((k, i) => (
          <KpiCard key={k.key}
            idx={i}
            label={k.label}
            value={k.value}
            tone={k.tone}
            sub={k.sub}
            spark={tweaks.showSparklines ? k.spark : []}
            delta={
              i === 0 ? { tone: "pos", label: "+3.1% MoM" } :
              i === 1 ? { tone: "pos", label: "Sin cola" } :
              i === 2 ? { tone: "pos", label: "+2.8% MoM" } :
                        { tone: "neg", label: "−66% MoM" }
            }
          />
        ))}
      </div>

      {/* Promedios + Gauge */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: "var(--gap)",
        padding: "16px 28px 0",
      }}>
        <Reveal delay={450} y={16}>
        <Card
          title="Promedios por tensión"
          subtitle="Stock real vs. meta histórica"
          right={<Pill tone="acc"><Icon.bars /> Móvil 12m</Pill>}
          style={{ height: "100%" }}
        >
          <div style={{ marginTop: 4 }}>
            {PROMEDIOS.map((p, i) => <PromedioRow key={i} idx={i} {...p} />)}
            <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 10, fontSize: 11, color: "var(--fg-faint)" }}>
              <span>Planilla · 20/03/26</span>
              <span>Vista · GerenteNorte</span>
            </div>
          </div>
        </Card>
        </Reveal>

        <Reveal delay={520} y={16}>
        <Card
          title="Salud del inventario"
          subtitle="Stock actual vs. promedio histórico"
          right={<Pill tone="neg">Bajo el umbral</Pill>}
          style={{ height: "100%" }}
        >
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
            <Gauge value={GAUGE_VALUE} />
            <div style={{ display: "flex", gap: 16, fontSize: 11, color: "var(--fg-muted)" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <span style={{ width: 8, height: 8, borderRadius: 2, background: "var(--neg)" }}/> 0–33% crítico
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <span style={{ width: 8, height: 8, borderRadius: 2, background: "var(--warn)" }}/> 33–66% medio
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <span style={{ width: 8, height: 8, borderRadius: 2, background: "var(--pos)" }}/> 66–100% sano
              </span>
            </div>
          </div>
        </Card>
        </Reveal>
      </div>

      {/* Bar chart */}
      <div style={{ padding: "16px 28px 0" }}>
        <Reveal delay={620} y={16}>
        <Card
          title="Variación neta mensual"
          subtitle="Stock neto vs. mes anterior · últimos 16 meses"
          right={
            <div style={{ display: "flex", gap: 14, fontSize: 11, color: "var(--fg-muted)" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <span style={{ width: 8, height: 8, borderRadius: 2, background: "var(--pos)" }}/> Ingreso neto
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <span style={{ width: 8, height: 8, borderRadius: 2, background: "var(--neg)" }}/> Retiro neto
              </span>
            </div>
          }
        >
          <BarChart data={VARIACION} />
        </Card>
        </Reveal>
      </div>

      {/* Footer meta */}
      <div style={{
        display: "flex", justifyContent: "space-between",
        padding: "18px 28px 0",
        fontSize: 11, color: "var(--fg-faint)",
      }}>
        <span>Actualizado cada 15 min · fuente: SAP PM / GIS</span>
        <span>v2.3 · Dashboard Operaciones</span>
      </div>

      {/* Tweaks */}
      <TweaksPanel title="Tweaks">
        <TweakSection label="Vista" />
        <TweakRadio
          label="Densidad"
          value={tweaks.density}
          options={[
            { value: "comfortable", label: "Confortable" },
            { value: "compact", label: "Compacta" },
          ]}
          onChange={(v) => setTweak("density", v)}
        />
        <TweakToggle
          label="Sparklines"
          value={tweaks.showSparklines}
          onChange={(v) => setTweak("showSparklines", v)}
        />
      </TweaksPanel>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
