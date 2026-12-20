# FirstFlight MVP plan

Dec 15, 2026 · @sujay

## MVP goal

The MVP lets a first-time flyer in India search domestic flights, understand how the fares differ, complete a simulated booking, and leave with a personalised preparation guide saved in a trip dashboard. Quality of comparison, guided booking and the prep guide matters more than breadth.

The MVP is done when a new user can do all of the following without outside help:

1. Search flights and see baggage, seat, cancellation and extra-charge details for each fare.
2. See the true payable amount and a plain-language comparison of any two flights against their own needs.
3. Complete the five-step booking flow and receive a clearly labelled simulated confirmation.
4. Open a chronological prep guide for that booking, with each step marked as general, airline-specific or airport-specific guidance.
5. Walk through the airport journey as a visual stepper built from the same guide content.
6. Return later, find the trip on the dashboard, and tick off checklist items with progress saved.

## Scope and assumptions

The MVP covers domestic India travel on mock flight data, with a simulated booking and a curated prep guide. Everything else waits.

| Area | MVP | Later |
| --- | --- | --- |
| Flight search | One-way and round trip, 1 to 4 passengers, economy class, mock provider | Premium classes, live Amadeus or other provider |
| Comparison | Deterministic engine, side-by-side of two flights, true payable amount | AI-written explanations on top of the engine output |
| Booking | Five-step guided flow, simulated confirmation | Payments, ticket issuance, cancellations and refunds |
| Prep guide | Template-driven, general plus airline and airport overrides for 3 airports | More airports, international travel, visa and immigration guidance |
| Airport journey | Visual stepper reusing prep guide content | Maps, terminal-level detail, photos |
| Dashboard | Upcoming trips, booking details, checklist progress, saved comparisons | Reminders by email or SMS, sharing a trip with family |
| Languages | English | Hindi and regional languages |

Assumptions to confirm:

- Domestic India only, prices in INR.
- Curated airport content for Delhi (DEL), Mumbai (BOM) and Bengaluru (BLR); all other airports show general guidance only.
- Email and password accounts with server-side sessions.
- Out of scope throughout: real ticketing, real payments, loyalty programmes, corporate travel, chatbots.

## Tech stack and architecture

One Next.js application holds the UI and the server logic, with all business rules in a framework-free domain layer that can be unit tested on its own.

| Layer | Choice | Why |
| --- | --- | --- |
| App | Next.js (App Router) with TypeScript | One deployable; server components and route handlers replace a separate Express service |
| Styling | Tailwind CSS | Fast, consistent, responsive |
| Database | PostgreSQL with Prisma | Typed schema, migrations, clear relationships |
| Validation | Zod, shared by forms and route handlers | One schema enforced on client and server |
| Auth | Own session layer: argon2id password hashes, sessions table, httpOnly secure cookie | Simple, auditable, matches the session-based requirement |
| Testing | Vitest for the domain layer, Playwright for one end-to-end booking path | Protects the comparison and fare logic |
| Local setup | Docker Compose for Postgres, .env.example for configuration | Anyone can run it in minutes |

The code splits into four layers, and dependencies only point downward:

1. **UI** (components and pages): renders data, collects input, never computes fares.
2. **API** (route handlers and server actions): authentication, Zod validation, calls into services.
3. **Domain** (pure TypeScript): comparison engine, fare calculation, layover rules, prep guide generator.
4. **Infrastructure**: Prisma repositories, the flight provider adapters, content loaders.

## Data model

Flight offers are temporary, so a booking stores its own snapshot of the fare it was made against. Reference content (airports, airlines, guide steps) lives in the database with source and verification dates.

