/**
 * Registers the service worker (src/sw/sw.ts) in the built game only. When a
 * new version has been fetched, `onUpdate` receives a function that lets it
 * take over and reloads the page; until then the open page keeps its files.
 */
export function registerOffline(onUpdate: (apply: () => void) => void): void {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  const sw = navigator.serviceWorker;
  let applying = false;
  const offer = (waiting: ServiceWorker): void =>
    onUpdate(() => {
      applying = true;
      waiting.postMessage("skip-waiting");
    });
  sw.addEventListener("controllerchange", () => {
    if (applying) location.reload();
  });
  sw.register("./sw.js").then(
    (registration) => {
      if (registration.waiting !== null && sw.controller !== null) offer(registration.waiting);
      registration.addEventListener("updatefound", () => {
        const installing = registration.installing;
        installing?.addEventListener("statechange", () => {
          // With no controller yet, this is the first install, not an update.
          if (installing.state === "installed" && sw.controller !== null) offer(installing);
        });
      });
    },
    () => {
      // No offline play (private mode, file://): the game still works online.
    },
  );
}
