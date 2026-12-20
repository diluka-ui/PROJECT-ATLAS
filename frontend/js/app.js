const API_URL = "http://127.0.0.1:8000";
const SUPABASE_URL = "https://xhylsqklstulpyjffeod.supabase.co";
const SUPABASE_KEY = "sb_publishable_0JULiVNL3jNJ6zJi6i7DgQ_3iieOtEL";

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const $ = (id) => document.getElementById(id);
const notice = (msg) => { $("notice").textContent = msg || ""; };

// Tabs
document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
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

// Show the right view based on session
async function showView(session) {
  const loggedIn = !!session;
  $("auth-view").classList.toggle("hidden", loggedIn);
  $("home-view").classList.toggle("hidden", !loggedIn);
  if (!loggedIn) return;

  $("user-email").textContent = session.user.email;
  const { data, error } = await sb
    .from("profiles")
    .select("full_name")
    .eq("id", session.user.id)
    .maybeSingle();
  $("user-name").textContent = (!error && data && data.full_name) || session.user.email;
}

sb.auth.onAuthStateChange((_event, session) => {
  // Defer to avoid calling Supabase inside the auth callback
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