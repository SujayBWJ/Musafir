import { useId } from 'react'
import type { SceneId } from '../../data/journey'

/**
 * Shared architectural flat-illustration parts for Musafir's 7 scenes.
 * Light direction: upper-left daylight (day) / warm interior pendants (dusk).
 * Rule: generic signage only — no named cities inside the journey artwork.
 */

function SharedDefs({ uid }: { uid: string }) {
  return (
    <defs>
      <linearGradient id={`skyGrad-${uid}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="var(--art-sky-top)" />
        <stop offset="62%" stopColor="var(--art-sky-mid)" />
        <stop offset="100%" stopColor="var(--art-sky-low)" />
      </linearGradient>
      <linearGradient id={`glassShine-${uid}`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="var(--art-glass-hi)" stopOpacity="0.6" />
        <stop offset="45%" stopColor="var(--art-glass)" stopOpacity="0.16" />
        <stop offset="100%" stopColor="var(--art-glass)" stopOpacity="0.06" />
      </linearGradient>
      <linearGradient id={`floorGrad-${uid}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="var(--art-floor-mid)" />
        <stop offset="100%" stopColor="var(--art-floor-light)" />
      </linearGradient>
      <linearGradient id={`lampCone-${uid}`} x1="0.5" y1="0" x2="0.5" y2="1">
        <stop offset="0%" stopColor="var(--art-lamp-glow)" stopOpacity="1" />
        <stop offset="100%" stopColor="var(--art-lamp-glow)" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={`beamSun-${uid}`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#fffaf0" stopOpacity="0.34" />
        <stop offset="100%" stopColor="#fffaf0" stopOpacity="0" />
      </linearGradient>
    </defs>
  )
}

function PendantLamp({ x, y = 78, uid }: { x: number; y?: number; uid: string }) {
  return (
    <g>
      <line x1={x} y1="0" x2={x} y2={y - 10} stroke="var(--art-metal-dark)" strokeWidth="2" />
      <polygon points={`${x - 16},${y} ${x + 16},${y} ${x + 8},${y - 14} ${x - 8},${y - 14}`} fill="var(--art-metal-dark)" />
      <ellipse cx={x} cy={y} rx="12" ry="3.5" fill="var(--art-lamp-bulb)" />
      <polygon points={`${x - 16},${y + 2} ${x + 16},${y + 2} ${x + 82},${y + 240} ${x - 82},${y + 240}`} fill={`url(#lampCone-${uid})`} />
    </g>
  )
}

function Traveller({
  x,
  y,
  scale = 1,
  coat = 'var(--art-person-1)',
  bagColor = 'var(--art-coral-mid)',
  facingRight = true,
  withCarryOn = true,
}: {
  x: number
  y: number
  scale?: number
  coat?: string
  bagColor?: string
  facingRight?: boolean
  withCarryOn?: boolean
}) {
  const dir = facingRight ? 1 : -1
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale * dir}, ${scale})`}>
      {/* Contact shadow */}
      <ellipse cx="4" cy="0" rx={withCarryOn ? 38 : 22} ry="6" fill="var(--art-shadow)" />
      {/* Carry-on rolling suitcase */}
      {withCarryOn && (
        <g transform="translate(-34, -44)">
          <line x1="16" y1="0" x2="16" y2="-24" stroke="var(--art-metal-dark)" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="11" y1="-24" x2="21" y2="-24" stroke="var(--art-metal-dark)" strokeWidth="3" strokeLinecap="round" />
          <rect x="0" y="0" width="24" height="39" rx="4" fill={bagColor} />
          <rect x="0" y="0" width="9" height="39" rx="4" fill="#ffffff" opacity="0.14" />
          <rect x="19" y="0" width="5" height="39" rx="2" fill="#000000" opacity="0.14" />
          <circle cx="5" cy="41" r="3" fill="var(--art-navy)" />
          <circle cx="19" cy="41" r="3" fill="var(--art-navy)" />
        </g>
      )}
      {/* Legs */}
      <rect x="-7" y="-48" width="7" height="44" rx="3" fill="var(--art-navy)" />
      <rect x="4" y="-48" width="7" height="44" rx="3" fill="var(--art-navy-soft)" />
      <rect x="-7" y="-6" width="12" height="5" rx="2.5" fill="var(--art-navy)" />
      <rect x="4" y="-6" width="12" height="5" rx="2.5" fill="var(--art-navy)" />
      {/* Coat torso */}
      <path d="M-13,-96 C-13,-104 13,-104 13,-96 L16,-46 L-14,-46 Z" fill={coat} />
      <path d="M-13,-96 C-13,-104 0,-104 0,-96 L0,-46 L-14,-46 Z" fill="#ffffff" opacity="0.09" />
      {/* Head */}
      <circle cx="2" cy="-115" r="11.5" fill="var(--art-person-skin)" />
      <path d="M-9,-118 C-9,-128 12,-129 13,-117 C9,-121 -4,-121 -9,-114 Z" fill="var(--art-navy)" />
      {/* Small shoulder strap */}
      <line x1="-8" y1="-97" x2="10" y2="-56" stroke="var(--art-wood-dark)" strokeWidth="2.5" />
    </g>
  )
}

function Suitcase({
  x,
  y,
  w = 54,
  h = 40,
  color = 'var(--art-coral-mid)',
  shadow = true,
  tagged = false,
}: {
  x: number
  y: number
  w?: number
  h?: number
  color?: string
  shadow?: boolean
  tagged?: boolean
}) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      {shadow && <ellipse cx={w / 2} cy={h + 2} rx={w * 0.56} ry="5" fill="var(--art-shadow)" />}
      <path d={`M${w * 0.34},0 V-8 H${w * 0.66} V0`} fill="none" stroke="var(--art-metal-dark)" strokeWidth="3" strokeLinejoin="round" />
      <rect x="0" y="0" width={w} height={h} rx="6" fill={color} />
      <rect x="0" y="0" width={w * 0.32} height={h} rx="6" fill="#ffffff" opacity="0.16" />
      <rect x={w * 0.78} y="0" width={w * 0.22} height={h} rx="4" fill="#000000" opacity="0.16" />
      <line x1={w * 0.24} y1="6" x2={w * 0.24} y2={h - 6} stroke="#000000" strokeOpacity="0.14" strokeWidth="2" />
      <line x1={w * 0.76} y1="6" x2={w * 0.76} y2={h - 6} stroke="#000000" strokeOpacity="0.14" strokeWidth="2" />
      {tagged && (
        <g transform={`translate(${w * 0.66}, -2) rotate(12)`}>
          <rect x="0" y="0" width="9" height="18" rx="1.5" fill="#fffdf6" stroke="var(--art-metal-mid)" strokeWidth="0.8" />
          <rect x="1.5" y="4" width="6" height="2" fill="var(--art-navy)" />
          <rect x="1.5" y="8" width="6" height="1.5" fill="var(--art-navy)" />
          <rect x="1.5" y="11" width="6" height="1.5" fill="var(--art-navy)" />
        </g>
      )}
    </g>
  )
}

function Plant({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <ellipse cx="0" cy="0" rx="26" ry="5.5" fill="var(--art-shadow)" />
      <path d="M-14,-44 C-28,-66 -22,-90 -6,-74 C-12,-96 2,-104 6,-78 C16,-98 30,-84 14,-56 C24,-62 28,-48 12,-42 Z" fill="var(--art-sage-mid)" />
      <path d="M-12,-44 C-18,-62 -8,-84 -2,-66" fill="none" stroke="var(--art-sage-light)" strokeWidth="2" />
      <polygon points="-18,-44 18,-44 13,0 -13,0" fill="var(--art-wood-mid)" />
      <polygon points="-18,-44 -2,-44 -2,0 -13,0" fill="var(--art-wood-light)" />
      <rect x="-20" y="-48" width="40" height="6" rx="2" fill="var(--art-wood-dark)" />
    </g>
  )
}

function HangingSign({ x, y, w = 220, label, sub }: { x: number; y: number; w?: number; label: string; sub?: string }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <line x1={-w * 0.34} y1={-y} x2={-w * 0.34} y2="0" stroke="var(--art-metal-mid)" strokeWidth="2.5" />
      <line x1={w * 0.34} y1={-y} x2={w * 0.34} y2="0" stroke="var(--art-metal-mid)" strokeWidth="2.5" />
      <rect x={-w / 2} y="0" width={w} height={sub ? 56 : 42} rx="6" fill="var(--art-navy)" />
      <rect x={-w / 2} y="0" width={w} height="5" rx="3" fill="var(--art-coral-mid)" />
      <text
        x="0"
        y={sub ? 27 : 27}
        textAnchor="middle"
        fill="var(--art-board-text)"
        fontFamily="var(--font-display)"
        fontSize="15"
        fontWeight="600"
        letterSpacing="1.6"
      >
        {label}
      </text>
      {sub && (
        <text
          x="0"
          y="45"
          textAnchor="middle"
          fill="var(--art-board-hi)"
          fontFamily="var(--font-body)"
          fontSize="11.5"
          letterSpacing="0.8"
        >
          {sub}
        </text>
      )}
    </g>
  )
}

function CeilingDeck() {
  return (
    <g>
      <rect x="0" y="0" width="1000" height="44" fill="var(--art-wall-dark)" />
      <rect x="0" y="34" width="1000" height="10" fill="var(--art-wall-mid)" />
      {[80, 260, 440, 620, 800].map((lx) => (
        <rect key={lx} x={lx} y="14" width="120" height="8" rx="4" fill="var(--art-wall-light)" opacity="0.45" />
      ))}
    </g>
  )
}

/* ============================================================================
   SCENE 01 — THE BEGINNING (Hero Terminal Concourse)
   ========================================================================== */
export function SceneBeginning({ uid }: { uid: string }) {
  return (
    <svg
      className="art-svg"
      viewBox="0 0 1000 560"
      role="img"
      aria-label="Sunlit airport terminal hall with tall glass windows, a departing aircraft outside, and a calm traveller with a carry-on suitcase."
    >
      <SharedDefs uid={uid} />
      {/* Sky beyond panoramic terminal glass */}
      <rect x="0" y="0" width="1000" height="360" fill={`url(#skyGrad-${uid})`} />
      <circle cx="215" cy="128" r="56" fill="var(--art-sun)" opacity="var(--art-sun-opacity)" />

      {/* Drifting soft clouds */}
      <g className="art-cloud-drift" opacity="0.82">
        <path d="M90,145 h110 a18,18 0 0 0 0,-36 a24,24 0 0 0 -42,-12 a20,20 0 0 0 -36,12 a18,18 0 0 0 -32,36 z" fill="var(--art-cloud)" />
        <path d="M620,115 h130 a16,16 0 0 0 0,-32 a26,26 0 0 0 -48,-10 a20,20 0 0 0 -38,14 a16,16 0 0 0 -44,28 z" fill="var(--art-cloud)" />
      </g>

      {/* Distant aircraft silhouetted in warm airside haze */}
      <g className="art-plane-glide" transform="translate(560, 178)">
        <path d="M0,26 L92,26 C112,26 126,18 134,12 C138,9 148,14 140,21 C129,30 112,35 90,35 L18,35 L2,46 L-10,46 L-2,32 L-16,14 L-6,12 L8,26 Z" fill="var(--art-plane-light)" />
        <polygon points="48,26 84,26 62,1 50,1" fill="var(--art-plane-mid)" />
        <polygon points="46,35 76,35 58,52 48,52" fill="var(--art-plane-dark)" opacity="0.55" />
        <circle cx="96" cy="29" r="1.8" fill="var(--art-coral-mid)" />
      </g>

      {/* Airfield ground strip */}
      <rect x="0" y="302" width="1000" height="58" fill="var(--art-runway)" />
      <line x1="0" y1="330" x2="1000" y2="330" stroke="var(--art-wall-light)" strokeWidth="2.5" strokeDasharray="24 22" opacity="0.6" />
      {[120, 290, 460, 630, 800, 940].map((rx) => (
        <circle key={rx} cx={rx} cy="306" r="3" fill="var(--art-lamp-bulb)" opacity="0.9" />
      ))}

      {/* Glass curtain wall sheen & mullions */}
      <rect x="0" y="40" width="1000" height="320" fill={`url(#glassShine-${uid})`} />
      <polygon points="100,40 310,40 530,520 260,520" fill={`url(#beamSun-${uid})`} />
      {[100, 240, 380, 520, 660, 800, 940].map((mx) => (
        <rect key={mx} x={mx} y="38" width="9" height="324" fill="var(--art-mullion)" opacity="0.55" />
      ))}
      <rect x="0" y="196" width="1000" height="6" fill="var(--art-mullion)" opacity="0.45" />
      <rect x="0" y="346" width="1000" height="14" fill="var(--art-wall-mid)" />

      {/* Terminal travertine floor */}
      <rect x="0" y="360" width="1000" height="200" fill={`url(#floorGrad-${uid})`} />
      {[420, 480].map((fy) => (
        <line key={fy} x1="0" y1={fy} x2="1000" y2={fy} stroke="var(--art-floor-shadow)" strokeWidth="1" opacity="0.5" />
      ))}
      {/* Subtle architectural perspective floor seams */}
      {[140, 320, 500, 680, 860].map((fx, i) => (
        <line key={fx} x1={fx} y1="360" x2={fx + (i - 2) * 140} y2="560" stroke="var(--art-floor-shadow)" strokeWidth="1" opacity="0.42" />
      ))}

      {/* Guiding terrazzo pathway strip leading forward */}
      <polygon points="360,560 660,560 580,360 440,360" fill="var(--art-wall-light)" opacity="0.5" />

      {/* Architectural side columns */}
      <rect x="0" y="40" width="44" height="520" fill="var(--art-wall-mid)" />
      <rect x="30" y="40" width="14" height="520" fill="var(--art-wall-dark)" />
      <rect x="956" y="40" width="44" height="520" fill="var(--art-wall-mid)" />
      <rect x="956" y="40" width="14" height="520" fill="var(--art-wall-light)" />

      {/* Quiet bench on left */}
      <g transform="translate(120, 405)">
        <ellipse cx="95" cy="54" rx="108" ry="8" fill="var(--art-shadow)" />
        <rect x="18" y="30" width="8" height="24" fill="var(--art-metal-dark)" />
        <rect x="164" y="30" width="8" height="24" fill="var(--art-metal-dark)" />
        <rect x="0" y="18" width="190" height="14" rx="4" fill="var(--art-wood-light)" />
        <rect x="0" y="26" width="190" height="6" rx="3" fill="var(--art-wood-dark)" />
        <rect x="0" y="-4" width="190" height="15" rx="4" fill="var(--art-wood-mid)" />
      </g>

      {/* Ceiling & pendant lamps */}
      <CeilingDeck />
      <PendantLamp x={240} y={84} uid={uid} />
      <PendantLamp x={500} y={84} uid={uid} />
      <PendantLamp x={760} y={84} uid={uid} />

      {/* Hanging generic departure sign */}
      <HangingSign x={500} y={108} w={268} label="DEPARTURES" sub="CHECK-IN  ·  SECURITY  ·  GATES" />

      {/* Greenery */}
      <Plant x={92} y={472} scale={1.1} />
      <Plant x={885} y={456} scale={0.95} />

      {/* Calm first-time flyer looking toward departures */}
      <Traveller x={410} y={495} scale={1.18} coat="var(--art-person-1)" bagColor="var(--art-coral-mid)" />
      <Traveller x={695} y={454} scale={0.88} coat="var(--art-person-2)" bagColor="var(--art-steel)" facingRight={false} withCarryOn={true} />
    </svg>
  )
}

