// Ads for Free-plan users (Google AdSense). OFF by default: nothing is loaded or shown until ADS_ENABLED is true.
// Setup (owner): set ADS_ENABLED=true, ADSENSE_CLIENT="ca-pub-...", ADSENSE_SLOT="<ad unit id>" after AdSense approves the site.
// Ads never appear on pages that show vault data (notes, files, passwords, contacts, projects, reminders, backup, share, profile).
const ADS_ENABLED = false;
const ADSENSE_CLIENT = "";
const ADSENSE_SLOT = "";
const ADS_PAGES = ["home", "notifications", "translate", "studio", "support", "status"];
let adsPlanFor = null;   // user id the cached plan check belongs to
let adsFree = false;
let adsScriptLoaded = false;

function adsConsentKey() { return "atlas-ads-consent"; }

async function adsCheckPlan() {
  if (!currentUser) return false;
  if (adsPlanFor === currentUser.id) return adsFree;
  let free = true;
  try {
    const up = await sb.from("user_plans").select("plan_id,expires_at").eq("user_id", currentUser.id).maybeSingle();
    if (!up.error && up.data) {
      const live = !up.data.expires_at || new Date(up.data.expires_at).getTime() > Date.now();
      free = !live || up.data.plan_id === "free";
    }
  } catch (e) { free = false; } // on error, show no ads
  adsPlanFor = currentUser.id;
  adsFree = free;
  return free;
}

function adsLoadScript(personalised) {
  if (adsScriptLoaded) return;
  adsScriptLoaded = true;
  window.adsbygoogle = window.adsbygoogle || [];
  if (!personalised) window.adsbygoogle.requestNonPersonalizedAds = 1;
  const s = document.createElement("script");
  s.async = true;
  s.crossOrigin = "anonymous";
  s.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + encodeURIComponent(ADSENSE_CLIENT);
  document.head.appendChild(s);
}

function adsFillSlot(slot) {
  if (slot.dataset.filled) return;
  slot.dataset.filled = "1";
  slot.innerHTML = "";
  slot.appendChild(mk("div", "ad-label", t("adLabel")));
  const ins = document.createElement("ins");
  ins.className = "adsbygoogle";
  ins.style.display = "block";
  ins.setAttribute("data-ad-client", ADSENSE_CLIENT);
  ins.setAttribute("data-ad-slot", ADSENSE_SLOT);
  ins.setAttribute("data-ad-format", "auto");
  ins.setAttribute("data-full-width-responsive", "true");
  slot.appendChild(ins);
  try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
}

function adsAskConsent(slot) {
  slot.innerHTML = "";
  slot.classList.remove("hidden");
  slot.classList.add("ad-consent");
  slot.appendChild(mk("p", "muted", t("adConsent")));
  const row = mk("div", "item-actions");
  [["adAllow", "1"], ["adLimited", "0"]].forEach(([k, v]) => {
    const b = mk("button", "ghost small", t(k));
    b.type = "button";
    b.addEventListener("click", () => { store(adsConsentKey(), v); slot.classList.remove("ad-consent"); slot.innerHTML = ""; adsOnPage(slot.dataset.adPage); });
    row.appendChild(b);
  });
  slot.appendChild(row);
}

async function adsOnPage(name) {
  const slot = document.querySelector('.ad-slot[data-ad-page="' + name + '"]');
  if (!slot) return;
  const show = ADS_ENABLED && ADSENSE_CLIENT && ADSENSE_SLOT && ADS_PAGES.includes(name) && currentUser && (await adsCheckPlan());
  if (!show) { slot.classList.add("hidden"); return; }
  const c = load(adsConsentKey());
  if (c !== "1" && c !== "0") return adsAskConsent(slot);
  adsLoadScript(c === "1");
  slot.classList.remove("hidden");
  adsFillSlot(slot);
}

function clearAdsState() { adsPlanFor = null; adsFree = false; }
