// Registers the service worker and shows an "Install app" button when the browser offers one.
let pwaPrompt = null;

function initPwa() {
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    pwaPrompt = e;
    const b = $("pwa-install");
    if (b) b.classList.remove("hidden");
  });
  window.addEventListener("appinstalled", () => {
    pwaPrompt = null;
    const b = $("pwa-install");
    if (b) b.classList.add("hidden");
  });
  const btn = $("pwa-install");
  if (btn) btn.addEventListener("click", async () => {
    if (!pwaPrompt) return;
    pwaPrompt.prompt();
    try { await pwaPrompt.userChoice; } catch (e) {}
    pwaPrompt = null;
    btn.classList.add("hidden");
  });
}