/* ============================================================================
   SCENE 02 — CHECK-IN COUNTER
   ========================================================================== */
export function SceneCheckIn({ uid }: { uid: string }) {
  return (
    <svg
      className="art-svg"
      viewBox="0 0 1000 560"
      role="img"
      aria-label="Airport check-in hall with glowing counter monitors, overhead airline row displays, stanchion queue ribbons, and a passenger handing over ID."
    >
      <SharedDefs uid={uid} />
      {/* Interior architectural back wall */}
      <rect x="0" y="0" width="1000" height="360" fill="var(--art-wall-light)" />
      <rect x="0" y="0" width="1000" height="160" fill="var(--art-wall-mid)" opacity="0.55" />
      {/* Vertical acoustic timber slats */}
      {Array.from({ length: 28 }, (_, i) => (
        <rect key={i} x={i * 36 + 10} y="44" width="6" height="316" fill="var(--art-wall-dark)" opacity="0.28" />
      ))}

      {/* Floor */}
      <rect x="0" y="360" width="1000" height="200" fill={`url(#floorGrad-${uid})`} />
      <line x1="0" y1="360" x2="1000" y2="360" stroke="var(--art-wall-dark)" strokeWidth="2" />

      {/* Overhead row display screens */}
      {[185, 470, 755].map((sx, idx) => (
        <g key={sx} transform={`translate(${sx}, 110)`}>
          <line x1="40" y1="-110" x2="40" y2="0" stroke="var(--art-metal-dark)" strokeWidth="3" />
          <line x1="120" y1="-110" x2="120" y2="0" stroke="var(--art-metal-dark)" strokeWidth="3" />
          <rect x="0" y="0" width="160" height="72" rx="6" fill="var(--art-board-bg)" />
          <rect x="0" y="0" width="160" height="6" rx="3" fill={idx === 1 ? 'var(--art-coral-mid)' : 'var(--art-sage-mid)'} />
          <text x="16" y="29" fill="var(--art-board-text)" fontFamily="var(--font-display)" fontSize="14" fontWeight="600">
            {idx === 0 ? 'WEB CHECK-IN' : idx === 1 ? 'ROW B · OPEN' : 'BAG DROP'}
          </text>
          <text x="16" y="48" fill={idx === 1 ? 'var(--art-board-hi)' : 'var(--art-board-ok)'} fontFamily="var(--font-body)" fontSize="11.5">
            {idx === 0 ? 'Counter 1–3' : idx === 1 ? 'Counter 4–6' : 'Counter 7–9'}
          </text>
          <rect x="16" y="56" width="84" height="4" rx="2" fill="var(--art-board-text)" opacity="0.22" />
        </g>
      ))}

      {/* Check-in desks row (3-tone planes + contact shadows) */}
      {[140, 425, 710].map((dx, idx) => (
        <g key={dx} transform={`translate(${dx}, 296)`}>
          {/* Shadow */}
          <ellipse cx="115" cy="116" rx="126" ry="11" fill="var(--art-shadow)" />
          {/* Back desk wall */}
          <rect x="0" y="18" width="230" height="96" rx="6" fill={idx === 1 ? 'var(--art-wood-mid)' : 'var(--art-wall-mid)'} />
          <rect x="0" y="18" width="230" height="14" rx="3" fill={idx === 1 ? 'var(--art-wood-light)' : 'var(--art-wall-light)'} />
          <rect x="0" y="102" width="230" height="12" rx="2" fill={idx === 1 ? 'var(--art-wood-dark)' : 'var(--art-wall-dark)'} />
          {/* Accent stripe */}
          <rect x="14" y="46" width="60" height="8" rx="4" fill={idx === 1 ? 'var(--art-coral-mid)' : 'var(--art-metal-mid)'} />
          <rect x="14" y="62" width="120" height="5" rx="2.5" fill="var(--art-navy)" opacity="0.18" />
          {/* Staff figure behind desk */}
          <g transform="translate(115, 18)">
            <circle cx="0" cy="-58" r="11" fill="var(--art-person-skin)" />
            <path d="M-11,-61 C-11,-71 11,-71 11,-60 C7,-64 -5,-64 -11,-57 Z" fill="var(--art-navy)" />
            <path d="M-18,0 L-14,-44 C-14,-48 14,-48 14,-44 L18,0 Z" fill="var(--art-navy-soft)" />
            <polygon points="-4,-44 4,-44 0,-26" fill="var(--art-coral-light)" />
          </g>
          {/* Desk monitor */}
          <rect x="38" y="-12" width="46" height="30" rx="3" fill="var(--art-navy)" />
          <rect x="42" y="-8" width="38" height="22" rx="1.5" fill="var(--art-glass)" opacity="0.85" />
          <rect x="57" y="18" width="8" height="6" fill="var(--art-metal-dark)" />
          {/* Boarding pass printer / ID tray */}
          {idx === 1 && (
            <g transform="translate(148, 8)">
              <rect x="0" y="0" width="52" height="12" rx="2" fill="var(--art-metal-dark)" />
              <rect x="10" y="-6" width="30" height="10" rx="1.5" fill="#fffdf6" />
              <rect x="14" y="-3" width="14" height="2" fill="var(--art-coral-mid)" />
            </g>
          )}
        </g>
      ))}

      {/* Velvet queue stanchions */}
      {[120, 290, 620, 810].map((px) => (
        <g key={px} transform={`translate(${px}, 456)`}>
          <ellipse cx="0" cy="48" rx="14" ry="4" fill="var(--art-shadow)" />
          <rect x="-10" y="42" width="20" height="6" rx="2" fill="var(--art-metal-dark)" />
          <rect x="-3.5" y="-10" width="7" height="54" fill="var(--art-metal-mid)" />
          <circle cx="0" cy="-12" r="5" fill="var(--art-metal-light)" />
        </g>
      ))}
      <path d="M120,452 Q205,478 290,452" fill="none" stroke="var(--art-coral-mid)" strokeWidth="4" />
      <path d="M620,452 Q715,478 810,452" fill="none" stroke="var(--art-sage-mid)" strokeWidth="4" />

      {/* Ceiling & lamps */}
      <CeilingDeck />
      <PendantLamp x={265} y={76} uid={uid} />
      <PendantLamp x={550} y={76} uid={uid} />
      <PendantLamp x={835} y={76} uid={uid} />

      {/* Passenger standing calmly at center desk with ID in hand */}
      <Traveller x={505} y={502} scale={1.12} coat="var(--art-person-1)" bagColor="var(--art-coral-mid)" facingRight={false} />
      {/* Tiny visible ID card held forward */}
      <rect x="466" y="388" width="20" height="13" rx="2" fill="#fffdf8" stroke="var(--art-sage-mid)" strokeWidth="1.5" />
      <rect x="470" y="392" width="7" height="5" rx="1" fill="var(--art-sage-light)" />
    </svg>
  )
}

