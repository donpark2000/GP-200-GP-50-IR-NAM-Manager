// The installed app and its offline copy (sw.js), on the page: registers it on a
// published build, and logs what it does.

/** Why there's no offline copy here, or null. The repo has none, so a change is always seen at once. */
export const noOfflineCopy = ({ build, hasWorker, secure }) => (
  build === "local" ? "this is a local build"
    : !hasWorker ? "this browser can't keep one"
      : !secure ? "the page's address isn't secure" : null);

export const copyText = ({ cache, files, stored }) => (files ? `${cache}, ${stored} of ${files} files${stored < files ? " (incomplete)" : ""}` : "none");

const ANSWERS = { network: "came from the network", slow: "came from the offline copy: the network was slow", failed: "came from the offline copy: there was no network" };
export const pageText = (page) => (page ? `The page ${ANSWERS[page.how]} (${page.ms} ms)` : null);

/** Gives a function that says, for the saved log, how the app was opened and what's stored. */
export function startOffline(log, build) {
  const opened = matchMedia("(display-mode: standalone)").matches ? "installed app" : "browser tab";
  const sw = navigator.serviceWorker;
  let copy = noOfflineCopy({ build, hasWorker: Boolean(sw), secure: isSecureContext });
  const status = () => `${opened}; offline copy: ${copy ?? "not checked yet"}`;
  if (copy) {
    copy = `none, ${copy}`;
    log.info(`Opened as: ${status()}`);
    return status;
  }
  log.info(`Opened as: ${opened}`);
  sw.addEventListener("message", ({ data }) => {
    if (data?.type !== "info") return;
    copy = copyText(data);
    log.info(`Offline copy: ${copy}`);
    if (data.page) log.info(pageText(data.page));
  });
  const ask = (worker) => worker?.postMessage({ type: "info" });
  const waiting = "Offline copy: a newer version is stored. It takes over once every window of the app is closed";
  sw.register("sw.js").then((reg) => {
    ask(sw.controller ?? reg.active);
    if (reg.waiting) log.info(waiting);
    reg.addEventListener("updatefound", () => {
      const next = reg.installing;
      let stored = false;
      log.info("Offline copy: storing this version");
      next?.addEventListener("statechange", () => {
        if (next.state === "installed") {
          stored = true;
          if (sw.controller) log.info(waiting);
        } else if (next.state === "activated") ask(next);
        else if (next.state === "redundant" && !stored) log.info("Offline copy: not stored; the app works, but not offline");
      });
    });
  }).catch((e) => {
    copy = `none, ${e.message}`;
    log.error(`Offline copy: ${copy}`);
  });
  return status;
}
