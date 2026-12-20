import { useMemo, useState } from 'react'
import {
  AIRPORT_OVERRIDES,
  BOOKING_FLOW_STEPS,
  INITIAL_CHECKLIST,
  type GuideScope,
} from '../data/journey'
import {
  compareTwoOffers,
  evaluateOffers,
  formatINR,
  searchSampleFlights,
  type SearchQuery,
} from '../domain/flights'
import { FlightSearchForm } from './FlightSearchForm'

interface ProductSectionProps {
  onSearch: (query: SearchQuery) => void
  onReturnTop: () => void
}

function ScopePill({ scope }: { scope: GuideScope }) {
  const cls =
    scope === 'General guidance'
      ? 'scope-general'
      : scope === 'Airline-specific'
        ? 'scope-airline'
        : 'scope-airport'
  return <span className={`scope-pill ${cls}`}>{scope}</span>
}

export function ProductSection({ onSearch, onReturnTop }: ProductSectionProps) {
  /* Interactive comparison preview state */
  const [bagNeeded, setBagNeeded] = useState(true)
  const [seatWanted, setSeatWanted] = useState(false)

  /* Interactive airport override & checklist preview */
  const [selectedAirport, setSelectedAirport] = useState<'DEL' | 'BOM' | 'BLR'>('DEL')
  const [checkedIds, setCheckedIds] = useState<string[]>(['ck-1'])

  const sampleOffers = useMemo(
    () =>
      searchSampleFlights({
        tripType: 'one-way',
        origin: 'DEL',
        destination: 'BOM',
        departDate: '2026-12-28',
        passengers: 1,
      }),
    [],
  )

  const pair = useMemo(() => {
    const evaluated = evaluateOffers(
      sampleOffers,
      { checkedBagNeeded: bagNeeded, seatChoiceWanted: seatWanted, maxStops: 0, layoverComfort: 'relaxed' },
      1,
    )
    const saver = evaluated.find((e) => e.offer.id.endsWith('LC-BASIC')) ?? evaluated[0]
    const plus = evaluated.find((e) => e.offer.id.endsWith('LC-PLUS')) ?? evaluated[1]
    return { saver, plus }
  }, [sampleOffers, bagNeeded, seatWanted])

  const activeAirport = AIRPORT_OVERRIDES.find((a) => a.code === selectedAirport) ?? AIRPORT_OVERRIDES[0]
  const progressPct = Math.round((checkedIds.length / INITIAL_CHECKLIST.length) * 100)

  function toggleChecklist(id: string) {
    setCheckedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  return (
    <section id="back-to-musafir" className="product-section">
      <div className="container">
        <div className="product-intro">
          <h2>How Musafir turns that airport walk into a plan you can use.</h2>
          <p>
            Every screen inside the MVP builds from one honest data model: repeatable domestic sample fares, deterministic comparison math in integer paise, a five-step simulated booking flow, and a reviewed preparation guide shared with the airport journey above.
          </p>
        </div>

        {/* 1. Interactive True Payable Comparison */}
        <div className="product-band">
          <div className="product-band-copy">
            <h3>True payable fare comparison</h3>
            <p>
              A lower headline price is not always cheaper once you add a checked bag or seat. Toggle your needs to see Musafir recompute the real total and explain the difference in plain language.
            </p>
            <div className="inline-controls">
              <label className="chip-toggle">
                <input
                  type="checkbox"
                  checked={bagNeeded}
                  onChange={(e) => setBagNeeded(e.target.checked)}
                />
                <span>Need 15 kg checked bag</span>
              </label>
              <label className="chip-toggle">
                <input
                  type="checkbox"
                  checked={seatWanted}
                  onChange={(e) => setSeatWanted(e.target.checked)}
                />
                <span>Want seat choice</span>
              </label>
            </div>
            <p className="sample-note-inline">
              Illustrative DEL → BOM sample pair. Mock airline names and fees.
            </p>
          </div>

          <div className="compare-demo">
            <div className="compare-demo-grid">
              {[pair.saver, pair.plus].map((item) => (
                <div key={item.offer.id} className="compare-demo-col">
                  <span className="compare-demo-name">{item.offer.fareFamily}</span>
                  <span className="compare-demo-headline tabular">
                    Headline {formatINR(item.headlinePerPaxPaise)}
                  </span>
                  <strong className="compare-demo-total tabular">
                    {formatINR(item.truePerPaxPaise)}
                  </strong>
                  <ul className="compare-demo-lines">
                    <li>
                      Bag:{' '}
                      {item.offer.checkedBagRule.status === 'included'
                        ? 'Included'
                        : item.addedBagPaise > 0
                          ? `+${formatINR(item.addedBagPaise)} added`
                          : 'Paid extra'}
                    </li>
                    <li>
                      Seat:{' '}
                      {item.offer.seatRule.status === 'included'
                        ? 'Included'
                        : item.addedSeatPaise > 0
                          ? `+${formatINR(item.addedSeatPaise)} added`
                          : 'Paid extra'}
                    </li>
                  </ul>
                </div>
              ))}
            </div>
            <p className="compare-demo-verdict" aria-live="polite">
              {compareTwoOffers(pair.saver, pair.plus, 1)}
            </p>
          </div>
        </div>

        {/* 2. Five-Step Guided Booking Flow */}
        <div className="product-band product-band--reverse">
          <div className="product-band-copy">
            <h3>Five-step guided booking</h3>
            <p>
              Each step opens with a clear note on what you are doing and why. On confirmation, every booking page carries a visible <strong>“Simulated booking, no ticket issued”</strong> banner and attaches your trip checklist.
            </p>
          </div>

          <ol className="steps-preview">
            {BOOKING_FLOW_STEPS.map((s) => (
              <li key={s.step} className="step-preview-row">
                <span className="step-preview-num tabular">{s.step}</span>
                <div>
                  <strong>{s.title}</strong>
                  <p>{s.explain}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        {/* 3. Prep Guide Scopes & Checklist Dashboard Preview */}
        <div className="product-band">
          <div className="product-band-copy">
            <h3>Layered prep guide &amp; saved checklist</h3>
            <p>
              General steps apply everywhere; airline and airport overrides layer on top for Delhi, Mumbai, and Bengaluru. Every step displays its scope badge and reminder to confirm time-sensitive details with your airline.
            </p>
            <div className="airport-tabs" role="tablist" aria-label="Airport guide override preview">
              {AIRPORT_OVERRIDES.map((ap) => (
                <button
                  key={ap.code}
                  type="button"
                  role="tab"
                  aria-selected={selectedAirport === ap.code}
                  className={selectedAirport === ap.code ? 'is-active' : ''}
                  onClick={() => setSelectedAirport(ap.code)}
                >
                  {ap.name}
                </button>
              ))}
            </div>
            <p className="airport-terminal-note">{activeAirport.terminalNote}</p>
            <ul className="override-list">
              {activeAirport.steps.map((st) => (
                <li key={st.phase}>
                  <div className="override-head">
                    <strong>{st.phase}</strong>
                    <ScopePill scope={st.scope} />
                  </div>
                  <p>{st.body}</p>
                </li>
              ))}
            </ul>
            <p className="sample-note-inline">Last verified: {activeAirport.lastVerified}</p>
          </div>

          <div className="checklist-demo" aria-label="Interactive checklist sample">
            <div className="checklist-head">
              <div>
                <strong>Pre-flight checklist</strong>
                <p>Sample dashboard preview</p>
              </div>
              <span className="checklist-pct tabular">{progressPct}% ready</span>
            </div>
            <div className="checklist-bar" aria-hidden="true">
              <div className="checklist-fill" style={{ width: `${progressPct}%` }} />
            </div>
            <ul className="checklist-items">
              {INITIAL_CHECKLIST.map((item) => {
                const done = checkedIds.includes(item.id)
                return (
                  <li key={item.id} className={done ? 'is-done' : ''}>
                    <label>
                      <input
                        type="checkbox"
                        checked={done}
                        onChange={() => toggleChecklist(item.id)}
                      />
                      <span className="checklist-text">{item.label}</span>
                    </label>
                    <ScopePill scope={item.scope} />
                  </li>
                )
              })}
            </ul>
          </div>
        </div>

        {/* Closing repeated flight search */}
        <div id="closing-search" className="closing-search">
          <div className="closing-search-head">
            <h2>Ready to see how your own route compares?</h2>
            <p>
              Pick any two domestic cities to compare sample fares, adjust your baggage and seat needs, and walk through the simulated booking preview.
            </p>
          </div>
          <FlightSearchForm onSearch={onSearch} idPrefix="footer-search" />
        </div>
      </div>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <span className="wordmark-text">Musafir</span>
            <p>First-time domestic flight guide &amp; simulated booking MVP preview.</p>
          </div>
          <button type="button" className="btn-secondary" onClick={onReturnTop}>
            ↑ Return to the beginning
          </button>
        </div>
      </footer>
    </section>
  )
}