/* ============================================================================
   SCENE 03 — BAGGAGE DROP
   ========================================================================== */
export function SceneBaggage({ uid }: { uid: string }) {
  return (
    <svg
      className="art-svg"
      viewBox="0 0 1000 560"
      role="img"
      aria-label="Airport baggage drop area showing a cabin bag sizer cage, moving conveyor belt with tagged suitcases, and overhead allowance sign."
    >
      <SharedDefs uid={uid} />
      <rect x="0" y="0" width="1000" height="360" fill="var(--art-wall-light)" />
      {/* Recessed conveyor wall bay */}
      <rect x="590" y="196" width="320" height="164" rx="12" fill="var(--art-wall-dark)" />
      <rect x="615" y="220" width="270" height="140" rx="8" fill="var(--art-navy)" />
      {/* Vinyl curtain flaps */}
      {Array.from({ length: 12 }, (_, i) => (
        <rect key={i} x={622 + i * 22} y="224" width="17" height="128" fill="var(--art-navy-soft)" opacity="0.88" />
      ))}

      {/* Floor */}
      <rect x="0" y="360" width="1000" height="200" fill={`url(#floorGrad-${uid})`} />
      <line x1="0" y1="360" x2="1000" y2="360" stroke="var(--art-wall-dark)" strokeWidth="2" />

      {/* Overhead sign */}
      <HangingSign x={515} y={96} w={278} label="BAGGAGE DROP" sub="CABIN 7 KG  ·  CHECKED PER FARE" />

      {/* Left: Cabin bag sizer frame */}
      <g transform="translate(150, 324)">
        <ellipse cx="56" cy="148" rx="68" ry="9" fill="var(--art-shadow)" />
        <rect x="0" y="0" width="112" height="146" rx="6" fill="none" stroke="var(--art-metal-dark)" strokeWidth="5" />
        <rect x="6" y="6" width="100" height="30" rx="3" fill="var(--art-sage-mid)" />
        <text x="56" y="26" textAnchor="middle" fill="#fffdf6" fontFamily="var(--font-display)" fontSize="13" fontWeight="600">
          CABIN 7 KG
        </text>
        {/* Cabin bag neatly inside sizer */}
        <Suitcase x={24} y={62} w={64} h={76} color="var(--art-sage-light)" shadow={false} />
      </g>

      {/* Center-right: Weighing platform & long conveyor belt */}
      <g transform="translate(335, 336)">
        <rect x="0" y="42" width="590" height="72" rx="6" fill="var(--art-metal-dark)" />
        <rect x="0" y="42" width="590" height="12" fill="var(--art-metal-mid)" />
        {/* Moving belt surface */}
        <rect x="12" y="24" width="566" height="24" rx="4" fill="#2d3b43" />
        <g className="art-belt-scroll">
          {Array.from({ length: 16 }, (_, i) => (
            <line key={i} x1={i * 44 - 20} y1="26" x2={i * 44 - 6} y2="46" stroke="var(--art-metal-mid)" strokeWidth="2.5" opacity="0.45" />
          ))}
        </g>
        {/* Belt rollers */}
        {[40, 140, 240, 340, 440, 540].map((rx) => (
          <circle key={rx} cx={rx} cy="78" r="11" fill="var(--art-metal-mid)" />
        ))}
        {/* Digital weight scale pole */}
        <rect x="74" y="-82" width="10" height="110" fill="var(--art-metal-dark)" />
        <rect x="34" y="-128" width="90" height="52" rx="6" fill="var(--art-board-bg)" />
        <text x="79" y="-102" textAnchor="middle" fill="var(--art-board-ok)" fontFamily="var(--font-display)" fontSize="18" fontWeight="600">
          13.4 kg
        </text>
        <text x="79" y="-86" textAnchor="middle" fill="var(--art-board-text)" fontFamily="var(--font-body)" fontSize="10" opacity="0.78">
          CHECKED BAG
        </text>
      </g>

      {/* Moving suitcases gliding gently along the belt */}
      <g className="art-bag-glide">
        <Suitcase x={420} y={292} w={74} h={58} color="var(--art-coral-mid)" shadow={false} tagged />
        <Suitcase x={560} y={306} w={62} h={44} color="var(--art-wood-mid)" shadow={false} tagged />
      </g>

      {/* Right barcode tag kiosk */}
      <g transform="translate(868, 355)">
        <ellipse cx="22" cy="126" rx="34" ry="7" fill="var(--art-shadow)" />
        <rect x="0" y="0" width="44" height="126" rx="5" fill="var(--art-wall-mid)" />
        <rect x="6" y="12" width="32" height="22" rx="2" fill="var(--art-navy)" />
        <rect x="14" y="42" width="16" height="4" rx="2" fill="var(--art-coral-mid)" />
      </g>

      {/* Ceiling & lamps */}
      <CeilingDeck />
      <PendantLamp x={220} y={76} uid={uid} />
      <PendantLamp x={515} y={76} uid={uid} />
      <PendantLamp x={800} y={76} uid={uid} />

      <Plant x={64} y={482} scale={1} />
    </svg>
  )
}

