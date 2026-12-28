// Backup Vault: encrypted snapshots in the cloud (table public.snapshots, newest 8 kept per user).
let bkList = [];
let bkAutoRan = false;

function bkAutoKey() { return "atlas-autobackup-" + (currentUser ? currentUser.id : ""); }

async function loadBackups() {
  if (!currentUser) return;
  const { data, error } = await sb.from("snapshots").select("id,label,device_label,size,created_at").order("created_at", { ascending: false });
  if (error) return notice(error.message);
  bkList = data || [];
  drawBackups();
}

function drawBackups() {
  const list = $("bk-list");
  if (!list) return;
  list.innerHTML = "";
  $("bk-last").textContent = bkList.length ? t("bkLast", { d: fmtDate(bkList[0].created_at) }) : t("bkNever");
  if (!bkList.length) { list.appendChild(mk("li", "empty", t("bkNone"))); return; }
  bkList.forEach((b) => {
    const li = mk("li");
    const main = mk("div", "item-main");
    main.appendChild(mk("div", "item-title", fmtDate(b.created_at) + (b.label ? " · " + b.label : "")));
    main.appendChild(mk("div", "item-sub", [b.device_label, fmtSize(b.size)].filter(Boolean).join(" · ")));
    const actions = mk("div", "item-actions");
    const r = mk("button", "ghost small", t("bkRestore"));
    r.type = "button";
    r.addEventListener("click", () => restoreBackup(b.id));
    actions.append(r, iconBtn(ICONS.trash, t("bkDelete"), "del", async () => {
      if (!confirm(t("bkDelConfirm"))) return;
      const { error } = await sb.from("snapshots").delete().eq("id", b.id);
      if (error) return notice(error.message);
      await loadBackups();
    }));
    li.append(main, actions);
    list.appendChild(li);
  });
}

async function backupNow(auto) {
  const { blob, counts } = await Vault.exportSnapshot();
  if (blob.length > 1000000) throw new Error(t("bkTooBig"));
  const { error } = await sb.from("snapshots").insert({
    label: auto ? "auto" : ($("bk-label").value.trim() || null),
    device_label: deviceLabel(),
    size: blob.length,
    encrypted_blob: blob,
  });
  if (error) throw new Error(error.message);
  await loadBackups();
  return counts.notes + counts.passwords + counts.records;
}

async function restoreBackup(id) {
  if (!Vault.isUnlocked() || !confirm(t("bkRestoreConfirm"))) return;
  const { data, error } = await sb.from("snapshots").select("encrypted_blob").eq("id", id).maybeSingle();
  if (error || !data) return notice(error ? error.message : "Not found");
  try {
    const res = await Vault.importSnapshot(data.encrypted_blob, $("bk-pass").value);
    $("bk-pass").value = "";
    await refreshVaultUI();
    notice(t("bkRestored", { a: res.added, u: res.updated }));
  } catch (e) { notice(errText(e)); }
}

async function maybeAutoBackup() {
  if (bkAutoRan || !currentUser || !Vault.isUnlocked()) return;
  if (load(bkAutoKey()) !== "1") return;
  bkAutoRan = true;
  try {
    await loadBackups();
    const last = bkList.length ? new Date(bkList[0].created_at).getTime() : 0;
    if (Date.now() - last < 24 * 3600 * 1000) return;
    await backupNow(true);
    notice(t("bkAutoDone"));
  } catch (e) { /* silent: the user can run a manual backup */ }
}

function clearBackupUI() {
  bkList = [];
  bkAutoRan = false;
  if ($("bk-list")) $("bk-list").innerHTML = "";
  if ($("bk-pass")) $("bk-pass").value = "";
}

function initBackup() {
  pageHooks.backup = () => {
    $("bk-auto").checked = load(bkAutoKey()) === "1";
    loadBackups();
  };
  $("bk-auto").addEventListener("change", () => store(bkAutoKey(), $("bk-auto").checked ? "1" : "0"));
  $("bk-now").addEventListener("click", async () => {
    if (!Vault.isUnlocked()) return;
    $("bk-now").disabled = true;
    try {
      const n = await backupNow(false);
      $("bk-label").value = "";
      notice(t("bkDone", { n }));
    } catch (e) { notice(t("bkFail") + errText(e)); }
    finally { $("bk-now").disabled = false; }
  });
}
