import type { Destination, Game } from "@/lib/content";

export function GlobeMark({ size = 42 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="globe-mark">
      <g fill="none" stroke="currentColor" strokeWidth="2.4">
        <circle cx="32" cy="32" r="24" />
        <ellipse cx="32" cy="32" rx="11" ry="24" />
        <ellipse cx="32" cy="32" rx="20" ry="24" opacity="0.55" />
        <path d="M8 32h48M13 18h38M13 46h38" />
      </g>
    </svg>
  );
}

/** Simplified dotted world map, drawn as original artwork. */
export function WorldMap() {
  const continents = [
    // North America
    "M70 120 L130 78 L205 66 L268 84 L292 118 L262 150 L238 148 L226 178 L196 196 L178 228 L150 214 L128 238 L104 214 L84 176 Z",
    // South America
    "M168 258 L214 244 L248 272 L240 330 L208 392 L186 420 L172 356 L156 300 Z",
    // Africa
    "M438 196 L512 182 L556 214 L548 286 L516 356 L486 386 L462 322 L436 262 Z",
    // Europe
    "M452 150 L496 108 L548 104 L566 138 L532 168 L492 162 L470 182 L448 172 Z",
    // Asia
    "M556 128 L650 84 L770 78 L856 112 L884 156 L826 186 L792 168 L762 214 L724 196 L700 252 L668 214 L632 224 L606 182 L566 168 Z",
    // SE Asia islands
    "M724 268 L786 256 L826 282 L792 306 L738 300 Z",
    // Australia
    "M792 330 L866 318 L900 356 L862 392 L800 382 L778 354 Z",
  ];
  return (
    <svg viewBox="0 0 1000 500" className="world-map" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
      <defs>
        <pattern id="map-dots" width="13" height="13" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="2.6" fill="#8fa8c4" />
        </pattern>
      </defs>
      {continents.map((d, i) => (
        <path key={i} d={d} fill="url(#map-dots)" opacity="0.5" />
      ))}
    </svg>
  );
}

export function Flags({ id }: { id: string }) {
  const common = { width: 58, height: 30, viewBox: "0 0 58 30", "aria-hidden": true } as const;
  if (id === "west-africa")
    return (
      <svg {...common} className="flags">
        <rect x="1" y="4" width="26" height="22" rx="3" fill="#fff" />
        <rect x="1" y="4" width="9" height="22" fill="#008751" />
        <rect x="18" y="4" width="9" height="22" fill="#008751" />
        <rect x="31" y="4" width="26" height="22" rx="3" fill="#fcd116" />
        <rect x="31" y="4" width="26" height="7.5" fill="#ce1126" />
        <rect x="31" y="18.5" width="26" height="7.5" fill="#006b3f" />
        <path d="M44 11l1.7 3.6 3.9.4-2.9 2.6.8 3.8-3.5-2-3.5 2 .8-3.8-2.9-2.6 3.9-.4Z" fill="#111" />
      </svg>
    );
  if (id === "philippines")
    return (
      <svg {...common} className="flags">
        <rect x="14" y="4" width="30" height="22" rx="3" fill="#fff" />
        <rect x="14" y="4" width="30" height="11" fill="#0038a8" />
        <rect x="14" y="15" width="30" height="11" fill="#ce1126" />
        <path d="M14 4l14 11-14 11Z" fill="#fff" />
        <circle cx="20" cy="15" r="3" fill="#fcd116" />
      </svg>
    );
  if (id === "india")
    return (
      <svg {...common} className="flags">
        <rect x="14" y="4" width="30" height="22" rx="3" fill="#fff" />
        <rect x="14" y="4" width="30" height="7.5" fill="#f4932b" />
        <rect x="14" y="18.5" width="30" height="7.5" fill="#138808" />
        <circle cx="29" cy="15" r="3.4" fill="none" stroke="#06038d" strokeWidth="1.4" />
        <circle cx="29" cy="15" r="0.9" fill="#06038d" />
      </svg>
    );
  return (
    <svg {...common} className="flags">
      <rect x="14" y="4" width="30" height="22" rx="3" fill="#fff" />
      <path d="M29 8.5a6.5 6.5 0 0 1 0 13 3.25 3.25 0 0 1 0-6.5 3.25 3.25 0 0 0 0-6.5Z" fill="#cd2e3a" />
      <path d="M29 21.5a6.5 6.5 0 0 1 0-13 3.25 3.25 0 0 1 0 6.5 3.25 3.25 0 0 0 0 6.5Z" fill="#0047a0" />
      <g stroke="#111" strokeWidth="1.6"><path d="M17 8l4 3M41 8l-4 3M17 22l4-3M41 22l-4-3" /></g>
    </svg>
  );
}

