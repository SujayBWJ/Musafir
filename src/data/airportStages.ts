import { JOURNEY_SCENES, SECURITY_TRAY_ITEMS, AIRPORT_OVERRIDES, type GuideScope } from './journey'

export type ExperienceMode = 'terminal' | 'cutaway' | 'zones' | 'journey'
export type CameraPreset = 'overview' | 'side' | 'top' | 'zone' | 'apron'

export type AirportStageId =
  | 'entrance'
  | 'check-in'
  | 'baggage'
  | 'security'
  | 'lounge'
  | 'gate'

export interface AirportStage {
  id: AirportStageId
  index: number
  label: string
  shortLabel: string
  title: string
  summary: string
  nextAction: string
  tip: string
  /** What the passenger does at this stage, drawn from the existing guide copy. */
  youDo: string
  /** Documents or items to have ready, drawn from the existing guide copy. */
  bring: string
  scope: GuideScope
  /** World-space position of the zone marker pin inside AirportCanvas */
  markerPosition: [number, number, number]
  /** World-space camera target when focused on this zone */
  cameraTarget: [number, number, number]
  /** World-space camera position when focused on this zone */
  cameraPosition: [number, number, number]
}

const sceneById = (id: string) => JOURNEY_SCENES.find((s) => s.id === id)

const checkInScene = sceneById('check-in')
const baggageScene = sceneById('baggage')
const securityScene = sceneById('security')
const loungeScene = sceneById('lounge')
const gateScene = sceneById('gate')

export const AIRPORT_STAGES: AirportStage[] = [
  {
    id: 'entrance',
    index: 0,
    label: 'Arrival & Entrance',
    shortLabel: 'Entrance',
    title: 'Walk in knowing where to go first.',
    summary:
      'Step off the drop-off curb under the departure canopy. Keep your booking confirmation and original government photo ID ready at the entry doors.',
    nextAction: 'Follow overhead Departures signs to your airline’s check-in row.',
    tip: 'Double-check your exact terminal (T1, T2, or T3) on your ticket before booking your cab.',
    youDo: 'Step off the drop-off curb and follow the Departures signs. Confirm the terminal on your ticket before you go inside.',
    bring: 'Booking confirmation and an original government photo ID.',
    scope: 'Airport-specific',
    markerPosition: [-9.2, 3.6, 2.2],
    cameraTarget: [-8.6, 1.5, 1.5],
    cameraPosition: [-15.8, 7.6, 10.6],
  },
  {
    id: 'check-in',
    index: 1,
    label: 'Check-in Hall',
    shortLabel: 'Check-in',
    title: 'Verify your ID and get your boarding pass.',
    summary:
      checkInScene?.whatHappens ??
      'Look up at the overhead screens for your airline’s counter row and hand over your PNR and original government photo ID.',
    nextAction: 'Weigh and drop off any larger suitcase beside the counter.',
    tip: checkInScene?.checklistHint ?? 'Complete web check-in and carry your original photo ID.',
    youDo: 'Find your airline’s counter row on the overhead screens and hand over your ticket reference and photo ID.',
    bring: 'PNR and an original government photo ID. The name must match the booking character for character.',
    scope: checkInScene?.scope ?? 'General guidance',
    markerPosition: [-5.1, 3.2, -2.0],
    cameraTarget: [-5.0, 1.4, -1.6],
    cameraPosition: [-8.8, 6.9, 8.2],
  },
  {
    id: 'baggage',
    index: 2,
    label: 'Baggage Drop',
    shortLabel: 'Baggage',
    title: 'Send checked bags to the hold; keep essentials.',
    summary:
      baggageScene?.whatHappens ??
      'Place your checked suitcase on the weighing belt. Collect the claim stub sticker and carry only your cabin bag onward.',
    nextAction: 'Walk to security screening with your 7 kg cabin bag.',
    tip: baggageScene?.checklistHint ?? 'Keep power banks, medicines, and chargers in your cabin bag.',
    youDo: 'Put the checked suitcase on the scale, take the claim stub, and keep only the cabin bag with you.',
    bring: 'Your fare’s baggage allowance, plus power banks, medicines and chargers in the cabin bag.',
    scope: baggageScene?.scope ?? 'Airline-specific',
    markerPosition: [-1.4, 3.0, -2.3],
    cameraTarget: [-1.4, 1.2, -2.0],
    cameraPosition: [-2.6, 6.5, 7.6],
  },
  {
    id: 'security',
    index: 3,
    label: 'Security Screening',
    shortLabel: 'Security',
    title: 'A calm tray routine through the scanner.',
    summary:
      securityScene?.whatHappens ??
      'Place laptops, chargers, phones, and metal accessories into a tray, send your cabin bag through the X-ray, and walk through the archway.',
    nextAction: 'Collect everything at the end and enter the departure lounge.',
    tip: securityScene?.checklistHint ?? 'Pack electronics near the top so they slide straight into a tray.',
    youDo: 'Tray the laptop, liquids and metal items, send the cabin bag through the scanner, and walk through when invited.',
    bring: 'Laptop, chargers, liquids and anything metal, packed near the top of the cabin bag.',
    scope: securityScene?.scope ?? 'General guidance',
    markerPosition: [1.5, 3.1, 0.2],
    cameraTarget: [1.5, 1.3, 0.2],
    cameraPosition: [0.4, 6.6, 9.2],
  },
  {
    id: 'lounge',
    index: 4,
    label: 'Departure Lounge',
    shortLabel: 'Lounge',
    title: 'Breathe easy and check your gate screen.',
    summary:
      loungeScene?.whatHappens ??
      'Once past security, match your flight number on the departure board to find your gate number and relax within sight of the screen.',
    nextAction: 'Head toward your gate before the boarding time printed on your pass.',
    tip: loungeScene?.checklistHint ?? 'Refill your water bottle and check the board again 45 minutes out.',
    youDo: 'Match your flight number on the departure board and note the gate before you sit down.',
    bring: 'Boarding pass and flight number.',
    scope: loungeScene?.scope ?? 'Airport-specific',
    markerPosition: [3.8, 3.0, 3.2],
    cameraTarget: [3.6, 1.2, 2.8],
    cameraPosition: [2.2, 6.6, 12.2],
  },
  {
    id: 'gate',
    index: 5,
    label: 'Gate & Boarding',
    shortLabel: 'Gate',
    title: 'Scan your pass and walk onto the aircraft.',
    summary:
      gateScene?.whatHappens ??
      'Wait until your row or zone is called, scan your boarding pass at the podium, and follow the glass jetbridge straight to your seat.',
    nextAction: 'Compare real sample fares to plan your first trip.',
    tip: gateScene?.checklistHint ?? 'Keep your boarding pass handy to spot your row and seat letter.',
    youDo: 'Wait for your row or zone, scan the boarding pass, and follow the jetbridge to your seat.',
    bring: 'Boarding pass, with your row and seat letter readable.',
    scope: gateScene?.scope ?? 'Airline-specific',
    markerPosition: [8.4, 3.8, -0.4],
    cameraTarget: [8.6, 1.8, -0.6],
    cameraPosition: [14.8, 7.6, 10.6],
  },
]

export { SECURITY_TRAY_ITEMS, AIRPORT_OVERRIDES }
