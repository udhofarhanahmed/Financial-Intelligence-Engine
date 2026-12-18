export interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferredPrompt: InstallPromptEvent | null = null
const installPromptListeners = new Set<() => void>()

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    deferredPrompt = event as InstallPromptEvent
    installPromptListeners.forEach((listener) => listener())
  })

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null
  })
}

export function setupInstallPrompt(onAvailable: () => void): () => void {
  installPromptListeners.add(onAvailable)
  if (deferredPrompt) onAvailable()

  return () => installPromptListeners.delete(onAvailable)
}

export async function triggerInstall(): Promise<boolean> {
  const promptEvent = deferredPrompt
  if (!promptEvent) return false

  deferredPrompt = null
  await promptEvent.prompt()
  const { outcome } = await promptEvent.userChoice

  return outcome === 'accepted'
}

export function isPWAInstalled(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches
}

export function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if ('serviceWorker' in navigator) {
    return navigator.serviceWorker.register('/sw.js', {
      scope: '/'
    }).catch(() => null)
  }
  return Promise.resolve(null)
}

export async function updateServiceWorker(): Promise<boolean> {
  if ('serviceWorker' in navigator) {
    const registration = await navigator.serviceWorker.ready
    if (registration.waiting) {
      registration.waiting.postMessage({ type: 'SKIP_WAITING' })
      return true
    }
  }
  return false
}

export function getStorageEstimate(): Promise<{ usage: number; quota: number }> {
  if ('storage' in navigator && 'estimate' in navigator.storage) {
    return navigator.storage.estimate().then(estimate => ({
      usage: estimate.usage || 0,
      quota: estimate.quota || 0
    }));
  }
  return Promise.resolve({ usage: 0, quota: 0 });
}
