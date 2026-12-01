import type { Language } from '../i18n'
import { translate } from '../i18n'

interface LanguageSwitchProps {
  language: Language
  onChange(language: Language): void
}

export function LanguageSwitch({ language, onChange }: LanguageSwitchProps) {
  return (
    <div className="language-switch" role="group" aria-label={translate(language, 'Language')}>
      <button type="button" lang="en" aria-pressed={language === 'en'} onClick={() => onChange('en')}>EN</button>
      <button type="button" lang="id" aria-pressed={language === 'id'} onClick={() => onChange('id')}>ID</button>
    </div>
  )
}
