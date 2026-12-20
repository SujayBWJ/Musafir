/**
 * Deterministic domestic India flight provider & comparison engine.
 * Directly reflects `FirstFlight MVP plan.md`:
 * - Integer paise storage (converted to rupees only for display)
 * - 6 domestic hubs: DEL, BOM, BLR, HYD, MAA, CCU
 * - Two airline archetypes: low-cost vs full-service, two fare families each
 * - Fare rules explicitly typed: 'included' | 'paid' | 'unknown'
 * - Sample / mock data clearly marked so nobody mistakes it for real fare terms
 */

export type AirportCode = 'DEL' | 'BOM' | 'BLR' | 'HYD' | 'MAA' | 'CCU'

export interface AirportInfo {
  code: AirportCode
  city: string
  name: string
  hasCuratedGuide: boolean
}

export const AIRPORTS: AirportInfo[] = [
  { code: 'DEL', city: 'Delhi', name: 'Indira Gandhi International', hasCuratedGuide: true },
  { code: 'BOM', city: 'Mumbai', name: 'Chhatrapati Shivaji Maharaj', hasCuratedGuide: true },
  { code: 'BLR', city: 'Bengaluru', name: 'Kempegowda International', hasCuratedGuide: true },
  { code: 'HYD', city: 'Hyderabad', name: 'Rajiv Gandhi International', hasCuratedGuide: false },
  { code: 'MAA', city: 'Chennai', name: 'Chennai International', hasCuratedGuide: false },
  { code: 'CCU', city: 'Kolkata', name: 'Netaji Subhas Chandra Bose', hasCuratedGuide: false },
]

export type FareRuleStatus = 'included' | 'paid' | 'unknown'

export interface FareRule {
  status: FareRuleStatus
  feePaise?: number
  note: string
}

export interface FlightOffer {
  id: string
  airlineName: string
  airlineType: 'low-cost' | 'full-service'
  flightNumber: string
  fareFamily: string
  origin: AirportCode
  destination: AirportCode
  departsAt: string
  arrivesAt: string
  durationMins: number
  stops: number
  layoverAirport?: AirportCode
  layoverMins?: number
  basePaise: number
  taxPaise: number
  checkedBagRule: FareRule
  cabinBagNote: string
  seatRule: FareRule
  cancellationRule: FareRule
  cancellationSummary: 'non-refundable' | 'refundable-with-fee' | 'free-change-window' | 'unknown'
}

export interface TravellerNeeds {
  checkedBagNeeded: boolean
  seatChoiceWanted: boolean
  maxStops: 0 | 1
  layoverComfort: 'relaxed' | 'standard'
}

export interface SearchQuery {
  tripType: 'one-way' | 'round-trip'
  origin: AirportCode
  destination: AirportCode
  departDate: string
  returnDate?: string
  passengers: 1 | 2 | 3 | 4
}

export interface EvaluatedOffer {
  offer: FlightOffer
  headlinePerPaxPaise: number
  truePerPaxPaise: number
  trueTotalPaise: number
  addedBagPaise: number
  addedSeatPaise: number
  layoverRating: 'direct' | 'comfortable' | 'tight' | 'long'
  layoverReason: string
  findings: string[]
}

export function formatINR(paise: number): string {
  const rupees = paise / 100
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: paise % 100 === 0 ? 0 : 2,
  }).format(rupees)
}

export function formatDuration(mins: number): string {
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}

function pairSeed(origin: AirportCode, destination: AirportCode): number {
  const str = `${origin}-${destination}`
  let sum = 0
  for (let i = 0; i < str.length; i += 1) {
    sum += str.charCodeAt(i) * (i + 3)
  }
  return sum
}

/**
 * Deterministic seeded mock provider returning 4 repeatable sample offers per route:
 * 1. Low-cost Saver (cheapest headline, excludes checked bag & seat)
 * 2. Low-cost Plus (moderate fare, includes 15 kg checked bag & standard seat)
 * 3. Full-service Value (direct or comfortable, includes bag + snacks + fee-based change)
 * 4. Connecting Economy (deliberate edge case: tight layover & unknown cancellation terms)
 */
