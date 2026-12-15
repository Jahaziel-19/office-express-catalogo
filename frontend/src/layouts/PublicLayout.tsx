import type { ReactNode } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'

import { Brand } from '../components/Brand'

/** Cabecera + contenido + pie del catálogo público. */
export function PublicLayout() {
  const { pathname } = useLocation()

  return (
    <div className="flex min-h-screen flex-col">
      <header className="bg-nav">
        <div className="wrap flex h-16 items-center gap-4">
          <Brand to="/" tone="onDark" />
          <nav className="ml-auto hidden items-center gap-6 text-sm font-semibold sm:flex">
            <Link to="/" className={linkClass(pathname === '/')}>
              Catálogo
            </Link>
          </nav>
          <Link
            to="/acceso"
            aria-label="Acceso de administrador"
            className="ml-auto grid size-10 place-items-center rounded-full border border-white/40 bg-white/10 text-white transition hover:border-white hover:bg-white/20 sm:ml-0"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="size-[18px]" aria-hidden>
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
            </svg>
          </Link>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <Footer />
    </div>
  )
}

function linkClass(active: boolean): string {
  return active ? 'text-white' : 'text-white/70 hover:text-white'
}

function Footer() {
  return (
    <footer className="border-t-[3px] border-accent bg-nav">
      <div className="wrap grid gap-8 py-9 text-[13px] text-white/80 md:grid-cols-[1.2fr_1fr_1fr]">
        <div>
          <Brand to="/" tone="onDark" className="mb-2 text-base" />
          <p>Práctico y en un solo lugar: papelería, impresiones y copias.</p>
        </div>
        <div>
          <h4 className="mb-1.5 text-[13px] font-bold text-white">Horario</h4>
          <p>Lunes a viernes: 09:00 – 20:00</p>
          <p>Sábados: 10:00 – 14:00</p>
        </div>
        <div>
          <h4 className="mb-1.5 text-[13px] font-bold text-white">Contacto</h4>
          <p>Calle y número, colonia</p>
          <p>(000) 000 0000 · contacto@tudominio.mx</p>
        </div>
      </div>
    </footer>
  )
}

export function PublicSection({ children }: { children: ReactNode }) {
  return <section className="wrap py-14">{children}</section>
}
