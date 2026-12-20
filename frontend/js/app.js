const API_URL = "http://127.0.0.1:8000";

// Tab switching
document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    const isLogin = tab.dataset.tab === "login";
    document.getElementById("login-form").classList.toggle("hidden", !isLogin);
    document.getElementById("register-form").classList.toggle("hidden", isLogin);
  });
});

// Auth is not connected yet (Supabase Auth comes later)
document.querySelectorAll(".form").forEach((form) => {
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    document.getElementById("notice").textContent =
      "Authentication is not connected yet.";
  });
});

// Backend health indicator
async function checkServer() {
  const dot = document.getElementById("dot");
  const text = document.getElementById("status-text");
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