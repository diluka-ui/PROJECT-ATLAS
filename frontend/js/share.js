// Drive Share: end-to-end encrypted one-link file sharing (table public.shares).
// The file is encrypted in the browser with a random key; the key lives only in the link's #fragment,
// so the server never sees the key, the file name or the contents.
const SHARE_MAX = 4 * 1024 * 1024;
let shList = [];

function b64urlEnc(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function b64Enc(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

async function shareEncrypt(file) {
  const enc = new TextEncoder();
  const header = enc.encode(JSON.stringify({ name: file.name.slice(0, 100), type: file.type || "application/octet-stream" }));
  const body = new Uint8Array(await file.arrayBuffer());
  const plain = new Uint8Array(4 + header.length + body.length);
  new DataView(plain.buffer).setUint32(0, header.length);
  plain.set(header, 4);
  plain.set(body, 4 + header.length);
  const rawKey = crypto.getRandomValues(new Uint8Array(32));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await crypto.subtle.importKey("raw", rawKey, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plain));
  return { id: b64urlEnc(crypto.getRandomValues(new Uint8Array(16))), keyText: b64urlEnc(rawKey), iv: b64Enc(iv), ciphertext: b64Enc(ct) };
}

function shareBase() { return SITE_URL.replace(/\/?$/, "/") + "share.html"; }

async function createShare() {
  const file = $("sh-file").files[0];
  if (!file) return notice(t("shPick"));
  if (file.size > SHARE_MAX) return notice(t("shTooBig"));
  if (file.size === 0) return notice(t("shPick"));
  const hours = parseInt($("sh-exp").value, 10);
  const max = parseInt($("sh-max").value, 10) || null;
  $("sh-create").disabled = true;
  try {
    const e = await shareEncrypt(file);
    const { error } = await sb.from("shares").insert({
      id: e.id, label: $("sh-label").value.trim() || null, size: file.size, iv: e.iv, ciphertext: e.ciphertext,
      expires_at: new Date(Date.now() + hours * 3600 * 1000).toISOString(), max_downloads: max,
    });
    if (error) throw new Error(/SHARE_LIMIT/.test(error.message) ? t("shLimit") : error.message);
    const url = shareBase() + "#" + e.id + "." + e.keyText;
    await Vault.saveRecord("sharelink", { url, name: file.name }, e.id);
    $("sh-file").value = ""; $("sh-label").value = "";
    $("sh-result").classList.remove("hidden");
    $("sh-url").value = url;
    notice(t("shCreated"));
    await loadShares();
  } catch (err) { notice(t("shFail") + errText(err)); }
  finally { $("sh-create").disabled = false; }
}

async function loadShares() {
  if (!currentUser) return;
  const { data, error } = await sb.from("shares").select("id,label,size,expires_at,max_downloads,downloads,created_at").order("created_at", { ascending: false });
  if (error) return notice(error.message);
  shList = data || [];
  const links = {};
  if (Vault.isUnlocked()) (await Vault.listRecords("sharelink")).forEach((r) => { links[r.id] = r; });
  drawShares(links);
}

function drawShares(links) {
  const list = $("sh-list");
  if (!list) return;
  list.innerHTML = "";
  if (!shList.length) { list.appendChild(mk("li", "empty", t("shNone"))); return; }
  shList.forEach((s) => {
    const dead = new Date(s.expires_at) <= new Date() || (s.max_downloads && s.downloads >= s.max_downloads);
    const li = mk("li");
    const main = mk("div", "item-main");
    const rec = links[s.id];
    main.appendChild(mk("div", "item-title", s.label || (rec && rec.name) || s.id.slice(0, 6)));
    main.appendChild(mk("div", "item-sub", [
      fmtSize(s.size),
      t(dead ? "shEnded" : "shUntil", { d: fmtDate(s.expires_at) }),
      t("shDl", { n: s.downloads || 0, m: s.max_downloads || "∞" }),
    ].join(" · ")));
    const actions = mk("div", "item-actions");
    if (rec && !dead) {
      actions.appendChild(iconBtn(ICONS.copy, t("shCopy"), "", async () => {
        try { await navigator.clipboard.writeText(rec.url); notice(t("shCopied")); } catch (e) { prompt(t("shCopy"), rec.url); }
      }));
    }
    actions.appendChild(iconBtn(ICONS.trash, t("shRevoke"), "del", async () => {
      if (!confirm(t("shRevokeConfirm"))) return;
      const { error } = await sb.from("shares").delete().eq("id", s.id);
      if (error) return notice(error.message);
      try { await Vault.deleteRecord(s.id); } catch (e) {}
      await loadShares();
    }));
    li.append(main, actions);
    list.appendChild(li);
  });
}

function clearShareUI() {
  shList = [];
  if ($("sh-list")) $("sh-list").innerHTML = "";
  if ($("sh-url")) $("sh-url").value = "";
  if ($("sh-result")) $("sh-result").classList.add("hidden");
}

function initShare() {
  pageHooks.share = () => { loadShares(); };
  $("sh-create").addEventListener("click", createShare);
  $("sh-copy").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText($("sh-url").value); notice(t("shCopied")); } catch (e) { $("sh-url").select(); }
  });
}
