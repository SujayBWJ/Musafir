import { useEffect, useMemo, useState } from 'react'
import {
  compareTwoOffers,
  evaluateOffers,
  formatDuration,
  formatINR,
  searchSampleFlights,
  type EvaluatedOffer,
  type SearchQuery,
  type TravellerNeeds,
} from '../domain/flights'
import { BOOKING_FLOW_STEPS } from '../data/journey'

interface SearchResultsModalProps {
  query: SearchQuery | null
  onClose: () => void
}

function RuleTag({ status, label }: { status: 'included' | 'paid' | 'unknown'; label: string }) {
  const cls = status === 'included' ? 'rule-included' : status === 'paid' ? 'rule-paid' : 'rule-unknown'
  return <span className={`rule-tag ${cls}`}>{label}</span>
}

export function SearchResultsModal({ query, onClose }: SearchResultsModalProps) {
  const [needs, setNeeds] = useState<TravellerNeeds>({
    checkedBagNeeded: true,
    seatChoiceWanted: false,
    maxStops: 1,
    layoverComfort: 'relaxed',
  })
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [bookingOffer, setBookingOffer] = useState<EvaluatedOffer | null>(null)
  const [bookingStep, setBookingStep] = useState(1)
  const [passengerName, setPassengerName] = useState('')
  const [idType, setIdType] = useState('Aadhaar')
  const [addExtraBag, setAddExtraBag] = useState(true)
  const [addSeat, setAddSeat] = useState(false)

  useEffect(() => {
    if (!query) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [query, onClose])

  const rawOffers = useMemo(() => (query ? searchSampleFlights(query) : []), [query])
  const evaluated = useMemo(
    () => (query ? evaluateOffers(rawOffers, needs, query.passengers) : []),
    [rawOffers, needs, query],
  )

  useEffect(() => {
    if (evaluated.length >= 2) {
      setSelectedIds([evaluated[0].offer.id, evaluated[1].offer.id])
    } else {
      setSelectedIds(evaluated.map((e) => e.offer.id))
    }
  }, [evaluated.length, query?.origin, query?.destination])

  if (!query) return null

  const comparePair = selectedIds
    .map((id) => evaluated.find((item) => item.offer.id === id))
    .filter((item): item is EvaluatedOffer => Boolean(item))

  function toggleCompare(id: string) {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id)
      if (prev.length >= 2) return [prev[1], id]
      return [...prev, id]
    })
  }

  function startBooking(item: EvaluatedOffer) {
    setBookingOffer(item)
    setBookingStep(1)
    setAddExtraBag(needs.checkedBagNeeded && item.offer.checkedBagRule.status === 'paid')
    setAddSeat(needs.seatChoiceWanted && item.offer.seatRule.status === 'paid')
  }

  const extraBagCost =
    bookingOffer && addExtraBag && bookingOffer.offer.checkedBagRule.status === 'paid'
      ? (bookingOffer.offer.checkedBagRule.feePaise ?? 0) * query.passengers
      : 0
  const extraSeatCost =
    bookingOffer && addSeat && bookingOffer.offer.seatRule.status === 'paid'
      ? (bookingOffer.offer.seatRule.feePaise ?? 0) * query.passengers
      : 0
  const bookingBaseTotal = bookingOffer ? bookingOffer.headlinePerPaxPaise * query.passengers : 0
  const bookingGrandTotal = bookingBaseTotal + extraBagCost + extraSeatCost

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Sample flight results and comparison">
      <div className="modal-sheet">
        <header className="modal-header">
          <div>
            <p className="modal-label">Sample domestic search · Simulated fares in INR</p>
            <h2>
              {query.origin} → {query.destination}
              <span className="modal-sub">
                {' '}
                · {query.passengers} {query.passengers === 1 ? 'traveller' : 'travellers'} · {query.tripType === 'round-trip' ? 'Round trip preview' : 'One way'}
              </span>
            </h2>
          </div>
          <button type="button" className="icon-close" onClick={onClose} aria-label="Close results">
            ×
          </button>
        </header>

        {!bookingOffer ? (
          <div className="modal-body">
            {/* Traveller needs bar (true payable amount calculator) */}
            <div className="needs-bar" aria-label="Adjust traveller needs">
              <span className="needs-title">Your needs:</span>
              <label className="chip-toggle">
                <input
                  type="checkbox"
                  checked={needs.checkedBagNeeded}
                  onChange={(e) => setNeeds((n) => ({ ...n, checkedBagNeeded: e.target.checked }))}
                />
                <span>Need 15 kg checked bag</span>
              </label>
              <label className="chip-toggle">
                <input
                  type="checkbox"
                  checked={needs.seatChoiceWanted}
                  onChange={(e) => setNeeds((n) => ({ ...n, seatChoiceWanted: e.target.checked }))}
                />
                <span>Want seat choice</span>
              </label>
              <label className="chip-toggle">
                <input
                  type="checkbox"
                  checked={needs.maxStops === 0}
                  onChange={(e) => setNeeds((n) => ({ ...n, maxStops: e.target.checked ? 0 : 1 }))}
                />
                <span>Non-stop only</span>
              </label>
            </div>

            {/* Plain-language side-by-side comparison */}
            {comparePair.length === 2 && (
              <div className="compare-callout" aria-live="polite">
                <p className="compare-callout-label">Plain-language comparison</p>
                <p className="compare-callout-text">
                  {compareTwoOffers(comparePair[0], comparePair[1], query.passengers)}
                </p>
              </div>
            )}

            <div className="offers-list">
              {evaluated.map((item) => {
                const { offer } = item
                const isSelected = selectedIds.includes(offer.id)
                return (
                  <article key={offer.id} className={`offer-row ${isSelected ? 'is-compared' : ''}`}>
                    <div className="offer-main">
                      <div className="offer-title-row">
                        <h3>{offer.airlineName}</h3>
                        <span className="fare-family">{offer.fareFamily}</span>
                        <span className="flight-no tabular">{offer.flightNumber}</span>
                      </div>
                      <div className="offer-time-row tabular">
                        <strong>{offer.departsAt}</strong>
                        <span className="route-line" aria-hidden="true" />
                        <strong>{offer.arrivesAt}</strong>
                        <span className="offer-dur">
                          {formatDuration(offer.durationMins)} ·{' '}
                          {offer.stops === 0 ? 'Non-stop' : `1 stop (${offer.layoverAirport}, ${offer.layoverMins}m)`}
                        </span>
                      </div>
                      <div className="offer-rules">
                        <RuleTag
                          status={offer.checkedBagRule.status}
                          label={
                            offer.checkedBagRule.status === 'included'
                              ? '15 kg bag included'
                              : `Bag +${formatINR(offer.checkedBagRule.feePaise ?? 0)}`
                          }
                        />
                        <RuleTag
                          status={offer.seatRule.status}
                          label={
                            offer.seatRule.status === 'included'
                              ? 'Seat included'
                              : `Seat +${formatINR(offer.seatRule.feePaise ?? 0)}`
                          }
                        />
                        <RuleTag
                          status={offer.cancellationRule.status}
                          label={
                            offer.cancellationSummary === 'unknown'
                              ? 'Cancellation terms unknown'
                              : offer.cancellationSummary === 'free-change-window'
                                ? 'Free date change'
                                : 'Cancel with fee'
                          }
                        />
                      </div>
                      {item.layoverRating === 'tight' && (
                        <p className="offer-flag">{item.layoverReason}</p>
                      )}
                    </div>

                    <div className="offer-price-col">
                      <p className="headline-fare tabular">
                        Headline: {formatINR(item.headlinePerPaxPaise)}
                      </p>
                      <p className="true-fare tabular">{formatINR(item.trueTotalPaise)}</p>
                      <p className="true-fare-caption">
                        True payable ({query.passengers === 1 ? '1 adult' : `${query.passengers} adults`})
                      </p>
                      <div className="offer-actions">
                        <button
                          type="button"
                          className={`btn-secondary btn-sm ${isSelected ? 'is-active' : ''}`}
                          onClick={() => toggleCompare(offer.id)}
                        >
                          {isSelected ? 'Comparing ✓' : 'Compare'}
                        </button>
                        <button
                          type="button"
                          className="btn-primary btn-sm"
                          onClick={() => startBooking(item)}
                        >
                          Preview booking
                        </button>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
            <p className="sample-footnote">
              Mock airlines, flight numbers, and fare terms are sample data generated deterministically in integer paise. No live airline tickets are sold.
            </p>
          </div>
        ) : (
          <div className="modal-body booking-preview">
            <div className="sim-banner" role="note">
              Simulated booking, no ticket issued — this walks through Musafir’s five-step guided flow.
            </div>

            <div className="booking-stepper" aria-label="Booking steps">
              {BOOKING_FLOW_STEPS.map((s) => (
                <button
                  type="button"
                  key={s.step}
                  className={`booking-step-pill ${bookingStep === s.step ? 'is-active' : ''} ${bookingStep > s.step ? 'is-done' : ''}`}
                  onClick={() => s.step < 5 && setBookingStep(s.step)}
                >
                  <span>{s.step}</span>
                  <span>{s.title}</span>
                </button>
              ))}
            </div>

            <div className="booking-panel">
              <h3>
                Step {bookingStep}: {BOOKING_FLOW_STEPS[bookingStep - 1].title}
              </h3>
              <p className="booking-explain">{BOOKING_FLOW_STEPS[bookingStep - 1].explain}</p>

              {bookingStep === 1 && (
                <div className="booking-card-summary">
                  <strong>
                    {bookingOffer.offer.airlineName} · {bookingOffer.offer.fareFamily} ({bookingOffer.offer.flightNumber})
                  </strong>
                  <p className="tabular">
                    {bookingOffer.offer.origin} {bookingOffer.offer.departsAt} → {bookingOffer.offer.destination}{' '}
                    {bookingOffer.offer.arrivesAt} · {bookingOffer.offer.cabinBagNote}
                  </p>
                  <p>{bookingOffer.offer.checkedBagRule.note}</p>
                </div>
              )}

              {bookingStep === 2 && (
                <div className="booking-form-grid">
                  <label className="search-field">
                    <span className="field-label">Full name (exactly as on ID)</span>
                    <input
                      type="text"
                      placeholder="e.g. Aarav Sharma"
                      value={passengerName}
                      onChange={(e) => setPassengerName(e.target.value)}
                    />
                  </label>
                  <label className="search-field">
                    <span className="field-label">Government photo ID</span>
                    <select value={idType} onChange={(e) => setIdType(e.target.value)}>
                      <option>Aadhaar</option>
                      <option>Passport</option>
                      <option>Driving Licence</option>
                      <option>PAN Card</option>
                    </select>
                  </label>
                </div>
              )}

              {bookingStep === 3 && (
                <div className="booking-extras">
                  <label className="extra-option">
                    <input
                      type="checkbox"
                      checked={bookingOffer.offer.checkedBagRule.status === 'included' || addExtraBag}
                      disabled={bookingOffer.offer.checkedBagRule.status === 'included'}
                      onChange={(e) => setAddExtraBag(e.target.checked)}
                    />
                    <div>
                      <strong>15 kg checked suitcase</strong>
                      <p>
                        {bookingOffer.offer.checkedBagRule.status === 'included'
                          ? 'Already included in this fare.'
                          : `Add online now for ${formatINR(bookingOffer.offer.checkedBagRule.feePaise ?? 0)} per traveller.`}
                      </p>
                    </div>
                  </label>
                  <label className="extra-option">
                    <input
                      type="checkbox"
                      checked={bookingOffer.offer.seatRule.status === 'included' || addSeat}
                      disabled={bookingOffer.offer.seatRule.status === 'included'}
                      onChange={(e) => setAddSeat(e.target.checked)}
                    />
                    <div>
                      <strong>Standard seat selection</strong>
                      <p>
                        {bookingOffer.offer.seatRule.status === 'included'
                          ? 'Already included in this fare.'
                          : `Add now for ${formatINR(bookingOffer.offer.seatRule.feePaise ?? 0)} per traveller.`}
                      </p>
                    </div>
                  </label>
                </div>
              )}

              {bookingStep === 4 && (
                <div className="fare-breakdown tabular">
                  <div>
                    <span>Base fare + taxes ({query.passengers}×)</span>
                    <strong>{formatINR(bookingBaseTotal)}</strong>
                  </div>
                  <div>
                    <span>Added checked baggage</span>
                    <strong>{formatINR(extraBagCost)}</strong>
                  </div>
                  <div>
                    <span>Added seat selection</span>
                    <strong>{formatINR(extraSeatCost)}</strong>
                  </div>
                  <div className="fare-total-row">
                    <span>Simulated payable total</span>
                    <strong>{formatINR(bookingGrandTotal)}</strong>
                  </div>
                </div>
              )}

              {bookingStep === 5 && (
                <div className="confirm-box">
                  <p className="confirm-ref tabular">Reference: FF-7K2M9Q</p>
                  <p>
                    {passengerName ? `Ready for ${passengerName} (${idType}). ` : ''}
                    Your simulated trip confirmation and chronological prep guide are linked together in the MVP dashboard. No real payment was taken and no ticket was issued.
                  </p>
                </div>
              )}
            </div>

            <div className="booking-nav">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => (bookingStep === 1 ? setBookingOffer(null) : setBookingStep((s) => s - 1))}
              >
                {bookingStep === 1 ? '← Back to results' : '← Previous step'}
              </button>
              {bookingStep < 5 ? (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setBookingStep((s) => s + 1)}
                >
                  {bookingStep === 4 ? 'Confirm simulated booking' : 'Continue →'}
                </button>
              ) : (
                <button type="button" className="btn-primary" onClick={onClose}>
                  Return to guide
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
