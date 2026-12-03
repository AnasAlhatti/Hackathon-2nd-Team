import { useEffect } from 'react'

const SELECTOR = '[data-reveal], .stagger'

/**
 * Mounted once. Marks `[data-reveal]` and `.stagger` elements with `data-shown`
 * when they scroll into view, which starts their CSS animation (index.css).
 * Elements already on screen are marked straight away. New elements, such as a
 * page you navigate to or a list that finishes loading, are picked up as they
 * are added. An attribute is used, not a class, so React never removes it.
 */
export function ScrollReveal() {
  useEffect(() => {
    const show = (el: Element) => el.setAttribute('data-shown', '')
    if (!('IntersectionObserver' in window)) {
      document.querySelectorAll(SELECTOR).forEach(show)
      return
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          show(entry.target)
          io.unobserve(entry.target)
        }
      },
      // Start a little before the element's top reaches the bottom of the screen.
      { rootMargin: '0px 0px -8% 0px', threshold: 0 },
    )
    const watch = (el: Element) => {
      if (!el.hasAttribute('data-shown')) io.observe(el)
    }
    const scan = (root: Element | Document) => {
      if (root instanceof Element && root.matches(SELECTOR)) watch(root)
      root.querySelectorAll(SELECTOR).forEach(watch)
    }

    scan(document)
    const mo = new MutationObserver((mutations) => {
      for (const m of mutations) m.addedNodes.forEach((node) => node instanceof Element && scan(node))
    })
    mo.observe(document.body, { childList: true, subtree: true })
    return () => {
      io.disconnect()
      mo.disconnect()
    }
  }, [])
  return null
}