| Table | Key fields | Relations |
| --- | --- | --- |
| users | email, password\_hash, name, first\_time\_flyer | has many sessions, trips |
| sessions | token\_hash, expires\_at | belongs to user |
| airports | iata\_code, city, name, terminal\_notes | referenced by guides, bookings |
| airlines | code, name, type (full-service or low-cost) | referenced by policies, bookings |
| trips | user\_id, title, status, origin, destination | has many bookings, checklist items |
| bookings | trip\_id, reference, status, fare\_snapshot (JSON), total\_inr, created\_at | has many passengers, fare lines |
| booking\_segments | booking\_id, flight\_number, airline, departs\_at, arrives\_at, origin, destination | belongs to booking |
| passengers | booking\_id, name\_as\_on\_id, date\_of\_birth, gender, id\_type, contact | belongs to booking |
| fare\_lines | booking\_id, kind (base, tax, bag, seat, fee), amount\_inr | belongs to booking |
| checklist\_items | trip\_id, guide\_step\_key, label, done\_at | belongs to trip |
| saved\_comparisons | user\_id, search\_params, offer\_ids, needs (JSON), result (JSON) | belongs to user |
| guide\_steps | key, phase, scope (general, airline, airport), airline\_code, airport\_code, body, source\_url, last\_verified\_at | read by the guide generator |

Constraints that matter: unique booking reference, cascading deletes from trip to its children, all money stored as integer paise (₹499.50 is stored as 49950), converted to rupees only for display, and every user-owned row checked against the session user in the API layer.

## Flight provider and mock data

The app talks to flights only through a `FlightProvider` interface, so the mock source can be replaced by a live one without touching the comparison or booking code.

```ts
interface FlightProvider {
  search(query: SearchQuery): Promise<FlightOffer[]>;
  getOffer(offerId: string): Promise<FlightOffer | null>;
}
```

Every `FlightOffer` is normalised to one shape: segments, duration, stops, price breakdown (base, taxes), and a `fareRules` object. Each rule is explicitly typed as `included`, `paid` (with an amount) or `unknown`, so the UI can say "not provided by the airline data" instead of guessing.

Mock provider design:

- Seeded generator over a small route table (about 12 city pairs among DEL, BOM, BLR, HYD, MAA, CCU) so results are repeatable.
- Two airline archetypes, low-cost and full-service, each with two fare families (for example a basic fare without check-in baggage and a flexible fare with it).
- Deliberate edge cases: tight layovers, overnight layovers, a cheaper fare that excludes baggage, a fare with unknown cancellation terms.
- Mock airline names and policies are labelled as sample data in the UI so nobody mistakes them for real fare terms.

A live provider (Amadeus or another) is a later adapter. Check that its access programme is still open to new developers before committing to it.

## Comparison engine

The engine is a pure function: offers plus the traveller's needs in, structured findings out. Sentences are templates filled from findings, so every number shown is computed, never generated.

Traveller needs captured at search time (all optional, with sensible defaults): checked bags needed, seat choice wanted, maximum stops, how much flexibility matters, and the comfort level for layovers.

The engine runs in this order:

1. **Filter** out offers that break hard limits such as maximum stops.
2. **True payable amount** = base fare + taxes + any fee for needed baggage not included + seat fee if seat choice is wanted.
3. **Layover rating** from configurable thresholds: tight, comfortable or long, with the reason attached. Tight layovers are flagged more strongly for first-time flyers.
4. **Cancellation summary** mapped to a fixed set: non-refundable, refundable with fee, free change window, or unknown.
5. **Findings** emitted as coded records, for example `BAG_NOT_INCLUDED` with the fee, or `PRICE_DIFF` with the amount.
6. **Ranking** by true payable amount among offers that meet the needs, with fewer stops and a shorter layover as tie-breakers.
7. **Two-flight comparison** lists the differences in price, baggage, seat, cancellation and layover, then renders the summary sentence, for example: "Flight A is ₹500 cheaper, but does not include the check-in bag you need. Flight B costs slightly more and includes it."

Testing: golden-case unit tests for each finding code, plus fixtures covering unknown fare rules, tight layovers and equal prices. AI-written explanations are a later layer that may only rephrase the findings, never change them.

## Guided booking flow

A booking is a server-side draft that moves through five steps and is only confirmed at the end. Each step opens with a short "what you are doing and why" note and validates on the server before moving on.