/* ============================================================================
   SCENE 04 — SECURITY CHECK
   ========================================================================== */
export function SceneSecurity({ uid }: { uid: string }) {
  return (
    <svg
      className="art-svg"
      viewBox="0 0 1000 560"
      role="img"
      aria-label="Airport security screening lane with tray preparation table, X-ray scanner tunnel, and walk-through archway."
    >
      <SharedDefs uid={uid} />
      <rect x="0" y="0" width="1000" height="360" fill="var(--art-wall-light)" />
      <rect x="0" y="295" width="1000" height="65" fill="var(--art-wall-mid)" opacity="0.45" />
      <rect x="0" y="360" width="1000" height="200" fill={`url(#floorGrad-${uid})`} />

      {/* Hanging security lane signage */}
      <HangingSign x={500} y={96} w={286} label="SECURITY SCREENING" sub="LAPTOPS &amp; LIQUIDS IN TRAY" />

      {/* Left: Tray loading roller table */}
      <g transform="translate(115, 342)">
        <ellipse cx="145" cy="112" rx="156" ry="10" fill="var(--art-shadow)" />
        <rect x="0" y="26" width="290" height="20" rx="4" fill="var(--art-metal-mid)" />
        <rect x="18" y="46" width="12" height="64" fill="var(--art-metal-dark)" />
        <rect x="260" y="46" width="12" height="64" fill="var(--art-metal-dark)" />
        {/* Empty tray stack */}
        <rect x="14" y="14" width="60" height="12" rx="2" fill="var(--art-metal-light)" />
        <rect x="14" y="4" width="60" height="10" rx="2" fill="var(--art-wood-light)" />
        {/* Prepared tray with laptop + phone */}
        <g className="art-tray-glide">
          <rect x="115" y="10" width="84" height="16" rx="3" fill="var(--art-steel)" opacity="0.88" />
          <rect x="128" y="4" width="38" height="8" rx="1.5" fill="var(--art-navy)" />
          <rect x="172" y="6" width="16" height="6" rx="1" fill="var(--art-coral-light)" />
        </g>
        {/* Cabin bag ready for scanner */}
        <Suitcase x={218} y={-12} w={44} h={38} color="var(--art-sage-mid)" shadow={false} />
      </g>

      {/* Center: X-Ray Tunnel Machine */}
      <g transform="translate(405, 224)">
        <ellipse cx="122" cy="230" rx="132" ry="12" fill="var(--art-shadow)" />
        {/* Outer machine shell (3-tone planes) */}
        <rect x="0" y="28" width="244" height="156" rx="10" fill="var(--art-wall-mid)" />
        <rect x="0" y="28" width="244" height="22" rx="6" fill="var(--art-wall-light)" />
        <rect x="0" y="168" width="244" height="62" rx="4" fill="var(--art-metal-dark)" />
        {/* Tunnel opening */}
        <rect x="16" y="70" width="64" height="90" rx="6" fill="var(--art-navy)" />
        {Array.from({ length: 5 }, (_, i) => (
          <rect key={i} x={21 + i * 11} y="74" width="8" height="82" fill="var(--art-navy-soft)" />
        ))}
        {/* Monitoring display top-right */}
        <rect x="120" y="-18" width="96" height="58" rx="5" fill="var(--art-board-bg)" />
        <rect x="126" y="-12" width="84" height="46" rx="2" fill="#234857" />
        {/* Subtle stylized X-ray outline of suitcase */}
        <rect x="148" y="2" width="38" height="24" rx="3" fill="none" stroke="var(--art-board-ok)" strokeWidth="2" />
        <line x1="156" y1="10" x2="176" y2="10" stroke="var(--art-board-hi)" strokeWidth="2" />
        <line x1="156" y1="16" x2="168" y2="16" stroke="var(--art-board-ok)" strokeWidth="2" />
        {/* Side accent stripe */}
        <rect x="96" y="106" width="128" height="8" rx="4" fill="var(--art-sage-mid)" />
      </g>

      {/* Right: Walk-through metal detector archway */}
      <g transform="translate(720, 198)">
        <ellipse cx="70" cy="260" rx="84" ry="11" fill="var(--art-shadow)" />
        {/* Arch frame */}
        <rect x="0" y="0" width="28" height="258" rx="4" fill="var(--art-metal-mid)" />
        <rect x="0" y="0" width="10" height="258" rx="2" fill="var(--art-metal-light)" />
        <rect x="112" y="0" width="28" height="258" rx="4" fill="var(--art-metal-dark)" />
        <rect x="0" y="0" width="140" height="32" rx="4" fill="var(--art-navy)" />
        {/* Green proceed indicator bar */}
        <rect x="44" y="12" width="52" height="8" rx="4" fill="var(--art-board-ok)" className="art-status-pulse" />
        {/* Inner shadow */}
        <rect x="28" y="32" width="84" height="226" fill="var(--art-glass)" opacity="0.2" />
      </g>

      {/* Officer calmly guiding traveller */}
      <Traveller x={896} y={468} scale={0.98} coat="var(--art-navy-soft)" withCarryOn={false} facingRight={false} />
      <Traveller x={294} y={482} scale={1.06} coat="var(--art-person-1)" bagColor="var(--art-coral-mid)" facingRight={true} withCarryOn={false} />

      <CeilingDeck />
      <PendantLamp x={245} y={76} uid={uid} />
      <PendantLamp x={515} y={76} uid={uid} />
      <PendantLamp x={790} y={76} uid={uid} />
    </svg>
  )
}

