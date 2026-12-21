import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Check as CheckIcon, X } from 'lucide-react'

// Composants d'interface partagés, aux couleurs du thème actif.

const BUTTON = {
  primary: 'bg-accent text-on-accent hover:brightness-[0.94] active:brightness-90',
  secondary: 'border border-line bg-card text-ink hover:border-line-strong',
  ghost: 'text-ink hover:bg-ink/6',
  danger: 'border border-line bg-card text-danger hover:border-danger',
  panel: 'bg-panel-ink text-panel hover:brightness-[0.96]',
}

export function Button({ variant = 'primary', size = 'md', className = '', type = 'button', ...props }) {
  const sizes = {
    md: 'min-h-11 px-4 text-[0.9375rem] desktop:min-h-10',
    sm: 'min-h-9 px-3 text-sm',
  }
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-control font-medium transition-[filter,border-color,background-color] disabled:cursor-not-allowed disabled:opacity-45 ${sizes[size]} ${BUTTON[variant]} ${className}`}
      {...props}
    />
  )
}

export function IconButton({ label, className = '', type = 'button', children, ...props }) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`inline-grid size-11 shrink-0 place-items-center rounded-control text-ink transition-colors hover:bg-ink/6 disabled:opacity-40 desktop:size-9 ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

const FIELD =
  'w-full rounded-control border border-line-strong bg-card px-3 text-base text-ink placeholder:text-muted focus:border-accent-ink focus:outline-none desktop:text-[0.9375rem]'

export function Input({ className = '', ...props }) {
  return <input className={`min-h-11 desktop:min-h-10 ${FIELD} ${className}`} {...props} />
}

export function Textarea({ className = '', ...props }) {
  return <textarea className={`py-2.5 leading-relaxed ${FIELD} ${className}`} {...props} />
}

export function Field({ label, hint, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-sm font-medium text-ink">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  )
}

// Champ date ou heure, avec « Retirer » à côté quand il est rempli.
export function ClearableField({ id, label, hint, value, onChange, onClear, clearLabel, className = '', ...inputProps }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <Input id={id} value={value || ''} onChange={onChange} className="min-w-0 flex-1" {...inputProps} />
        {value && (
          <Button variant="secondary" onClick={onClear} aria-label={clearLabel} className="shrink-0">
            <X size={16} aria-hidden /> Retirer
          </Button>
        )}
      </div>
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </div>
  )
}

export function Segmented({ options, value, onChange, label, className = '', size = 'md' }) {
  return (
    <div role="radiogroup" aria-label={label} className={`inline-flex gap-1 rounded-control bg-track p-1 ${className}`}>
      {options.map((o) => {
        const on = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={`flex-1 rounded-[0.55rem] px-2 leading-tight font-medium text-balance transition-colors big:px-3 ${
              size === 'sm' ? 'min-h-8 text-sm' : 'min-h-9 text-sm desktop:min-h-8'
            } ${on ? 'bg-card text-ink shadow-sm' : 'text-muted hover:text-ink'}`}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

export function Toggle({ checked, onChange, label, description }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-4 py-1 text-left"
    >
      <span>
        <span className="block text-[0.9375rem] font-medium">{label}</span>
        {description && <span className="block text-sm text-muted">{description}</span>}
      </span>
      <span
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${checked ? 'bg-accent' : 'bg-line-strong/70'}`}
        aria-hidden
      >
        <span
          className={`absolute top-0.5 size-6 rounded-full bg-card shadow transition-transform ${
            checked ? 'translate-x-[1.375rem]' : 'translate-x-0.5'
          }`}
        />
      </span>
    </button>
  )
}

// Case à cocher ronde (rappels, actions) ; `tone="panel"` dans le panneau inversé.
export function Check({ checked, onChange, label, tone = 'default', className = '' }) {
  const colors =
    tone === 'panel'
      ? checked
        ? 'border-panel-accent bg-panel-accent text-panel'
        : 'border-panel-muted text-transparent hover:border-panel-ink'
      : checked
        ? 'border-accent bg-accent text-on-accent'
        : 'border-line-strong text-transparent hover:border-accent-ink'
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`grid size-11 shrink-0 place-items-center desktop:size-8 ${className}`}
    >
      <span className={`grid size-[1.375rem] place-items-center rounded-full border-2 transition-colors ${colors}`}>
        <CheckIcon size={14} strokeWidth={3} aria-hidden />
      </span>
    </button>
  )
}

export function Chip({ active = false, className = '', children, ...props }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors ${
        active ? 'border-transparent bg-ink text-canvas' : 'border-line bg-card text-ink hover:border-line-strong'
      } ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

export function Card({ as: Tag = 'section', className = '', children, ...props }) {
  return (
    <Tag className={`rounded-card border border-line bg-card ${className}`} {...props}>
      {children}
    </Tag>
  )
}

// Panneau mis en avant (couleurs inversées) : un seul par écran.
export function Panel({ className = '', children, ...props }) {
  return (
    <section className={`rounded-panel bg-panel text-panel-ink ${className}`} {...props}>
      {children}
    </section>
  )
}

// Zone qui défile à l'intérieur de la page (accueil sur ordinateur) : tant que du contenu reste caché
// dessous, le bas s'estompe, pour qu'on sache qu'il y a la suite.
export function ScrollArea({ className = '', children }) {
  const ref = useRef(null)
  const [more, setMore] = useState(false)
  const update = useCallback(() => {
    const el = ref.current
    if (el) setMore(el.scrollHeight - el.scrollTop - el.clientHeight > 1)
  }, [])
  // Après chaque rendu (le contenu a pu changer), au redimensionnement et au défilement.
  useLayoutEffect(update)
  useEffect(() => {
    const el = ref.current
    const observer = new ResizeObserver(update)
    observer.observe(el)
    el.addEventListener('scroll', update, { passive: true })
    return () => {
      observer.disconnect()
      el.removeEventListener('scroll', update)
    }
  }, [update])
  return (
    <div
      ref={ref}
      data-more={more || undefined}
      className={`min-h-0 overflow-y-auto overscroll-contain ${more ? '[mask-image:linear-gradient(to_bottom,#000_calc(100%-2.5rem),transparent)]' : ''} ${className}`}
    >
      {children}
    </div>
  )
}

export function SectionTitle({ children, action, className = '', as: Tag = 'h2' }) {
  return (
    <div className={`flex items-baseline justify-between gap-3 ${className}`}>
      <Tag className="font-serif text-[1.375rem] leading-tight font-medium">{children}</Tag>
      {action}
    </div>
  )
}

export function EmptyState({ title, children, action, className = '' }) {
  return (
    <div className={`rounded-card border border-dashed border-line-strong/50 px-5 py-8 text-center ${className}`}>
      <p className="font-serif text-xl">{title}</p>
      {children && <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted">{children}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  )
}

export function Kbd({ children }) {
  return (
    <kbd className="hidden rounded border border-current/35 px-1.5 font-sans text-[0.6875rem] leading-5 desktop:inline-block">
      {children}
    </kbd>
  )
}

export function Note({ tone = 'info', children }) {
  const tones = {
    info: 'bg-ink/6 text-ink',
    success: 'bg-accent-soft text-accent-ink',
    error: 'border border-danger/40 text-danger',
  }
  return <p className={`rounded-control px-3 py-2 text-sm ${tones[tone]}`}>{children}</p>
}

export function GroupDot({ color, className = '' }) {
  return (
    <span
      aria-hidden
      className={`inline-block size-2.5 shrink-0 rounded-full ${className}`}
      style={{ background: `var(--g-${color})` }}
    />
  )
}
