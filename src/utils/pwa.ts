export interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferredPrompt: InstallPromptEvent | null = null

export function setupInstallPrompt(): Promise<boolean> {
  return new Promise((resolve) => {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault()
      deferredPrompt = e as InstallPromptEvent
      resolve(true)
    })

    // Timeout if no prompt after 2 seconds
    setTimeout(() => resolve(false), 2000)
  })
}

export async function triggerInstall(): Promise<boolean> {
  if (!deferredPrompt) {
    return false
  }

  deferredPrompt.prompt()
  const { outcome } = await deferredPrompt.userChoice
  deferredPrompt = null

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
