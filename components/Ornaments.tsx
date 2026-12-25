import type { SVGProps } from "react";

const round = (n: number) => Math.round(n * 10) / 10;

/** Gradients shared by every ornament. Rendered once, near the top of the page. */
export function OrnamentDefs() {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: "absolute" }}>
      <defs>
        <linearGradient id="orn-leaf" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3f8f5c" />
          <stop offset="1" stopColor="#184a2e" />
        </linearGradient>
        <radialGradient id="orn-berry" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#f0616a" />
          <stop offset="0.5" stopColor="#b3212b" />
          <stop offset="1" stopColor="#770e17" />
        </radialGradient>
        <linearGradient id="orn-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f3d58c" />
          <stop offset="1" stopColor="#c08a27" />
        </linearGradient>
        <linearGradient id="env-flap-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fdf9ee" />
          <stop offset="1" stopColor="#f4e9d1" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/** A five-point star with folded facets, after the paper parol lanterns of a Filipino Christmas. */
export function ParolStar(props: SVGProps<SVGSVGElement>) {
  const pts: [number, number][] = [];
  for (let k = 0; k < 10; k++) {
    const a = (-90 + k * 36) * (Math.PI / 180);
    const r = k % 2 === 0 ? 46 : 19;
    pts.push([round(50 + Math.cos(a) * r), round(50 + Math.sin(a) * r)]);
  }
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false" {...props}>
      {pts.map((p, k) => {
        const q = pts[(k + 1) % 10];
        return <path key={k} d={`M50 50L${p[0]} ${p[1]}L${q[0]} ${q[1]}Z`} fill={k % 2 === 0 ? "#f6dc98" : "#c4902c"} />;
      })}
    </svg>
  );
}

const LEAF = "M0 0Q9-3 12-13Q21-5 30-15Q38-6 47-11Q54-3 60 0Q54 3 47 11Q38 6 30 15Q21 5 12 13Q9 3 0 0Z";

function Berry({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <>
      <circle cx={cx} cy={cy} r={r} fill="url(#orn-berry)" />
      <circle cx={cx - r * 0.32} cy={cy - r * 0.36} r={r * 0.22} fill="#fff" opacity="0.75" />
    </>
  );
}

export function Holly({ flip, ...props }: SVGProps<SVGSVGElement> & { flip?: boolean }) {
  return (
    <svg viewBox="-70 -64 140 128" aria-hidden="true" focusable="false" {...props}>
      <g transform={flip ? "scale(-1 1)" : undefined}>
        {[-150, -36, 80].map((deg) => (
          <g key={deg} transform={`rotate(${deg}) translate(6 0)`}>
            <path d={LEAF} fill="url(#orn-leaf)" stroke="#123b25" strokeWidth="1" strokeLinejoin="round" />
            <path d="M4 0H54" stroke="#0e3120" strokeWidth="1" opacity="0.5" fill="none" />
          </g>
        ))}
        <Berry cx={-5} cy={-3} r={7.6} />
        <Berry cx={7} cy={2} r={7} />
        <Berry cx={-1} cy={9.5} r={6.4} />
      </g>
    </svg>
  );
}

export function Pine(props: SVGProps<SVGSVGElement>) {
  // needles fanned along a gently curved stem
  const p0 = [8, 66];
  const p1 = [48, 22];
  const p2 = [114, 14];
  const needles: string[] = [];
  for (let k = 0; k <= 24; k++) {
    const t = 0.05 + (k / 24) * 0.93;
    const mt = 1 - t;
    const x = mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0];
    const y = mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1];
    const dx = 2 * mt * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
    const dy = 2 * mt * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
    const ang = Math.atan2(dy, dx);
    const len = 17 - 7 * t + (k % 2 ? 2 : 0);
    for (const side of [-1, 1]) {
      const a = ang + side * (0.95 - 0.3 * t);
      needles.push(`M${round(x)} ${round(y)}L${round(x + Math.cos(a) * len)} ${round(y + Math.sin(a) * len)}`);
    }
  }
  return (
    <svg viewBox="0 0 124 84" aria-hidden="true" focusable="false" {...props}>
      <path d={needles.join("")} stroke="#2c7048" strokeWidth="1.7" strokeLinecap="round" fill="none" />
      <path
        d={needles.filter((_, i) => i % 3 === 0).join("")}
        stroke="#174a2d"
        strokeWidth="1.7"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M8 66Q48 22 114 14" stroke="#6a4a22" strokeWidth="2" strokeLinecap="round" fill="none" />
      <Berry cx={20} cy={60} r={5} />
      <Berry cx={29} cy={66} r={4.4} />
      <Berry cx={16} cy={70} r={4} />
    </svg>
  );
}

function sparkle(cx: number, cy: number, s: number) {
  return `M${cx} ${cy - s}Q${cx} ${cy} ${cx + s} ${cy}Q${cx} ${cy} ${cx} ${cy + s}Q${cx} ${cy} ${cx - s} ${cy}Q${cx} ${cy} ${cx} ${cy - s}Z`;
}

function flake(cx: number, cy: number, s: number) {
  let d = "";
  for (let k = 0; k < 3; k++) {
    const a = (k * 60 * Math.PI) / 180;
    const x = Math.cos(a) * s;
    const y = Math.sin(a) * s;
    d += `M${round(cx - x)} ${round(cy - y)}L${round(cx + x)} ${round(cy + y)}`;
  }
  return d;
}

/** Gold glints, a few pale snowflakes and two flourishes scattered around the lettering. */
export function Sparkles(props: SVGProps<SVGSVGElement>) {
  const stars: [number, number, number][] = [
    [46, 12, 2.6],
    [101, 9, 1.8],
    [133, 39, 2.2],
    [12, 45, 2],
    [124, 69, 1.7],
    [40, 86, 1.6],
  ];
  const dots: [number, number, number][] = [
    [57, 8, 0.8],
    [91, 17, 0.7],
    [118, 28, 0.9],
    [9, 33, 0.7],
    [19, 58, 0.9],
    [137, 55, 0.7],
    [131, 82, 0.8],
    [66, 91, 0.7],
    [108, 90, 0.6],
    [30, 73, 0.6],
  ];
  const flakes: [number, number, number][] = [
    [72, 11, 2.6],
    [137, 23, 2.2],
    [8, 66, 2.3],
    [118, 46, 1.9],
  ];
  return (
    <svg viewBox="0 0 146 100" preserveAspectRatio="none" aria-hidden="true" focusable="false" {...props}>
      <path d="M33 79C41 74 49 80 55 76" stroke="url(#orn-gold)" strokeWidth="0.7" strokeLinecap="round" fill="none" />
      <path d="M91 76C97 80 105 74 113 79" stroke="url(#orn-gold)" strokeWidth="0.7" strokeLinecap="round" fill="none" />
      <path d={stars.map((s) => sparkle(s[0], s[1], s[2])).join("")} fill="url(#orn-gold)" />
      {dots.map((d, i) => (
        <circle key={i} cx={d[0]} cy={d[1]} r={d[2]} fill="#d2a03c" opacity="0.8" />
      ))}
      <path d={flakes.map((f) => flake(f[0], f[1], f[2])).join("")} stroke="#aebccd" strokeWidth="0.55" strokeLinecap="round" fill="none" />
    </svg>
  );
}
