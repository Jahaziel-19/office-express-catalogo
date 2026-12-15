import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { Brand } from '../components/Brand'
import { Button } from '../components/ui/Button'
import { Field } from '../components/ui/Field'
import { useAuth } from '../context/useAuth'

const inputClass =
  'h-[52px] w-full rounded-[14px] border border-line bg-white px-4 text-ink transition placeholder:text-muted/70 focus:border-primary focus:shadow-[0_0_0_3px_rgba(29,59,196,0.16)] focus:outline-none'

export function LoginPage() {
  const { user, loading, login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!loading && user) navigate('/admin', { replace: true })
  }, [loading, user, navigate])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    if (!email.trim() || !password) {
      setError('Escribe tu correo y contraseña.')
      return
    }
    setSubmitting(true)
    try {
      await login(email.trim(), password)
      navigate('/admin', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar sesión.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="relative flex min-h-screen items-center overflow-hidden bg-[#f7f9ff] px-4 py-8 md:px-[clamp(16px,7vw,112px)]">
      <LoginScene />

      <form
        onSubmit={handleSubmit}
        noValidate
        className="relative z-[1] flex w-full max-w-[480px] flex-col gap-[18px] rounded-[32px] border border-white/90 bg-white/80 p-[clamp(24px,4vw,44px)] shadow-[0_24px_64px_rgba(15,31,102,0.14)] backdrop-blur-[18px]"
      >
        <div className="flex items-center justify-between gap-3">
          <Brand to="/" />
          <Link to="/" className="text-right text-[13px] font-semibold text-primary hover:underline">
            Volver al catálogo
          </Link>
        </div>

        <h1 className="mt-2 text-[clamp(32px,5vw,44px)] leading-[1.05] font-extrabold">
          Iniciar sesión
        </h1>
        <p className="-mt-2 text-sm text-muted">Entra para gestionar el catálogo de productos.</p>

        <Field label="Correo" htmlFor="email">
          <input
            id="email"
            type="email"
            autoComplete="username"
            placeholder="correo@ejemplo.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={inputClass}
          />
        </Field>

        <Field label="Contraseña" htmlFor="password">
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={inputClass}
          />
        </Field>

        <p role="alert" className="min-h-[18px] text-[13px] text-danger">
          {error}
        </p>

        <Button
          type="submit"
          variant="primary"
          className="h-[52px] rounded-[14px] px-9 self-stretch text-[15px] sm:self-start"
          disabled={submitting}
        >
          {submitting ? 'Entrando…' : 'Entrar'}
        </Button>

      </form>
    </div>
  )
}

