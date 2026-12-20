/**
 * Single source of truth for the Airport Journey stages, hotspots, prep guide scopes,
 * and curated DEL / BOM / BLR sample overrides — aligned with `FirstFlight MVP plan.md`.
 */

export type GuideScope = 'General guidance' | 'Airline-specific' | 'Airport-specific'

export type SceneId =
  | 'beginning'
  | 'check-in'
  | 'baggage'
  | 'security'
  | 'lounge'
  | 'gate'
  | 'boarding'

export interface SceneHotspot {
  id: string
  /** SVG percentage coordinates inside the 1000x560 illustration viewport */
  x: number
  y: number
  label: string
  title: string
  detail: string
  scope: GuideScope
}

export interface JourneyScene {
  id: SceneId
  stepIndex: number
  shortLabel: string
  title: string
  summary: string
  whatHappens: string
  howMusafirHelps: string
  nextHint: string
  scope: GuideScope
  sourceNote: string
  hotspots: SceneHotspot[]
  checklistHint: string
}

export const JOURNEY_SCENES: JourneyScene[] = [
  {
    id: 'check-in',
    stepIndex: 1,
    shortLabel: 'Check-in',
    title: 'Walk up to check-in knowing what they will ask for.',
    summary:
      'Your first real desk inside the terminal. Staff verify your booking and government ID, confirm your seat, and print your boarding pass if you need a paper copy.',
    whatHappens:
      'Look up at the overhead screens for your airline’s counter row. Hand over your ticket reference (PNR) and original photo ID — the name must match your booking character for character.',
    howMusafirHelps:
      'During Musafir’s five-step booking flow, step 2 explains why your name must match your government ID, and your prep guide marks which check-in cut-off rules come from your airline.',
    nextHint: 'Next: drop off any larger suitcases at baggage drop.',
    scope: 'General guidance',
    sourceNote: 'Confirm exact counter closing times with your airline before leaving home.',
    checklistHint: 'Complete web check-in and pack your original government photo ID.',
    hotspots: [
      {
        id: 'ci-id',
        x: 34,
        y: 54,
        label: '1',
        title: 'Matching photo ID',
        detail:
          'Domestic flights in India require one original government ID (Aadhaar, PAN, Passport, Voter ID, or Driving Licence) matching the name on your booking.',
        scope: 'General guidance',
      },
      {
        id: 'ci-screen',
        x: 64,
        y: 22,
        label: '2',
        title: 'Counter row displays',
        detail:
          'Overhead screens show which row belongs to your airline and separate queues for web check-in, baggage drop, and full-service check-in.',
        scope: 'Airport-specific',
      },
      {
        id: 'ci-pass',
        x: 72,
        y: 58,
        label: '3',
        title: 'Digital or printed pass',
        detail:
          'If you completed web check-in at home, you can keep the boarding pass on your phone — or ask for a printed slip here at no hassle.',
        scope: 'Airline-specific',
      },
    ],
  },
  {
    id: 'baggage',
    stepIndex: 2,
    shortLabel: 'Baggage',
    title: 'Understand your bags before you pay at the counter.',
    summary:
      'Larger suitcases go on the belt into the aircraft hold. One smaller cabin bag stays with you inside the plane.',
    whatHappens:
      'Place your checked suitcase on the weighing scale beside the desk. Staff attach a barcode tag, hand you the claim stub, and send it down the conveyor. Only bring your cabin bag past this point.',
    howMusafirHelps:
      'Musafir’s comparison engine explicitly labels every fare’s baggage rule as included, paid extra, or unknown — and adds the bag fee into the true payable INR total so surprises do not happen here.',
    nextHint: 'Next: head through security screening with your cabin bag.',
    scope: 'Airline-specific',
    sourceNote: 'Exact kg limits vary by airline and fare family — always verify before packing.',
    checklistHint: 'Weigh your bags at home and confirm power banks are in your cabin bag.',
    hotspots: [
      {
        id: 'bg-sizer',
        x: 24,
        y: 62,
        label: '1',
        title: 'Cabin bag size frame',
        detail:
          'Most domestic economy fares allow a 7 kg cabin bag that fits overhead. Keep chargers, medicines, valuables, and documents inside it.',
        scope: 'Airline-specific',
      },
      {
        id: 'bg-scale',
        x: 52,
        y: 57,
        label: '2',
        title: 'Checked bag weighing belt',
        detail:
          'If your fare excludes checked luggage, adding it online during booking is usually cheaper than paying excess weight charges right here.',
        scope: 'Airline-specific',
      },
      {
        id: 'bg-tag',
        x: 78,
        y: 44,
        label: '3',
        title: 'Keep your bag claim stub',
        detail:
          'The sticker placed on your boarding pass matches the barcode on your suitcase. Hold on to it until you pick up your bag after landing.',
        scope: 'General guidance',
      },
    ],
  },
  {
    id: 'security',
    stepIndex: 3,
    shortLabel: 'Security',
    title: 'Trays, archway, and a calm two-minute routine.',
    summary:
      'Security screening keeps everyone safe. Everyone goes through the same steady sequence — there is nothing to rush.',
    whatHappens:
      'Take a plastic tray from the stack. Place electronics, chargers, wallets, keys, and metal accessories inside, put your cabin bag on the belt, then walk through the archway when invited by the officer.',
    howMusafirHelps:
      'Your Musafir checklist puts the security tray reminder right inside your trip dashboard so liquids, laptops, and power banks are already packed near the top of your bag.',
    nextHint: 'Next: walk out into the departure lounge and find your gate.',
    scope: 'General guidance',
    sourceNote: 'Airport procedures can differ slightly by terminal; follow staff instructions.',
    checklistHint: 'Pack liquids, chargers, and laptop so they slide out easily into a tray.',
    hotspots: [
      {
        id: 'sc-tray',
        x: 28,
        y: 60,
        label: '1',
        title: 'Separate tray items',
        detail:
          'Laptops, tablets, power banks, phones, belts, watches, and loose coins typically go into a tray rather than staying inside your backpack.',
        scope: 'General guidance',
      },
      {
        id: 'sc-xray',
        x: 53,
        y: 46,
        label: '2',
        title: 'Bag scanner tunnel',
        detail:
          'Your tray and cabin bag pass slowly through the X-ray tunnel while you walk through the frame. Wait calmly at the far end to collect everything.',
        scope: 'General guidance',
      },
      {
        id: 'sc-arch',
        x: 77,
        y: 48,
        label: '3',
        title: 'Walk-through screening',
        detail:
          'Show your boarding pass at the checkpoint desk before entering. Collect your tray only after checking that no item is left behind.',
        scope: 'Airport-specific',
      },
    ],
  },
  {
    id: 'lounge',
    stepIndex: 4,
    shortLabel: 'Lounge',
    title: 'Catch your breath and watch the departure board.',
    summary:
      'Once past security, the hardest steps are already behind you. Check the departure board for your gate number and relax near it.',
    whatHappens:
      'Gates sometimes open or shift closer to departure. Check the flight information screen for your flight number, walk calmly towards that wing, fill a water bottle, and keep an ear out for announcements.',
    howMusafirHelps:
      'When you search connecting flights, Musafir scores every layover as comfortable, tight, or long — flagging short connections more clearly for first-time flyers.',
    nextHint: 'Next: follow the signs to your boarding gate.',
    scope: 'Airport-specific',
    sourceNote: 'Walking times to far gates are larger at hubs like DEL, BOM, and BLR.',
    checklistHint: 'Check the flight display board once inside the lounge and again 45 min before departure.',
    hotspots: [
      {
        id: 'lg-board',
        x: 68,
        y: 19,
        label: '1',
        title: 'Departure information board',
        detail:
          'Match your flight number (printed on your boarding pass) to find the latest gate number and status: On Time, Boarding, or Gate Changed.',
        scope: 'General guidance',
      },
      {
        id: 'lg-seat',
        x: 31,
        y: 66,
        label: '2',
        title: 'Seating near your wing',
        detail:
          'Choosing seats with clear sightlines to the gate screen helps you stay relaxed without repeatedly refreshing your phone.',
        scope: 'General guidance',
      },
      {
        id: 'lg-signs',
        x: 79,
        y: 35,
        label: '3',
        title: 'Gate wayfinding signs',
        detail:
          'Overhead arrows group gates by letter and number along with typical walking minutes on larger terminals.',
        scope: 'Airport-specific',
      },
    ],
  },
  {
    id: 'gate',
    stepIndex: 5,
    shortLabel: 'Gate',
    title: 'Read your boarding pass like a pro.',
    summary:
      'At the gate, wait until your boarding zone or row is called, then scan your pass and walk straight toward the aircraft.',
    whatHappens:
      'Check four fields on your pass: Flight number, Gate, Boarding time (earlier than departure time), and Seat. When boarding starts, staff scan the barcode and invite groups forward in order.',
    howMusafirHelps:
      'Your Musafir prep guide places your departure details, gate reminders, and airline boarding sequence rules together in one chronological timeline.',
    nextHint: 'Next: step down the boarding bridge onto your first flight.',
    scope: 'Airline-specific',
    sourceNote: 'Boarding gates typically close well before the scheduled departure time.',
    checklistHint: 'Be near your gate before the boarding time printed on your pass.',
    hotspots: [
      {
        id: 'gt-sign',
        x: 62,
        y: 18,
        label: '1',
        title: 'Gate status display',
        detail:
          'Always double-check that the flight number on the gate screen matches your boarding pass before joining the line.',
        scope: 'General guidance',
      },
      {
        id: 'gt-desk',
        x: 38,
        y: 59,
        label: '2',
        title: 'Barcode scanner podium',
        detail:
          'Turn up your phone brightness if using a digital pass so the scanner reads your code on the first try.',
        scope: 'General guidance',
      },
      {
        id: 'gt-lane',
        x: 71,
        y: 61,
        label: '3',
        title: 'Boarding queue lanes',
        detail:
          'Many airlines board in zones or seat rows. Stay seated until your group is announced so the corridor stays calm and moving.',
        scope: 'Airline-specific',
      },
    ],
  },
  {
    id: 'boarding',
    stepIndex: 6,
    shortLabel: 'Boarding',
    title: 'The bridge leads straight to your seat.',
    summary:
      'A short walk down the enclosed boarding bridge brings you to the aircraft door. Cabin crew will greet you and point you to your row.',
    whatHappens:
      'Keep your boarding pass handy so you can spot your row number and window, middle, or aisle letter. Slide your cabin bag into the overhead bin, buckle in, and take a breath — you made it.',
    howMusafirHelps:
      'Even after takeoff, Musafir’s prep guide continues through landing and baggage collection so you know which belt to follow when you arrive.',
    nextHint: 'Continue below to see how Musafir puts all of this together.',
    scope: 'General guidance',
    sourceNote: 'Some flights board via an airport bus and stairs instead of a glass bridge.',
    checklistHint: 'Keep your boarding pass stub handy to find your seat and check baggage belt after landing.',
    hotspots: [
      {
        id: 'bd-bridge',
        x: 34,
        y: 50,
        label: '1',
        title: 'Boarding bridge walkway',
        detail:
          'Fully enclosed and weather-sheltered, this sloped corridor connects the terminal directly to the front aircraft door.',
        scope: 'General guidance',
      },
      {
        id: 'bd-door',
        x: 62,
        y: 44,
        label: '2',
        title: 'Aircraft door & crew greeting',
        detail:
          'Cabin crew check your row number and guide you down the aisle. Seat letters A/F are usually windows on narrow-body domestic jets.',
        scope: 'Airline-specific',
      },
      {
        id: 'bd-claim',
        x: 82,
        y: 62,
        label: '3',
        title: 'After landing: baggage belt',
        detail:
          'On arrival, follow “Baggage Claim” signs and match your flight number on the overhead belt screen if you checked a suitcase.',
        scope: 'General guidance',
      },
    ],
  },
]

