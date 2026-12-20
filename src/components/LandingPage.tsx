import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { AIRPORTS, formatINR } from '../domain/flights'
import type { SearchQuery } from '../domain/flights'
import { INITIAL_CHECKLIST } from '../data/journey'
import { AirportExperience } from './AirportExperience'
import { FlightSearchForm } from './FlightSearchForm'
import { HeroAircraftBackdrop } from './HeroAircraft'
import { useSampleBoard } from './ProductPreviews'
import { SearchResultsModal } from './SearchResultsModal'

gsap.registerPlugin(ScrollTrigger)

const CHAPTER_LABELS = ['Discover', 'Compare', 'Book', 'Prepare']
const BOOK_STEPS = ['Flight', 'ID check', 'Bags', 'Total', 'Confirm']
const AIRPORT_PATH = ['Entrance', 'Check-in', 'Baggage', 'Security', 'Lounge', 'Gate']
const DESK_KEY = 'musafir-desk'

const QUESTION_LINES = [
  'Your first flight brings a lot of questions.',
  'Which flight should I choose?',
  'What does my ticket actually include?',
  'What happens at the check-in counter?',
  'Where do I go after security?',
  'What if I’ve never flown before?',
  'That’s exactly why we built Musafir.',
]

type NavSection = 'hero' | 'trust' | 'questions' | 'chapters' | 'airport' | 'ready'