/** Escena isométrica de fondo del acceso. */
function LoginScene() {
  return (
    <div className="absolute inset-0 z-0" aria-hidden>
      <svg viewBox="0 0 1200 900" preserveAspectRatio="xMaxYMid slice" className="block size-full">
        <defs>
          <linearGradient id="lgBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#E4ECFF" />
            <stop offset="1" stopColor="#F7F9FF" />
          </linearGradient>
          <linearGradient id="lgTop" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#4A70EA" />
            <stop offset="1" stopColor="#2748C8" />
          </linearGradient>
          <radialGradient id="lgSun" cx=".35" cy=".3" r=".8">
            <stop offset="0" stopColor="#FFE98A" />
            <stop offset="1" stopColor="#F5B400" />
          </radialGradient>
          <radialGradient id="lgSoft" cx=".35" cy=".3" r=".8">
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset="1" stopColor="#C9D6F7" />
          </radialGradient>
          <filter id="lgBlur" x="-20%" y="-60%" width="140%" height="220%">
            <feGaussianBlur stdDeviation="14" />
          </filter>
        </defs>

        <rect width="1200" height="900" fill="url(#lgBg)" />
        <circle cx="1010" cy="250" r="230" fill="#fff" opacity=".6" />
        <ellipse cx="900" cy="790" rx="410" ry="46" fill="#0F1F66" opacity=".18" filter="url(#lgBlur)" />

        {/* plataforma */}
        <polygon points="520,520 800,700 800,738 520,558" fill="#1C3A9E" />
        <polygon points="800,700 1260,520 1260,558 800,738" fill="#142C84" />
        <polygon points="520,520 980,340 1260,520 800,700" fill="url(#lgTop)" />

        {/* hojas al fondo */}
        <g transform="translate(640 473) skewY(-21.4)">
          <rect x="0" y="-270" width="270" height="270" rx="14" fill="#fff" stroke="#C9D6FF" strokeWidth="3" />
          <rect x="0" y="-270" width="270" height="40" rx="14" fill="#EAF0FF" />
          <circle cx="24" cy="-250" r="5.5" fill="#FFC61A" />
          <circle cx="42" cy="-250" r="5.5" fill="#4A70EA" />
          <circle cx="60" cy="-250" r="5.5" fill="#C9D6FF" />
          <circle cx="135" cy="-125" r="72" fill="none" stroke="#DCE5FB" strokeWidth="10" />
          <circle cx="135" cy="-125" r="40" fill="#F3F6FF" />
          <rect x="26" y="-56" width="160" height="10" rx="5" fill="#DCE5FB" />
          <rect x="26" y="-36" width="104" height="10" rx="5" fill="#DCE5FB" />
        </g>
        <g transform="translate(1000 353) skewY(32.7)">
          <rect x="0" y="-245" width="200" height="245" rx="14" fill="#fff" stroke="#C9D6FF" strokeWidth="3" />
          <rect x="0" y="-245" width="200" height="38" rx="14" fill="#EAF0FF" />
          <circle cx="22" cy="-226" r="5.5" fill="#FFC61A" />
          <circle cx="40" cy="-226" r="5.5" fill="#4A70EA" />
          <circle cx="58" cy="-226" r="5.5" fill="#C9D6FF" />
          <rect x="22" y="-180" width="76" height="76" rx="12" fill="#FFD43B" />
          <rect x="116" y="-180" width="62" height="10" rx="5" fill="#DCE5FB" />
          <rect x="116" y="-160" width="46" height="10" rx="5" fill="#DCE5FB" />
          <rect x="22" y="-80" width="150" height="10" rx="5" fill="#DCE5FB" />
          <rect x="22" y="-60" width="110" height="10" rx="5" fill="#DCE5FB" />
        </g>

        {/* sombras de piezas flotantes */}
        <ellipse cx="655" cy="520" rx="36" ry="10" fill="#0F1F66" opacity=".22" />
        <ellipse cx="905" cy="470" rx="34" ry="9" fill="#0F1F66" opacity=".14" />

        {/* impresora */}
        <polygon points="700,560 784,614 784,534 700,480" fill="#E3E9F8" />
        <polygon points="784,614 922,560 922,480 784,534" fill="#CBD6F0" />
        <polygon points="700,480 838,426 922,480 784,534" fill="#FFFFFF" />
        <polygon points="730,478 806,448 806,398 730,428" fill="#fff" stroke="#C9D6FF" strokeWidth="2" />
        <path d="M744 440l48-19M744 452l48-19" stroke="#DCE5FB" strokeWidth="4" strokeLinecap="round" />
        <ellipse cx="872" cy="487" rx="9" ry="5" fill="#FFC61A" />
        <ellipse cx="846" cy="498" rx="9" ry="5" fill="#4A70EA" />
        <polygon points="713,528 771,566 771,574 713,536" fill="#9FB1E6" />
        <polygon points="713,536 771,574 688,606 630,568" fill="#fff" stroke="#C9D6FF" strokeWidth="2" />
        <path d="M690 572l44 28M676 580l44 28" stroke="#DCE5FB" strokeWidth="4" strokeLinecap="round" />

        {/* pila de papel */}
        <g stroke="#C9D6FF" strokeWidth="1.5" strokeLinejoin="round">
          <g>
            <polygon points="920,585 942,618 942,627 920,594" fill="#DCE4F8" />
            <polygon points="972,618 1056,585 1056,594 972,627" fill="#C6D2EF" />
            <polygon points="920,585 1004,552 1056,585 972,618" fill="#fff" />
          </g>
          <g transform="translate(0 -9)">
            <polygon points="920,585 972,618 972,627 920,594" fill="#DCE4F8" />
            <polygon points="972,618 1056,585 1056,594 972,627" fill="#C6D2EF" />
            <polygon points="920,585 1004,552 1056,585 972,618" fill="#fff" />
          </g>
          <g transform="translate(0 -18)">
            <polygon points="920,585 972,618 972,627 920,594" fill="#DCE4F8" />
            <polygon points="972,618 1056,585 1056,594 972,627" fill="#C6D2EF" />
            <polygon points="920,585 1004,552 1056,585 972,618" fill="#fff" />
          </g>
          <g transform="translate(0 -27)">
            <polygon points="920,585 972,618 972,627 920,594" fill="#E9AE00" />
            <polygon points="972,618 1056,585 1056,594 972,627" fill="#D49A00" />
            <polygon points="920,585 1004,552 1056,585 972,618" fill="#FFD43B" />
          </g>
        </g>

        {/* cubo amarillo */}
        <polygon points="1010,470 1040,489 1040,449 1010,430" fill="#F2B800" />
        <polygon points="1040,489 1088,470 1088,430 1040,449" fill="#D99A00" />
        <polygon points="1010,430 1058,411 1088,430 1040,449" fill="#FFD43B" />

        {/* esferas */}
        <ellipse cx="858" cy="670" rx="28" ry="8" fill="#0F1F66" opacity=".25" />
        <circle cx="850" cy="648" r="24" fill="url(#lgSun)" />
        <ellipse cx="1134" cy="560" rx="18" ry="6" fill="#0F1F66" opacity=".22" />
        <circle cx="1130" cy="545" r="15" fill="url(#lgSoft)" />

        {/* piezas flotantes */}
        <g>
          <polygon points="600,426 640,442 680,426 680,420 640,436 600,420" fill="#C9D6F0" />
          <polygon points="600,420 640,404 680,420 640,436" fill="#fff" />
        </g>
        <g>
          <polygon points="865,386 905,402 945,386 945,380 905,396 865,380" fill="#C9D6F0" />
          <polygon points="865,380 905,364 945,380 905,396" fill="#fff" />
        </g>
        <g>
          <polygon points="1055,306 1095,322 1135,306 1135,300 1095,316 1055,300" fill="#E9AE00" />
          <polygon points="1055,300 1095,284 1135,300 1095,316" fill="#FFD43B" />
        </g>
        <circle cx="1165" cy="420" r="18" fill="url(#lgSun)" />
      </svg>
    </div>
  )
}
