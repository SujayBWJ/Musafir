import { useId } from 'react'

/**
 * Full-bleed panoramic atmospheric aircraft scene rendered edge-to-edge across the Hero.
 * Driven smoothly by CSS custom property `--hero-p` (0 → 1) set by GSAP ScrollTrigger.
 * Inspired by luxury aviation photography lighting: deep emerald twilight sky,
 * warm sunlit amber horizon glow, sleek metallic fuselage with specular highlights,
 * illuminated cabin windows, and sweeping parallax runway lights.
 */
export function HeroAircraftBackdrop() {
  const uid = useId().replace(/:/g, '')

  return (
    <div className="hero-backdrop" aria-hidden="true">
      <svg
        className="hero-backdrop-svg"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMax slice"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={`bgSky-${uid}`} x1="0" y1="0" x2="0.2" y2="1">
            <stop offset="0%" stopColor="#07211E" />
            <stop offset="48%" stopColor="#0D3B36" />
            <stop offset="82%" stopColor="#14544C" />
            <stop offset="100%" stopColor="#1C4F47" />
          </linearGradient>

          {/* Warm sunlit amber-gold horizon glow */}
          <radialGradient id={`sunGlow-${uid}`} cx="78%" cy="76%" r="54%">
            <stop offset="0%" stopColor="#E9B25A" stopOpacity="0.46" />
            <stop offset="32%" stopColor="#D69438" stopOpacity="0.22" />
            <stop offset="68%" stopColor="#14544C" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#07211E" stopOpacity="0" />
          </radialGradient>

          <radialGradient id={`topLight-${uid}`} cx="22%" cy="18%" r="48%">
            <stop offset="0%" stopColor="#26756A" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#07211E" stopOpacity="0" />
          </radialGradient>

          {/* Metallic jetliner gradients */}
          <linearGradient id={`hullTop-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFDF8" />
            <stop offset="50%" stopColor="#EAE4D8" />
            <stop offset="84%" stopColor="#C4C4BC" />
            <stop offset="100%" stopColor="#85928F" />
          </linearGradient>
          <linearGradient id={`hullUnder-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#9BA7A3" />
            <stop offset="100%" stopColor="#425753" />
          </linearGradient>
          <linearGradient id={`wingTop-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F5EFE4" />
            <stop offset="55%" stopColor="#C9CBC3" />
            <stop offset="100%" stopColor="#6D807B" />
          </linearGradient>
          <linearGradient id={`tailGold-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F2C06E" />
            <stop offset="55%" stopColor="#D69232" />
            <stop offset="100%" stopColor="#9A6118" />
          </linearGradient>
          <linearGradient id={`trailGlow-${uid}`} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#E2A246" stopOpacity="0" />
            <stop offset="48%" stopColor="#E2A246" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#F6F1E7" stopOpacity="0.92" />
          </linearGradient>
          <linearGradient id={`runwayPlane-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#081C19" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#051311" stopOpacity="1" />
          </linearGradient>
          <linearGradient id={`engineCowl-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F6F1E7" />
            <stop offset="56%" stopColor="#B8C0BC" />
            <stop offset="100%" stopColor="#4C605C" />
          </linearGradient>
          <filter id={`softBlur-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="24" />
          </filter>
        </defs>

        {/* Full-bleed atmospheric sky */}
        <rect x="0" y="0" width="1440" height="900" fill={`url(#bgSky-${uid})`} />
        <rect x="0" y="0" width="1440" height="900" fill={`url(#sunGlow-${uid})`} />
        <rect x="0" y="0" width="1440" height="900" fill={`url(#topLight-${uid})`} />

        {/* Subtle geometric flight-range compass arcs (architectural, minimal) */}
        <g className="hero-compass-layer" opacity="0.16">
          <circle cx="1180" cy="760" r="340" stroke="#F6F1E7" strokeWidth="1" />
          <circle cx="1180" cy="760" r="560" stroke="#E2A246" strokeWidth="1" strokeDasharray="6 12" />
          <circle cx="1180" cy="760" r="780" stroke="#F6F1E7" strokeWidth="0.8" />
          <circle cx="1180" cy="760" r="1000" stroke="#E2A246" strokeWidth="0.7" strokeDasharray="4 14" />
        </g>

        {/* Distant layered dusk haze bands */}
        <g className="hero-haze-layer" opacity="0.22">
          <ellipse cx="980" cy="672" rx="580" ry="70" fill="#E9B25A" filter={`url(#softBlur-${uid})`} />
          <ellipse cx="320" cy="705" rx="440" ry="52" fill="#2A7A6F" filter={`url(#softBlur-${uid})`} />
        </g>

        {/* Horizon terminal skyline & control tower silhouette */}
        <g className="hero-skyline-layer">
          <line x1="0" y1="696" x2="1440" y2="696" stroke="#E2A246" strokeOpacity="0.28" strokeWidth="1" />

          {/* Sweeping minimalist terminal wing on lower-left */}
          <path
            d="M0 696 V642 Q120 622 250 632 L460 648 Q510 652 540 668 V696 Z"
            fill="#071B18"
            fillOpacity="0.82"
          />
          {/* Subtle warm lit terminal window strips */}
          {[42, 92, 142, 192, 242, 292, 342, 392].map((wx) => (
            <rect
              key={wx}
              x={wx}
              y={652 + (wx > 240 ? (wx - 240) * 0.06 : 0)}
              width="34"
              height="18"
              rx="2"
              fill="#E9B25A"
              fillOpacity="0.28"
            />
          ))}

          {/* Sleek control tower */}
          <g transform="translate(570, 586)">
            <polygon points="10,110 26,110 21,36 15,36" fill="#071B18" fillOpacity="0.9" />
            <polygon points="0,24 36,24 29,40 7,40" fill="#0A2622" />
            <rect x="4" y="27" width="28" height="7" rx="1.5" fill="#E9B25A" fillOpacity="0.58" />
            <line x1="18" y1="0" x2="18" y2="24" stroke="#F6F1E7" strokeOpacity="0.45" strokeWidth="1.5" />
            <circle cx="18" cy="0" r="3" fill="#E2A246" />
          </g>

          {/* Grounded runway apron strip */}
          <rect x="0" y="696" width="1440" height="204" fill={`url(#runwayPlane-${uid})`} />

          {/* Perspective runway edge lights streaming toward horizon */}
          {Array.from({ length: 12 }, (_, i) => {
            const x = 60 + i * 124
            return (
              <g key={x}>
                <circle cx={x} cy="708" r="2.6" fill="#F2C06E" opacity={0.35 + (i % 3) * 0.2} />
                <ellipse cx={x} cy="712" rx="14" ry="3" fill="#E2A246" opacity="0.16" />
              </g>
            )
          })}

          {/* Crisp runway centerline dashes */}
          <line
            x1="0"
            y1="774"
            x2="1440"
            y2="774"
            stroke="#F6F1E7"
            strokeOpacity="0.22"
            strokeWidth="3"
            strokeDasharray="48 38"
          />
          <line
            x1="0"
            y1="826"
            x2="1440"
            y2="826"
            stroke="#E2A246"
            strokeOpacity="0.16"
            strokeWidth="1.5"
          />
        </g>

        {/* Sweeping curved flight trajectory path (draws live with scroll) */}
        <path
          d="M 180 740 C 480 726, 760 568, 1080 338 C 1220 236, 1340 162, 1490 104"
          stroke="#F6F1E7"
          strokeOpacity="0.12"
          strokeWidth="2"
          strokeDasharray="7 10"
        />
        <path
          className="hero-trail-stroke"
          pathLength={1}
          d="M 180 740 C 480 726, 760 568, 1080 338 C 1220 236, 1340 162, 1490 104"
          stroke={`url(#trailGlow-${uid})`}
          strokeWidth="3.5"
          strokeLinecap="round"
        />

        {/* Hero wide-body jetliner — sculpted multi-tone architectural vector */}
        <g className="hero-jet-master">
          <g transform="translate(-260, -82) scale(1.42)">
            {/* Subtle backlit atmospheric halo under fuselage */}
            <ellipse cx="215" cy="84" rx="140" ry="18" fill="#E9B25A" opacity="0.16" filter={`url(#softBlur-${uid})`} />

            {/* Vertical tail stabilizer — brushed amber-gold Musafir tail */}
            <polygon points="56,50 8,0 50,0 120,50" fill={`url(#tailGold-${uid})`} />
            <polygon points="50,0 56,0 120,50 106,50" fill="#FFF8EC" fillOpacity="0.32" />
            {/* Minimal white tail stripe accent */}
            <line x1="28" y1="16" x2="88" y2="50" stroke="#0D3B36" strokeWidth="3.5" strokeOpacity="0.45" />

            {/* Rear horizontal stabilizer */}
            <polygon points="34,67 0,58 24,50 74,59" fill="#9CA9A5" />

            {/* Far wing tip glimpsed above fuselage */}
            <polygon points="168,54 206,24 234,24 214,54" fill="#90A09C" opacity="0.9" />

            {/* Main sculpted aerodynamic fuselage */}
            <path
              d="M22,66 C22,55 62,48 112,48 L302,48 C344,48 386,58 406,72 C412,76 409,83 400,86 C378,93 340,96 294,96 L108,96 C58,96 22,84 22,66 Z"
              fill={`url(#hullTop-${uid})`}
            />

            {/* Smooth lower fuselage shadow curve */}
            <path
              d="M28,74 C52,88 82,96 116,96 L294,96 C340,96 378,93 400,85 C376,88 340,86 296,86 L124,86 C82,86 48,82 28,74 Z"
              fill={`url(#hullUnder-${uid})`}
            />

            {/* Premium top specular highlight along spine */}
            <path
              d="M114,52 L302,52 C338,52 368,58 388,67 C366,61 336,56 300,56 L114,56 Z"
              fill="#FFFFFF"
              opacity="0.72"
            />

            {/* Dual livery cheatline — emerald & warm gold */}
            <path d="M52,72 L374,69 L366,74 L58,76 Z" fill="#0D3B36" />
            <path d="M68,77.5 L360,74.5 L354,77.5 L72,80 Z" fill="#E2A246" />

            {/* Cockpit glass panes */}
            <path d="M332,54 L362,58 L372,66 L337,65 Z" fill="#07211E" />
            <path d="M337,56 L356,58.5 L352,63 L338,62 Z" fill="#E9B25A" fillOpacity="0.45" />

            {/* Warm illuminated cabin windows */}
            {Array.from({ length: 18 }, (_, i) => (
              <rect
                key={i}
                x={134 + i * 10.6}
                y="60"
                width="4.6"
                height="6.8"
                rx="2.3"
                fill="#FFE4AD"
                opacity="0.92"
              />
            ))}

            {/* Swept main foreground wing */}
            <polygon points="150,76 254,76 184,132 148,132" fill={`url(#wingTop-${uid})`} />
            <polygon points="150,76 254,76 232,92 150,92" fill="#FFFFFF" opacity="0.28" />
            {/* Gold winglet */}
            <polygon points="148,132 162,132 155,121 143,125" fill="#E2A246" />

            {/* Sculpted turbofan engine nacelle */}
            <g transform="translate(198, 92)">
              <rect x="0" y="0" width="58" height="26" rx="11" fill={`url(#engineCowl-${uid})`} />
              <rect x="2" y="2" width="16" height="22" rx="6" fill="#0D3B36" />
              <ellipse cx="58" cy="13" rx="4.5" ry="11.5" fill="#07211E" />
              <ellipse cx="57.2" cy="13" rx="2.2" ry="6.5" fill="#E2A246" fillOpacity="0.6" />
            </g>

            {/* Navigation beacons */}
            <circle cx="401" cy="76" r="2.6" fill="#FFE4AD" />
            <circle cx="152" cy="131" r="2.6" fill="#E2A246" />
          </g>
        </g>
      </svg>
    </div>
  )
}
