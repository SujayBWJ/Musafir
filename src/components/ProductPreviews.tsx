import { useMemo } from 'react'
import { BOOKING_FLOW_STEPS, INITIAL_CHECKLIST } from '../data/journey'
import {
  compareTwoOffers,
  evaluateOffers,
  formatDuration,
  formatINR,
  searchSampleFlights,
  type EvaluatedOffer,
  type FlightOffer,
} from '../domain/flights'

const SAMPLE_NEEDS = {
  checkedBagNeeded: true,
  seatChoiceWanted: false,
  maxStops: 1 as const,
  layoverComfort: 'relaxed' as const,
}

export function useSampleBoard() {
  return useMemo(() => {
    const offers = searchSampleFlights({
      tripType: 'one-way',
      origin: 'DEL',
      destination: 'BOM',
      departDate: '2026-12-28',
      passengers: 1,
    })
    const evaluated = evaluateOffers(offers, SAMPLE_NEEDS, 1)
    const saver = evaluated.find((item) => item.offer.id.endsWith('LC-BASIC')) ?? evaluated[0]
    const flex = evaluated.find((item) => item.offer.id.endsWith('FS-VALUE')) ?? evaluated[1]
    const connect = evaluated.find((item) => item.offer.stops > 0)
    return {
      evaluated,
      saver,
      flex,
      connect,
      sentence: compareTwoOffers(saver, flex, 1),
    }
  }, [])
}

function ruleWord(status: FlightOffer['checkedBagRule']['status']) {
  if (status === 'included') return 'Included'
  if (status === 'paid') return 'Paid extra'
  return 'Not in the sample feed'
}

function cancelWord(summary: FlightOffer['cancellationSummary']) {
  if (summary === 'free-change-window') return 'Free date-change window'
  if (summary === 'refundable-with-fee') return 'Refundable with a fee'
  if (summary === 'non-refundable') return 'Non-refundable'
  return 'Cancellation terms not in the sample feed'
}

export function SearchPreview() {
  return (
    <div className="preview preview-search">
      <p className="preview-kicker">Domestic India · Economy · Sample data</p>
      <p className="preview-route">
        <span>Delhi</span>
        <span className="preview-code">DEL</span>
        <span className="preview-arrow" aria-hidden="true">
          →
        </span>
        <span>Mumbai</span>
        <span className="preview-code">BOM</span>
      </p>
      <dl className="preview-meta">
        <div>
          <dt>Departure</dt>
          <dd>28 Dec 2026</dd>
        </div>
        <div>
          <dt>Trip</dt>
          <dd>One way · 1 adult</dd>
        </div>
      </dl>
      <p className="preview-note">The same search runs in the live form. Fares below are calculated for a 15 kg checked bag.</p>
    </div>
  )
}

export function ResultsPreview({ offers }: { offers: EvaluatedOffer[] }) {
  return (
    <div className="preview preview-results">
      <p className="preview-kicker">Delhi → Mumbai · true payable, 1 traveller</p>
      <ul className="fare-list">
        {offers.map((item) => (
          <li key={item.offer.id}>
            <div>
              <strong>{item.offer.fareFamily}</strong>
              <span>
                {item.offer.airlineName.replace(' (Sample)', '')} · {item.offer.flightNumber} ·{' '}
                {formatDuration(item.offer.durationMins)}
                {item.offer.stops === 0 ? ' · Non-stop' : ` · ${item.offer.stops} stop`}
              </span>
            </div>
            <div className="fare-price">
              <strong>{formatINR(item.truePerPaxPaise)}</strong>
              <span>Headline {formatINR(item.headlinePerPaxPaise)}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

function FareColumn({ item, label }: { item: EvaluatedOffer; label: string }) {
  return (
    <article className="fare-column">
      <p className="preview-kicker">{label}</p>
      <h3>{item.offer.fareFamily}</h3>
      <p className="fare-airline">{item.offer.airlineName}</p>
      <p className="fare-total">{formatINR(item.truePerPaxPaise)}</p>
      <p className="preview-note">Headline was {formatINR(item.headlinePerPaxPaise)} before the bag you asked for.</p>
      <dl>
        <div>
          <dt>Checked bag</dt>
          <dd>
            {ruleWord(item.offer.checkedBagRule.status)}
            {item.addedBagPaise > 0 ? ` · ${formatINR(item.addedBagPaise)} added` : ''}
          </dd>
        </div>
        <div>
          <dt>Cancellation</dt>
          <dd>{cancelWord(item.offer.cancellationSummary)}</dd>
        </div>
        <div>
          <dt>Layover</dt>
          <dd>{item.layoverReason}</dd>
        </div>
      </dl>
    </article>
  )
}

export function ComparePreview({
  saver,
  flex,
  connect,
  sentence,
}: {
  saver: EvaluatedOffer
  flex: EvaluatedOffer
  connect?: EvaluatedOffer
  sentence: string
}) {
  return (
    <div className="preview preview-compare">
      <div className="fare-pair">
        <FareColumn item={saver} label="Lower headline" />
        <FareColumn item={flex} label="Bag included" />
      </div>
      <p className="compare-sentence">{sentence}</p>
      {connect && (
        <p className="preview-note">
          {connect.offer.airlineName} {connect.offer.fareFamily} is also in this sample: {connect.layoverReason}{' '}
          {connect.offer.cancellationRule.note}
        </p>
      )}
    </div>
  )
}

export function BookingPreview({ activeStep = 2 }: { activeStep?: number }) {
  return (
    <ol className="preview preview-book">
      {BOOKING_FLOW_STEPS.map((step) => (
        <li key={step.step} className={step.step === activeStep ? 'is-current' : ''}>
          <span>{step.step}</span>
          <div>
            <strong>{step.title}</strong>
            <p>{step.explain}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}

export function PreparePreview({ checked = ['ck-1'] }: { checked?: string[] }) {
  const done = INITIAL_CHECKLIST.filter((item) => checked.includes(item.id)).length
  return (
    <div className="preview preview-prepare">
      <p className="preview-kicker">
        Preparation · {done} of {INITIAL_CHECKLIST.length} marked
      </p>
      <ul className="prep-list">
        {INITIAL_CHECKLIST.map((item) => (
          <li key={item.id} className={checked.includes(item.id) ? 'is-done' : ''}>
            <span aria-hidden="true">{checked.includes(item.id) ? '✓' : '○'}</span>
            <span>
              {item.label}
              <small>{item.scope}</small>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