export interface TrayItem {
  id: string
  label: string
  goesInTray: boolean
  reason: string
}

export const SECURITY_TRAY_ITEMS: TrayItem[] = [
  { id: 'laptop', label: 'Laptop', goesInTray: true, reason: 'Take out of your backpack and place flat in a tray.' },
  { id: 'powerbank', label: 'Power bank', goesInTray: true, reason: 'Always in cabin baggage, never checked — place in tray.' },
  { id: 'phone', label: 'Phone & wallet', goesInTray: true, reason: 'Empty pockets before stepping through the archway.' },
  { id: 'clothes', label: 'Jacket or scarf', goesInTray: true, reason: 'Remove outer layers or metal-buckled belts when asked.' },
  { id: 'water', label: 'Full water bottle', goesInTray: false, reason: 'Empty or finish before security; refill inside the lounge.' },
]

export interface AirportOverrideSample {
  code: 'DEL' | 'BOM' | 'BLR'
  name: string
  scope: GuideScope
  terminalNote: string
  lastVerified: string
  steps: { phase: string; body: string; scope: GuideScope }[]
}

export const AIRPORT_OVERRIDES: AirportOverrideSample[] = [
  {
    code: 'DEL',
    name: 'Delhi (DEL)',
    scope: 'Airport-specific',
    terminalNote: 'Confirm your exact terminal (T1, T2, or T3) on your booking — they sit on different roads.',
    lastVerified: 'Dec 2026 (Sample)',
    steps: [
      {
        phase: 'Arriving',
        body: 'Allow extra buffer for terminal access roads and entry gate checks during morning peak waves.',
        scope: 'Airport-specific',
      },
      {
        phase: 'Security',
        body: 'Follow terminal signage for domestic security lanes; some checkpoints use automated tray return.',
        scope: 'Airport-specific',
      },
      {
        phase: 'ID check',
        body: 'Keep your original photo ID ready alongside your digital or printed ticket for terminal entry.',
        scope: 'General guidance',
      },
    ],
  },
  {
    code: 'BOM',
    name: 'Mumbai (BOM)',
    scope: 'Airport-specific',
    terminalNote: 'Domestic flights split between Terminal 1 and Terminal 2 — double-check before booking a cab.',
    lastVerified: 'Dec 2026 (Sample)',
    steps: [
      {
        phase: 'Arriving',
        body: 'Check whether your airline departs from T1 or T2; transfer between them requires road travel.',
        scope: 'Airport-specific',
      },
      {
        phase: 'Finding the gate',
        body: 'Large concourses at T2 can involve longer walks — check walking time displayed under gate signs.',
        scope: 'Airport-specific',
      },
      {
        phase: 'Baggage rule',
        body: 'Confirm checked bag weight at home against your fare family before leaving for the airport.',
        scope: 'Airline-specific',
      },
    ],
  },
  {
    code: 'BLR',
    name: 'Bengaluru (BLR)',
    scope: 'Airport-specific',
    terminalNote: 'Airport road travel from central areas can vary widely — plan departure time with traffic buffer.',
    lastVerified: 'Dec 2026 (Sample)',
    steps: [
      {
        phase: 'Leaving home',
        body: 'Start earlier during evening traffic windows and double-check whether your flight uses T1 or T2.',
        scope: 'Airport-specific',
      },
      {
        phase: 'Check-in',
        body: 'Self-bag-drop kiosks are available for select domestic carriers after online web check-in.',
        scope: 'Airline-specific',
      },
      {
        phase: 'Boarding',
        body: 'Stay seated near the gate screen until your boarding zone is announced.',
        scope: 'General guidance',
      },
    ],
  },
]

