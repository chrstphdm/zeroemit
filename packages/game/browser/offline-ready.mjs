// A promise is truthy even when an async waitForFunction predicate resolves
// to false. Await the actual installation before disconnecting a fresh profile.
export async function waitForOfflineReady(page) {
  await page.evaluate(async () => {
    let timer;
    try {
      await Promise.race([
        navigator.serviceWorker.ready,
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error("Offline installation did not finish in 60 seconds")), 60_000);
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
  });
}
