import { useState, type FormEvent } from 'react'
import { AIRPORTS, type AirportCode, type SearchQuery } from '../domain/flights'

interface FlightSearchFormProps {
  onSearch: (query: SearchQuery) => void
  compact?: boolean
  idPrefix?: string
}

export function FlightSearchForm({ onSearch, compact = false, idPrefix = 'search' }: FlightSearchFormProps) {
  const [tripType, setTripType] = useState<'one-way' | 'round-trip'>('one-way')
  const [origin, setOrigin] = useState<AirportCode>('DEL')
  const [destination, setDestination] = useState<AirportCode>('BOM')
  const [departDate, setDepartDate] = useState('2026-12-28')
  const [returnDate, setReturnDate] = useState('2027-01-03')
  const [passengers, setPassengers] = useState<1 | 2 | 3 | 4>(1)
  const [error, setError] = useState('')

  function handleSwap() {
    setOrigin(destination)
    setDestination(origin)
    setError('')
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (origin === destination) {
      setError('Pick two different cities to compare sample flights.')
      return
    }
    setError('')
    onSearch({
      tripType,
      origin,
      destination,
      departDate,
      returnDate: tripType === 'round-trip' ? returnDate : undefined,
      passengers,
    })
  }

  return (
    <form
      className={`search-card ${compact ? 'search-card--compact' : ''}`}
      onSubmit={handleSubmit}
      aria-label="Domestic flight search"
    >
      <div className="search-top-row">
        <div className="segmented-toggle" role="group" aria-label="Trip type">
          <button
            type="button"
            className={tripType === 'one-way' ? 'is-active' : ''}
            aria-pressed={tripType === 'one-way'}
            onClick={() => setTripType('one-way')}
          >
            One way
          </button>
          <button
            type="button"
            className={tripType === 'round-trip' ? 'is-active' : ''}
            aria-pressed={tripType === 'round-trip'}
            onClick={() => setTripType('round-trip')}
          >
            Round trip
          </button>
        </div>
        <span className="search-meta">Domestic India · Economy · Sample data</span>
      </div>

      <div className={`search-grid ${tripType === 'round-trip' ? 'is-round' : ''}`}>
        <div className="field-group field-group--pair">
          <label className="search-field" htmlFor={`${idPrefix}-origin`}>
            <span className="field-label">From</span>
            <select
              id={`${idPrefix}-origin`}
              value={origin}
              onChange={(e) => {
                setOrigin(e.target.value as AirportCode)
                setError('')
              }}
            >
              {AIRPORTS.map((a) => (
                <option key={a.code} value={a.code}>
                  {a.city} ({a.code})
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className="swap-btn"
            onClick={handleSwap}
            aria-label="Swap departure and destination cities"
            title="Swap cities"
          >
            ⇄
          </button>

          <label className="search-field" htmlFor={`${idPrefix}-dest`}>
            <span className="field-label">To</span>
            <select
              id={`${idPrefix}-dest`}
              value={destination}
              onChange={(e) => {
                setDestination(e.target.value as AirportCode)
                setError('')
              }}
            >
              {AIRPORTS.map((a) => (
                <option key={a.code} value={a.code}>
                  {a.city} ({a.code})
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="search-field" htmlFor={`${idPrefix}-date`}>
          <span className="field-label">Departure</span>
          <input
            id={`${idPrefix}-date`}
            type="date"
            value={departDate}
            onChange={(e) => setDepartDate(e.target.value)}
            required
          />
        </label>

        {tripType === 'round-trip' && (
          <label className="search-field" htmlFor={`${idPrefix}-return`}>
            <span className="field-label">Return</span>
            <input
              id={`${idPrefix}-return`}
              type="date"
              value={returnDate}
              min={departDate}
              onChange={(e) => setReturnDate(e.target.value)}
              required
            />
          </label>
        )}

        <label className="search-field" htmlFor={`${idPrefix}-pax`}>
          <span className="field-label">Travellers</span>
          <select
            id={`${idPrefix}-pax`}
            value={passengers}
            onChange={(e) => setPassengers(Number(e.target.value) as 1 | 2 | 3 | 4)}
          >
            {[1, 2, 3, 4].map((count) => (
              <option key={count} value={count}>
                {count} {count === 1 ? 'adult' : 'adults'}
              </option>
            ))}
          </select>
        </label>

        <button className="btn-primary search-submit" type="submit">
          Compare sample fares
        </button>
      </div>

      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </form>
  )
}
