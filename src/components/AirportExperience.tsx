import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import {
  AIRPORT_OVERRIDES,
  AIRPORT_STAGES,
  SECURITY_TRAY_ITEMS,
  type AirportStageId,
  type CameraPreset,
  type ExperienceMode,
} from '../data/airportStages'
import type { SearchQuery } from '../domain/flights'
import { FlightSearchForm } from './FlightSearchForm'
import { SearchResultsModal } from './SearchResultsModal'

const AirportCanvas = lazy(() =>
  import('./AirportCanvas').then((module) => ({ default: module.AirportCanvas })),
)

const INTERACTIVE_MODES: { id: Exclude<ExperienceMode, 'journey'>; label: string; hint: string }[] = [
  { id: 'terminal', label: 'Terminal', hint: 'Assembled building view' },
  { id: 'cutaway', label: 'Cutaway', hint: 'Lift roof to look inside' },
  { id: 'zones', label: 'Zones', hint: 'Inspect each stage with clickable pins' },
]

const VIEW_PRESETS: { id: CameraPreset; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'side', label: 'Side' },
  { id: 'top', label: 'Top' },
  { id: 'zone', label: 'Zone' },
  { id: 'apron', label: 'Apron' },
]

function BrandLogo() {
  return (
    <span className="studio-brand-icon" aria-hidden="true">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <path
          d="M3.5 16.5C8.5 16.5 12.2 12.2 20.5 6.5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M14.5 6H20.5V12"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="5.5" cy="16.5" r="2" fill="#1282A2" />
      </svg>
    </span>
  )
}

function ModeIcon({ id }: { id: Exclude<ExperienceMode, 'journey'> }) {
  if (id === 'terminal') {
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3L3 8l9 5 9-5-9-5z" />
        <path d="M3 8v8l9 5 9-5V8" />
        <path d="M12 13v8" />
      </svg>
    )
  }
  if (id === 'cutaway') {
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M12 4v16" />
        <path d="M7 9h2M7 13h2" />
      </svg>
    )
  }
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 2L2 7l10 5 10-5-10-5z" />
      <path d="M2 12l10 5 10-5" />
      <path d="M2 17l10 5 10-5" />
    </svg>
  )
}

interface AirportExperienceProps {
  embedded?: boolean
  /** When false, the WebGL canvas stays unmounted so the model is not drawn off-screen. */
  active?: boolean
  onSearchRequest?: () => void
  onTourModeChange?: (isTourOpen: boolean) => void
}

