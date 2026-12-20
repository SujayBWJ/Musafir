import { useState, type FormEvent } from 'react'

const airports = ['DEL — Delhi', 'BOM — Mumbai', 'BLR — Bengaluru', 'HYD — Hyderabad']

export function FlightSearch() {
  const [tripType, setTripType] = useState('One way')
  const [origin, setOrigin] = useState('DEL — Delhi')
  const [destination, setDestination] = useState('BOM — Mumbai')
  const [passengers, setPassengers] = useState('1')
  const [message, setMessage] = useState('')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage(`Mock search prepared: ${origin} to ${destination} · ${passengers} traveller(s)`)
  }

  return (
    <form className="flight-search" onSubmit={submit}>
      <div className="trip-toggle" aria-label="Trip type">
        {['One way', 'Round trip'].map((type) => (
          <button type="button" key={type} className={tripType === type ? 'active' : ''} aria-pressed={tripType === type} onClick={() => setTripType(type)}>
            {type}
          </button>
        ))}
      </div>
      <div className="search-fields">
        <label><span>From</span><select value={origin} onChange={(event) => setOrigin(event.target.value)}>{airports.map((airport) => <option key={airport}>{airport}</option>)}</select></label>
        <label><span>To</span><select value={destination} onChange={(event) => setDestination(event.target.value)}>{airports.map((airport) => <option key={airport}>{airport}</option>)}</select></label>
        <label><span>Departure</span><input type="date" defaultValue="2026-12-28" /></label>
        {tripType === 'Round trip' && <label><span>Return</span><input type="date" defaultValue="2027-01-02" /></label>}
        <label><span>Travellers</span><select value={passengers} onChange={(event) => setPassengers(event.target.value)}>{[1,2,3,4].map((count) => <option key={count} value={count}>{count}</option>)}</select></label>
        <button className="search-button" type="submit">Search flights</button>
      </div>
      {message && <p className="search-message" role="status">{message}</p>}
    </form>
  )
}