function readChecked(): string[] {
  try {
    const raw = localStorage.getItem(DESK_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as { checked?: unknown }
    if (!Array.isArray(parsed.checked)) return []
    return parsed.checked.filter((id): id is string => typeof id === 'string')
  } catch {
    return []
  }
}

function writeChecked(checked: string[]) {
  localStorage.setItem(DESK_KEY, JSON.stringify({ checked }))
}

function renderRevealWords(text: string, startIndex: number) {
  const words = text.split(' ')
  return {
    nextIndex: startIndex + words.length,
    nodes: words.map((word, idx) => (
      <span
        key={`${startIndex + idx}-${word}`}
        className="q-word"
        data-word-index={startIndex + idx}
      >
        {word}
        {idx < words.length - 1 ? ' ' : ''}
      </span>
    )),
  }
}

export function LandingPage() {
  const rootRef = useRef<HTMLDivElement>(null)
  const footerRef = useRef<HTMLElement>(null)
  const heroRef = useRef<HTMLElement>(null)
  const questionsRef = useRef<HTMLElement>(null)
  const chaptersRef = useRef<HTMLElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const prepareCardRef = useRef<HTMLElement>(null)
  const prepareExpandRef = useRef<HTMLDivElement>(null)
  const airportRef = useRef<HTMLElement>(null)
  const readyRef = useRef<HTMLElement>(null)
  const lenisRef = useRef<Lenis | null>(null)
  const savedScrollYRef = useRef<number>(0)
  const board = useSampleBoard()

  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState<SearchQuery | null>(null)
  const [checked, setChecked] = useState<string[]>([])
  const [deskReady, setDeskReady] = useState(false)
  const [deskNote, setDeskNote] = useState('')
  const [airportNear, setAirportNear] = useState(false)
  const [activeNav, setActiveNav] = useState<NavSection>('hero')
  const [activeChapter, setActiveChapter] = useState(0)
  const [pastHero, setPastHero] = useState(false)
  const [heroStageLabel, setHeroStageLabel] = useState('Ready for departure')
  const [tourOpen, setTourOpen] = useState(false)
  const [footerHeight, setFooterHeight] = useState(460)

  useEffect(() => {
    const saved = readChecked()
    setChecked(saved)
    setDeskReady(localStorage.getItem(DESK_KEY) !== null)
  }, [])

  /* Measure fixed curtain footer height precisely */
  useEffect(() => {
    const measure = () => {
      if (footerRef.current) {
        setFooterHeight(Math.round(footerRef.current.getBoundingClientRect().height))
      }
    }
    measure()
    window.addEventListener('resize', measure)
    document.fonts?.ready.then(measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  /* Lazy-mount the WebGL 3D airport canvas near the viewport */
  useEffect(() => {
    const node = airportRef.current
    if (!node) return
    const observer = new IntersectionObserver(
      ([entry]) => setAirportNear(entry.isIntersecting),
      { rootMargin: '55% 0px 45% 0px', threshold: 0 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  /* Track active section for floating pill nav */
  useEffect(() => {
    const map: { id: string; key: NavSection }[] = [
      { id: 'top', key: 'hero' },
      { id: 'trust', key: 'trust' },
      { id: 'questions', key: 'questions' },
      { id: 'chapters', key: 'chapters' },
      { id: 'airport', key: 'airport' },
      { id: 'ready', key: 'ready' },
    ]
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const found = map.find((m) => m.id === entry.target.id)
            if (found) setActiveNav(found.key)
          }
        })
      },
      { rootMargin: '-40% 0px -45% 0px', threshold: 0.02 },
    )
    map.forEach((m) => {
      const el = document.getElementById(m.id)
      if (el) observer.observe(el)
    })
    return () => observer.disconnect()
  }, [])

  /* Handle scroll isolation when entering / exiting full-screen guided airport tour */
  const handleTourModeChange = useCallback((isOpen: boolean) => {
    if (isOpen) {
      savedScrollYRef.current = window.scrollY
      setTourOpen(true)
      lenisRef.current?.stop()
      document.documentElement.classList.add('tour-locked')
    } else {
      setTourOpen(false)
      document.documentElement.classList.remove('tour-locked')
      const targetY = savedScrollYRef.current
      window.requestAnimationFrame(() => {
        lenisRef.current?.start()
        if (lenisRef.current) {
          lenisRef.current.scrollTo(targetY, { immediate: true })
        } else {
          window.scrollTo({ top: targetY, behavior: 'auto' })
        }
        ScrollTrigger.refresh()
      })
    }
  }, [])

  /* Pause Lenis while search dialog is open */
  useEffect(() => {
    if (tourOpen) return
    if (searchOpen || searchQuery) {
      lenisRef.current?.stop()
    } else {
      lenisRef.current?.start()
    }
  }, [searchOpen, searchQuery, tourOpen])

  useEffect(() => {
    if (!searchOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSearchOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [searchOpen])

  /* Ensure body scroll lock is always cleaned up on unmount */
  useEffect(() => {
    return () => {
      document.documentElement.classList.remove('tour-locked')
    }
  }, [])

  /* Lenis smooth scroll + rich GSAP ScrollTrigger choreography */
  useLayoutEffect(() => {
    const root = rootRef.current
    const hero = heroRef.current
    const questions = questionsRef.current
    const chapters = chaptersRef.current
    const track = trackRef.current
    const prepareCard = prepareCardRef.current
    const prepareExpand = prepareExpandRef.current
    const airport = airportRef.current
    const ready = readyRef.current
    if (!root || !hero || !questions || !chapters || !track || !prepareCard || !prepareExpand || !airport || !ready) {
      return
    }

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let lenis: Lenis | null = null
    let tickerFn: ((time: number) => void) | null = null

    if (!prefersReduced) {
      lenis = new Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        touchMultiplier: 1.2,
      })
      lenisRef.current = lenis
      lenis.on('scroll', ScrollTrigger.update)
      tickerFn = (time: number) => {
        lenis?.raf(time * 1000)
      }
      gsap.ticker.add(tickerFn)
      gsap.ticker.lagSmoothing(0)
    }

    const mm = gsap.matchMedia()
    mm.add('(min-width: 960px) and (prefers-reduced-motion: no-preference)', () => {
      root.classList.add('is-scrub')
      const wordNodes = gsap.utils.toArray<HTMLElement>('.q-word', questions)
      const cardNodes = gsap.utils.toArray<HTMLElement>('.chapter-card', track)
      const totalWords = Math.max(wordNodes.length, 1)

      const paintWords = (progress: number) => {
        const litCount = progress * (totalWords + 4)
        wordNodes.forEach((word, index) => {
          word.classList.toggle('is-lit', index <= litCount)
        })
      }
      paintWords(0.08)

      /* Entrance choreography on initial hero load */
      gsap.from('.hero-copy > *', {
        y: 28,
        opacity: 0,
        duration: 0.9,
        stagger: 0.1,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      })
      gsap.from('.hero-bottom-bar', {
        y: 20,
        opacity: 0,
        duration: 0.85,
        delay: 0.25,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      })

      /* Live 3D card depth, tilt, inner parallax & step fill */
      const updateCards = (xOffset: number, distance: number) => {
        const vw = window.innerWidth
        const centerTarget = vw * 0.5
        const ratio = distance > 0 ? gsap.utils.clamp(0, 1, xOffset / distance) : 0
        chapters.style.setProperty('--track-p', ratio.toFixed(4))

        cardNodes.forEach((card, idx) => {
          const cardCenter = card.offsetLeft + card.offsetWidth * 0.5 - xOffset
          const signed = gsap.utils.clamp(-1.2, 1.2, (cardCenter - centerTarget) / (vw * 0.65))
          const focus = gsap.utils.clamp(0, 1, 1 - Math.abs(signed) * 0.85)
          const reveal = gsap.utils.clamp(0, 1, 1 - Math.max(0, signed - 0.05) * 1.15)

          card.style.setProperty('--card-d', signed.toFixed(4))
          card.style.setProperty('--card-focus', focus.toFixed(4))
          card.style.setProperty('--card-reveal', reveal.toFixed(4))

          /* Card 03 (Book): progressively light steps 1 → 5 as the card crosses center */
          if (idx === 2) {
            const fillPct = gsap.utils.clamp(12, 100, reveal * 115)
            card.style.setProperty('--book-fill', `${fillPct.toFixed(1)}%`)
            const steps = card.querySelectorAll<HTMLElement>('.mini-steps li')
            const activeCount = Math.max(1, Math.min(5, Math.ceil(reveal * 5.2)))
            steps.forEach((step, sIdx) => {
              step.classList.toggle('is-done', sIdx < activeCount - 1)
              step.classList.toggle('is-current', sIdx === activeCount - 1)
            })
          }
        })
      }

      const ctx = gsap.context(() => {
        /* Hero pill nav state switch */
        ScrollTrigger.create({
          start: 0,
          end: 260,
          scrub: true,
          onUpdate: (self) => {
            root.style.setProperty('--nav-p', self.progress.toFixed(3))
            const scrolled = self.progress > 0.55
            setPastHero(scrolled)
            root.dataset.nav = scrolled ? 'compact' : 'full'
          },
        })

        /* Full-bleed Hero pinned aircraft takeoff + horizon parallax + sheet contraction */
        ScrollTrigger.create({
          trigger: hero,
          start: 'top top',
          end: '+=185%',
          pin: true,
          scrub: 0.35,
          anticipatePin: 1,
          onUpdate: (self) => {
            const p = self.progress
            hero.style.setProperty('--hero-p', p.toFixed(4))
            const contract = gsap.utils.clamp(0, 1, (p - 0.72) / 0.28)
            hero.style.setProperty('--contract', contract.toFixed(4))
            const nextLabel =
              p < 0.28
                ? 'Ready for departure'
                : p < 0.68
                  ? 'Takeoff & climb'
                  : 'Cruising toward the terminal'
            setHeroStageLabel((prev) => (prev === nextLabel ? prev : nextLabel))
          },
        })

        /* Trust band staggered hairline reveal */
        gsap.from('.trust-list > div', {
          y: 26,
          opacity: 0,
          duration: 0.75,
          stagger: 0.12,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.trust',
            start: 'top 76%',
            once: true,
          },
        })

        /* Statement word-by-word reveal (#d6cfc3 → #0D1112, closing line in #0D3B36) */
        ScrollTrigger.create({
          trigger: questions,
          start: 'top top',
          end: '+=200%',
          pin: true,
          scrub: 0.25,
          anticipatePin: 1,
          onUpdate: (self) => paintWords(self.progress),
        })

        /* Pinned horizontal cards with 3D perspective + Card 04 seamless portal expansion */
        const horizontal = () => Math.max(0, track.scrollWidth - window.innerWidth)
        updateCards(0, horizontal())

        ScrollTrigger.create({
          trigger: chapters,
          start: 'top top',
          end: () => `+=${horizontal() + window.innerHeight * 0.95}`,
          pin: true,
          scrub: 0.35,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const distance = horizontal()
            const expandDist = window.innerHeight * 0.95
            const travelled = self.progress * (distance + expandDist)
            const xOffset = Math.min(travelled, distance)
            const xRatio = distance > 0 ? xOffset / distance : 0
            setActiveChapter(Math.min(3, Math.floor(xRatio * 3.99)))

            gsap.set(track, { x: -xOffset })
            updateCards(xOffset, distance)

            /* Card 04 smoothly expands straight into the sunlit 3D airport (zero black frame!) */
            const expandP = gsap.utils.clamp(0, 1, (travelled - distance) / expandDist)
            const copy = prepareCard.querySelector('.chapter-copy')
            if (copy) {
              gsap.set(copy, {
                opacity: 1 - gsap.utils.clamp(0, 1, expandP / 0.38),
                y: -26 * expandP,
              })
            }
            const prevCard = prepareCard.previousElementSibling
            if (prevCard) {
              gsap.set(prevCard, {
                opacity: 1 - gsap.utils.clamp(0, 1, expandP / 0.34),
              })
            }
            gsap.set(prepareExpand, {
              scale: 1 + expandP * 0.54,
              opacity: 1 - gsap.utils.clamp(0, 1, (expandP - 0.65) / 0.35),
            })
            gsap.set(prepareCard, {
              scale: 1 + expandP * 0.24,
              borderRadius: `${Math.round((1 - expandP) * 30)}px`,
            })
            chapters.style.setProperty('--expand-p', expandP.toFixed(4))
          },
        })

        /* Gentle arrival lift for the 3D airport section */
        gsap.fromTo(
          airport,
          { opacity: 0.94, scale: 0.985 },
          {
            opacity: 1,
            scale: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: airport,
              start: 'top 98%',
              end: 'top 20%',
              scrub: true,
            },
          },
        )

        /* Final dark band checklist card rise */
        gsap.from('.desk', {
          y: 36,
          opacity: 0,
          duration: 0.85,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: ready,
            start: 'top 72%',
            once: true,
          },
        })

        /* Dynamic bottom corner rounding on #ready uncovering the two-card curtain footer */
        ScrollTrigger.create({
          trigger: ready,
          start: 'bottom bottom',
          end: 'bottom 45%',
          scrub: true,
          onUpdate: (self) => {
            const radius = Math.round(self.progress * 42)
            ready.style.setProperty('--curtain-r', `${radius}px`)
          },
        })
      }, root)

      const refresh = () => ScrollTrigger.refresh()
      document.fonts?.ready.then(refresh)
      return () => {
        ctx.revert()
        root.classList.remove('is-scrub')
        root.style.removeProperty('--nav-p')
        delete root.dataset.nav
        hero.style.removeProperty('--hero-p')
        hero.style.removeProperty('--contract')
        chapters.style.removeProperty('--expand-p')
        chapters.style.removeProperty('--track-p')
        ready.style.removeProperty('--curtain-r')
      }
    })

    return () => {
      mm.revert()
      if (tickerFn) gsap.ticker.remove(tickerFn)
      lenis?.destroy()
      lenisRef.current = null
    }
  }, [])

  function openSearch() {
    setMenuOpen(false)
    setSearchOpen(true)
  }

  function scrollToId(id: string) {
    setMenuOpen(false)
    const target = document.getElementById(id)
    if (!target) return
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { duration: 1.0 })
    } else {
      target.scrollIntoView({ behavior: 'smooth' })
    }
  }

  function openDesk(intent: 'create' | 'return') {
    const hasDesk = localStorage.getItem(DESK_KEY) !== null
    if (intent === 'return' && !hasDesk) {
      setDeskNote('Nothing is saved in this browser yet. Tick the list and it stays on this device. This build has no password login.')
    } else if (intent === 'create' && hasDesk) {
      setDeskNote('Your preparation list is already saved on this device.')
    } else if (intent === 'create') {
      writeChecked(checked)
      setDeskReady(true)
      setDeskNote('Saved in this browser. There is no separate password account in this build.')
    } else {
      setDeskNote('This list reflects the preparation progress saved in this browser.')
    }
    scrollToId('ready')
  }

  function toggleCheck(id: string) {
    setChecked((current) => {
      const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
      writeChecked(next)
      setDeskReady(true)
      return next
    })
  }

  const curated = AIRPORTS.filter((airport) => airport.hasCuratedGuide)
  const general = AIRPORTS.filter((airport) => !airport.hasCuratedGuide)
  const progress = Math.round((checked.length / INITIAL_CHECKLIST.length) * 100)
  const inChapters = activeNav === 'chapters'

  let wordCursor = 0
  const revealLines = QUESTION_LINES.map((line) => {
    const result = renderRevealWords(line, wordCursor)
    wordCursor = result.nextIndex
    return { text: line, nodes: result.nodes }
  })

  return (
    <div className={`landing${tourOpen ? ' is-tour-active' : ''}`} ref={rootRef} data-past-hero={pastHero ? 'true' : 'false'}>
      <a className="skip-link" href="#ready">
        Skip to preparation
      </a>

      {/* Floating centered glass pill navigation — hidden in full-screen tour mode */}
      <header className="site-nav" hidden={tourOpen}>
        <div className={`nav-pill${menuOpen ? ' is-menu-open' : ''}${pastHero ? ' is-scrolled' : ''}`}>
          <a
            className="wordmark"
            href="#top"
            onClick={(event) => {
              event.preventDefault()
              scrollToId('top')
            }}
          >
            <span className="wordmark-dot" aria-hidden="true" />
            <span>Musafir</span>
          </a>

          <div className="nav-middle">
            {inChapters ? (
              <div className="nav-chapter-dots" aria-label="Chapter progress">
                {CHAPTER_LABELS.map((label, idx) => (
                  <span
                    key={label}
                    className={`nav-dot${activeChapter === idx ? ' is-active' : ''}${idx < activeChapter ? ' is-done' : ''}`}
                    title={label}
                  />
                ))}
              </div>
            ) : (
              <nav className={`nav-quiet${menuOpen ? ' is-open' : ''}`} aria-label="Primary">
                <button
                  type="button"
                  className={activeNav === 'trust' || activeNav === 'questions' ? 'is-active' : ''}
                  onClick={() => scrollToId('chapters')}
                >
                  How it works
                </button>
                <button
                  type="button"
                  className={activeNav === 'airport' ? 'is-active' : ''}
                  onClick={() => scrollToId('airport')}
                >
                  Explore airport
                </button>
                <button
                  type="button"
                  className={activeNav === 'ready' ? 'is-active' : ''}
                  onClick={() => scrollToId('ready')}
                >
                  Checklist
                </button>
              </nav>
            )}
          </div>

          <div className="nav-stay">
            <button
              type="button"
              className="nav-menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? 'Close' : 'Menu'}
            </button>
            <button
              type="button"
              className={`nav-cta${pastHero ? ' is-amber' : ''}`}
              onClick={openSearch}
            >
              Find flights
            </button>
          </div>
        </div>
      </header>

      {/* Main elevated sheet sliding cleanly over the two-card curtain footer */}
      <div
        className="landing-shell"
        style={{ ['--footer-h' as string]: `${footerHeight}px` }}
      >
        {/* ================= FULL-BLEED PANORAMIC HERO ================= */}
        <section className="hero-stage" id="top" ref={heroRef} aria-label="Musafir introduction">
          <div className="hero-sheet">
            <HeroAircraftBackdrop />

            <div className="hero-content">
              <div className="hero-copy">
                <h1>Your first flight shouldn’t feel unfamiliar.</h1>
                <p>
                  Compare domestic fares honestly, understand every airport stage, and step into departure calm and ready.
                </p>
                <div className="hero-actions">
                  <button type="button" className="go go-amber" onClick={openSearch}>
                    Find your first flight
                  </button>
                  <button type="button" className="go-quiet go-quiet-light" onClick={() => scrollToId('airport')}>
                    Explore the airport →
                  </button>
                </div>
              </div>

              {/* Grounded architectural bottom bar spanning full width (zero wasted space) */}
              <div className="hero-bottom-bar">
                <div className="hero-flight-status">
                  <span className="hero-status-dot" aria-hidden="true" />
                  <strong>{heroStageLabel}</strong>
                </div>

                <div className="hero-route-glance">
                  <span>DEL → BOM</span>
                  <span className="hero-glance-sep" aria-hidden="true" />
                  <span>True payable from {formatINR(board.flex.truePerPaxPaise)}</span>
                  <span className="hero-glance-sep" aria-hidden="true" />
                  <span>6 domestic hubs</span>
                </div>

                <span className="hero-scroll-hint">Scroll to take off ↓</span>
              </div>
            </div>
          </div>
        </section>

        {/* ================= TRUST BAND ================= */}
        <section className="trust" id="trust">
          <div className="trust-copy">
            <h2>What this version can actually do.</h2>
            <p>
              Domestic routes among six Indian cities, sample fares with every rule written out, a simulated booking, and terminal notes where curated.
            </p>
          </div>
          <dl className="trust-list">
            <div>
              <dt>Airports</dt>
              <dd>
                Curated notes for {curated.map((airport) => `${airport.city} (${airport.code})`).join(', ')}. Search also covers{' '}
                {general.map((airport) => `${airport.city} (${airport.code})`).join(', ')}, with general guidance only.
              </dd>
            </div>
            <div>
              <dt>Fares</dt>
              <dd>
                Airlines in the results are sample data. Each baggage, seat and cancellation rule is marked included, paid, or missing from the feed. Payable totals are computed in integer paise.
              </dd>
            </div>
            <div>
              <dt>After you choose</dt>
              <dd>
                Booking is five guided steps ending in a simulated confirmation. No payment is taken and no ticket is issued. The checklist shares the same guidance as the 3D terminal.
              </dd>
            </div>
          </dl>
        </section>

        {/* ================= WORD-BY-WORD SCROLL REVEAL ================= */}
        <section className="questions" id="questions" ref={questionsRef} aria-label="Questions before a first flight">
          <div className="questions-sticky">
            <div className="questions-inner">
              {revealLines.map((line, index) =>
                index === 0 ? (
                  <h2 key={line.text} className="q q-lead">
                    {line.nodes}
                  </h2>
                ) : (
                  <p key={line.text} className={`q${index === revealLines.length - 1 ? ' q-close' : ''}`}>
                    {line.nodes}
                  </p>
                ),
              )}
            </div>
          </div>
        </section>

        {/* ================= 3D ANIMATED HORIZONTAL CARDS ================= */}
        <section className="chapters" id="chapters" ref={chaptersRef}>
          <div className="chapters-pin">
            <div className="chapter-rail-progress" aria-hidden="true">
              <div className="chapter-rail-fill" />
            </div>

            <div className="chapter-track" ref={trackRef}>
              {/* Card 01 — Discover */}
              <article className="chapter-card chapter-discover">
                <div className="chapter-copy">
                  <span className="chapter-index tabular">01 · Discover</span>
                  <h2>Find your way to the right flight.</h2>
                  <p>Search flights based on your journey.</p>
                </div>
                <div className="mini-ui mini-search">
                  <div className="mini-search-row">
                    <div>
                      <span className="mini-label">From</span>
                      <strong>Delhi (DEL)</strong>
                    </div>
                    <div className="mini-route-arc" aria-hidden="true">
                      <span className="mini-route-dot" />
                      <span className="mini-route-line" />
                      <span className="mini-route-plane">▸</span>
                    </div>
                    <div>
                      <span className="mini-label">To</span>
                      <strong>Mumbai (BOM)</strong>
                    </div>
                  </div>
                  <div className="mini-search-meta">
                    <span>28 Dec 2026</span>
                    <span>One way</span>
                    <span>1 adult</span>
                  </div>
                  <button type="button" className="mini-action" onClick={openSearch}>
                    Search sample fares
                  </button>
                </div>
              </article>

              {/* Card 02 — Compare */}
              <article className="chapter-card chapter-compare">
                <div className="chapter-copy">
                  <span className="chapter-index tabular">02 · Compare</span>
                  <h2>Know what you’re paying for.</h2>
                  <p>Compare fares, baggage and conditions.</p>
                </div>
                <div className="mini-ui mini-compare">
                  {[
                    { name: 'Light Saver', price: board.saver.truePerPaxPaise, bag: 'Checked bag paid extra', accent: false },
                    { name: 'Classic Flex', price: board.flex.truePerPaxPaise, bag: '15 kg checked bag included', accent: true },
                  ].map((row) => (
                    <div key={row.name} className={`mini-compare-bar${row.accent ? ' is-highlight' : ''}`}>
                      <div>
                        <strong>{row.name}</strong>
                        <span>{row.bag}</span>
                      </div>
                      <span className="mini-price tabular">{formatINR(row.price)}</span>
                    </div>
                  ))}
                </div>
              </article>

              {/* Card 03 — Book (deep emerald card with live-filling 5-step progress) */}
              <article className="chapter-card chapter-book">
                <div className="chapter-copy">
                  <span className="chapter-index tabular">03 · Book</span>
                  <h2>Book without the confusion.</h2>
                  <p>Follow a guided booking process.</p>
                </div>
                <div className="mini-ui mini-stepper">
                  <div className="mini-stepper-line" aria-hidden="true">
                    <div className="mini-stepper-fill" />
                  </div>
                  <ol className="mini-steps">
                    {BOOK_STEPS.map((label, idx) => (
                      <li key={label} className={idx < 2 ? 'is-done' : idx === 2 ? 'is-current' : ''}>
                        <span className="tabular">{idx + 1}</span>
                        <strong>{label}</strong>
                      </li>
                    ))}
                  </ol>
                </div>
              </article>

              {/* Card 04 — Prepare (expands seamlessly into the sunlit 3D airport) */}
              <article className="chapter-card chapter-prepare" ref={prepareCardRef}>
                <div className="chapter-copy">
                  <span className="chapter-index tabular">04 · Prepare</span>
                  <h2>Know what happens next.</h2>
                  <p>Get ready for every airport stage.</p>
                </div>
                <div className="prepare-portal-visual" ref={prepareExpandRef}>
                  <div className="portal-arch">
                    <span className="portal-arch-label">Entering the interactive 3D terminal</span>
                    <div className="portal-stage-line">
                      {AIRPORT_PATH.map((stage, idx) => (
                        <span
                          key={stage}
                          className="portal-stage-chip"
                          style={{ ['--chip-i' as string]: idx }}
                        >
                          <em className="tabular">0{idx + 1}</em>
                          {stage}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* ================= INTERACTIVE 3D AIRPORT ================= */}
        <section className="airport-slot" id="airport" ref={airportRef} aria-label="Interactive 3D airport">
          <AirportExperience
            embedded
            active={airportNear || tourOpen}
            onSearchRequest={openSearch}
            onTourModeChange={handleTourModeChange}
          />
        </section>

        {/* ================= FINAL CTA & CHECKLIST (Obsidian Dark Band) ================= */}
        <section className="ready" id="ready" ref={readyRef}>
          <div className="ready-inner">
            <div className="ready-copy">
              <h2>Your first flight. Let’s make you ready.</h2>
              <p>
                Create your Musafir account, organise your trips and prepare for every step of your journey.
              </p>
              <div className="hero-actions">
                <button type="button" className="go go-amber" onClick={() => openDesk('create')}>
                  Create your account
                </button>
                <button type="button" className="go-quiet go-quiet-light" onClick={() => openDesk('return')}>
                  Already have an account? Log in
                </button>
              </div>
              <p className="desk-note">
                {deskNote ||
                  (deskReady
                    ? 'Preparation progress saved in this browser is shown beside you.'
                    : 'This build keeps the preparation list on this device. It does not create a password account.')}
              </p>
            </div>

            <div className="desk">
              <div className="desk-head">
                <div>
                  <h3>Preparation checklist</h3>
                  <p>Shared with the 3D terminal stages</p>
                </div>
                <span className="desk-pct tabular">{progress}%</span>
              </div>
              <div className="desk-progress" aria-hidden="true">
                <div className="desk-progress-fill" style={{ width: `${progress}%` }} />
              </div>
              <ul className="desk-list">
                {INITIAL_CHECKLIST.map((item) => {
                  const on = checked.includes(item.id)
                  return (
                    <li key={item.id} className={on ? 'is-done' : ''}>
                      <label>
                        <input type="checkbox" checked={on} onChange={() => toggleCheck(item.id)} />
                        <span>
                          {item.label}
                          <small>{item.scope}</small>
                        </span>
                      </label>
                    </li>
                  )
                })}
              </ul>
              <button type="button" className="desk-cta" onClick={openSearch}>
                Find a sample flight for this trip
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Curtain-reveal two-card footer (Emerald Brand Card + Alabaster Links Card) */}
      <footer className="landing-foot" ref={footerRef} hidden={tourOpen}>
        <div className="foot-cards">
          <div className="foot-brand-card">
            <div className="foot-brand-mark">
              <span className="wordmark-dot is-amber" aria-hidden="true" />
              <span>Musafir</span>
            </div>
            <div>
              <h3>First flights, without the guesswork.</h3>
              <p>Domestic India routes, honest fare rules in integer paise, and a simulated booking paired with terminal guidance.</p>
            </div>
          </div>

          <div className="foot-links-card">
            <div className="foot-cols">
              <div>
                <h4>Journey</h4>
                <ul>
                  <li>
                    <button type="button" onClick={() => scrollToId('chapters')}>
                      How it works
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => scrollToId('airport')}>
                      3D Airport guide
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => scrollToId('ready')}>
                      Checklist
                    </button>
                  </li>
                </ul>
              </div>
              <div>
                <h4>Curated hubs</h4>
                <ul>
                  <li>Delhi (DEL)</li>
                  <li>Mumbai (BOM)</li>
                  <li>Bengaluru (BLR)</li>
                </ul>
              </div>
              <div>
                <h4>Status</h4>
                <ul>
                  <li>Simulated booking</li>
                  <li>Sample domestic data</li>
                  <li>INR fare engine</li>
                </ul>
              </div>
            </div>

            <div className="foot-bottom-row">
              <p className="foot-copy">Musafir MVP preview · No live tickets issued.</p>
              <button type="button" className="foot-pill-cta" onClick={openSearch}>
                Search sample flights
              </button>
            </div>
          </div>
        </div>

        <div className="foot-watermark-wrap" aria-hidden="true">
          <span className="foot-watermark">Musafir</span>
          <button
            type="button"
            className="foot-sticker"
            onClick={() => scrollToId('top')}
          >
            Back to top ↑
          </button>
        </div>
      </footer>

      {searchOpen && (
        <div className="search-layer" role="presentation">
          <button type="button" className="search-layer-dismiss" aria-label="Close flight search" onClick={() => setSearchOpen(false)} />
          <div className="search-layer-card" role="dialog" aria-modal="true" aria-label="Find a domestic flight">
            <div className="search-layer-head">
              <h2>Find a domestic flight</h2>
              <button type="button" onClick={() => setSearchOpen(false)}>
                Close
              </button>
            </div>
            <FlightSearchForm
              idPrefix="nav-search"
              onSearch={(query) => {
                setSearchOpen(false)
                setSearchQuery(query)
              }}
            />
          </div>
        </div>
      )}
      <SearchResultsModal query={searchQuery} onClose={() => setSearchQuery(null)} />
    </div>
  )
}