/* ============================================================================
   SCENE 05 — DEPARTURE LOUNGE
   ========================================================================== */
export function SceneLounge({ uid }: { uid: string }) {
  return (
    <svg
      className="art-svg"
      viewBox="0 0 1000 560"
      role="img"
      aria-label="Sunlit airport departure lounge with tall windows, seating row, overhead gate direction signs, and a generic flight information departure board."
    >
      <SharedDefs uid={uid} />
      <rect x="0" y="0" width="1000" height="340" fill={`url(#skyGrad-${uid})`} />
      <circle cx="810" cy="120" r="46" fill="var(--art-sun)" opacity="var(--art-sun-opacity)" />

      {/* Panoramic glass mullions */}
      <rect x="0" y="40" width="1000" height="300" fill={`url(#glassShine-${uid})`} />
      {[120, 290, 460, 630, 800, 960].map((mx) => (
        <rect key={mx} x={mx} y="40" width="8" height="300" fill="var(--art-mullion)" opacity="0.45" />
      ))}
      <rect x="0" y="330" width="1000" height="30" fill="var(--art-wall-mid)" />
      <rect x="0" y="360" width="1000" height="200" fill={`url(#floorGrad-${uid})`} />

      {/* Center hero element: Large Flight Information Display Board (generic — no cities!) */}
      <g transform="translate(322, 92)">
        <rect x="52" y="-92" width="6" height="92" fill="var(--art-metal-dark)" />
        <rect x="298" y="-92" width="6" height="92" fill="var(--art-metal-dark)" />
        <rect x="0" y="0" width="356" height="176" rx="10" fill="var(--art-board-bg)" />
        <rect x="0" y="0" width="356" height="34" rx="10" fill="var(--art-navy-soft)" />
        <rect x="0" y="24" width="356" height="10" fill="var(--art-navy-soft)" />
        <text x="20" y="22" fill="var(--art-board-text)" fontFamily="var(--font-display)" fontSize="13" fontWeight="600" letterSpacing="1.2">
          FLIGHT · GATE · STATUS
        </text>
        {[
          { code: 'SL-214', gate: 'A4', status: 'BOARDING', hi: true },
          { code: 'VA-422', gate: 'B2', status: 'ON TIME', hi: false },
          { code: 'SL-308', gate: 'A7', status: 'ON TIME', hi: false },
          { code: 'DX-816', gate: 'C1', status: 'GATE OPEN', hi: false },
        ].map((row, idx) => (
          <g key={row.code} transform={`translate(20, ${58 + idx * 29})`}>
            <text x="0" y="0" fill="var(--art-board-text)" fontFamily="var(--font-display)" fontSize="14" fontWeight="600">
              {row.code}
            </text>
            <text x="116" y="0" fill="var(--art-board-hi)" fontFamily="var(--font-display)" fontSize="14" fontWeight="600">
              {row.gate}
            </text>
            <rect
              x="184"
              y="-13"
              width="126"
              height="20"
              rx="4"
              fill={row.hi ? 'var(--art-coral-mid)' : 'var(--art-sage-dark)'}
              className={row.hi ? 'art-status-pulse' : undefined}
            />
            <text x="247" y="1" textAnchor="middle" fill="#fffdf6" fontFamily="var(--font-display)" fontSize="10.5" fontWeight="600" letterSpacing="0.8">
              {row.status}
            </text>
          </g>
        ))}
      </g>

      {/* Right directional wing sign */}
      <g transform="translate(744, 152)">
        <rect x="0" y="0" width="174" height="58" rx="6" fill="var(--art-navy)" />
        <text x="16" y="26" fill="var(--art-board-text)" fontFamily="var(--font-display)" fontSize="13.5" fontWeight="600">
          GATES A1–A12  →
        </text>
        <text x="16" y="45" fill="var(--art-board-hi)" fontFamily="var(--font-body)" fontSize="11.5">
          Approx. 6 min walk
        </text>
      </g>

      {/* Row of calm lounge seating */}
      <g transform="translate(150, 386)">
        <ellipse cx="220" cy="76" rx="238" ry="11" fill="var(--art-shadow)" />
        <rect x="16" y="44" width="408" height="8" fill="var(--art-metal-dark)" />
        <rect x="36" y="52" width="10" height="24" fill="var(--art-metal-dark)" />
        <rect x="215" y="52" width="10" height="24" fill="var(--art-metal-dark)" />
        <rect x="394" y="52" width="10" height="24" fill="var(--art-metal-dark)" />
        {[0, 96, 192, 288, 384].map((sx, i) => (
          <g key={sx} transform={`translate(${sx}, 0)`}>
            <rect x="0" y="0" width="58" height="32" rx="6" fill={i % 2 === 0 ? 'var(--art-sage-mid)' : 'var(--art-wall-mid)'} />
            <rect x="0" y="26" width="58" height="18" rx="4" fill={i % 2 === 0 ? 'var(--art-sage-dark)' : 'var(--art-wall-dark)'} />
          </g>
        ))}
      </g>

      {/* Waiting passengers */}
      <Traveller x={290} y={482} scale={1} coat="var(--art-person-1)" bagColor="var(--art-coral-mid)" />
      <Traveller x={785} y={472} scale={0.96} coat="var(--art-person-3)" bagColor="var(--art-wood-mid)" facingRight={false} />

      <Plant x={88} y={472} scale={1.08} />
      <Plant x={910} y={456} scale={0.92} />

      <CeilingDeck />
      <PendantLamp x={210} y={76} uid={uid} />
      <PendantLamp x={770} y={76} uid={uid} />
    </svg>
  )
}