| Step | What the user does | What we explain | Key validation |
| --- | --- | --- | --- |
| 1. Select flight | Confirms the chosen offer and fare | What this fare includes and excludes | Offer still exists and price unchanged |
| 2. Passenger details | Enters name, date of birth, gender, ID type, contact | Why the name must match the government ID exactly | Required fields, age category, name format, valid email and phone |
| 3. Baggage and extras | Adds check-in baggage or seat selection | What cabin and check-in baggage mean, and what is cheaper now than at the airport | Limits per fare, passenger count |
| 4. Fare breakdown | Reviews base fare, taxes, extras and total | What each line is and why the total differs from the headline price | Totals recomputed on the server |
| 5. Confirm | Confirms the simulated booking | What happens next and where the prep guide is | Idempotent confirm, draft not expired |

On confirmation the system creates the booking with a reference such as FF-7K2M9Q, saves the fare snapshot and fare lines, creates or attaches the trip, and generates the checklist. Every confirmation screen and booking page carries a visible "Simulated booking, no ticket issued" banner.

Error handling: field-level messages in plain language, a retry path for provider failures, and an explicit "fare changed" state if the mock or live offer no longer matches the snapshot.

## Prep guide content system

The prep guide is generated from rules and reviewed content, not free-form AI text, because wrong document or baggage advice can make someone miss a flight.

The generator takes the booking (airline, airports, times) and the traveller (first-time flyer, ID details) and returns a chronological journey with these phases: the night before, leaving home, arriving at the airport, check-in and baggage drop, security screening, finding the gate, boarding, finding your seat, landing, and baggage collection.

Each step carries:

- A scope badge: **General guidance**, **Airline-specific** or **Airport-specific**.
- A source link and a "last verified" date, shown to the user.
- A reminder to confirm time-sensitive details (check-in closing time, baggage limits) with the airline.

Content is layered. General steps apply everywhere; airline overrides and airport overrides (DEL, BOM, BLR for the MVP) replace or add to them, and the most specific layer wins. Content is kept as versioned files in the repository and seeded into the `guide_steps` table, so changes are reviewed like code.

The guide also produces the checklist: one item per action step, such as carrying the right ID, completing web check-in, and packing liquids correctly. Ticking items on the dashboard updates `checklist_items` and the progress bar.

The airport journey stepper reuses this same content with a visual layout, so there is a single source of truth and no second set of text to keep accurate.

Before launch, a named person must verify every general step and the three airport overrides against official airline and airport sources.

## API routes and project structure

| Route | Purpose |
| --- | --- |
| POST /api/auth/register, /login, /logout | Account and session management |
| GET /api/flights/search | Query the provider, return offers with comparison findings |
| POST /api/comparisons | Compare two offers against needs; optionally save |
| POST /api/bookings | Create a draft from a chosen offer |
| PATCH /api/bookings/:id | Save a step: passengers, extras |
| POST /api/bookings/:id/confirm | Recompute totals, confirm, create trip and checklist |
| GET /api/trips, /api/trips/:id | Dashboard data, booking details |
| GET /api/trips/:id/guide | Generated prep guide and airport journey |
| PATCH /api/trips/:id/checklist/:itemId | Tick or untick a checklist item |

All routes validate input with Zod, return a consistent error shape (code, message, field errors), and check that the record belongs to the signed-in user.

Suggested folder layout:

```text
src/
  app/            pages, layouts, route handlers
  components/     reusable UI (FareCard, ComparisonPanel, StepHeader, JourneyStepper)
  domain/         comparison, fares, layovers, guide generator (pure TS, tested)
  providers/      FlightProvider interface, mock and future live adapters
  server/         auth, repositories, services
  content/        guide steps as versioned files, airport and airline data
  lib/            validation schemas, config, shared types
prisma/           schema and seed script
```

Environment variables live in `.env` with a committed `.env.example`: database URL, session secret, flight provider selection, and provider credentials when a live adapter exists.

## Milestones

Each milestone ends in something that runs and can be checked, and the order puts the riskiest logic first.

