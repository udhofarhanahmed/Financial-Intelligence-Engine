// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setupInstallPrompt, triggerInstall } from '../pwa';

const cleanups: Array<() => void> = [];

afterEach(() => {
  cleanups.splice(0).forEach((cleanup) => cleanup());
  window.dispatchEvent(new Event('appinstalled'));
});

describe('PWA install prompt', () => {
  it('waits until the browser offers installation', () => {
    const onAvailable = vi.fn();
    cleanups.push(setupInstallPrompt(onAvailable));

    expect(onAvailable).not.toHaveBeenCalled();
  });

  it('captures and consumes the browser install choice once', async () => {
    const onAvailable = vi.fn();
    const prompt = vi.fn().mockResolvedValue(undefined);
    const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt,
      userChoice: Promise.resolve({ outcome: 'accepted' as const }),
    });
    cleanups.push(setupInstallPrompt(onAvailable));

    window.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
    expect(onAvailable).toHaveBeenCalledOnce();
    await expect(triggerInstall()).resolves.toBe(true);
    await expect(triggerInstall()).resolves.toBe(false);
    expect(prompt).toHaveBeenCalledOnce();
  });
});