/* ============================================================================
   SCENE 06 — BOARDING GATE
   ========================================================================== */
export function SceneGate({ uid }: { uid: string }) {
  return (
    <svg
      className="art-svg"
      viewBox="0 0 1000 560"
      role="img"
      aria-label="Boarding gate area with gate A4 overhead display, scanner podium, boarding queue lanes, and an enlarged sample boarding pass diagram."
    >
      <SharedDefs uid={uid} />
      <rect x="0" y="0" width="1000" height="360" fill="var(--art-wall-light)" />
      {/* Tall glass window behind gate looking out to apron */}
      <rect x="520" y="44" width="440" height="316" fill={`url(#skyGrad-${uid})`} />
      <rect x="520" y="276" width="440" height="84" fill="var(--art-runway)" />
      <rect x="520" y="44" width="440" height="316" fill={`url(#glassShine-${uid})`} />
      {[660, 810].map((mx) => (
        <rect key={mx} x={mx} y="44" width="8" height="316" fill="var(--art-mullion)" opacity="0.5" />
      ))}

      {/* Floor */}
      <rect x="0" y="360" width="1000" height="200" fill={`url(#floorGrad-${uid})`} />
      <line x1="0" y1="360" x2="1000" y2="360" stroke="var(--art-wall-dark)" strokeWidth="2" />

      {/* Hero Gate Sign */}
      <HangingSign x={495} y={92} w={260} label="GATE A4" sub="NOW BOARDING  ·  ZONE 1 &amp; 2" />

      {/* Gate desk & scanner podium */}
      <g transform="translate(272, 294)">
        <ellipse cx="100" cy="144" rx="116" ry="11" fill="var(--art-shadow)" />
        <rect x="0" y="24" width="200" height="118" rx="6" fill="var(--art-wood-mid)" />
        <rect x="0" y="24" width="200" height="14" rx="3" fill="var(--art-wood-light)" />
        <rect x="0" y="130" width="200" height="12" rx="2" fill="var(--art-wood-dark)" />
        {/* Barcode reader beacon */}
        <rect x="134" y="-8" width="38" height="32" rx="4" fill="var(--art-navy)" />
        <rect x="142" y="2" width="22" height="6" rx="2" fill="var(--art-board-ok)" className="art-status-pulse" />
        {/* Staff greeting */}
        <g transform="translate(72, 24)">
          <circle cx="0" cy="-54" r="11" fill="var(--art-person-skin)" />
          <path d="M-11,-57 C-11,-67 11,-67 11,-56 C7,-60 -5,-60 -11,-53 Z" fill="var(--art-navy)" />
          <path d="M-17,0 L-13,-40 C-13,-44 13,-44 13,-40 L17,0 Z" fill="var(--art-navy-soft)" />
        </g>
      </g>

      {/* Stylized sample boarding pass tucked in lower-left for readability */}
      <g transform="translate(46, 336)">
        <rect x="6" y="8" width="186" height="110" rx="8" fill="var(--art-shadow)" />
        <rect x="0" y="0" width="186" height="110" rx="8" fill="#fffdf8" stroke="var(--art-wall-dark)" strokeWidth="1.2" />
        <rect x="0" y="0" width="186" height="24" rx="8" fill="var(--art-navy)" />
        <rect x="0" y="16" width="186" height="8" fill="var(--art-navy)" />
        <text x="14" y="16" fill="var(--art-board-text)" fontFamily="var(--font-display)" fontSize="10" fontWeight="600" letterSpacing="1">
          SAMPLE BOARDING PASS
        </text>
        <text x="14" y="45" fill="var(--art-ink-3)" fontFamily="var(--font-body)" fontSize="9.5">GATE</text>
        <text x="14" y="65" fill="var(--art-coral-mid)" fontFamily="var(--font-display)" fontSize="20" fontWeight="700">A4</text>
        <text x="68" y="45" fill="var(--art-ink-3)" fontFamily="var(--font-body)" fontSize="9.5">BOARDING</text>
        <text x="68" y="65" fill="var(--art-navy)" fontFamily="var(--font-display)" fontSize="17" fontWeight="600">06:30</text>
        <text x="138" y="45" fill="var(--art-ink-3)" fontFamily="var(--font-body)" fontSize="9.5">SEAT</text>
        <text x="138" y="65" fill="var(--art-navy)" fontFamily="var(--font-display)" fontSize="17" fontWeight="600">12A</text>
        {/* Barcode bars */}
        <g transform="translate(14, 78)" opacity="0.82">
          {[0, 4, 10, 13, 18, 25, 29, 34, 41, 46, 52, 56, 62, 69, 73, 79, 86, 92, 98, 104, 110, 118, 124, 132, 140, 148, 154].map((bx, i) => (
            <rect key={bx} x={bx} y="0" width={i % 3 === 0 ? 3 : 1.5} height="22" fill="var(--art-navy)" />
          ))}
        </g>
      </g>

      {/* Queue lane stanchions + passengers walking forward */}
      {[595, 760].map((px) => (
        <g key={px} transform={`translate(${px}, 436)`}>
          <ellipse cx="0" cy="48" rx="14" ry="4" fill="var(--art-shadow)" />
          <rect x="-3.5" y="-10" width="7" height="58" fill="var(--art-metal-mid)" />
          <circle cx="0" cy="-12" r="5" fill="var(--art-metal-light)" />
        </g>
      ))}
      <path d="M595,432 Q678,452 760,432" fill="none" stroke="var(--art-coral-mid)" strokeWidth="4" />

      <Traveller x={662} y={474} scale={1.06} coat="var(--art-person-1)" bagColor="var(--art-coral-mid)" facingRight={false} />
      <Traveller x={820} y={462} scale={0.94} coat="var(--art-person-2)" bagColor="var(--art-steel)" facingRight={false} />

      <CeilingDeck />
      <PendantLamp x={260} y={76} uid={uid} />
      <PendantLamp x={495} y={76} uid={uid} />
    </svg>
  )
}