export function searchSampleFlights(query: SearchQuery): FlightOffer[] {
  const seed = pairSeed(query.origin, query.destination)
  const baseFactor = (seed % 14) * 18000 // ₹180 steps in paise
  const durationBase = 115 + (seed % 7) * 12
  const stopHub = (['HYD', 'BOM', 'BLR', 'DEL'] as AirportCode[]).find(
    (code) => code !== query.origin && code !== query.destination,
  ) ?? 'HYD'

  return [
    {
      id: `${query.origin}-${query.destination}-LC-BASIC`,
      airlineName: 'Skylark India (Sample)',
      airlineType: 'low-cost',
      flightNumber: `SL-${200 + (seed % 60)}`,
      fareFamily: 'Light Saver',
      origin: query.origin,
      destination: query.destination,
      departsAt: '07:15',
      arrivesAt: addMinutes('07:15', durationBase),
      durationMins: durationBase,
      stops: 0,
      basePaise: 329000 + baseFactor,
      taxPaise: 68500,
      checkedBagRule: {
        status: 'paid',
        feePaise: 95000,
        note: '15 kg checked bag costs ₹950 online (more at airport counter).',
      },
      cabinBagNote: '7 kg cabin bag included',
      seatRule: {
        status: 'paid',
        feePaise: 35000,
        note: 'Standard window or aisle seat selection from ₹350.',
      },
      cancellationRule: {
        status: 'paid',
        feePaise: 300000,
        note: 'Refundable minus airline cancellation fee before cut-off.',
      },
      cancellationSummary: 'refundable-with-fee',
    },
    {
      id: `${query.origin}-${query.destination}-LC-PLUS`,
      airlineName: 'Skylark India (Sample)',
      airlineType: 'low-cost',
      flightNumber: `SL-${200 + (seed % 60)}`,
      fareFamily: 'Ready Plus',
      origin: query.origin,
      destination: query.destination,
      departsAt: '11:40',
      arrivesAt: addMinutes('11:40', durationBase),
      durationMins: durationBase,
      stops: 0,
      basePaise: 389000 + baseFactor,
      taxPaise: 71000,
      checkedBagRule: {
        status: 'included',
        note: '15 kg checked bag included in this fare.',
      },
      cabinBagNote: '7 kg cabin bag included',
      seatRule: {
        status: 'included',
        note: 'Standard seat selection included.',
      },
      cancellationRule: {
        status: 'paid',
        feePaise: 200000,
        note: 'Lower change/cancellation fee than Light Saver.',
      },
      cancellationSummary: 'refundable-with-fee',
    },
    {
      id: `${query.origin}-${query.destination}-FS-VALUE`,
      airlineName: 'Vista Air (Sample)',
      airlineType: 'full-service',
      flightNumber: `VA-${410 + (seed % 45)}`,
      fareFamily: 'Classic Flex',
      origin: query.origin,
      destination: query.destination,
      departsAt: '16:20',
      arrivesAt: addMinutes('16:20', durationBase + 10),
      durationMins: durationBase + 10,
      stops: 0,
      basePaise: 425000 + baseFactor,
      taxPaise: 78000,
      checkedBagRule: {
        status: 'included',
        note: '15 kg checked bag included.',
      },
      cabinBagNote: '7 kg cabin bag + small laptop bag',
      seatRule: {
        status: 'included',
        note: 'Standard seat choice included at booking.',
      },
      cancellationRule: {
        status: 'included',
        note: 'One free date change up to 24 hours before departure.',
      },
      cancellationSummary: 'free-change-window',
    },
    {
      id: `${query.origin}-${query.destination}-CON-EDGE`,
      airlineName: 'Dakshin Express (Sample)',
      airlineType: 'low-cost',
      flightNumber: `DX-${812 + (seed % 30)}`,
      fareFamily: 'Basic Connect',
      origin: query.origin,
      destination: query.destination,
      departsAt: '19:10',
      arrivesAt: addMinutes('19:10', durationBase + 95),
      durationMins: durationBase + 95,
      stops: 1,
      layoverAirport: stopHub,
      layoverMins: 45,
      basePaise: 299000 + baseFactor,
      taxPaise: 76000,
      checkedBagRule: {
        status: 'paid',
        feePaise: 105000,
        note: '15 kg checked bag costs ₹1,050 extra.',
      },
      cabinBagNote: '7 kg cabin bag included',
      seatRule: {
        status: 'paid',
        feePaise: 40000,
        note: 'Random seat at check-in unless paid.',
      },
      cancellationRule: {
        status: 'unknown',
        note: 'Cancellation terms not provided by sample feed — confirm with airline.',
      },
      cancellationSummary: 'unknown',
    },
  ]
}

function addMinutes(time: string, minsToAdd: number): string {
  const [h, m] = time.split(':').map(Number)
  const total = h * 60 + m + minsToAdd
  const outH = Math.floor(total / 60) % 24
  const outM = total % 60
  return `${String(outH).padStart(2, '0')}:${String(outM).padStart(2, '0')}`
}