/** Original illustrated scenes per destination (no stock photography). */
export function DestinationArt({ art }: { art: Destination["art"] }) {
  if (art === "west-africa")
    return (
      <svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs><linearGradient id="wa-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f7c873" /><stop offset=".55" stopColor="#e88a4a" /><stop offset="1" stopColor="#8a4a2b" /></linearGradient></defs>
        <rect width="400" height="220" fill="url(#wa-sky)" />
        <circle cx="292" cy="128" r="34" fill="#ffe3a3" opacity=".9" />
        <path d="M0 168 Q120 140 240 162 T400 156 V220 H0Z" fill="#5d3a1e" />
        <g fill="#2e1c0e">
          <path d="M196 176c4-34 6-52 2-78l10-2c6 26 8 48 10 80Z" />
          <path d="M206 104C176 78 140 70 104 82c34 4 62 16 88 34M210 100c18-30 52-44 88-40-32 8-58 24-76 48M207 98c-4-34 8-58 30-76-8 28-12 54-12 80" stroke="#2e1c0e" strokeWidth="9" fill="none" strokeLinecap="round" />
          <ellipse cx="118" cy="70" rx="58" ry="18" /><ellipse cx="292" cy="58" rx="62" ry="18" /><ellipse cx="208" cy="42" rx="46" ry="15" />
          <path d="M28 188l34-30 34 30Z" /><rect x="42" y="186" width="40" height="26" />
          <path d="M306 192l30-26 30 26Z" /><rect x="318" y="190" width="36" height="22" />
        </g>
      </svg>
    );
  if (art === "philippines")
    return (
      <svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs><linearGradient id="ph-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#bfe3f2" /><stop offset="1" stopColor="#e9f4e8" /></linearGradient>
        <linearGradient id="ph-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2fa8a0" /><stop offset="1" stopColor="#0d5e6e" /></linearGradient></defs>
        <rect width="400" height="220" fill="url(#ph-sky)" />
        <path d="M0 150 L70 52 L118 96 L150 150Z" fill="#2c5f46" />
        <path d="M96 152 L176 34 L232 92 L262 152Z" fill="#35704f" />
        <path d="M238 152 L322 58 L368 104 L400 140 V152Z" fill="#26543e" />
        <rect y="148" width="400" height="72" fill="url(#ph-sea)" />
        <g stroke="#dff6f0" strokeWidth="2" opacity=".55"><path d="M30 176h64M150 194h84M286 172h70M96 208h52" /></g>
        <g fill="#173c33"><path d="M176 182l44-6-8 10h-30Z" /><path d="M198 176v-16l14 14Z" fill="#f4ead2" />
        <path d="M292 196l34-4-6 8h-24Z" /><path d="M308 192v-12l10 10Z" fill="#f4ead2" /></g>
      </svg>
    );
  if (art === "india")
    return (
      <svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs><linearGradient id="in-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f9d9a0" /><stop offset=".6" stopColor="#f2b183" /><stop offset="1" stopColor="#d98a6a" /></linearGradient></defs>
        <rect width="400" height="220" fill="url(#in-sky)" />
        <circle cx="200" cy="92" r="46" fill="#fff0c8" opacity=".75" />
        <g fill="#fdf6e9">
          <path d="M200 34c22 20 30 34 30 52H170c0-18 8-32 30-52Z" />
          <rect x="196" y="22" width="8" height="16" rx="4" />
          <rect x="158" y="86" width="84" height="66" />
          <rect x="118" y="72" width="12" height="80" /><rect x="270" y="72" width="12" height="80" />
          <path d="M124 52c8 8 10 13 10 20h-20c0-7 2-12 10-20ZM276 52c8 8 10 13 10 20h-20c0-7 2-12 10-20Z" />
          <rect x="132" y="112" width="26" height="40" /><rect x="242" y="112" width="26" height="40" />
        </g>
        <path d="M188 152v-34a12 14 0 0 1 24 0v34Z" fill="#8a5a44" />
        <rect y="152" width="400" height="68" fill="#31556b" />
        <path d="M168 220l14-68h36l14 68Z" fill="#7fb0c4" opacity=".8" />
        <g fill="#23402e"><path d="M52 152l14-42 14 42Z" /><path d="M320 152l14-42 14 42Z" /><path d="M84 152l10-30 10 30Z" /><path d="M296 152l10-30 10 30Z" /></g>
      </svg>
    );
  return (
    <svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><linearGradient id="kr-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f6c98b" /><stop offset=".6" stopColor="#e59a6d" /><stop offset="1" stopColor="#9a5f63" /></linearGradient></defs>
      <rect width="400" height="220" fill="url(#kr-sky)" />
      <circle cx="322" cy="64" r="28" fill="#ffe9bb" opacity=".9" />
      <path d="M0 140 L92 74 L176 126 L262 66 L400 138 V220 H0Z" fill="#5d4a5e" opacity=".75" />
      <g>
        <path d="M96 128 Q200 92 304 128 L282 142 Q200 118 118 142Z" fill="#243447" />
        <path d="M124 108 Q200 80 276 108 L258 120 Q200 98 142 120Z" fill="#2c405a" />
        <rect x="138" y="140" width="124" height="42" fill="#7a4a34" />
        <g fill="#f2c063"><rect x="152" y="150" width="18" height="24" /><rect x="191" y="150" width="18" height="24" /><rect x="230" y="150" width="18" height="24" /></g>
        <rect x="120" y="182" width="160" height="10" fill="#4c3a34" />
      </g>
      <rect y="192" width="400" height="28" fill="#3a2f3a" />
    </svg>
  );
}

