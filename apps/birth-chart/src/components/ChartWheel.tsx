"use client";

import { BODY_GLYPHS, SIGN_GLYPHS, SIGNS, formatDeg, lonToSign, normalizeLon } from "../lib/astro-shared";
import type { AspectRow, BodyRow } from "../lib/types";

type Props = {
  bodies: BodyRow[];
  cusps: number[];
  angles: { asc: number; mc: number };
  aspects: AspectRow[];
};

function polar(cx: number, cy: number, r: number, degFromAsc: number, ascLon: number) {
  // Chart wheel: ASC on the left (180° in screen math), zodiac counterclockwise
  const zodiacAngle = normalizeLon(degFromAsc - ascLon);
  const screen = ((180 - zodiacAngle) * Math.PI) / 180;
  return { x: cx + r * Math.cos(screen), y: cy + r * Math.sin(screen) };
}

export function ChartWheel({ bodies, cusps, angles, aspects }: Props) {
  const size = 640;
  const cx = size / 2;
  const cy = size / 2;
  const outer = 300;
  const zodiacOuter = 288;
  const zodiacInner = 242;
  const houseInner = 150;
  const planetR = 196;
  const aspectR = 138;

  const asc = angles.asc;

  const signWedges = SIGNS.map((sign, i) => {
    const startLon = i * 30;
    const p1 = polar(cx, cy, zodiacOuter, startLon, asc);
    const p2 = polar(cx, cy, zodiacOuter, startLon + 30, asc);
    const p3 = polar(cx, cy, zodiacInner, startLon + 30, asc);
    const p4 = polar(cx, cy, zodiacInner, startLon, asc);
    const mid = polar(cx, cy, (zodiacOuter + zodiacInner) / 2, startLon + 15, asc);
    const large = 0;
    const d = `M ${p1.x} ${p1.y} A ${zodiacOuter} ${zodiacOuter} 0 ${large} 0 ${p2.x} ${p2.y} L ${p3.x} ${p3.y} A ${zodiacInner} ${zodiacInner} 0 ${large} 1 ${p4.x} ${p4.y} Z`;
    const fill = i % 2 === 0 ? "var(--wheel-sign-a)" : "var(--wheel-sign-b)";
    return { sign, d, mid, fill };
  });

  const planetPoints = (() => {
    const list = bodies.filter((b) => b.body !== "South Node");
    const sorted = [...list].sort((a, b) => normalizeLon(a.lon) - normalizeLon(b.lon));
    return sorted.map((b, idx) => {
      const prev = sorted[(idx - 1 + sorted.length) % sorted.length];
      const next = sorted[(idx + 1) % sorted.length];
      const tightPrev = Math.abs(normalizeLon(b.lon - prev.lon)) < 8 || Math.abs(normalizeLon(b.lon - prev.lon)) > 352;
      const tightNext = Math.abs(normalizeLon(next.lon - b.lon)) < 8 || Math.abs(normalizeLon(next.lon - b.lon)) > 352;
      const stagger = tightPrev || tightNext ? (idx % 3) * 16 : (idx % 2) * 6;
      const r = planetR - stagger;
      const pt = polar(cx, cy, r, b.lon, asc);
      return { ...b, ...pt, r };
    });
  })();

  const major = aspects.filter((a) =>
    ["conjunction", "opposition", "trine", "square", "sextile"].includes(a.type),
  );

  const bodyLon = new Map(bodies.map((b) => [b.body, b.lon]));

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="chart-wheel"
      role="img"
      aria-label="Natal chart wheel"
    >
      <defs>
        <radialGradient id="wheelGlow" cx="50%" cy="45%" r="65%">
          <stop offset="0%" stopColor="rgba(232, 196, 120, 0.14)" />
          <stop offset="55%" stopColor="rgba(20, 36, 48, 0.2)" />
          <stop offset="100%" stopColor="rgba(8, 14, 20, 0.9)" />
        </radialGradient>
      </defs>
      <circle cx={cx} cy={cy} r={outer} fill="url(#wheelGlow)" stroke="var(--wheel-ring)" strokeWidth="2" />

      {signWedges.map((w) => (
        <g key={w.sign}>
          <path d={w.d} fill={w.fill} stroke="var(--wheel-ring)" strokeWidth="1" />
          <text
            x={w.mid.x}
            y={w.mid.y}
            textAnchor="middle"
            dominantBaseline="middle"
            className="wheel-sign-label"
          >
            {SIGN_GLYPHS[w.sign]}
          </text>
        </g>
      ))}

      {cusps.map((cusp, i) => {
        const a = polar(cx, cy, zodiacInner, cusp, asc);
        const b = polar(cx, cy, houseInner, cusp, asc);
        const label = polar(cx, cy, houseInner + 22, cusp + 8, asc);
        return (
          <g key={`cusp-${i}`}>
            <line
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={i % 3 === 0 ? "var(--wheel-angle)" : "var(--wheel-house)"}
              strokeWidth={i % 3 === 0 ? 2.2 : 1}
            />
            <text x={label.x} y={label.y} textAnchor="middle" dominantBaseline="middle" className="wheel-house-num">
              {i + 1}
            </text>
          </g>
        );
      })}

      <circle cx={cx} cy={cy} r={houseInner} fill="var(--wheel-center)" stroke="var(--wheel-ring)" strokeWidth="1.5" />
      <circle cx={cx} cy={cy} r={aspectR} fill="none" stroke="var(--wheel-house)" strokeWidth="1" />

      {major.map((asp) => {
        const la = bodyLon.get(asp.a);
        const lb = bodyLon.get(asp.b);
        if (la == null || lb == null) return null;
        const pa = polar(cx, cy, aspectR, la, asc);
        const pb = polar(cx, cy, aspectR, lb, asc);
        const color =
          asp.type === "trine" || asp.type === "sextile"
            ? "var(--aspect-soft)"
            : asp.type === "square" || asp.type === "opposition"
              ? "var(--aspect-hard)"
              : "var(--aspect-conj)";
        return (
          <line
            key={`${asp.a}-${asp.type}-${asp.b}`}
            x1={pa.x}
            y1={pa.y}
            x2={pb.x}
            y2={pb.y}
            stroke={color}
            strokeWidth="1.25"
            opacity="0.75"
          />
        );
      })}

      {planetPoints.map((p) => (
        <g key={p.body} transform={`translate(${p.x}, ${p.y})`}>
          <circle r="14" fill="var(--wheel-planet-bg)" stroke="var(--brass)" strokeWidth="1.5" />
          <text textAnchor="middle" dominantBaseline="central" className="wheel-planet-glyph">
            {BODY_GLYPHS[p.body] ?? p.body[0]}
          </text>
          <title>
            {p.body} {p.sign} {formatDeg(p.degInSign)}
            {p.retrograde ? " Rx" : ""} · House {p.house}
          </title>
        </g>
      ))}

      {/* ASC / MC labels — kept inside the outer ring so they do not clip */}
      {(() => {
        const ascPt = polar(cx, cy, zodiacInner - 28, asc, asc);
        const mcPt = polar(cx, cy, zodiacInner - 28, angles.mc, asc);
        const ascSign = lonToSign(asc);
        const mcSign = lonToSign(angles.mc);
        return (
          <>
            <text x={ascPt.x} y={ascPt.y} textAnchor="middle" dominantBaseline="middle" className="wheel-angle-label">
              Asc {SIGN_GLYPHS[ascSign.sign]}
            </text>
            <text x={mcPt.x} y={mcPt.y} textAnchor="middle" dominantBaseline="middle" className="wheel-angle-label">
              MC {SIGN_GLYPHS[mcSign.sign]}
            </text>
          </>
        );
      })()}
    </svg>
  );
}
