const API_URL = "http://127.0.0.1:8000";
const SUPABASE_URL = "https://xhylsqklstulpyjffeod.supabase.co";
const SUPABASE_KEY = "sb_publishable_0JULiVNL3jNJ6zJi6i7DgQ_3iieOtEL";

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const $ = (id) => document.getElementById(id);
const notice = (msg) => { $("notice").textContent = msg || ""; };

let currentUser = null;

// Tabs
document.querySelectorAll(".tab[data-tab]").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab[data-tab]").forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    const isLogin = tab.dataset.tab === "login";
    $("login-form").classList.toggle("hidden", !isLogin);
    $("register-form").classList.toggle("hidden", isLogin);
    notice("");
  });
});

// Register
$("register-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  notice("Creating account...");
  const { error } = await sb.auth.signUp({
    email: $("reg-email").value.trim(),
    password: $("reg-password").value,
    options: { data: { full_name: $("reg-name").value.trim() } },
  });
  if (error) return notice(error.message);
  notice("Account created. Check your email to confirm, then login.");
  e.target.reset();
});

// Login
$("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  notice("Logging in...");
  const { error } = await sb.auth.signInWithPassword({
    email: $("login-email").value.trim(),
    password: $("login-password").value,
  });
  if (error) return notice(error.message);
  notice("");
  e.target.reset();
});

// Logout
$("logout-btn").addEventListener("click", async () => {
  await sb.auth.signOut();
});

// Views
async function showView(session) {
  const loggedIn = !!session;
  $("auth-view").classList.toggle("hidden", loggedIn);
  $("home-view").classList.toggle("hidden", !loggedIn);

  if (!loggedIn) {
    Vault.lock();
    currentUser = null;
    return;
  }
  notice("");
  currentUser = session.user;
  $("user-email").textContent = session.user.email;
  const { data, error } = await sb
    .from("profiles")
    .select("full_name")
    .eq("id", session.user.id)
    .maybeSingle();
  $("user-name").textContent = (!error && data && data.full_name) || session.user.email;
  await refreshVaultUI();
}

async function refreshVaultUI() {
  if (!Vault.isSupported()) {
    $("vault-msg").textContent = "This browser does not support secure device storage.";
    $("vault-btn").disabled = true;
    return;
  }
  const unlocked = Vault.isUnlocked();
  $("vault-lock").classList.toggle("hidden", unlocked);
  $("vault-open").classList.toggle("hidden", !unlocked);
  if (unlocked) return renderNotes();

  const exists = await Vault.hasVault(currentUser.id);
  $("vault-btn").textContent = exists ? "Unlock vault" : "Create vault";
  $("vault-msg").textContent = exists
    ? "Enter your vault password."
    : "Create a vault password (min 8). If you forget it, your notes cannot be recovered.";
}

async function renderNotes() {
  const list = $("notes");
  list.innerHTML = "";
  const notes = await Vault.listNotes();
  notes.forEach((n) => {
    const li = document.createElement("li");
    const span = document.createElement("span");
    span.textContent = n.text;
    const del = document.createElement("button");
    del.textContent = "✕";
    del.addEventListener("click", async () => {
      await Vault.deleteNote(n.id);
      renderNotes();
    });
    li.append(span, del);
    list.appendChild(li);
  });
}

$("vault-btn").addEventListener("click", async () => {
  const pass = $("vault-pass").value;
  if (pass.length < 8) return notice("Vault password must be at least 8 characters.");
  try {
    const exists = await Vault.hasVault(currentUser.id);
    if (exists) await Vault.unlock(currentUser.id, pass);
    else await Vault.create(currentUser.id, pass);
    $("vault-pass").value = "";
    notice("");
    refreshVaultUI();
  } catch (e) {
    notice(e.message);
  }
});

$("note-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  await Vault.addNote($("note-text").value);
  $("note-text").value = "";
  renderNotes();
});

$("lock-btn").addEventListener("click", () => {
  Vault.lock();
  refreshVaultUI();
});

sb.auth.onAuthStateChange((_event, session) => {
  setTimeout(() => showView(session), 0);
});

// Backend health indicator
async function checkServer() {
  const dot = $("dot");
  const text = $("status-text");
  try {
    const res = await fetch(API_URL + "/health");
    const data = await res.json();
    if (res.ok && data.status === "ok") {
      dot.className = "dot ok";
      text.textContent = "Server online";
      return;
    }
    throw new Error("bad response");
  } catch (err) {
    dot.className = "dot err";
    text.textContent = "Server offline";
  }
}
checkServer();

// ---- Optional encrypted cloud backup ----
$("backup-btn").addEventListener("click", async () => {
  if (!currentUser || !Vault.isUnlocked()) return;
  notice("Backing up...");
  try {
    const blob = await Vault.exportBackup();
    const { data, error } = await sb
      .from("backups")
      .insert({
        user_id: currentUser.id,
        device_label: navigator.platform || "device",
        encrypted_blob: blob,
      })
      .select("id")
      .single();
    if (error) throw error;

    // Keep only the newest backup
    const del = await sb
      .from("backups")
      .delete()
      .eq("user_id", currentUser.id)
      .neq("id", data.id);
    if (del.error) throw del.error;

    notice("Backup saved (encrypted).");
  } catch (e) {
    notice("Backup failed: " + (e.message || e));
  }
});

$("restore-btn").addEventListener("click", async () => {
  if (!currentUser || !Vault.isUnlocked()) return;
  const pass = $("restore-pass").value;
  if (!pass) return notice("Enter the vault password used for the backup.");
  notice("Restoring...");
  try {
    const { data, error } = await sb
      .from("backups")
      .select("encrypted_blob")
      .eq("user_id", currentUser.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    if (!data) return notice("No backup found.");

    const added = await Vault.importBackup(data.encrypted_blob, pass);
    $("restore-pass").value = "";
    await renderNotes();
    notice("Restored. New notes added: " + added);
  } catch (e) {
    notice("Restore failed: " + (e.message || e));
  }
});