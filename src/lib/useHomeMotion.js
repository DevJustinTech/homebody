import { useEffect } from 'react'

/**
 * Motion for the Home page only.
 *
 * GSAP runs the intro, the scroll reveals and the pointer details, and Lenis
 * is the single smooth-scroll engine, wired into the GSAP ticker so
 * ScrollTrigger stays in sync. Both are imported on demand so the rest of the
 * app never pays for them, and everything is reverted on the next route.
 *
 * With `prefers-reduced-motion: reduce`, nothing is loaded and nothing moves:
 * the page is already complete without it.
 */
export function useHomeMotion(ref) {
  useEffect(() => {
    const root = ref.current
    if (!root) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let gsap
    let lenis
    let ticker
    let ctx
    let disposed = false
    const detach = []

    const listen = (target, type, handler, options) => {
      target.addEventListener(type, handler, options)
      detach.push(() => target.removeEventListener(type, handler, options))
    }

    import('gsap').then(async ({ gsap: loaded }) => {
      if (disposed) return
      const [{ ScrollTrigger }, { default: Lenis }] = await Promise.all([
        import('gsap/ScrollTrigger'),
        import('lenis'),
      ])
      if (disposed) return

      gsap = loaded
      gsap.registerPlugin(ScrollTrigger)
      gsap.defaults({ ease: 'power3.out' })

      lenis = new Lenis({ lerp: 0.08, smoothWheel: true, wheelMultiplier: 0.9 })
      lenis.on('scroll', ScrollTrigger.update)
      ticker = time => lenis.raf(time * 1000)
      gsap.ticker.add(ticker)
      gsap.ticker.lagSmoothing(0)

      ctx = gsap.context(() => {
        const hero = root.querySelector('[data-motion-hero]')
        if (hero) {
          gsap
            .timeline({ defaults: { ease: 'power4.out' } })
            .from('[data-motion-figure]', { clipPath: 'inset(0 0 100% 0)', duration: 1 })
            .from('[data-motion-figure] .exfig', { scale: 1.06, autoAlpha: 0.4, duration: 1.3 }, 0)
            .from('[data-motion-hero] .motion-line', { yPercent: 115, duration: 1, stagger: 0.11 }, 0.12)
            .from('[data-motion-lede]', { y: 20, autoAlpha: 0, duration: 0.9 }, 0.42)
            .from('[data-motion-actions] > *', { y: 14, autoAlpha: 0, duration: 0.8, stagger: 0.06 }, 0.58)
            .from('[data-motion-facts] li', { y: 10, autoAlpha: 0, duration: 0.7, stagger: 0.05 }, 0.72)
            .from('[data-motion-caption]', { autoAlpha: 0, duration: 0.8 }, 0.7)
        }

        gsap.utils.toArray('[data-motion-section]').forEach(section => {
          const headings = section.querySelectorAll('[data-motion-heading]')
          if (headings.length) {
            gsap.from(headings, {
              y: 26,
              autoAlpha: 0,
              duration: 0.9,
              stagger: 0.08,
              scrollTrigger: { trigger: section, start: 'top 82%', once: true },
            })
          }
          const group = section.querySelector('[data-motion-group]')
          if (group) {
            gsap.from(group.children, {
              y: 30,
              autoAlpha: 0,
              duration: 0.85,
              stagger: 0.06,
              scrollTrigger: { trigger: group, start: 'top 84%', once: true },
            })
          }
        })

        const strip = root.querySelector('.stat-strip')
        if (strip) {
          gsap.from(strip.querySelectorAll('.stat-strip-inner > div'), {
            y: 18,
            autoAlpha: 0,
            duration: 0.8,
            stagger: 0.07,
            scrollTrigger: { trigger: strip, start: 'top 88%', once: true },
          })
        }

        if (window.matchMedia('(pointer: fine)').matches) {
          const stage = root.querySelector('[data-motion-parallax]')
          if (stage) {
            const layers = [...stage.querySelectorAll('[data-depth]')].map(el => ({
              depth: Number(el.dataset.depth || 0.05),
              x: gsap.quickTo(el, 'x', { duration: 0.6 }),
              y: gsap.quickTo(el, 'y', { duration: 0.6 }),
            }))
            const move = event => {
              const rect = stage.getBoundingClientRect()
              const x = event.clientX - rect.left - rect.width / 2
              const y = event.clientY - rect.top - rect.height / 2
              for (const layer of layers) {
                layer.x(x * layer.depth)
                layer.y(y * layer.depth)
              }
            }
            const reset = () => {
              for (const layer of layers) {
                layer.x(0)
                layer.y(0)
              }
            }
            listen(stage, 'pointermove', move)
            listen(stage, 'pointerleave', reset)
            listen(window, 'blur', reset)
          }

          gsap.utils.toArray('[data-magnetic]').forEach(el => {
            const x = gsap.quickTo(el, 'x', { duration: 0.4 })
            const y = gsap.quickTo(el, 'y', { duration: 0.4 })
            listen(el, 'pointermove', event => {
              const rect = el.getBoundingClientRect()
              x((event.clientX - rect.left - rect.width / 2) * 0.15)
              y((event.clientY - rect.top - rect.height / 2) * 0.2)
            })
            listen(el, 'pointerleave', () => {
              x(0)
              y(0)
            })
          })
        }
      }, root)

      // Media and fonts settle after mount; measure again once they do.
      ScrollTrigger.refresh()
      document.fonts?.ready.then(() => ScrollTrigger.refresh())
    })

    return () => {
      disposed = true
      for (const off of detach) off()
      if (gsap && ticker) gsap.ticker.remove(ticker)
      lenis?.destroy()
      ctx?.revert()
    }
  }, [ref])
}
