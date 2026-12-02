import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { translate, type Language } from '../i18n'

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export function InstallApp({ language }: { language: Language }) {
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(() => window.matchMedia('(display-mode: standalone)').matches || ('standalone' in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone)))
  const [showHelp, setShowHelp] = useState(false)
  const t = (value: string) => translate(language, value)

  useEffect(() => {
    const onPrompt = (event: Event) => { event.preventDefault(); setPrompt(event as InstallPromptEvent) }
    const onInstalled = () => { setInstalled(true); setPrompt(null) }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (installed) return null

  const install = async () => {
    if (!prompt) { setShowHelp((current) => !current); return }
    try {
      await prompt.prompt()
      await prompt.userChoice
    } catch { setShowHelp(true) }
    setPrompt(null)
  }

  return (
    <div className="install-app">
      <button type="button" className="install-app-button" onClick={() => void install()} aria-expanded={showHelp}>
        <Download aria-hidden="true" />{t('Install app')}
      </button>
      {showHelp && <p className="install-app-help" role="status">{t('On Android or desktop, open the browser menu and choose Install app. On iPhone or iPad, tap Share, then Add to Home Screen. Installation requires HTTPS or localhost.')}</p>}
    </div>
  )
}
