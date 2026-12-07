/**
 * Handles Android/Chrome PWA install prompt (beforeinstallprompt) and Main Menu Install button.
 */

export function isStandaloneMode(win = typeof window !== 'undefined' ? window : null) {
  if (!win) return false;
  const standaloneQuery = typeof win.matchMedia === 'function' && win.matchMedia('(display-mode: standalone)').matches;
  return Boolean(standaloneQuery || win.navigator?.standalone === true);
}

export function initPwaInstall(buttonEl, { win = typeof window !== 'undefined' ? window : null, onInstalled = null } = {}) {
  if (!buttonEl || !win) {
    return { hasPrompt: () => false, destroy: () => {} };
  }

  let deferredPrompt = null;

  const setVisible = (visible) => {
    buttonEl.classList.toggle('hidden', !visible);
  };

  setVisible(false);

  const onBeforeInstallPrompt = (e) => {
    e.preventDefault();
    if (isStandaloneMode(win)) return;
    deferredPrompt = e;
    setVisible(true);
  };

  const onAppInstalled = () => {
    deferredPrompt = null;
    setVisible(false);
    onInstalled?.();
  };

  const onClick = async () => {
    if (!deferredPrompt) return;
    const promptEvent = deferredPrompt;
    deferredPrompt = null;
    setVisible(false);
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice?.outcome === 'accepted') {
        onInstalled?.();
      }
    } catch {
      // Ignore canceled or unsupported prompt errors
    }
  };

  win.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
  win.addEventListener('appinstalled', onAppInstalled);
  buttonEl.addEventListener('click', onClick);

  return {
    hasPrompt: () => Boolean(deferredPrompt),
    destroy: () => {
      win.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      win.removeEventListener('appinstalled', onAppInstalled);
      buttonEl.removeEventListener('click', onClick);
    },
  };
}
