import { useEffect, useRef, useState } from 'react'

type CursorTone = 'light' | 'dark'

/** Parse rgb()/rgba() string and return perceived luminance [0..1], or null if transparent. */
function getBgLuminance(bg: string): number | null {
  const match = bg.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/)
  if (!match) return null
  const alpha = match[4] === undefined ? 1 : Number(match[4])
  if (alpha < 0.35) return null
  const r = Number(match[1]) / 255
  const g = Number(match[2]) / 255
  const b = Number(match[3]) / 255
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function detectCursorTone(el: Element | null): CursorTone {
  if (!el) return 'dark'

  // Fast semantic overrides for known dark surfaces (gradients, SVG backdrops, hero)
  if (
    el.closest(
      '.hero-sheet, .chapter-book, .ready, .foot-brand-card, .go, .nav-cta, .desk-cta, .mini-action, .mini-compare-bar.is-highlight, .tour-exit-btn, .studio-mode-dock button.is-active, .guide-nav-primary, .zone-pin-3d.is-active',
    )
  ) {
    // Unless sitting inside the crisp white checklist card inside `.ready`
    if (el.closest('.desk') && !el.closest('.desk-cta')) {
      return 'dark'
    }
    // Unless sitting inside the light glass nav pill over the dark hero
    if (el.closest('.nav-pill') && !el.closest('.nav-cta')) {
      return 'dark'
    }
    return 'light'
  }

  // Fallback: walk up DOM and sample computed background color luminance
  let node: Element | null = el
  while (node && node !== document.documentElement) {
    const lum = getBgLuminance(window.getComputedStyle(node).backgroundColor)
    if (lum !== null) {
      return lum < 0.45 ? 'light' : 'dark'
    }
    node = node.parentElement
  }

  return 'dark'
}

/**
 * Subtle, rounded-edge custom cursor tailored for Musafir.
 * Automatically disabled on touch devices and prefers-reduced-motion.
 */
export function CustomCursor() {
  const ringRef = useRef<HTMLDivElement>(null)
  const dotRef = useRef<HTMLDivElement>(null)
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine) and (hover: hover)').matches
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!finePointer || reduced) return

    setEnabled(true)
    document.documentElement.classList.add('has-custom-cursor')

    let targetX = -100
    let targetY = -100
    let ringX = -100
    let ringY = -100
    let rafId = 0
    let visible = false

    const setTone = (tone: CursorTone) => {
      if (ringRef.current) ringRef.current.dataset.tone = tone
      if (dotRef.current) dotRef.current.dataset.tone = tone
    }

    const setInteractive = (isInteractive: boolean) => {
      if (ringRef.current) ringRef.current.classList.toggle('is-hover', isInteractive)
      if (dotRef.current) dotRef.current.classList.toggle('is-hover', isInteractive)
    }

    const setVisible = (isVis: boolean) => {
      visible = isVis
      if (ringRef.current) ringRef.current.classList.toggle('is-visible', isVis)
      if (dotRef.current) dotRef.current.classList.toggle('is-visible', isVis)
    }

    const onMove = (event: MouseEvent) => {
      targetX = event.clientX
      targetY = event.clientY
      if (!visible) {
        ringX = targetX
        ringY = targetY
        setVisible(true)
      }

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) translate(-50%, -50%)`
      }

      const el = document.elementFromPoint(targetX, targetY)
      const isTextField = Boolean(el?.closest('input, select, textarea'))
      if (ringRef.current) ringRef.current.classList.toggle('is-hidden-field', isTextField)
      if (dotRef.current) dotRef.current.classList.toggle('is-hidden-field', isTextField)

      const isClickable = Boolean(el?.closest('a, button, label, [role="button"], [role="tab"]'))
      setInteractive(isClickable)
      setTone(detectCursorTone(el))
    }

    const onDown = () => {
      ringRef.current?.classList.add('is-pressed')
    }

    const onUp = () => {
      ringRef.current?.classList.remove('is-pressed')
    }

    const onLeave = () => {
      setVisible(false)
    }

    const loop = () => {
      ringX += (targetX - ringX) * 0.18
      ringY += (targetY - ringY) * 0.18
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`
      }
      rafId = window.requestAnimationFrame(loop)
    }

    window.addEventListener('mousemove', onMove, { passive: true })
    window.addEventListener('mousedown', onDown)
    window.addEventListener('mouseup', onUp)
    document.addEventListener('mouseleave', onLeave)
    rafId = window.requestAnimationFrame(loop)

    return () => {
      document.documentElement.classList.remove('has-custom-cursor')
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mousedown', onDown)
      window.removeEventListener('mouseup', onUp)
      document.removeEventListener('mouseleave', onLeave)
      window.cancelAnimationFrame(rafId)
    }
  }, [])

  if (!enabled) return null

  return (
    <>
      <div ref={ringRef} className="musafir-cursor-ring" data-tone="dark" aria-hidden="true" />
      <div ref={dotRef} className="musafir-cursor-dot" data-tone="dark" aria-hidden="true" />
    </>
  )
}
