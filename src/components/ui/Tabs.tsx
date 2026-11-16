import styles from './Tabs.module.css'

interface TabsProps<T extends string> {
  label: string
  tabs: { id: T; label: string }[]
  value: T
  onChange: (id: T) => void
  /** `segmented` es la variante con fondo gris del listado de citas. */
  variant?: 'segmented' | 'pills'
}

export function Tabs<T extends string>({
  label,
  tabs,
  value,
  onChange,
  variant = 'segmented',
}: TabsProps<T>) {
  return (
    <div role="tablist" aria-label={label} className={`${styles.tabs} ${styles[variant]}`}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={tab.id === value}
          className={styles.tab}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  )
}