export function evaluateOffers(
  offers: FlightOffer[],
  needs: TravellerNeeds,
  passengers: number,
): EvaluatedOffer[] {
  const filtered = offers.filter((o) => o.stops <= needs.maxStops)

  const evaluated = filtered.map((offer): EvaluatedOffer => {
    const headlinePerPaxPaise = offer.basePaise + offer.taxPaise
    const addedBagPaise =
      needs.checkedBagNeeded && offer.checkedBagRule.status === 'paid'
        ? (offer.checkedBagRule.feePaise ?? 0)
        : 0
    const addedSeatPaise =
      needs.seatChoiceWanted && offer.seatRule.status === 'paid'
        ? (offer.seatRule.feePaise ?? 0)
        : 0

    const truePerPaxPaise = headlinePerPaxPaise + addedBagPaise + addedSeatPaise
    const trueTotalPaise = truePerPaxPaise * passengers

    let layoverRating: EvaluatedOffer['layoverRating'] = 'direct'
    let layoverReason = 'Non-stop flight — no gate change needed.'
    if (offer.stops > 0 && offer.layoverMins !== undefined) {
      if (offer.layoverMins < 60) {
        layoverRating = 'tight'
        layoverReason =
          needs.layoverComfort === 'relaxed'
            ? `${offer.layoverMins}m in ${offer.layoverAirport} — tight for a first flight.`
            : `${offer.layoverMins}m connection in ${offer.layoverAirport} — leaves little delay buffer.`
      } else if (offer.layoverMins > 210) {
        layoverRating = 'long'
        layoverReason = `${offer.layoverMins}m wait in ${offer.layoverAirport}.`
      } else {
        layoverRating = 'comfortable'
        layoverReason = `${offer.layoverMins}m connection in ${offer.layoverAirport}.`
      }
    }

    const findings: string[] = []
    if (addedBagPaise > 0) {
      findings.push(`Includes +${formatINR(addedBagPaise)}/person for the checked bag you need`)
    } else if (needs.checkedBagNeeded && offer.checkedBagRule.status === 'included') {
      findings.push('Checked bag (15 kg) is already included')
    }
    if (addedSeatPaise > 0) {
      findings.push(`Includes +${formatINR(addedSeatPaise)}/person for seat selection`)
    }
    if (offer.cancellationSummary === 'unknown') {
      findings.push('Cancellation terms not provided — check airline rules before booking')
    } else if (offer.cancellationSummary === 'free-change-window') {
      findings.push('Includes one free date change window')
    }
    if (layoverRating === 'tight') {
      findings.push('Tight layover flagged for first-time flyers')
    }

    return {
      offer,
      headlinePerPaxPaise,
      truePerPaxPaise,
      trueTotalPaise,
      addedBagPaise,
      addedSeatPaise,
      layoverRating,
      layoverReason,
      findings,
    }
  })

  return evaluated.sort((a, b) => {
    if (a.truePerPaxPaise !== b.truePerPaxPaise) return a.truePerPaxPaise - b.truePerPaxPaise
    if (a.offer.stops !== b.offer.stops) return a.offer.stops - b.offer.stops
    return (a.offer.layoverMins ?? 0) - (b.offer.layoverMins ?? 0)
  })
}

export function compareTwoOffers(a: EvaluatedOffer, b: EvaluatedOffer, passengers: number): string {
  const diff = a.trueTotalPaise - b.trueTotalPaise
  const absDiff = formatINR(Math.abs(diff))
  const paxLabel = passengers === 1 ? 'for 1 traveller' : `for ${passengers} travellers`

  const cheaper = diff <= 0 ? a : b
  const pricier = diff <= 0 ? b : a

  if (diff === 0) {
    return `${a.offer.fareFamily} and ${b.offer.fareFamily} come to the exact same payable total (${formatINR(a.trueTotalPaise)} ${paxLabel}). Compare flexibility and stop count to decide.`
  }

  const parts: string[] = [
    `${cheaper.offer.airlineName.replace(' (Sample)', '')} ${cheaper.offer.fareFamily} is ${absDiff} cheaper ${paxLabel} once your selected extras are added.`,
  ]

  if (cheaper.addedBagPaise > 0 && pricier.offer.checkedBagRule.status === 'included') {
    parts.push(
      `It does not include the checked bag in the headline fare, so ${formatINR(cheaper.addedBagPaise)} per person is already added above.`,
    )
  } else if (pricier.offer.cancellationSummary === 'free-change-window' && cheaper.offer.cancellationSummary !== 'free-change-window') {
    parts.push(
      `${pricier.offer.fareFamily} costs more mainly because it includes a free date-change window.`,
    )
  }

  if (cheaper.layoverRating === 'tight' && pricier.layoverRating === 'direct') {
    parts.push('Note: the cheaper option has a tight layover, whereas the other flies non-stop.')
  }

  return parts.join(' ')
}
