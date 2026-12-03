import { Cable, Combine, ListChecks, SlidersHorizontal } from 'lucide-react'
import { translate, type Language } from '../i18n'

export const views = ['manage', 'merge', 'connect', 'control'] as const
export type View = typeof views[number]

const items = {
  manage: { label: 'Manage', Icon: ListChecks },
  merge: { label: 'Merge', Icon: Combine },
  connect: { label: 'Connect', Icon: Cable },
  control: { label: 'Control', Icon: SlidersHorizontal },
} as const

export function viewFromHash(hash: string): View | null {
  return views.find((view) => hash === `#${view}`) ?? null
}

export function CmmcNav({ language, current, attention, className }: { language: Language; current: View; attention: number; className: string }) {
  return (
    <nav className={className} aria-label={translate(language, 'Main navigation')}>
      {views.map((view) => {
        const { label, Icon } = items[view]
        const flagged = view === 'manage' && attention > 0
        return (
          <a
            key={view}
            className={`nav-item ${view === current ? 'is-active' : ''}`}
            href={`#${view}`}
            aria-current={view === current ? 'page' : undefined}
            aria-label={flagged ? `${translate(language, label)}, ${attention} ${translate(language, 'items need attention')}` : undefined}
          >
            <Icon aria-hidden="true" />
            <span>{translate(language, label)}</span>
            {flagged && <span className="nav-count" aria-hidden="true">{attention}</span>}
          </a>
        )
      })}
    </nav>
  )
}
