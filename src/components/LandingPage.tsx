import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { AIRPORTS, formatINR } from '../domain/flights'
import type { SearchQuery } from '../domain/flights'
import { INITIAL_CHECKLIST } from '../data/journey'
import { AirportExperience } from './AirportExperience'
import { ChaptersAtmosphere, QuestionsAtmosphere, TrustAtmosphere } from './AirportAtmosphere'
import { CustomCursor } from './CustomCursor'
import { FlightSearchForm } from './FlightSearchForm'
import { HeroAircraftBackdrop } from './HeroAircraft'
import { useSampleBoard } from './ProductPreviews'
import { SearchResultsModal } from './SearchResultsModal'

gsap.registerPlugin(ScrollTrigger)

const CHAPTER_LABELS = ['Discover', 'Compare', 'Prepare', 'Navigate', 'Board']
const BOOK_STEPS = ['Flight', 'ID check', 'Bags', 'Total', 'Confirm']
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
        const litCount = progress * (totalWords + 8)
        wordNodes.forEach((word, index) => {
          word.classList.toggle('is-lit', index <= litCount)
        })
        gsap.utils.toArray<HTMLElement>('.q[data-reveal-line]', questions).forEach((line, index) => {
          const threshold = index === 0 ? 0.08 : 0.14 + index * 0.115
          line.classList.toggle('is-visible', progress >= threshold)
        })
      }
      paintWords(0.08)

      /* Entrance choreography on initial hero load */
      const heroEntrance = gsap.timeline({ defaults: { ease: 'power3.out' } })
      heroEntrance
        .from('.nav-pill', { y: -18, opacity: 0, duration: 0.7 })
        .from('.hero-copy h1 span', { y: 60, opacity: 0, duration: 0.9, stagger: 0.12 }, '-=0.35')
        .from('.hero-ascent-stage', { opacity: 0, duration: 0.8, ease: 'power3.out', clearProps: 'opacity' }, '-=0.65')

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

      let removeHeroPointer: (() => void) | null = null
      const ctx = gsap.context(() => {
        if (!prefersReduced) {
          const onPointerMove = (event: PointerEvent) => {
            const rect = hero.getBoundingClientRect()
            const x = gsap.utils.clamp(-1, 1, (event.clientX - rect.left) / rect.width * 2 - 1)
            const y = gsap.utils.clamp(-1, 1, (event.clientY - rect.top) / rect.height * 2 - 1)
            hero.style.setProperty('--pointer-x', x.toFixed(3))
            hero.style.setProperty('--pointer-y', y.toFixed(3))
          }
          hero.addEventListener('pointermove', onPointerMove)
          removeHeroPointer = () => hero.removeEventListener('pointermove', onPointerMove)
        }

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
            const copyExit = gsap.utils.clamp(0, 1, p / 0.42)
            gsap.set('.hero-copy', {
              y: -38 * copyExit,
              opacity: 1 - gsap.utils.clamp(0, 1, (copyExit - 0.28) / 0.72),
            })
            const planeY = 792 - gsap.utils.clamp(0, 1, p) * 702
            const contrail = hero.querySelector<SVGPathElement>('.hero-contrail')
            if (contrail) {
              contrail.setAttribute('d', `M720 900 L720 ${planeY.toFixed(1)}`)
            }
          },
        })

        /* Trust band staggered hairline reveal */
        const trustPoints = gsap.utils.toArray<HTMLElement>('.trust-list > div', root)
        trustPoints.forEach((point, index) => {
          gsap.set(point, { y: 0, opacity: index === 0 ? 1 : 0.14, scale: 1 })
        })
        ScrollTrigger.create({
          trigger: '.trust',
          start: 'top top',
          end: '+=220%',
          pin: true,
          scrub: 0.25,
          anticipatePin: 1,
          onUpdate: (self) => {
            trustPoints.forEach((point, index) => {
              const active = gsap.utils.clamp(0, trustPoints.length - 1, self.progress * (trustPoints.length - 1))
              const distance = index - active
              const reveal = gsap.utils.clamp(0.12, 1, 1 - Math.abs(distance) * 0.88)
              gsap.set(point, {
                y: 5 * distance,
                opacity: reveal,
                scale: 1,
              })
              point.classList.toggle('is-current', Math.round(active) === index)
              point.setAttribute('aria-hidden', Math.round(active) === index ? 'false' : 'true')
            })
            gsap.set('.trust-progress-fill', { scaleX: gsap.utils.clamp(0.1, 1, self.progress * 1.12) })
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
            setActiveChapter(Math.min(4, Math.floor(xRatio * 4.99)))

            gsap.set(track, { x: -xOffset })
            updateCards(xOffset, distance)

            /* Card 04 smoothly expands straight into the sunlit 3D airport (zero black frame!) */
            const expandP = gsap.utils.clamp(0, 1, (travelled - distance) / expandDist)
            const copy = prepareCard.querySelector('.chapter-copy')
            if (copy) {
              gsap.set(copy, {
                opacity: expandP < 0.72 ? 1 : gsap.utils.clamp(0, 1, (1 - expandP) / 0.28),
                y: -12 * expandP,
              })
            }
            const prevCard = prepareCard.previousElementSibling
            if (prevCard) {
              gsap.set(prevCard, {
                opacity: 1 - gsap.utils.clamp(0, 1, expandP / 0.52),
              })
            }
            gsap.set(prepareExpand, {
              scale: 1 + expandP * 0.18,
              opacity: expandP < 0.82 ? 1 : gsap.utils.clamp(0, 1, (1 - expandP) / 0.18),
            })
            gsap.set(prepareCard, {
              scale: 1 + expandP * 0.12,
              width: `${gsap.utils.clamp(88, 100, 88 + expandP * 12)}vw`,
              height: `${gsap.utils.clamp(68, 100, 68 + expandP * 32)}vh`,
              borderRadius: `${Math.round((1 - expandP) * 24)}px`,
            })
            if (expandP > 0.86) {
              gsap.set(prepareCard, {
                position: 'fixed',
                left: 0,
                top: 0,
                width: '100vw',
                height: '100vh',
                scale: 1,
                borderRadius: 0,
                zIndex: 20,
              })
              gsap.set(prepareExpand, { opacity: 0 })
            } else {
              gsap.set(prepareCard, { position: 'relative', left: 'auto', top: 'auto', scale: 1 + expandP * 0.12, zIndex: '' })
            }
            chapters.style.setProperty('--expand-p', expandP.toFixed(4))
          },
        })

        /* Gentle arrival lift for the 3D airport section */
        ScrollTrigger.create({
          trigger: airport,
          start: 'top 98%',
          onEnter: () => {
            gsap.set(prepareCard, { clearProps: 'position,left,top,width,height,scale,border-radius,z-index' })
          },
          onEnterBack: () => {
            gsap.set(prepareCard, { clearProps: 'position,left,top,width,height,scale,border-radius,z-index' })
          },
        })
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
        removeHeroPointer?.()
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
      <CustomCursor />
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
                <h1>
                  <span>Your journey.</span>
                  <span>Above the</span>
                  <span>ordinary.</span>
                </h1>
              </div>

              <div className="hero-ascent-stage" aria-hidden="true">
                <svg className="hero-ascent-art" viewBox="0 0 1440 900" preserveAspectRatio="none">
                  <path
                    className="hero-contrail"
                    d="M720 900 L720 792"
                    pathLength="1"
                    fill="none"
                    stroke="#FEFCFB"
                    strokeWidth="8"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
                <svg className="hero-ascending-plane" viewBox="0 0 120 120">
                  <path
                    d="M60 11 C53 11 51 20 51 35 L51 43 L19 58 C16 60 15 64 16 68 L52 60 L52 82 L38 91 C36 93 36 97 38 99 L53 94 L55 108 C56 113 59 116 60 116 C61 116 64 113 65 108 L67 94 L82 99 C84 97 84 93 82 91 L68 82 L68 60 L104 68 C105 64 104 60 101 58 L69 43 L69 35 C69 20 67 11 60 11 Z"
                    fill="#FEFCFB"
                  />
                </svg>
              </div>

            </div>
          </div>
        </section>

        {/* ================= TRUST BAND ================= */}
        <section className="trust" id="trust">
          <TrustAtmosphere />
          <div className="trust-copy">
            <span className="trust-kicker">Inside this experience</span>
            <h2>Everything you need, before you take off.</h2>
            <p>
              Domestic routes among six Indian cities, sample fares with every rule written out, a simulated booking, and terminal notes where curated.
            </p>
            <div className="trust-progress" aria-hidden="true">
              <span className="trust-progress-fill" />
            </div>
          </div>
          <dl className="trust-list">
            <div>
              <dt>Search across real route options</dt>
              <dd>
                Curated notes for {curated.map((airport) => `${airport.city} (${airport.code})`).join(', ')}. Search also covers{' '}
                {general.map((airport) => `${airport.city} (${airport.code})`).join(', ')}, with general guidance only.
              </dd>
            </div>
            <div>
              <dt>Compare the fare you actually pay</dt>
              <dd>
                Airlines in the results are sample data. Each baggage, seat and cancellation rule is marked included, paid, or missing from the feed. Payable totals are computed in integer paise.
              </dd>
            </div>
            <div>
              <dt>Reach your gate feeling prepared</dt>
              <dd>
                Booking is five guided steps ending in a simulated confirmation. No payment is taken and no ticket is issued. The checklist shares the same guidance as the 3D terminal.
              </dd>
            </div>
            <div>
              <dt>Navigate the airport with context</dt>
              <dd>
                Move through check-in, security and the gate with stage-specific guidance. Curated terminal notes help first-time flyers know what to look for next.
              </dd>
            </div>
          </dl>
        </section>

        {/* ================= WORD-BY-WORD SCROLL REVEAL ================= */}
        <section className="questions" id="questions" ref={questionsRef} aria-label="Questions before a first flight">
          <QuestionsAtmosphere />
          <div className="questions-sticky">
            <div className="questions-inner">
              {revealLines.map((line, index) =>
                index === 0 ? (
                  <h2 key={line.text} className="q q-lead" data-reveal-line={index}>
                    {line.nodes}
                  </h2>
                ) : (
                  <p key={line.text} className={`q${index === revealLines.length - 1 ? ' q-close' : ''}`} data-reveal-line={index}>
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
            <ChaptersAtmosphere />
            <div className="chapter-rail-progress" aria-hidden="true">
              <div className="chapter-rail-fill" />
            </div>

            <div className="chapter-track" ref={trackRef}>
              {/* Card 01 — Discover */}
              <article className="chapter-card chapter-discover">
                <div className="chapter-copy">
                  <span className="chapter-index">Discover</span>
                  <h2>Find your way to the right flight.</h2>
                  <p>Search flights based on your journey.</p>
                </div>
                <div className="mini-ui mini-search">
                  <div className="mini-traveler" aria-hidden="true">
                    <span className="traveler-head" />
                    <span className="traveler-body" />
                    <span className="traveler-bag" />
                  </div>
                  <div className="mini-search-row">
                    <div>
                      <span className="mini-label">From</span>
                      <strong>Delhi (DEL)</strong>
                    </div>
                    <div className="mini-route-arc" aria-hidden="true">
                      <span className="mini-route-dot" />
                      <span className="mini-route-track">
                        <span className="mini-route-line" />
                        <span className="mini-route-plane">▸</span>
                      </span>
                      <span className="mini-route-dest" />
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
                  <span className="chapter-index">Compare</span>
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
                  <span className="chapter-index">Prepare</span>
                  <h2>Know exactly what to do next.</h2>
                  <p>Prepare for the airport with a clear checklist.</p>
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

              {/* Card 04 — Navigate */}
              <article className="chapter-card chapter-navigate">
                <div className="chapter-copy">
                  <span className="chapter-index">Navigate</span>
                  <h2>Move through the terminal with confidence.</h2>
                  <p>Follow calm, visual guidance from entrance to gate.</p>
                </div>
                <div className="mini-ui terminal-map" aria-label="Terminal route preview">
                  <div className="terminal-map-head">
                    <span>Terminal 1</span>
                    <strong>Gate 24</strong>
                  </div>
                  <div className="terminal-route">
                    <span className="terminal-node">Entrance</span>
                    <span className="terminal-line" />
                    <span className="terminal-node">Security</span>
                    <span className="terminal-line" />
                    <span className="terminal-node terminal-node-active">Gate 24</span>
                  </div>
                  <div className="terminal-signs">
                    <span>Gates 20–28</span>
                    <span aria-hidden="true">→</span>
                    <span>North Lounge</span>
                  </div>
                </div>
              </article>

              {/* Card 05 — Board (expands into the interactive 3D airport) */}
              <article className="chapter-card chapter-board" ref={prepareCardRef}>
                <div className="chapter-copy">
                  <span className="chapter-index">Board</span>
                  <h2>Take off feeling ready.</h2>
                  <p>Keep every detail together, all the way to the gate.</p>
                </div>
                <div className="prepare-portal-visual" ref={prepareExpandRef}>
                  <div className="boarding-pass" aria-label="Musafir boarding pass preview">
                    <div className="boarding-pass-main">
                      <span className="boarding-airline">Musafir · 6E 204</span>
                      <div className="boarding-route">
                        <strong>DEL</strong>
                        <span aria-hidden="true">→</span>
                        <strong>BOM</strong>
                      </div>
                      <div className="boarding-meta">
                        <span><small>Gate</small>24</span>
                        <span><small>Seat</small>12A</span>
                        <span><small>Boards</small>18:20</span>
                      </div>
                    </div>
                    <div className="boarding-pass-stub" aria-hidden="true">
                      <span>DEL</span>
                      <div className="boarding-barcode" />
                      <span>12A</span>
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
