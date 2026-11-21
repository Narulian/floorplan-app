import { useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { validateDisplayName, validateEmail, validatePassword } from '@floorplan/shared'
import type { FormFieldErrors } from '@floorplan/shared'
import { ApiError } from '../lib/api/httpClient'
import { useAuth } from '../context/AuthContext'

type AuthMode = 'login' | 'register'

function destination(state: unknown): string {
  if (typeof state !== 'object' || state === null || !('from' in state)) return '/'
  const from = state.from
  if (typeof from !== 'string' || !from.startsWith('/') || from.startsWith('//')) return '/'
  // Si la sesión expiró mientras se veía el formulario de acceso, "from" es
  // /login o /register: volver ahí dejaría al usuario atrapado en el login.
  if (from === '/login' || from === '/register') return '/'
  return from
}

function authFieldErrors(fields: Readonly<Record<string, string>>): FormFieldErrors {
  const errors: FormFieldErrors = {}
  if (fields.displayName) errors.displayName = fields.displayName
  if (fields.email) errors.email = fields.email
  if (fields.password) errors.password = fields.password
  if (fields.name && !errors.displayName) errors.displayName = fields.name
  return errors
}

export default function AuthScreen({ mode }: { mode: AuthMode }) {
  const isRegister = mode === 'register'
  const { login, register, notice, status, errorMessage, retry, clearNotice } = useAuth()
  const isTestMode = import.meta.env.DEV && import.meta.env.VITE_AUTH_MODE === 'test'
  const navigate = useNavigate()
  const location = useLocation()
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FormFieldErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  function focusFirstError(errors: FormFieldErrors) {
    if (errors.displayName) nameRef.current?.focus()
    else if (errors.email) emailRef.current?.focus()
    else if (errors.password) passwordRef.current?.focus()
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    clearNotice()
    setSubmitError(null)
    const errors: FormFieldErrors = {}
    const emailError = validateEmail(email)
    const passwordError = validatePassword(password)
    if (emailError) errors.email = emailError
    if (passwordError) errors.password = passwordError
    if (isRegister) {
      const displayNameError = validateDisplayName(displayName)
      if (displayNameError) errors.displayName = displayNameError
    }
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      focusFirstError(errors)
      return
    }

    setIsSubmitting(true)
    try {
      if (isRegister) await register({ email: email.trim().toLowerCase(), password, displayName: displayName.trim() })
      else await login({ email: email.trim().toLowerCase(), password })
      navigate(destination(location.state), { replace: true })
    } catch (error) {
      if (error instanceof ApiError && Object.keys(error.fieldErrors).length > 0) {
        const serverErrors = authFieldErrors(error.fieldErrors)
        setFieldErrors(serverErrors)
        focusFirstError(serverErrors)
      } else if (error instanceof ApiError) {
        setSubmitError(error.message)
      } else {
        setSubmitError('No pudimos completar el ingreso. Inténtalo nuevamente.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="entry-page">
      <header className="entry-header">
        <Link to="/tutorial" className="brand" aria-label="Floorplan Studio">
          <span className="brand-mark">F</span><span>floorplan <b>studio</b></span>
        </Link>
        <Link className="button button-secondary" to="/tutorial">Ver tutorial</Link>
      </header>
      <section className="auth-content">
        <div className="entry-intro">
          <span className="eyebrow">{isRegister ? 'CREA TU CUENTA' : 'QUÉ BUENO VERTE'}</span>
          <h1>{isRegister ? <>Diseña tu espacio.<br /><em>Empieza aquí.</em></> : <>Tu hogar te espera.<br /><em>Ingresa a tu cuenta.</em></>}</h1>
          <p>{isRegister ? 'Guarda tus proyectos y vuelve a ellos cuando quieras.' : 'Inicia sesión para continuar con tus proyectos.'}</p>
        </div>
        <form className="auth-form" onSubmit={(event) => void handleSubmit(event)} noValidate>
          {isTestMode && (
            <p className="auth-test-notice" role="status">
              Modo de prueba local: puedes ingresar sin API ni base de datos. No se crea una sesión real.
            </p>
          )}
          {status === 'error' && (
            <div className="auth-error-summary" role="alert">
              <p>{errorMessage ?? 'No pudimos comprobar tu sesión.'}</p>
              <button className="auth-retry" type="button" onClick={() => void retry()}>
                Reintentar comprobación
              </button>
            </div>
          )}
          {notice && <p className="auth-notice" role="status">{notice}</p>}
          {submitError && <p className="auth-error-summary" role="alert">{submitError}</p>}
          {isRegister && (
            <div className="auth-field">
              <label htmlFor="displayName">Nombre</label>
              <input
                ref={nameRef}
                id="displayName"
                name="displayName"
                autoComplete="name"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                aria-invalid={Boolean(fieldErrors.displayName)}
                aria-describedby={fieldErrors.displayName ? 'displayName-error' : undefined}
              />
              {fieldErrors.displayName && <span className="auth-field-error" id="displayName-error">{fieldErrors.displayName}</span>}
            </div>
          )}
          <div className="auth-field">
            <label htmlFor="email">Correo electrónico</label>
            <input
              ref={emailRef}
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? 'email-error' : undefined}
            />
            {fieldErrors.email && <span className="auth-field-error" id="email-error">{fieldErrors.email}</span>}
          </div>
          <div className="auth-field">
            <label htmlFor="password">Contraseña</label>
            <input
              ref={passwordRef}
              id="password"
              name="password"
              type="password"
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? 'password-error' : undefined}
            />
            {fieldErrors.password && <span className="auth-field-error" id="password-error">{fieldErrors.password}</span>}
          </div>
          <button className="button button-primary auth-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting && <span className="auth-submit-indicator" aria-hidden="true" />}
            {isSubmitting ? (isRegister ? 'Creando cuenta…' : 'Ingresando…') : (isRegister ? 'Crear cuenta' : 'Iniciar sesión')}
          </button>
          <p className="auth-switch">
            {isRegister ? '¿Ya tienes una cuenta?' : '¿Aún no tienes una cuenta?'}{' '}
            <Link to={isRegister ? '/login' : '/register'} state={location.state}>
              {isRegister ? 'Inicia sesión' : 'Regístrate'}
            </Link>
          </p>
        </form>
      </section>
    </main>
  )
}