export const BOOKING_FLOW_STEPS = [
  {
    step: 1,
    title: 'Select flight',
    action: 'Confirm the chosen offer and fare',
    explain: 'Shows exactly what is included, paid extra, or unknown before you enter details.',
  },
  {
    step: 2,
    title: 'Passenger details',
    action: 'Enter name, DOB, gender, ID type, contact',
    explain: 'Explains why your name must match your government ID exactly.',
  },
  {
    step: 3,
    title: 'Baggage & extras',
    action: 'Add checked bags or pick a seat',
    explain: 'Explains cabin vs checked baggage and why adding online beats airport counter fees.',
  },
  {
    step: 4,
    title: 'Fare breakdown',
    action: 'Review base fare, taxes, extras & total',
    explain: 'Shows every line item and why the payable total differs from the headline price.',
  },
  {
    step: 5,
    title: 'Confirm',
    action: 'Receive simulated confirmation (e.g. FF-7K2M9Q)',
    explain: 'Creates your trip, attaches the prep guide, and reminds you: “Simulated booking, no ticket issued.”',
  },
]

export const INITIAL_CHECKLIST = [
  { id: 'ck-1', label: 'Verify name on booking matches government photo ID', scope: 'General guidance' as GuideScope },
  { id: 'ck-2', label: 'Complete airline web check-in when the window opens', scope: 'Airline-specific' as GuideScope },
  { id: 'ck-3', label: 'Weigh cabin bag (7 kg typical) and checked suitcase', scope: 'Airline-specific' as GuideScope },
  { id: 'ck-4', label: 'Pack power bank, medicines, and chargers in cabin bag', scope: 'General guidance' as GuideScope },
  { id: 'ck-5', label: 'Confirm exact departure terminal on booking confirmation', scope: 'Airport-specific' as GuideScope },
]
