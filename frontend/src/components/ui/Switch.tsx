import { cn } from '../../lib/cn'

interface SwitchProps {
  checked: boolean
  onChange: (value: boolean) => void
  label: string
}

/** Interruptor accesible. */
export function Switch({ checked, onChange, label }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative h-[22px] w-10 flex-none rounded-full transition',
        checked ? 'bg-primary' : 'bg-line',
      )}
    >
      <span
        className={cn(
          'absolute top-[3px] left-[3px] size-4 rounded-full bg-white transition-transform',
          checked && 'translate-x-[18px]',
        )}
      />
    </button>
  )
}