export function AirportExperience({
  embedded = false,
  active = true,
  onSearchRequest,
  onTourModeChange,
}: AirportExperienceProps) {
  const shellRef = useRef<HTMLDivElement>(null)
  const wheelAccumRef = useRef(0)
  const wheelCooldownRef = useRef(false)
  const touchStartYRef = useRef<number | null>(null)

  const [mode, setMode] = useState<ExperienceMode>('zones')
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('zone')
  const [activeStageId, setActiveStageId] = useState<AirportStageId>('entrance')
  const [resetKey, setResetKey] = useState(0)
  const [panelOpen, setPanelOpen] = useState(true)
  const [searchOpen, setSearchOpen] = useState(false)
  const [tipsOpen, setTipsOpen] = useState(false)
  const [selectedHub, setSelectedHub] = useState<'DEL' | 'BOM' | 'BLR'>('DEL')
  const [selectedTrayId, setSelectedTrayId] = useState<string>(SECURITY_TRAY_ITEMS[0].id)
  const [searchQuery, setSearchQuery] = useState<SearchQuery | null>(null)

  /* Explicit guided-tour consent & full-screen scroll-isolated tour state */
  const [tourOpen, setTourOpen] = useState(false)
  const [consentDismissed, setConsentDismissed] = useState(!embedded)
  const [hasScrolledInTour, setHasScrolledInTour] = useState(false)

  const activeStage = AIRPORT_STAGES.find((s) => s.id === activeStageId) ?? AIRPORT_STAGES[0]
  const activeTrayItem = SECURITY_TRAY_ITEMS.find((t) => t.id === selectedTrayId) ?? SECURITY_TRAY_ITEMS[0]
  const activeHubGuide = AIRPORT_OVERRIDES.find((h) => h.code === selectedHub) ?? AIRPORT_OVERRIDES[0]
  const upcoming = AIRPORT_STAGES[activeStage.index + 1]

  const stepTour = useCallback((direction: 1 | -1) => {
    setActiveStageId((current) => {
      const currentIdx = AIRPORT_STAGES.findIndex((s) => s.id === current)
      const nextIdx = Math.max(0, Math.min(AIRPORT_STAGES.length - 1, currentIdx + direction))
      return AIRPORT_STAGES[nextIdx].id
    })
    setCameraPreset('zone')
    setMode('zones')
    setHasScrolledInTour(true)
  }, [])

  const enterGuidedTour = useCallback(() => {
    setConsentDismissed(true)
    setTourOpen(true)
    setMode('zones')
    setActiveStageId('entrance')
    setCameraPreset('zone')
    setPanelOpen(true)
    setSearchOpen(false)
    setTipsOpen(false)
    setHasScrolledInTour(false)
    onTourModeChange?.(true)
  }, [onTourModeChange])

  const exitGuidedTour = useCallback(() => {
    setTourOpen(false)
    wheelAccumRef.current = 0
    wheelCooldownRef.current = false
    touchStartYRef.current = null
    onTourModeChange?.(false)
  }, [onTourModeChange])

  /* Strict scroll isolation during full-screen guided tour (wheel + touch + keyboard) */
  useEffect(() => {
    if (!tourOpen) return
    const node = shellRef.current
    if (!node) return

    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      event.stopPropagation()

      if (wheelCooldownRef.current) return
      wheelAccumRef.current += event.deltaY

      if (Math.abs(wheelAccumRef.current) >= 48) {
        const direction: 1 | -1 = wheelAccumRef.current > 0 ? 1 : -1
        wheelAccumRef.current = 0
        wheelCooldownRef.current = true
        stepTour(direction)
        window.setTimeout(() => {
          wheelCooldownRef.current = false
        }, 420)
      }
    }

    const onTouchStart = (event: TouchEvent) => {
      touchStartYRef.current = event.touches[0]?.clientY ?? null
    }

    const onTouchMove = (event: TouchEvent) => {
      event.preventDefault()
    }

    const onTouchEnd = (event: TouchEvent) => {
      if (touchStartYRef.current === null) return
      const endY = event.changedTouches[0]?.clientY ?? touchStartYRef.current
      const deltaY = touchStartYRef.current - endY
      touchStartYRef.current = null
      if (Math.abs(deltaY) >= 44) {
        stepTour(deltaY > 0 ? 1 : -1)
      }
    }

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        exitGuidedTour()
      } else if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
        event.preventDefault()
        stepTour(1)
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
        event.preventDefault()
        stepTour(-1)
      }
    }

    node.addEventListener('wheel', onWheel, { passive: false })
    node.addEventListener('touchstart', onTouchStart, { passive: true })
    node.addEventListener('touchmove', onTouchMove, { passive: false })
    node.addEventListener('touchend', onTouchEnd, { passive: true })
    window.addEventListener('keydown', onKey)

    return () => {
      node.removeEventListener('wheel', onWheel)
      node.removeEventListener('touchstart', onTouchStart)
      node.removeEventListener('touchmove', onTouchMove)
      node.removeEventListener('touchend', onTouchEnd)
      window.removeEventListener('keydown', onKey)
    }
  }, [tourOpen, stepTour, exitGuidedTour])

  /* Close popovers with Escape when not in full-screen tour */
  useEffect(() => {
    if (tourOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (searchOpen) setSearchOpen(false)
        else if (tipsOpen) setTipsOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [searchOpen, tipsOpen, tourOpen])

  const handleModeChange = (nextMode: Exclude<ExperienceMode, 'journey'>) => {
    setMode(nextMode)
    setPanelOpen(true)
    if (nextMode === 'terminal' || nextMode === 'cutaway') {
      setCameraPreset('overview')
    } else if (nextMode === 'zones') {
      setCameraPreset('zone')
    }
  }

  const handleSelectStage = useCallback((stageId: AirportStageId) => {
    setActiveStageId(stageId)
    setCameraPreset('zone')
    setPanelOpen(true)
    setMode((prev) => (prev === 'terminal' ? 'zones' : prev))
  }, [])

  const handleNextStage = () => {
    if (activeStage.index < AIRPORT_STAGES.length - 1) {
      stepTour(1)
    } else if (tourOpen) {
      exitGuidedTour()
    } else if (onSearchRequest) {
      onSearchRequest()
    } else {
      setSearchOpen(true)
    }
  }

  const handlePrevStage = () => {
    if (activeStage.index > 0) {
      stepTour(-1)
    }
  }

  const handleResetView = () => {
    setCameraPreset('overview')
    setResetKey((v) => v + 1)
  }

  const showCanvas = !embedded || active || tourOpen

  return (
    <div
      ref={shellRef}
      className={`studio-shell${embedded ? ' is-embedded' : ''}${tourOpen ? ' is-tour-fullscreen' : ''}`}
      role={tourOpen ? 'dialog' : undefined}
      aria-modal={tourOpen ? true : undefined}
      aria-label={tourOpen ? 'Full-screen guided airport tour' : undefined}
    >
      {/* Full-viewport interactive 3D studio backdrop */}
      <div className="studio-stage" aria-label="Interactive 3D airport terminal model">
        {showCanvas ? (
          <Suspense
            fallback={
              <div className="studio-loading" role="status">
                <span className="studio-loading-dot" aria-hidden="true" />
                Preparing terminal model…
              </div>
            }
          >
            <AirportCanvas
              mode={mode}
              cameraPreset={cameraPreset}
              activeStageId={activeStageId}
              paused={false}
              resetKey={resetKey}
              onSelectStage={handleSelectStage}
            />
          </Suspense>
        ) : (
          <div className="studio-loading" role="status">
            The terminal model loads as you arrive.
          </div>
        )}
      </div>

      {/* Standalone top bar (hidden when embedded on landing page) */}
      <header className="studio-topbar" hidden={embedded || tourOpen}>
        <a
          className="studio-brand"
          href="#top"
          onClick={(e) => {
            e.preventDefault()
            handleResetView()
          }}
          aria-label="Musafir home — reset view"
        >
          <BrandLogo />
          <span className="studio-brand-text">
            <strong>Musafir</strong>
            <span>First-flight terminal guide</span>
          </span>
        </a>

        <div className="studio-topbar-right">
          <button
            type="button"
            className="studio-search-btn"
            aria-expanded={searchOpen}
            onClick={() => {
              if (onSearchRequest) {
                onSearchRequest()
                return
              }
              setTipsOpen(false)
              setSearchOpen((open) => !open)
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <line x1="20" y1="20" x2="16.2" y2="16.2" />
            </svg>
            <span>{searchOpen ? 'Close' : 'Search flights'}</span>
          </button>
        </div>
      </header>

      {/* Full-screen guided tour header with obvious Exit tour control */}
      {tourOpen && (
        <div className="tour-topbar">
          <div className="tour-progress-wrap">
            <span className="tour-step-badge tabular">
              0{activeStage.index + 1} / 0{AIRPORT_STAGES.length}
            </span>
            <div className="tour-stage-rail" role="tablist" aria-label="Airport tour stages">
              {AIRPORT_STAGES.map((stage, idx) => (
                <button
                  key={stage.id}
                  type="button"
                  role="tab"
                  aria-selected={stage.id === activeStageId}
                  className={`tour-rail-btn${stage.id === activeStageId ? ' is-active' : ''}${idx < activeStage.index ? ' is-done' : ''}`}
                  onClick={() => handleSelectStage(stage.id)}
                >
                  <span className="tabular">0{idx + 1}</span>
                  <span>{stage.shortLabel}</span>
                </button>
              ))}
            </div>
          </div>

          <button type="button" className="tour-exit-btn" onClick={exitGuidedTour}>
            Exit tour
            <span aria-hidden="true">×</span>
          </button>
        </div>
      )}

      {/* Subtle instruction bar when entering full-screen tour */}
      {tourOpen && (
        <div className={`tour-scroll-cue${hasScrolledInTour ? ' is-quiet' : ''}`} aria-live="polite">
          <span>Scroll to walk through your airport journey.</span>
        </div>
      )}

      {/* Explicit Guided-Tour Consent Card (only before user chooses in embedded layout) */}
      {embedded && !consentDismissed && !tourOpen && (
        <div className="tour-consent-overlay" role="region" aria-label="Airport guided tour invitation">
          <div className="tour-consent-card">
            <p className="tour-consent-eyebrow">Interactive 3D Terminal</p>
            <h2>Want to take a guided tour of the airport?</h2>
            <p>
              Explore the six stages of your airport journey in an immersive, interactive experience.
            </p>
            <div className="tour-consent-actions">
              <button type="button" className="tour-consent-primary" onClick={enterGuidedTour}>
                Yes, take me on a tour
              </button>
              <button
                type="button"
                className="tour-consent-secondary"
                onClick={() => {
                  setConsentDismissed(true)
                  setPanelOpen(true)
                }}
              >
                I’ll explore on my own
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contextual Stage Guide Card (shown in tour mode or independent exploration) */}
      {(tourOpen || consentDismissed) && (panelOpen ? (
        <aside className="studio-guide-card" aria-label="Airport stage guide">
          <div className="guide-card-head">
            <div className="guide-card-meta">
              <span className="guide-step-num">
                0{activeStage.index + 1} / 0{AIRPORT_STAGES.length}
              </span>
              <span
                className={`guide-scope ${
                  activeStage.scope === 'General guidance'
                    ? 'is-general'
                    : activeStage.scope === 'Airline-specific'
                      ? 'is-airline'
                      : 'is-airport'
                }`}
              >
                {activeStage.scope}
              </span>
            </div>
            {!tourOpen && (
              <button
                type="button"
                className="guide-collapse-btn"
                onClick={() => setPanelOpen(false)}
                aria-label="Hide stage card"
                title="Hide panel"
              >
                ×
              </button>
            )}
          </div>

          <h2 className="guide-title">{activeStage.title}</h2>
          <dl className="guide-facts">
            <div>
              <dt>Where you are</dt>
              <dd>{activeStage.label}</dd>
            </div>
            <div>
              <dt>What happens</dt>
              <dd>{activeStage.summary}</dd>
            </div>
            <div>
              <dt>What you need to do</dt>
              <dd>{activeStage.youDo}</dd>
            </div>
            <div>
              <dt>Next stage</dt>
              <dd>
                {upcoming
                  ? `${upcoming.shortLabel} — ${activeStage.nextAction}`
                  : activeStage.nextAction}
              </dd>
            </div>
          </dl>

          {/* Direct clickable stage chips */}
          {!tourOpen && (
            <div className="guide-stage-chips" role="tablist" aria-label="Jump to stage">
              {AIRPORT_STAGES.map((stage) => (
                <button
                  key={stage.id}
                  type="button"
                  role="tab"
                  aria-selected={stage.id === activeStageId}
                  className={stage.id === activeStageId ? 'is-active' : ''}
                  onClick={() => handleSelectStage(stage.id)}
                >
                  {stage.shortLabel}
                </button>
              ))}
            </div>
          )}

          {/* Inline quick check when inspecting Security */}
          {activeStageId === 'security' && (
            <div className="guide-tray-check">
              <span className="guide-tray-label">Tray check:</span>
              <div className="guide-tray-pills">
                {SECURITY_TRAY_ITEMS.slice(0, 4).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={item.id === selectedTrayId ? 'is-active' : ''}
                    onClick={() => setSelectedTrayId(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <p className="guide-tray-note">{activeTrayItem.reason}</p>
            </div>
          )}

          <div className="guide-card-actions">
            <button
              type="button"
              className="guide-nav-secondary"
              disabled={activeStage.index === 0}
              onClick={handlePrevStage}
            >
              Previous
            </button>
            <button type="button" className="guide-nav-primary" onClick={handleNextStage}>
              {upcoming
                ? `Next: ${upcoming.shortLabel} →`
                : tourOpen
                  ? 'Finish tour'
                  : 'Compare sample fares →'}
            </button>
          </div>
          {!tourOpen && embedded && (
            <button type="button" className="guide-tour-link" onClick={enterGuidedTour}>
              Open full-screen guided tour ↗
            </button>
          )}
        </aside>
      ) : (
        <button
          type="button"
          className="studio-guide-reopen"
          onClick={() => {
            setPanelOpen(true)
            setCameraPreset('zone')
          }}
        >
          <span className="guide-reopen-dot" aria-hidden="true" />
          <span>Show guide: {activeStage.shortLabel}</span>
          <span aria-hidden="true">→</span>
        </button>
      ))}

      {/* Search Flights Popover */}
      {searchOpen && (
        <section className="studio-popover studio-search-popover" role="dialog" aria-label="Domestic flight search">
          <div className="studio-popover-head">
            <div>
              <h2>Compare domestic sample fares</h2>
              <p>See true payable INR totals with baggage &amp; seat rules up front.</p>
            </div>
            <button
              type="button"
              className="studio-popover-close"
              onClick={() => setSearchOpen(false)}
              aria-label="Close flight search"
            >
              ×
            </button>
          </div>
          <FlightSearchForm
            compact
            idPrefix="studio-search"
            onSearch={(query) => {
              setSearchOpen(false)
              setSearchQuery(query)
            }}
          />
        </section>
      )}

      {/* Hub Airport Tips Popover (DEL / BOM / BLR) */}
      {tipsOpen && (
        <section className="studio-popover studio-tips-popover" role="dialog" aria-label="Indian airport hub tips">
          <div className="studio-popover-head">
            <div>
              <h2>Airport notes</h2>
              <p>Sample hub guidance for first-time domestic flyers.</p>
            </div>
            <button
              type="button"
              className="studio-popover-close"
              onClick={() => setTipsOpen(false)}
              aria-label="Close airport notes"
            >
              ×
            </button>
          </div>
          <div className="hub-tabs" role="tablist" aria-label="Choose airport">
            {AIRPORT_OVERRIDES.map((hub) => (
              <button
                key={hub.code}
                type="button"
                role="tab"
                aria-selected={hub.code === selectedHub}
                className={hub.code === selectedHub ? 'is-active' : ''}
                onClick={() => setSelectedHub(hub.code)}
              >
                {hub.name}
              </button>
            ))}
          </div>
          <p className="hub-terminal-note">{activeHubGuide.terminalNote}</p>
          <ul className="hub-steps">
            {activeHubGuide.steps.map((step) => (
              <li key={step.phase}>
                <strong>{step.phase}</strong>
                <span>{step.body}</span>
              </li>
            ))}
          </ul>
          <p className="hub-footnote">Verified: {activeHubGuide.lastVerified}. Always confirm your exact terminal on your ticket.</p>
        </section>
      )}

      {/* Center-bottom Interactive Mode Dock (NO play button / playback controls!) */}
      {(tourOpen || consentDismissed) && (
        <div className="studio-controls-stack">
          <div className="studio-mode-dock" role="group" aria-label="Airport view modes">
            {INTERACTIVE_MODES.map((item) => {
              const isActive = mode === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  className={isActive ? 'is-active' : ''}
                  aria-pressed={isActive}
                  title={item.hint}
                  onClick={() => handleModeChange(item.id)}
                >
                  <ModeIcon id={item.id} />
                  <span>{item.label}</span>
                </button>
              )
            })}
          </div>

          <nav className="studio-view-bar" aria-label="Camera views">
            <span className="view-bar-label">View</span>
            {VIEW_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={cameraPreset === preset.id ? 'is-active' : ''}
                aria-pressed={cameraPreset === preset.id}
                onClick={() => {
                  setCameraPreset(preset.id)
                  if (preset.id === 'zone') setPanelOpen(true)
                }}
              >
                {preset.label}
              </button>
            ))}
            <span className="view-bar-divider" aria-hidden="true" />
            <button
              type="button"
              className="view-reset-btn"
              onClick={handleResetView}
              title="Reset camera angle"
            >
              Reset
            </button>
          </nav>
        </div>
      )}

      {/* Minimal footer metadata */}
      {!tourOpen && consentDismissed && (
        <footer className="studio-footer">
          <button
            type="button"
            className="studio-footer-link"
            onClick={() => {
              setSearchOpen(false)
              setTipsOpen((o) => !o)
            }}
          >
            DEL · BOM · BLR airport notes
          </button>
          <span className="studio-footer-hint">
            Click any numbered location pin to explore · Drag to orbit
          </span>
        </footer>
      )}

      <SearchResultsModal query={searchQuery} onClose={() => setSearchQuery(null)} />
    </div>
  )
}
