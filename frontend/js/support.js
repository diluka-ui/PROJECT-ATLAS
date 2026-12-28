// Support (FAQ, tickets, admin replies) and Status (live checks).
let spAdmin = false;

async function loadSupport() {
  if (!currentUser) return;
  const { data, error } = await sb.from("support_tickets")
    .select("id,subject,message,status,reply,created_at").order("created_at", { ascending: false }).limit(20);
  const list = $("sp-list");
  list.innerHTML = "";
  const rows = error ? [] : data || [];
  if (!rows.length) list.appendChild(mk("li", "empty", t("spNone")));
  rows.forEach((r) => {
    const li = mk("li");
    const main = mk("div", "item-main");
    main.appendChild(mk("div", "item-title", r.subject));
    main.appendChild(mk("div", "item-text", r.message));
    main.appendChild(mk("div", "item-sub", fmtDate(r.created_at) + " · " + t(r.status === "answered" ? "spAnswered" : "spOpen")));
    if (r.reply) main.appendChild(mk("div", "reply-box", t("spYou") + " " + r.reply));
    li.appendChild(main);
    list.appendChild(li);
  });

  const adm = await sb.rpc("is_billing_admin");
  spAdmin = adm.data === true;
  $("sp-admin-box").classList.toggle("hidden", !spAdmin);
  if (spAdmin) await loadAdminTickets();
}

async function loadAdminTickets() {
  const { data, error } = await sb.rpc("admin_list_tickets");
  const list = $("sp-admin-list");
  list.innerHTML = "";
  const rows = error ? [] : data || [];
  if (!rows.length) list.appendChild(mk("li", "empty", t("spNone")));
  rows.forEach((r) => {
    const li = mk("li");
    const box = mk("div", "stack");
    box.appendChild(mk("div", "item-title", r.email + " — " + r.subject));
    box.appendChild(mk("div", "item-text", r.message));
    box.appendChild(mk("div", "item-sub", fmtDate(r.created_at)));
    const ta = mk("textarea");
    ta.rows = 2; ta.maxLength = 2000; ta.placeholder = t("spReplyPh");
    const b = mk("button", "ghost small", t("spReply"));
    b.type = "button";
    b.addEventListener("click", async () => {
      const text = ta.value.trim();
      if (!text) return;
      b.disabled = true;
      const res = await sb.rpc("admin_reply_ticket", { p_id: r.id, p_reply: text });
      if (res.error) { b.disabled = false; return notice(res.error.message); }
      await loadSupport();
    });
    box.append(ta, b);
    li.appendChild(box);
    list.appendChild(li);
  });
}

// ---------- Status ----------
function statusRow(name, state, detail) {
  const li = mk("li");
  const k = mk("span", "cc-key");
  k.append(mk("span", "dot " + state), document.createTextNode(name));
  li.append(k, mk("span", "cc-val", detail || ""));
  return li;
}

async function timed(fn) {
  const t0 = performance.now();
  try { await fn(); return { ok: true, ms: Math.round(performance.now() - t0) }; }
  catch (e) { return { ok: false, ms: Math.round(performance.now() - t0) }; }
}

async function fetchWithTimeout(url, opts, ms) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try { return await fetch(url, { ...opts, signal: ctl.signal }); }
  finally { clearTimeout(timer); }
}

let statusRun = 0;
async function runStatus() {
  const run = ++statusRun;
  const list = $("status-list");
  $("status-summary").textContent = t("stChecking");
  list.innerHTML = "";
  const rows = {
    web: statusRow(t("stWebsite"), "ok", "OK"),
    db: statusRow(t("stDatabase"), "wait", "..."),
    auth: statusRow(t("stAuth"), "wait", "..."),
    api: statusRow(t("stApi"), "wait", "..."),
  };
  Object.values(rows).forEach((r) => list.appendChild(r));
  const set = (key, name, state, detail) => {
    if (run !== statusRun) return;
    const row = statusRow(name, state, detail);
    rows[key].replaceWith(row);
    rows[key] = row;
  };

  const wake = setTimeout(() => set("api", t("stApi"), "wait", t("stApiWake")), 3000);
  const results = await Promise.all([
    timed(async () => {
      const r = await sb.from("plans").select("id").limit(1);
      if (r.error) throw r.error;
    }).then((r) => { set("db", t("stDatabase"), r.ok ? "ok" : "bad", r.ok ? r.ms + " ms" : "error"); return r.ok; }),
    timed(async () => {
      const r = await fetchWithTimeout(SUPABASE_URL + "/auth/v1/health", { headers: { apikey: SUPABASE_KEY } }, 15000);
      if (!r.ok) throw new Error("HTTP " + r.status);
    }).then((r) => { set("auth", t("stAuth"), r.ok ? "ok" : "bad", r.ok ? r.ms + " ms" : "error"); return r.ok; }),
    (async () => {
      const t0 = performance.now();
      try {
        const r = await fetchWithTimeout(API_URL + "/health", {}, 70000);
        if (!r.ok) throw new Error("HTTP " + r.status);
        const j = await r.json().catch(() => ({}));
        const ms = Math.round(performance.now() - t0);
        set("api", t("stApi"), "ok", ms + " ms" + (j.version ? " · " + t("stVersion", { v: j.version }) : ""));
        return true;
      } catch (e) {
        set("api", t("stApi"), "bad", "error");
        return false;
      } finally { clearTimeout(wake); }
    })(),
  ]);
  if (run !== statusRun) return;
  $("status-summary").textContent = results.every(Boolean) ? t("stAllOk") : t("stIssues");
}

function initSupport() {
  pageHooks.support = loadSupport;
  pageHooks.status = runStatus;
  $("status-recheck").addEventListener("click", runStatus);

  $("sp-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const subject = $("sp-subject").value.trim();
    const message = $("sp-message").value.trim();
    if (!subject || !message) return;
    $("sp-send").disabled = true;
    const { error } = await sb.from("support_tickets").insert({ subject, message });
    $("sp-send").disabled = false;
    if (error) return notice(String(error.message).includes("TICKET_LIMIT") ? t("spLimit") : error.message);
    $("sp-subject").value = ""; $("sp-message").value = "";
    notice(t("spSent"));
    await loadSupport();
  });
}