export function GameIcon({ icon }: { icon: Game["icon"] }) {
  const p = { width: 64, height: 52, viewBox: "0 0 64 52", "aria-hidden": true } as const;
  switch (icon) {
    case "oware":
    case "sungka":
      return (
        <svg {...p}>
          <rect x="4" y="12" width="56" height="30" rx="15" fill={icon === "oware" ? "#8a5a2e" : "#a06a35"} />
          <rect x="4" y="12" width="56" height="30" rx="15" fill="none" stroke="#d9a441" strokeWidth="1.6" />
          {[16, 28, 40].map((x) => [21, 33].map((y) => <circle key={`${x}-${y}`} cx={x + 4} cy={y} r="4.6" fill="#4a2e14" />))}
          {[20, 32, 44].map((x, i) => <circle key={x} cx={x} cy={i % 2 ? 33 : 21} r="2.2" fill="#e8d9b0" />)}
        </svg>
      );
    case "pachisi":
      return (
        <svg {...p}>
          <g><path d="M22 8a7 7 0 0 1 7 7c0 6-4 8-4 13h6v8H13v-8h6c0-5-4-7-4-13a7 7 0 0 1 7-7Z" fill="#c63b3b" />
          <path d="M44 8a7 7 0 0 1 7 7c0 6-4 8-4 13h6v8H35v-8h6c0-5-4-7-4-13a7 7 0 0 1 7-7Z" fill="#2e8b57" /></g>
        </svg>
      );
    case "yut":
      return (
        <svg {...p}>
          <g strokeLinecap="round">
            <path d="M14 42 L44 12" stroke="#d9b078" strokeWidth="9" />
            <path d="M24 46 L52 18" stroke="#c69a5e" strokeWidth="9" />
            <path d="M50 42 L20 12" stroke="#e5c48c" strokeWidth="9" />
          </g>
          <g fill="#8a5a2e"><circle cx="30" cy="26" r="2" /><circle cx="38" cy="34" r="2" /></g>
        </svg>
      );
    case "snakes":
      return (
        <svg {...p}>
          <g stroke="#d9a441" strokeWidth="4" strokeLinecap="round"><path d="M18 6v40M34 6v40M18 16h16M18 28h16M18 40h16" /></g>
          <path d="M48 8c10 8-8 14 0 22 6 6 2 12-4 14" fill="none" stroke="#3fae6a" strokeWidth="6" strokeLinecap="round" />
          <circle cx="48" cy="8" r="5" fill="#3fae6a" /><circle cx="50" cy="6" r="1.4" fill="#07182b" />
        </svg>
      );
    case "charades":
      return (
        <svg {...p}>
          <circle cx="32" cy="24" r="17" fill="none" stroke="#e8e2d4" strokeWidth="3" />
          <circle cx="25" cy="21" r="2.4" fill="#e8e2d4" /><circle cx="39" cy="21" r="2.4" fill="#e8e2d4" />
          <path d="M23 32q9 7 18 0" fill="none" stroke="#e8e2d4" strokeWidth="3" strokeLinecap="round" />
          <path d="M14 46q18-8 36 0" fill="none" stroke="#d9a441" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
  }
}
