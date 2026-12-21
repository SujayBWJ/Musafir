/**
 * Subtle, editorial airport-inspired background layers for the light bands.
 * Pure low-opacity SVG linework (zero performance cost, zero interference with copy).
 */

export function TrustAtmosphere() {
  return (
    <div className="ambient-layer ambient-trust" aria-hidden="true">
      <svg viewBox="0 0 1440 620" preserveAspectRatio="xMidYMid slice" fill="none">
        {/* Faint concentric radar compass arcs in right margin */}
        <g stroke="#034078" strokeOpacity="0.065">
          <circle cx="1280" cy="140" r="190" strokeWidth="1" />
          <circle cx="1280" cy="140" r="320" strokeWidth="1" strokeDasharray="5 10" />
          <circle cx="1280" cy="140" r="460" strokeWidth="0.9" />
        </g>

        {/* Crosshair ticks */}
        <g stroke="#034078" strokeOpacity="0.08" strokeWidth="1">
          <line x1="1264" y1="140" x2="1296" y2="140" />
          <line x1="1280" y1="124" x2="1280" y2="156" />
        </g>

        {/* Delicate Indian route arc linking west-coast to north-south hubs */}
        <path
          d="M 1040 490 Q 1190 270 1380 230"
          stroke="#1282A2"
          strokeOpacity="0.22"
          strokeWidth="1.2"
          strokeDasharray="4 8"
          className="ambient-dash-flow"
        />
        <circle cx="1040" cy="490" r="3.5" fill="#1282A2" fillOpacity="0.32" />
        <circle cx="1380" cy="230" r="3.5" fill="#034078" fillOpacity="0.28" />

        {/* Subtle runway heading marks along bottom left */}
        <g stroke="#034078" strokeOpacity="0.06" strokeWidth="2">
          {Array.from({ length: 6 }, (_, i) => (
            <line key={i} x1={70 + i * 56} y1={584} x2={98 + i * 56} y2={584} />
          ))}
        </g>

        {/* Faint coordinate typography */}
        <text x="1018" y="514" className="ambient-code">BOM · 19.08°N</text>
        <text x="1298" y="216" className="ambient-code">DEL · 28.55°N</text>
      </svg>
    </div>
  )
}

export function QuestionsAtmosphere() {
  return (
    <div className="ambient-layer ambient-questions" aria-hidden="true">
      <svg viewBox="0 0 1440 820" preserveAspectRatio="xMidYMid slice" fill="none">
        {/* Sweeping great-circle flight paths framing the word-reveal */}
        <path
          d="M -60 660 C 320 420, 740 160, 1500 180"
          stroke="#0D3B36"
          strokeOpacity="0.08"
          strokeWidth="1.4"
          strokeDasharray="6 12"
          className="ambient-dash-flow-slow"
        />
        <path
          d="M -40 180 C 420 520, 960 680, 1480 540"
          stroke="#A66C18"
          strokeOpacity="0.14"
          strokeWidth="1.1"
          strokeDasharray="4 10"
        />

        {/* Delicate drifting route beacons */}
        <circle cx="230" cy="492" r="4" fill="#0D3B36" fillOpacity="0.14" className="ambient-beacon" />
        <circle cx="1190" cy="212" r="4" fill="#A66C18" fillOpacity="0.28" className="ambient-beacon ambient-beacon-delay" />

        {/* Faint compass rose in bottom-right */}
        <g transform="translate(1280, 670)" stroke="#0D3B36" strokeOpacity="0.075">
          <circle cx="0" cy="0" r="88" strokeWidth="1" />
          <circle cx="0" cy="0" r="56" strokeWidth="0.8" strokeDasharray="3 6" />
          <line x1="-102" y1="0" x2="102" y2="0" strokeWidth="0.9" />
          <line x1="0" y1="-102" x2="0" y2="102" strokeWidth="0.9" />
        </g>

        {/* Subtle tiny plane gliding gently along upper-right arc */}
        <g className="ambient-plane-drift" transform="translate(1150, 210) rotate(-14)">
          <path
            d="M-12 0 L8 0 L12 2 L8 4 L-12 4 L-8 2 Z M-2 0 L-7 -9 L-3 -9 L3 0 M-2 4 L-7 13 L-3 13 L3 4"
            fill="#0D3B36"
            fillOpacity="0.16"
          />
        </g>

        {/* Runway centerline subtle rhythm at bottom */}
        <line
          x1="80"
          y1="786"
          x2="1360"
          y2="786"
          stroke="#0D3B36"
          strokeOpacity="0.07"
          strokeWidth="2"
          strokeDasharray="24 22"
        />
      </svg>
    </div>
  )
}

export function ChaptersAtmosphere() {
  return (
    <div className="ambient-layer ambient-chapters" aria-hidden="true">
      {/* Subtle architectural blueprint dot-grid drifting lightly with track scroll */}
      <div className="ambient-chapters-grid" />

      {/* Moving runway distance marker strip along bottom */}
      <div className="ambient-runway-ticks">
        {Array.from({ length: 16 }, (_, i) => (
          <span key={i} className="ambient-tick" />
        ))}
      </div>

      {/* Faint scrolling flight-hub watermarks */}
      <div className="ambient-hub-strip">
        <span>DEL</span>
        <span>BOM</span>
        <span>BLR</span>
        <span>HYD</span>
        <span>MAA</span>
        <span>CCU</span>
      </div>
    </div>
  )
}
