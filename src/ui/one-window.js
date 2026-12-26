// Only one window or tab of the app works at a time: each keeps the records in
// memory and writes whole files, so a second one would undo what the first saved
// (journal, Q26). The browser holds the lock, and lets go of it however the window
// ends. It covers one browser: Edge and Chrome don't know of each other.

/**
 * Settles once this window may work, and keeps it that way until it closes.
 * @param locks navigator.locks
 * @param name starts with this app's prefix: other apps share the site (B8)
 * @param onWait called if another window has it. Not at once: on a reload the page before may take a moment to go.
 */
export function onlyWindow(locks, name, onWait, { later = (f) => setTimeout(f, 500), forget = clearTimeout } = {}) {
  return new Promise((resolve, reject) => {
    const timer = later(onWait);
    locks.request(name, () => {
      forget(timer);
      resolve();
      return new Promise(() => {}); // never: held until the window closes
    }).catch((e) => { forget(timer); reject(e); });
  });
}
