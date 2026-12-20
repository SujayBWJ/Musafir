import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import {
  JOURNEY_SCENES,
  SECURITY_TRAY_ITEMS,
  type GuideScope,
  type JourneyScene,
} from '../data/journey'
import type { FareRuleStatus, SearchQuery } from '../domain/flights'
import { AirportSceneArt } from './illustrations/AirportArt'
import { FlightSearchForm } from './FlightSearchForm'
import { ProductSection } from './ProductSection'
import { SearchResultsModal } from './SearchResultsModal'

gsap.registerPlugin(ScrollTrigger)

function getInitialTheme(): 'day' | 'dusk' {
  try {
    const saved = localStorage.getItem('musafir-theme')
    if (saved === 'day' || saved === 'dusk') return saved
  } catch {
    // ignore storage errors
  }
  const hour = new Date().getHours()
  return hour >= 6 && hour < 18 ? 'day' : 'dusk'
}

function getInitialReducedMotion(): boolean {
  try {
    const saved = localStorage.getItem('musafir-motion')
    if (saved === 'off') return true
    if (saved === 'on') return false
  } catch {
    // ignore
  }
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function ScopeTag({ scope }: { scope: GuideScope }) {
  const cls =
    scope === 'General guidance'
      ? 'scope-general'
      : scope === 'Airline-specific'
        ? 'scope-airline'
        : 'scope-airport'
  return <span className={`scope-pill ${cls}`}>{scope}</span>
}

function BrandMark() {
  return (
    <span className="wordmark">
      <svg
        width="22"
        height="16"
        viewBox="0 0 22 16"
        fill="none"
        aria-hidden="true"
        className="wordmark-icon"
      >
        <path
          d="M1.5 13C6.5 13 10 9.5 19.5 3.5"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M13 3H19.5V9.5"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line
          x1="1.5"
          y1="14.5"
          x2="20.5"
          y2="14.5"
          stroke="var(--accent)"
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.8"
        />
      </svg>
      <span className="wordmark-text">Musafir</span>
    </span>
  )
}

interface SceneCardProps {
  scene: JourneyScene
  index: number
  total: number
  onJump: (sceneIndex: number) => void
  onSkipToEnd: () => void
}

function JourneySceneChapter({ scene, index, total, onJump, onSkipToEnd }: SceneCardProps) {
  const [activeHotspotId, setActiveHotspotId] = useState<string>(scene.hotspots[0]?.id ?? '')
  const [fareRuleSample, setFareRuleSample] = useState<FareRuleStatus>('paid')
  const [selectedTrayId, setSelectedTrayId] = useState<string>(SECURITY_TRAY_ITEMS[0].id)

  const activeHotspot =
    scene.hotspots.find((h) => h.id === activeHotspotId) ?? scene.hotspots[0]
  const activeTrayItem =
    SECURITY_TRAY_ITEMS.find((t) => t.id === selectedTrayId) ?? SECURITY_TRAY_ITEMS[0]

  const isReversed = index % 2 === 1

  const fareRuleCopy: Record<FareRuleStatus, { heading: string; text: string }> = {
    included: {
      heading: 'Included in fare',
      text: '15 kg checked bag is already covered. True payable total stays equal to the base fare plus taxes.',
    },
    paid: {
      heading: 'Paid extra (+₹950)',
      text: 'Cheaper headline price, but excludes checked luggage. Musafir adds ₹950 to your true payable total automatically.',
    },
    unknown: {
      heading: 'Not provided by feed',
      text: 'When airline data omits a baggage or cancellation rule, Musafir flags it honestly as unknown instead of guessing.',
    },
  }

  return (
    <section
      id={`scene-${scene.id}`}
      data-scene-index={index}
      className={`journey-chapter ${isReversed ? 'is-reversed' : ''}`}
      aria-labelledby={`heading-${scene.id}`}
    >
      <div className="container chapter-grid">
        {/* Visual Illustration Stage with interactive hotspots */}
        <div className="chapter-visual">
          <div className="art-frame" data-gsap-art>
            <AirportSceneArt sceneId={scene.id} />

            {/* Interactive hotspot pins overlaid accurately on the illustration */}
            {scene.hotspots.map((spot) => {
              const isActive = activeHotspot?.id === spot.id
              return (
                <button
                  key={spot.id}
                  type="button"
                  className={`hotspot-pin ${isActive ? 'is-active' : ''}`}
                  style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                  aria-pressed={isActive}
                  aria-label={`${spot.title}: ${spot.scope}`}
                  onClick={() => setActiveHotspotId(spot.id)}
                >
                  <span>{spot.label}</span>
                </button>
              )
            })}
          </div>

          {/* Active hotspot contextual note directly anchored beneath the scene */}
          {activeHotspot && (
            <div className="hotspot-detail" aria-live="polite">
              <div className="hotspot-detail-head">
                <div className="hotspot-title-group">
                  <span className="hotspot-num tabular">{activeHotspot.label}</span>
                  <strong>{activeHotspot.title}</strong>
                </div>
                <ScopeTag scope={activeHotspot.scope} />
              </div>
              <p>{activeHotspot.detail}</p>
              <div className="hotspot-quick-list" role="tablist" aria-label={`Inspect ${scene.shortLabel} points`}>
                {scene.hotspots.map((spot) => (
                  <button
                    key={spot.id}
                    type="button"
                    role="tab"
                    aria-selected={spot.id === activeHotspot.id}
                    className={spot.id === activeHotspot.id ? 'is-active' : ''}
                    onClick={() => setActiveHotspotId(spot.id)}
                  >
                    {spot.label}. {spot.title}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Calm Editorial Storytelling Copy (Answers the 4 UX questions clearly) */}
        <div className="chapter-copy" data-gsap-copy>
          <div className="chapter-meta">
            <span className="chapter-step tabular">
              Stage {index + 1} of {total} · {scene.shortLabel}
            </span>
            <ScopeTag scope={scene.scope} />
          </div>

          <h2 id={`heading-${scene.id}`}>{scene.title}</h2>
          <p className="chapter-summary">{scene.summary}</p>

          <div className="chapter-blocks">
            <div className="chapter-block">
              <h3>What happens here</h3>
              <p>{scene.whatHappens}</p>
            </div>
            <div className="chapter-block chapter-block--musafir">
              <h3>How Musafir helps</h3>
              <p>{scene.howMusafirHelps}</p>
            </div>
          </div>

          {/* Stage-specific genuinely useful micro-interactions */}
          {scene.id === 'baggage' && (
            <div className="mini-lab" aria-label="Baggage fare rule preview">
              <span className="mini-lab-label">How Musafir labels fare rules:</span>
              <div className="mini-lab-tabs">
                {(['included', 'paid', 'unknown'] as FareRuleStatus[]).map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={fareRuleSample === status ? 'is-active' : ''}
                    aria-pressed={fareRuleSample === status}
                    onClick={() => setFareRuleSample(status)}
                  >
                    {status === 'included' ? 'Included' : status === 'paid' ? 'Paid extra' : 'Unknown'}
                  </button>
                ))}
              </div>
              <div className={`mini-lab-note rule-border-${fareRuleSample}`}>
                <strong>{fareRuleCopy[fareRuleSample].heading}</strong>
                <p>{fareRuleCopy[fareRuleSample].text}</p>
              </div>
            </div>
          )}

          {scene.id === 'security' && (
            <div className="mini-lab" aria-label="Security tray quick check">
              <span className="mini-lab-label">Check what goes in the tray:</span>
              <div className="mini-lab-tabs">
                {SECURITY_TRAY_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={selectedTrayId === item.id ? 'is-active' : ''}
                    aria-pressed={selectedTrayId === item.id}
                    onClick={() => setSelectedTrayId(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <div className={`mini-lab-note ${activeTrayItem.goesInTray ? 'rule-border-included' : 'rule-border-paid'}`}>
                <strong>
                  {activeTrayItem.goesInTray ? 'Place in tray' : 'Do not carry through full'}
                </strong>
                <p>{activeTrayItem.reason}</p>
              </div>
            </div>
          )}

          <p className="chapter-source-note">{scene.sourceNote}</p>

          <div className="chapter-nav">
            {index > 0 ? (
              <button type="button" className="btn-secondary" onClick={() => onJump(index - 1)}>
                ← {JOURNEY_SCENES[index - 1].shortLabel}
              </button>
            ) : (
              <a className="btn-secondary" href="#scene-beginning">
                ← Beginning
              </a>
            )}

            {index < total - 1 ? (
              <button type="button" className="btn-primary" onClick={() => onJump(index + 1)}>
                Next: {JOURNEY_SCENES[index + 1].shortLabel} →
              </button>
            ) : (
              <button type="button" className="btn-primary" onClick={onSkipToEnd}>
                Back to Musafir →
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export function JourneyExperience() {
  const rootRef = useRef<HTMLDivElement>(null)
  const [theme, setTheme] = useState<'day' | 'dusk'>(getInitialTheme)
  const [reducedMotion, setReducedMotion] = useState<boolean>(getInitialReducedMotion)
  const [activeSceneIndex, setActiveSceneIndex] = useState<number>(0)
  const [showDock, setShowDock] = useState(false)
  const [searchQuery, setSearchQuery] = useState<SearchQuery | null>(null)

  /* Sync theme to <html data-theme="..."> */
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    try {
      localStorage.setItem('musafir-theme', theme)
    } catch {
      // ignore
    }
  }, [theme])

  /* Sync reduced motion preference to <html class="reduce-motion"> */
  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', reducedMotion)
    try {
      localStorage.setItem('musafir-motion', reducedMotion ? 'off' : 'on')
    } catch {
      // ignore
    }
  }, [reducedMotion])

  /* Track active chapter with IntersectionObserver (works regardless of motion setting) */
  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-scene-index]'))
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute('data-scene-index'))
            if (!Number.isNaN(idx)) setActiveSceneIndex(idx)
          }
        })
      },
      { rootMargin: '-32% 0px -38% 0px', threshold: 0.05 },
    )
    sections.forEach((el) => observer.observe(el))

    const journeyEl = document.getElementById('airport-journey')
    const dockObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => setShowDock(entry.isIntersecting))
      },
      { rootMargin: '-12% 0px -12% 0px', threshold: 0.02 },
    )
    if (journeyEl) dockObserver.observe(journeyEl)

    return () => {
      observer.disconnect()
      dockObserver.disconnect()
    }
  }, [])

  /* GSAP ScrollTrigger — calm camera-like mask reveals & subtle depth shifts */
  useEffect(() => {
    if (reducedMotion || !rootRef.current) return

    const ctx = gsap.context(() => {
      gsap.from('.hero-copy > *', {
        y: 12,
        opacity: 0.92,
        duration: 0.45,
        stagger: 0.05,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      })

      gsap.from('.hero-visual-frame', {
        scale: 1.02,
        duration: 0.65,
        ease: 'power2.out',
        clearProps: 'transform',
      })

      gsap.utils.toArray<HTMLElement>('[data-gsap-art]').forEach((art) => {
        gsap.fromTo(
          art,
          { y: 18, scale: 0.99 },
          {
            y: 0,
            scale: 1,
            duration: 0.65,
            ease: 'power2.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: art,
              start: 'top 88%',
              once: true,
            },
          },
        )
      })

      gsap.utils.toArray<HTMLElement>('[data-gsap-copy]').forEach((copy) => {
        gsap.from(copy, {
          y: 14,
          duration: 0.52,
          ease: 'power2.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: copy,
            start: 'top 88%',
            once: true,
          },
        })
      })
    }, rootRef)

    return () => ctx.revert()
  }, [reducedMotion])

  function scrollToScene(index: number) {
    const target = JOURNEY_SCENES[index]
    if (!target) return
    const el = document.getElementById(`scene-${target.id}`)
    el?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' })
  }

  function scrollToId(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' })
  }

  const progressPct = ((activeSceneIndex + 1) / JOURNEY_SCENES.length) * 100

  return (
    <div ref={rootRef} className="musafir-page">
      {/* Minimal floating brand & utility header — no heavy boxy navbar */}
      <header className="site-chrome">
        <a href="#scene-beginning" className="chrome-brand" aria-label="Musafir home">
          <BrandMark />
        </a>

        <div className="chrome-actions">
          <button
            type="button"
            className="chrome-icon-btn"
            onClick={() => setTheme((t) => (t === 'day' ? 'dusk' : 'day'))}
            aria-label={theme === 'day' ? 'Switch to dusk theme' : 'Switch to daylight theme'}
            title={theme === 'day' ? 'Dusk theme' : 'Daylight theme'}
          >
            {theme === 'day' ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
              </svg>
            )}
          </button>

          <button
            type="button"
            className="chrome-text-btn"
            onClick={() => setReducedMotion((m) => !m)}
            aria-pressed={reducedMotion}
          >
            {reducedMotion ? 'Motion off' : 'Motion on'}
          </button>

          <button
            type="button"
            className="chrome-link-btn"
            onClick={() => scrollToId('closing-search')}
          >
            Search flights
          </button>
        </div>
      </header>

      <main>
        {/* ================================================================
            SCENE 01 — THE BEGINNING (Hero + Immediate Accessible Search)
            ================================================================ */}
        <section id="scene-beginning" className="hero-section">
          <div className="container hero-layout">
            <div className="hero-copy">
              <h1>Your first flight. A journey worth feeling ready for.</h1>
              <p className="hero-lead">
                Musafir helps first-time flyers in India compare domestic fares honestly, understand every stage of the airport, and leave with a personalised preparation guide.
              </p>
              <div className="hero-cta-row">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => scrollToScene(0)}
                >
                  Walk the airport journey ↓
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => scrollToId('back-to-musafir')}
                >
                  Skip to Musafir features
                </button>
              </div>
            </div>

            <div className="hero-visual">
              <div className="hero-visual-frame">
                <AirportSceneArt sceneId="beginning" />
              </div>
            </div>
          </div>

          {/* Flight search right on the first screen (per MVP Decision Log #6) */}
          <div className="container hero-search-wrap">
            <FlightSearchForm onSearch={(q) => setSearchQuery(q)} compact idPrefix="hero-search" />
          </div>
        </section>

        {/* ================================================================
            SCENES 02–07 — CONTINUOUS INTERACTIVE AIRPORT JOURNEY
            ================================================================ */}
        <div id="airport-journey" className="journey-corridor">
          <div className="container corridor-intro">
            <h2>Take the walk, one calm stage at a time.</h2>
            <p>
              Tap the numbered pins inside each airport scene to inspect what happens there. Use the buttons below or keep scrolling at your own pace.
            </p>
            <div className="corridor-overview-pills" aria-label="Jump to an airport stage">
              {JOURNEY_SCENES.map((scene, idx) => (
                <button
                  key={scene.id}
                  type="button"
                  className={`corridor-pill ${activeSceneIndex === idx ? 'is-active' : ''}`}
                  onClick={() => scrollToScene(idx)}
                >
                  <span className="tabular">{idx + 1}</span>
                  <span>{scene.shortLabel}</span>
                </button>
              ))}
            </div>
          </div>

          {JOURNEY_SCENES.map((scene, index) => (
            <JourneySceneChapter
              key={scene.id}
              scene={scene}
              index={index}
              total={JOURNEY_SCENES.length}
              onJump={scrollToScene}
              onSkipToEnd={() => scrollToId('back-to-musafir')}
            />
          ))}
        </div>

        {/* ================================================================
            SCENE 08 — BACK TO MUSAFIR (Product & Repeated Search)
            ================================================================ */}
        <ProductSection
          onSearch={(q) => setSearchQuery(q)}
          onReturnTop={() => scrollToId('scene-beginning')}
        />
      </main>

      {/* Docked Wayfinding Rail during Scenes 02–07 */}
      <nav
        className={`wayfinding-dock ${showDock ? 'is-visible' : ''}`}
        aria-label="Airport journey progress navigation"
      >
        <div className="dock-progress-track" aria-hidden="true">
          <div className="dock-progress-fill" style={{ width: `${progressPct}%` }} />
        </div>

        <button
          type="button"
          className="dock-arrow"
          disabled={activeSceneIndex === 0}
          onClick={() => scrollToScene(Math.max(0, activeSceneIndex - 1))}
          aria-label="Previous airport stage"
        >
          ←
        </button>

        <div className="dock-stages">
          {JOURNEY_SCENES.map((scene, idx) => (
            <button
              key={scene.id}
              type="button"
              className={`dock-stage-btn ${activeSceneIndex === idx ? 'is-active' : ''} ${idx < activeSceneIndex ? 'is-visited' : ''}`}
              aria-current={activeSceneIndex === idx ? 'step' : undefined}
              onClick={() => scrollToScene(idx)}
              title={scene.shortLabel}
            >
              <span className="dock-dot" aria-hidden="true" />
              <span className="dock-stage-label">{scene.shortLabel}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          className="dock-arrow"
          onClick={() =>
            activeSceneIndex < JOURNEY_SCENES.length - 1
              ? scrollToScene(activeSceneIndex + 1)
              : scrollToId('back-to-musafir')
          }
          aria-label={activeSceneIndex < JOURNEY_SCENES.length - 1 ? 'Next airport stage' : 'Continue to Musafir'}
        >
          →
        </button>

        <button
          type="button"
          className="dock-skip"
          onClick={() => scrollToId('closing-search')}
        >
          Skip
        </button>
      </nav>

      {/* Interactive Sample Search Results & 5-Step Guided Booking Preview Modal */}
      <SearchResultsModal query={searchQuery} onClose={() => setSearchQuery(null)} />
    </div>
  )
}