/* ============================================================================
   SCENE 07 — BOARDING YOUR FIRST FLIGHT (Aerobridge & Aircraft)
   ========================================================================== */
export function SceneBoarding({ uid }: { uid: string }) {
  return (
    <svg
      className="art-svg"
      viewBox="0 0 1000 560"
      role="img"
      aria-label="Glass boarding bridge connecting the airport terminal to a sunlit passenger aircraft parked on the apron under a calm open sky."
    >
      <SharedDefs uid={uid} />
      {/* Wide serene open sky */}
      <rect x="0" y="0" width="1000" height="390" fill={`url(#skyGrad-${uid})`} />
      <circle cx="195" cy="116" r="58" fill="var(--art-sun)" opacity="var(--art-sun-opacity)" />

      {/* Gentle high clouds */}
      <g className="art-cloud-drift" opacity="0.78">
        <path d="M405,120 h148 a18,18 0 0 0 0,-36 a28,28 0 0 0 -54,-12 a22,22 0 0 0 -42,14 a18,18 0 0 0 -52,34 z" fill="var(--art-cloud)" />
        <path d="M770,96 h110 a14,14 0 0 0 0,-28 a22,22 0 0 0 -40,-8 a18,18 0 0 0 -34,12 a14,14 0 0 0 -36,24 z" fill="var(--art-cloud)" />
      </g>

      {/* Apron tarmac */}
      <rect x="0" y="390" width="1000" height="170" fill="var(--art-runway)" />
      <line x1="0" y1="455" x2="1000" y2="455" stroke="var(--art-lamp-bulb)" strokeWidth="3" strokeDasharray="34 26" opacity="0.55" />
      <line x1="0" y1="510" x2="1000" y2="510" stroke="var(--art-wall-light)" strokeWidth="2" opacity="0.35" />

      {/* Aircraft shadow on tarmac */}
      <ellipse cx="750" cy="442" rx="228" ry="20" fill="var(--art-shadow)" />

      {/* Aircraft tail & fuselage */}
      <g transform="translate(506, 174)">
        {/* Vertical stabilizer tail fin */}
        <path d="M352,66 L418,0 L460,0 L432,82 Z" fill="var(--art-coral-mid)" />
        <path d="M352,66 L418,0 L434,0 L376,66 Z" fill="var(--art-coral-light)" />
        {/* Main fuselage */}
        <path d="M0,126 C0,86 64,66 130,66 L432,66 C454,66 474,80 484,106 L494,132 C474,148 446,158 410,158 L112,158 C56,158 0,148 0,126 Z" fill="var(--art-plane-light)" />
        {/* Lower fuselage shadow curve */}
        <path d="M8,130 C32,148 76,158 116,158 L410,158 C446,158 474,148 492,132 L488,124 C456,136 420,140 380,140 L102,140 C58,140 24,136 8,130 Z" fill="var(--art-plane-mid)" />
        {/* Livery subtle stripe */}
        <path d="M22,126 L472,116 L472,124 L22,133 Z" fill="var(--art-sage-mid)" opacity="0.82" />
        {/* Cockpit windshield */}
        <path d="M36,92 L78,86 L82,102 L26,104 C28,98 32,94 36,92 Z" fill="var(--art-navy)" />
        {/* Cabin windows (glow warmly in dusk mode!) */}
        {Array.from({ length: 11 }, (_, i) => (
          <rect
            key={i}
            x={136 + i * 24}
            y="96"
            width="12"
            height="16"
            rx="5"
            fill="var(--art-lamp-bulb)"
            stroke="var(--art-navy)"
            strokeWidth="1.2"
          />
        ))}
        {/* Open aircraft boarding door receiving bridge */}
        <rect x="92" y="88" width="28" height="46" rx="4" fill="var(--art-navy)" />
        {/* Swept wing */}
        <polygon points="212,134 328,134 398,196 332,196" fill="var(--art-plane-dark)" opacity="0.88" />
        {/* Engine cowling */}
        <rect x="228" y="148" width="58" height="30" rx="10" fill="var(--art-metal-mid)" />
        <ellipse cx="228" cy="163" rx="6" ry="15" fill="var(--art-navy)" />
        {/* Landing gear */}
        <rect x="64" y="156" width="8" height="96" fill="var(--art-metal-dark)" />
        <circle cx="68" cy="256" r="14" fill="var(--art-navy)" />
        <circle cx="68" cy="256" r="5" fill="var(--art-metal-light)" />
        <rect x="272" y="158" width="10" height="96" fill="var(--art-metal-dark)" />
        <circle cx="277" cy="258" r="16" fill="var(--art-navy)" />
        <circle cx="277" cy="258" r="6" fill="var(--art-metal-light)" />
      </g>

      {/* Left terminal building facade */}
      <rect x="0" y="96" width="174" height="360" fill="var(--art-wall-mid)" />
      <rect x="0" y="96" width="174" height="22" fill="var(--art-navy)" />
      <rect x="24" y="148" width="118" height="190" fill="var(--art-glass)" opacity="0.65" />

      {/* Glass boarding bridge (aerobridge) connecting terminal straight to door */}
      <g>
        <ellipse cx="378" cy="442" rx="188" ry="12" fill="var(--art-shadow)" />
        {/* Structural support legs */}
        <rect x="330" y="314" width="18" height="128" fill="var(--art-metal-dark)" />
        <rect x="314" y="432" width="50" height="12" rx="4" fill="var(--art-navy)" />
        <circle cx="322" cy="446" r="8" fill="var(--art-navy)" />
        <circle cx="356" cy="446" r="8" fill="var(--art-navy)" />
        {/* Bridge corridor tube */}
        <polygon points="154,234 612,262 612,334 154,316" fill="var(--art-wall-light)" stroke="var(--art-metal-mid)" strokeWidth="2" />
        {/* Glass window band along bridge showing warm interior */}
        <polygon points="164,250 598,274 598,312 164,294" fill="var(--art-glass)" opacity="0.72" />
        {/* Bridge mullions */}
        {[220, 290, 360, 430, 500, 560].map((bx, i) => (
          <line key={bx} x1={bx} y1={250 + i * 3.8} x2={bx} y2={294 + i * 3.2} stroke="var(--art-mullion)" strokeWidth="3" />
        ))}
        {/* Tiny silhouette of our traveller walking calmly down the bridge */}
        <g transform="translate(390, 304) scale(0.32)">
          <circle cx="0" cy="-76" r="14" fill="var(--art-navy)" />
          <rect x="-12" y="-60" width="24" height="58" rx="6" fill="var(--art-coral-mid)" />
          <rect x="-34" y="-36" width="18" height="34" rx="4" fill="var(--art-sage-dark)" />
        </g>
        {/* Accordion bellows meeting aircraft fuselage */}
        <rect x="598" y="256" width="22" height="80" rx="3" fill="var(--art-navy)" />
      </g>

      {/* Apron edge lights */}
      {[90, 240, 410, 580, 760, 920].map((lx) => (
        <circle key={lx} cx={lx} cy="400" r="3.5" fill="var(--art-lamp-bulb)" opacity="0.95" />
      ))}
    </svg>
  )
}

export function AirportSceneArt({ sceneId }: { sceneId: SceneId }) {
  const uid = useId().replace(/:/g, '')
  switch (sceneId) {
    case 'beginning':
      return <SceneBeginning uid={uid} />
    case 'check-in':
      return <SceneCheckIn uid={uid} />
    case 'baggage':
      return <SceneBaggage uid={uid} />
    case 'security':
      return <SceneSecurity uid={uid} />
    case 'lounge':
      return <SceneLounge uid={uid} />
    case 'gate':
      return <SceneGate uid={uid} />
    case 'boarding':
      return <SceneBoarding uid={uid} />
  }
}
