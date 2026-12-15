import { useCallback, useEffect, useMemo, useState } from 'react'

import { Button } from './ui/Button'
import { ChevronLeftIcon, ChevronRightIcon } from './ui/icons'

interface Slide {
  title: string
  text: string
  cta: string
  category: string
  note: string
  image: string
}

const SLIDES: Slide[] = [
  {
    title: 'Copias e impresiones al momento',
    text: 'Blanco y negro o a color, en carta, oficio y doble carta.',
    cta: 'Ver servicios',
    category: 'Copiado e impresión',
    note: 'Desde $1.50 por cara',
    image: '/images/impresiones.jpeg',
  },
  {
    title: 'Todo para la oficina y la escuela',
    text: 'Cuadernos, carpetas, plumas y papel en un solo lugar.',
    cta: 'Ver papelería',
    category: 'Papelería',
    note: 'Papel desde $42.00',
    image: '/images/cuadernos.jpeg',
  },
  {
    title: 'Engargolado y plastificado',
    text: 'Deja tus documentos y trabajos listos para entregar.',
    cta: 'Ver encuadernación',
    category: 'Encuadernación',
    note: 'Desde $25.00',
    image: '/images/encuadernado.jpeg',
  },
]

interface HeroCarouselProps {
  onSelectCategory: (name: string) => void
}

/** Carrusel de servicios destacados del catálogo público. */
export function HeroCarousel({ onSelectCategory }: HeroCarouselProps) {
  const [current, setCurrent] = useState(0)
  const [paused, setPaused] = useState(false)

  const reduced = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  )

  const go = useCallback(
    (index: number) => setCurrent((index + SLIDES.length) % SLIDES.length),
    [],
  )

  useEffect(() => {
    if (paused || reduced) return
    const timer = window.setInterval(() => setCurrent((c) => (c + 1) % SLIDES.length), 6000)
    return () => window.clearInterval(timer)
  }, [paused, reduced])

  return (
    <section
      aria-roledescription="carrusel"
      aria-label="Servicios destacados"
      className="relative overflow-hidden rounded-[14px] bg-hero text-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div
        className="flex transition-transform duration-500 ease-out"
        style={{ transform: `translateX(-${current * 100}%)` }}
      >
        {SLIDES.map((slide, index) => (
          <article
            key={slide.title}
            aria-hidden={index !== current}
            className="relative min-w-0 flex-[0_0_100%] grid grid-cols-1 md:grid-cols-[1.1fr_1fr]"
          >
            <div className="flex flex-col items-start justify-center gap-3.5 px-5 pt-6 pb-14 md:px-16 md:py-14 z-10">
              <h2 className="text-[clamp(28px,4vw,42px)] leading-[1.1] font-extrabold text-white">
                {slide.title}
              </h2>
              <p className="max-w-[40ch] text-white/80">{slide.text}</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-4">
                <Button variant="sun" onClick={() => onSelectCategory(slide.category)}>
                  {slide.cta}
                </Button>
                <small className="text-xs text-white/70">{slide.note}</small>
              </div>
            </div>
            <div className="relative col-span-full md:col-start-2">
              <img
                src={slide.image}
                alt={slide.title}
                className="absolute inset-0 size-full object-cover"
                loading={index === 0 ? 'eager' : 'lazy'}
              />
              <div className="absolute left-0 top-0 bottom-0 w-[200px] bg-gradient-to-r from-hero/60 via-hero/30 to-hero/0" aria-hidden />
            </div>
          </article>
        ))}
      </div>

      <button
        type="button"
        aria-label="Anterior"
        onClick={() => go(current - 1)}
        className="absolute top-[65px] left-3 z-10 grid size-10 place-items-center rounded-full border border-line bg-surface hover:border-primary hover:text-primary md:top-1/2 md:-translate-y-1/2"
      >
        <ChevronLeftIcon className="size-[18px]" />
      </button>
      <button
        type="button"
        aria-label="Siguiente"
        onClick={() => go(current + 1)}
        className="absolute top-[65px] right-3 z-10 grid size-10 place-items-center rounded-full border border-line bg-surface hover:border-primary hover:text-primary md:top-1/2 md:-translate-y-1/2"
      >
        <ChevronRightIcon className="size-[18px]" />
      </button>

      <div className="absolute bottom-5 left-5 z-10 flex gap-1.5 md:left-16">
        {SLIDES.map((slide, index) => (
          <button
            key={slide.title}
            type="button"
            aria-label={`Ir a la diapositiva ${index + 1}`}
            aria-current={index === current}
            onClick={() => go(index)}
            className={
              index === current
                ? 'h-2 w-6 rounded-full bg-accent transition-all'
                : 'h-2 w-2 rounded-full bg-white/35 transition-all'
            }
          />
        ))}
      </div>
    </section>
  )
}
