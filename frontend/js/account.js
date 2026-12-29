// Your data: export everything (plain JSON) and delete the account.
async function exportAllData() {
  if (!Vault.isUnlocked()) return notice(t("accNeedUnlock"));
  if (!confirm(t("accExportWarn"))) return;
  const [notes, passwords, contacts, projects, tasks, reminders] = await Promise.all([
    Vault.listNotes(), Vault.listPasswords(), Vault.listRecords("contact"),
    Vault.listRecords("project"), Vault.listRecords("task"), Vault.listRecords("reminder"),
  ]);
  const payload = {
    app: "PROJECT-ATLAS",
    exported: new Date().toISOString(),
    account: currentUser.email,
    notes, passwords, contacts, projects, tasks, reminders,
  };
  downloadText("atlas-export-" + new Date().toISOString().slice(0, 10) + ".json", JSON.stringify(payload, null, 2), "application/json");
}

async function removeAllCloudFiles(uid) {
  for (let i = 0; i < 20; i++) { // up to 20 x 1000 files
    const list = await sb.storage.from(BUCKET).list(uid, { limit: 1000 });
    if (list.error || !list.data || !list.data.length) return;
    const rm = await sb.storage.from(BUCKET).remove(list.data.map((f) => uid + "/" + f.name));
    if (rm.error) throw rm.error;
  }
}

async function deleteAccount() {
  if ($("acc-del-input").value.trim() !== "DELETE") return notice(t("accDelType"));
  if (!confirm(t("accDelConfirm"))) return;

  const uid = currentUser.id;
  $("acc-delete").disabled = true;
  try {
    // Check first: the owner account cannot be deleted, and files must not be removed in that case.
    const adm = await sb.rpc("is_billing_admin");
    if (adm.data === true) throw new Error("ADMIN_ACCOUNT");
    await removeAllCloudFiles(uid);
    const { error } = await sb.rpc("delete_my_account");
    if (error) throw error;
  } catch (e) {
    $("acc-delete").disabled = false;
    return notice(String(e.message || e).includes("ADMIN_ACCOUNT") ? t("accAdmin") : t("accDelFail") + errText(e));
  }

  try { Vault.lock(); } catch (e) {}
  try { indexedDB.deleteDatabase("atlas-" + uid); } catch (e) {}
  try { localStorage.removeItem("atlas-autobackup-" + uid); } catch (e) {}
  try { await sb.auth.signOut(); } catch (e) { try { await sb.auth.signOut({ scope: "local" }); } catch (e2) {} }
  $("acc-del-input").value = "";
  notice(t("accDeleted"));
}

function initAccount() {
  $("acc-export").addEventListener("click", exportAllData);
  $("acc-del-input").addEventListener("input", () => {
    $("acc-delete").disabled = $("acc-del-input").value.trim() !== "DELETE";
  });
  $("acc-delete").addEventListener("click", deleteAccount);
}
