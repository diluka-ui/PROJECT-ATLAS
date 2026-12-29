// Contacts, Projects/Tasks, Reminders. All data lives in the encrypted vault ("records" store).
// Functions only; app.js calls initApps() once at start (it provides $, t, notice, Vault, iconBtn, ICONS ...).

function mk(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

function applyGates() {
  const u = Vault.isUnlocked();
  document.querySelectorAll("[data-gate-locked]").forEach((e) => e.classList.toggle("hidden", u));
  document.querySelectorAll("[data-gate-open]").forEach((e) => e.classList.toggle("hidden", !u));
}

// ---------- Contacts ----------
let ctCache = [];
let editingCt = null;

async function renderContacts() {
  if (!Vault.isUnlocked()) return;
  ctCache = (await Vault.listRecords("contact")).sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
  drawContacts();
}

function setCtFormMode() {
  $("ct-save").textContent = editingCt ? t("ctUpdate") : t("ctSave");
  $("ct-cancel").classList.toggle("hidden", !editingCt);
}

function resetCtForm() {
  editingCt = null;
  ["ct-name", "ct-phone", "ct-email", "ct-org", "ct-note"].forEach((id) => { $(id).value = ""; });
  setCtFormMode();
}

function drawContacts() {
  const q = $("ct-search").value.trim().toLowerCase();
  const list = $("ct-list");
  list.innerHTML = "";
  const shown = ctCache.filter((c) => !q || [c.name, c.phone, c.email, c.org].join(" ").toLowerCase().includes(q));
  if (!shown.length) {
    list.appendChild(mk("li", "empty", t(ctCache.length ? "noMatch" : "ctNone")));
    return;
  }
  shown.forEach((c) => {
    const li = mk("li");
    const main = mk("div", "item-main");
    main.appendChild(mk("div", "item-title", c.name));
    if (c.org) main.appendChild(mk("div", "item-sub", c.org));
    if (c.phone) {
      const a = mk("a", "item-text", c.phone);
      a.href = "tel:" + c.phone.replace(/[^\d+]/g, "");
      main.appendChild(a);
    }
    if (c.email) {
      const a = mk("a", "item-text", c.email);
      a.href = "mailto:" + encodeURIComponent(c.email).replace(/%40/g, "@");
      main.appendChild(a);
    }
    if (c.note) main.appendChild(mk("div", "item-sub", c.note));

    const actions = mk("div", "item-actions");
    actions.append(
      iconBtn(ICONS.edit, t("edit"), "", () => {
        editingCt = c.id;
        $("ct-name").value = c.name; $("ct-phone").value = c.phone || ""; $("ct-email").value = c.email || "";
        $("ct-org").value = c.org || ""; $("ct-note").value = c.note || "";
        setCtFormMode();
        $("ct-form").scrollIntoView({ behavior: "smooth", block: "center" });
      }),
      iconBtn(ICONS.trash, t("delete"), "del", async () => {
        if (!confirm(t("ctDelConfirm"))) return;
        await Vault.deleteRecord(c.id);
        if (editingCt === c.id) resetCtForm();
        await renderContacts();
      })
    );
    li.append(main, actions);
    list.appendChild(li);
  });
}

function vcardEscape(v) {
  return String(v || "").replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");
}

function contactsToVcf(list) {
  return list.map((c) => [
    "BEGIN:VCARD", "VERSION:3.0",
    "FN:" + vcardEscape(c.name),
    c.org ? "ORG:" + vcardEscape(c.org) : "",
    c.phone ? "TEL:" + vcardEscape(c.phone) : "",
    c.email ? "EMAIL:" + vcardEscape(c.email) : "",
    c.note ? "NOTE:" + vcardEscape(c.note) : "",
    "END:VCARD",
  ].filter(Boolean).join("\r\n")).join("\r\n") + "\r\n";
}

function downloadText(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = mk("a");
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ---------- Projects and tasks ----------
let pjCache = [];
let tkCache = [];
let openPj = null;
const NEXT_STATUS = { todo: "doing", doing: "done", done: "todo" };

async function renderProjects() {
  if (!Vault.isUnlocked()) return;
  pjCache = (await Vault.listRecords("project")).sort((a, b) => b.created - a.created);
  tkCache = await Vault.listRecords("task");
  if (openPj && !pjCache.some((p) => p.id === openPj)) openPj = null;
  drawProjects();
}

function pjStats(id) {
  const tasks = tkCache.filter((x) => x.projectId === id);
  return { n: tasks.length, d: tasks.filter((x) => x.status === "done").length };
}

function drawProjects() {
  $("pj-main").classList.toggle("hidden", !!openPj);
  $("pj-detail").classList.toggle("hidden", !openPj);

  if (!openPj) {
    const list = $("pj-list");
    list.innerHTML = "";
    if (!pjCache.length) { list.appendChild(mk("li", "empty", t("pjNone"))); return; }
    pjCache.forEach((p) => {
      const st = pjStats(p.id);
      const li = mk("li", "clickable");
      const main = mk("div", "item-main");
      main.appendChild(mk("div", "item-title", p.name));
      main.appendChild(mk("div", "item-sub", t("pjProgress", { d: st.d, n: st.n })));
      const actions = mk("div", "item-actions");
      actions.appendChild(iconBtn(ICONS.trash, t("delete"), "del", async (e) => {
        e.stopPropagation();
        if (!confirm(t("pjDelConfirm"))) return;
        for (const x of tkCache.filter((k) => k.projectId === p.id)) await Vault.deleteRecord(x.id);
        await Vault.deleteRecord(p.id);
        await renderProjects();
      }));
      li.append(main, actions);
      li.addEventListener("click", () => { openPj = p.id; drawProjects(); });
      list.appendChild(li);
    });
    return;
  }

  const p = pjCache.find((x) => x.id === openPj);
  const st = pjStats(openPj);
  $("pj-title").textContent = p.name;
  $("pj-bar").style.width = st.n ? Math.round((st.d / st.n) * 100) + "%" : "0";
  $("pj-bar").dataset.s = st.n && st.d === st.n ? "4" : "3";
  $("pj-progress").textContent = t("pjProgress", { d: st.d, n: st.n });

  const list = $("tk-list");
  list.innerHTML = "";
  const tasks = tkCache.filter((x) => x.projectId === openPj).sort((a, b) => a.created - b.created);
  if (!tasks.length) { list.appendChild(mk("li", "empty", t("tkNone"))); return; }
  tasks.forEach((k) => {
    const li = mk("li", k.status === "done" ? "done" : "");
    const main = mk("div", "item-main");
    main.appendChild(mk("div", "item-title", k.title));
    const sub = t("ts_" + k.status) + (k.due ? " · " + t("tkDue", { d: k.due }) : "");
    main.appendChild(mk("div", "item-sub", sub));
    const actions = mk("div", "item-actions");
    const b = mk("button", "ghost small", t("tkNext"));
    b.type = "button";
    b.addEventListener("click", async () => {
      await Vault.saveRecord("task", { projectId: k.projectId, title: k.title, due: k.due, status: NEXT_STATUS[k.status] }, k.id);
      await renderProjects();
    });
    actions.append(b, iconBtn(ICONS.trash, t("delete"), "del", async () => {
      if (!confirm(t("tkDelConfirm"))) return;
      await Vault.deleteRecord(k.id);
      await renderProjects();
    }));
    li.append(main, actions);
    list.appendChild(li);
  });
}

// ---------- Reminders ----------
let rmCache = [];
let rmLoaded = false;
const rmToasted = new Set();
let dueTimer = null;

async function loadReminders() {
  if (!Vault.isUnlocked()) return;
  rmCache = await Vault.listRecords("reminder");
  rmLoaded = true;
}

async function renderReminders() {
  await loadReminders();
  drawReminders();
  drawDue();
}

function fmtDue(ms) { return new Date(ms).toLocaleString(); }

function drawReminders() {
  const list = $("rm-list");
  list.innerHTML = "";
  const open = rmCache.filter((r) => !r.done).sort((a, b) => a.due - b.due);
  const done = rmCache.filter((r) => r.done).sort((a, b) => b.due - a.due).slice(0, 10);
  if (!open.length && !done.length) { list.appendChild(mk("li", "empty", t("rmNone"))); return; }
  [...open, ...done].forEach((r) => {
    const li = mk("li", r.done ? "done" : r.due <= Date.now() ? "overdue" : "");
    const main = mk("div", "item-main");
    main.appendChild(mk("div", "item-title", r.title));
    main.appendChild(mk("div", "item-sub", fmtDue(r.due)));
    const actions = mk("div", "item-actions");
    if (!r.done) {
      const b = mk("button", "ghost small", t("rmMarkDone"));
      b.type = "button";
      b.addEventListener("click", () => completeReminder(r));
      actions.appendChild(b);
    }
    actions.appendChild(iconBtn(ICONS.trash, t("delete"), "del", async () => {
      if (!confirm(t("rmDelConfirm"))) return;
      await Vault.deleteRecord(r.id);
      await renderReminders();
    }));
    li.append(main, actions);
    list.appendChild(li);
  });
}

async function completeReminder(r) {
  await Vault.saveRecord("reminder", { title: r.title, due: r.due, done: true }, r.id);
  await renderReminders();
}

function drawDue() {
  const due = rmCache.filter((r) => !r.done && r.due <= Date.now()).sort((a, b) => a.due - b.due);
  $("due-box").classList.toggle("hidden", !due.length || !Vault.isUnlocked());
  const list = $("due-list");
  list.innerHTML = "";
  due.forEach((r) => {
    const li = mk("li", "overdue");
    const main = mk("div", "item-main");
    main.appendChild(mk("div", "item-title", r.title));
    main.appendChild(mk("div", "item-sub", fmtDue(r.due)));
    const actions = mk("div", "item-actions");
    const b = mk("button", "ghost small", t("rmMarkDone"));
    b.type = "button";
    b.addEventListener("click", () => completeReminder(r));
    actions.appendChild(b);
    li.append(main, actions);
    list.appendChild(li);
  });
}

async function checkDueReminders() {
  if (!Vault.isUnlocked()) return;
  if (!rmLoaded) await loadReminders();
  const due = rmCache.filter((r) => !r.done && r.due <= Date.now());
  due.forEach((r) => {
    if (rmToasted.has(r.id)) return;
    rmToasted.add(r.id);
    notice(t("rmDueToast", { t: r.title }));
  });
  drawDue();
}

// ---------- Shared hooks used by app.js ----------
async function refreshAppsAfterUnlock() {
  applyGates();
  await renderContacts();
  await renderProjects();
  await loadReminders();
  drawReminders();
  await checkDueReminders();
}

function clearAppsUI() {
  ctCache = []; pjCache = []; tkCache = []; rmCache = []; rmLoaded = false; openPj = null; rmToasted.clear();
  ["ct-list", "pj-list", "tk-list", "rm-list", "due-list"].forEach((id) => { $(id).innerHTML = ""; });
  $("due-box").classList.add("hidden");
  resetCtForm();
  $("ct-search").value = "";
  applyGates();
  if (typeof clearBackupUI === "function") clearBackupUI();
  if (typeof clearShareUI === "function") clearShareUI();
  if (typeof clearAdsState === "function") clearAdsState();
}

function rerenderApps() {
  if (!Vault.isUnlocked()) { applyGates(); return; }
  setCtFormMode();
  drawContacts(); drawProjects(); drawReminders(); drawDue();
  if (typeof drawBackups === "function") drawBackups();
}

function initApps() {
  pageHooks.contacts = renderContacts;
  pageHooks.projects = renderProjects;
  pageHooks.reminders = renderReminders;

  $("ct-search").addEventListener("input", drawContacts);
  $("ct-cancel").addEventListener("click", resetCtForm);
  $("ct-export").addEventListener("click", () => {
    if (!ctCache.length) return notice(t("ctNone"));
    downloadText("atlas-contacts.vcf", contactsToVcf(ctCache), "text/vcard");
  });
  $("ct-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = $("ct-name").value.trim();
    if (!name || !Vault.isUnlocked()) return;
    const data = {
      name, phone: $("ct-phone").value.trim(), email: $("ct-email").value.trim(),
      org: $("ct-org").value.trim(), note: $("ct-note").value.trim(),
    };
    try {
      await Vault.saveRecord("contact", data, editingCt);
      resetCtForm();
      await renderContacts();
    } catch (err) { notice(errText(err)); }
  });

  $("pj-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = $("pj-name").value.trim();
    if (!name || !Vault.isUnlocked()) return;
    await Vault.saveRecord("project", { name });
    $("pj-name").value = "";
    await renderProjects();
  });
  $("pj-back").addEventListener("click", () => { openPj = null; drawProjects(); });
  $("tk-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = $("tk-title").value.trim();
    if (!title || !openPj || !Vault.isUnlocked()) return;
    await Vault.saveRecord("task", { projectId: openPj, title, due: $("tk-due").value || "", status: "todo" });
    $("tk-title").value = ""; $("tk-due").value = "";
    await renderProjects();
  });

  $("rm-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = $("rm-title").value.trim();
    const due = new Date($("rm-due").value).getTime();
    if (!title || !Number.isFinite(due) || !Vault.isUnlocked()) return;
    await Vault.saveRecord("reminder", { title, due, done: false });
    $("rm-title").value = ""; $("rm-due").value = "";
    await renderReminders();
    await checkDueReminders();
  });

  clearInterval(dueTimer);
  dueTimer = setInterval(() => { if (!document.hidden) checkDueReminders(); }, 30000);
}
