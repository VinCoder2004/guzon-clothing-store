import { useEffect } from 'react'

// Adds .in to every .reveal element once it scrolls into view (one-shot).
export default function useReveal() {
  useEffect(() => {
    const root = document.documentElement
    root.classList.add('js')
    const els = [...document.querySelectorAll('.reveal')]
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce || !('IntersectionObserver' in window)) { els.forEach(el => el.classList.add('in')); return }
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) }
    }), { rootMargin: '0px 0px -10% 0px', threshold: 0.08 })
    els.forEach(el => io.observe(el))
    return () => io.disconnect()
  }, [])
}