1. **Foundation.** Repository, Next.js and Tailwind setup, Docker Compose Postgres, Prisma schema and migrations, seed script, environment handling. *Exit: app boots locally with a seeded database.*
2. **Auth.** Register, login, logout, session cookies, route protection. *Exit: protected pages redirect, sessions expire, passwords are hashed.*
3. **Flights and comparison.** Provider interface, mock provider, search UI, fare cards, comparison engine with tests, two-flight comparison panel, saved comparisons. *Exit: engine tests pass and a user can compare two flights against their needs.*
4. **Guided booking.** Five-step flow, server-side validation, fare snapshot, simulated confirmation, booking page. *Exit: a booking can be completed end to end and survives a page refresh.*
5. **Prep guide.** Content files, guide generator, scope badges and sources, checklist creation. *Exit: every booking produces a guide with general plus DEL, BOM or BLR overrides where they apply.*
6. **Dashboard and airport journey.** Trip list, trip detail, checklist progress, saved comparisons, journey stepper. *Exit: a returning user sees saved progress.*
7. **Hardening.** Loading, empty and error states, mobile layouts, accessibility pass, one Playwright test of the full path, content verification review. *Exit: the six done-criteria in the MVP goal pass with a first-time tester.*

## Risks and open decisions

| Risk | Mitigation |
| --- | --- |
| Wrong guidance causes a missed flight | Sources and last-verified dates on every step, a named content verifier, a prompt to confirm with the airline |
| Fare rules are incomplete in real provider data | `unknown` is a first-class value shown honestly in the UI |
| Scope grows beyond the MVP | The scope table is the contract; new items go to the Later column |
| Live provider access changes or closes | Provider interface and mock-first build; verify access before any integration work |
| Mock data feels unrealistic | Edge cases are seeded on purpose and labelled as sample data |

Decisions needed before milestone 1:

- Confirm domestic India only for the MVP, or add international.
- Hosting target (for example Vercel with a managed Postgres) so environment setup matches.
- Who owns content verification for the prep guide.
- Visual direction: brand name, colours and typography, to be set before building components.

## Decision log

Each real choice is recorded with the options considered and the reason, so it can be explained later.

| # | Decision | Options considered | Choice | Why |
| --- | --- | --- | --- | --- |
| 1 | How to store money | Whole rupees; integer paise | Integer paise | Prices can include paise and totals must add up exactly. Nothing is rounded away from the customer. |
| 2 | How to keep a user logged in | Database session; signed token (JWT) in the cookie | Database session | Access can be revoked instantly by deleting the session row. Safer for an app holding passenger details, and the extra lookup costs only milliseconds. |
| 3 | Where guide and airport content lives | Database only; files in the repository seeded into the database | Files in the repository | Wrong guidance can make someone miss a flight, so every content change should be reviewed before it goes live. Git gives review and an easy undo. |
| 4 | Artwork style for the landing page | Photography; flat illustration | Flat illustration | Lighter on phones and easy to recolour for day and night themes. Kept calm and restrained, not childish. |
| 5 | Day and night theme | One fixed theme; automatic by time of day | Automatic from the device clock (day 6 am to 6 pm), with a manual sun and moon toggle that is remembered | Matches the visitor’s real time of day. Themes are sets of colour variables, so the same artwork serves both. |
| 6 | Where the search form appears | Only at the end of the journey; on the first screen | On the first screen, repeated at the end of the journey | Fewest steps to the main task. Nobody has to sit through the animation to search. |
| 7 | Landing page structure | Standard sections; journey inside a plane cabin; scroll journey of a 2D plane with mask reveals | Scroll journey of a 2D plane with mask reveals between scenes | The flight mirrors the passenger’s own journey. Simpler to build than a cabin, and works with vertical scrolling on phones. Information stays as real HTML text, with options to turn animation off. |
| 8 | Places shown in the journey | A specific route such as Bengaluru to Delhi; generic scenery | Generic scenery with no named cities | A named route could make visitors think the product only serves that route. |
| 9 | Tone of the writing | Playful; calm and reassuring | Calm and reassuring | First-time flyers are often nervous. Example headline: Nervous about your first flight? Take it one step at a time. |
