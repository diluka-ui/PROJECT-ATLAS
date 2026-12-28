// Translate and Studio: text goes to the PROJECT-ATLAS backend, which calls Gemini.
async function callAi(path, body) {
  const { data } = await sb.auth.getSession();
  const token = data && data.session && data.session.access_token;
  if (!token) throw new Error("Not signed in");
  const res = await fetch(API_URL + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    body: JSON.stringify(body),
  });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) {
    const d = out.detail;
    throw new Error(typeof d === "string" ? d : "HTTP " + res.status);
  }
  return out;
}

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); notice(t("copied")); }
  catch (e) { notice(t("pwCopyFail")); }
}

function initAi() {
  $("tr-swap").addEventListener("click", () => {
    const s = $("tr-source").value, g = $("tr-target").value;
    $("tr-source").value = g;
    $("tr-target").value = s === "auto" ? (g === "en" ? "si" : "en") : s;
  });

  $("tr-go").addEventListener("click", async () => {
    const text = $("tr-input").value.trim();
    if (!text) return;
    const out = $("tr-out");
    $("tr-go").disabled = true;
    out.classList.remove("hidden");
    out.textContent = t("aiBusy");
    $("tr-copy").classList.add("hidden");
    try {
      const r = await callAi("/translate", { text, source: $("tr-source").value, target: $("tr-target").value });
      out.textContent = r.translation;
      $("tr-copy").classList.remove("hidden");
    } catch (e) { out.textContent = t("aiFail") + errText(e); }
    finally { $("tr-go").disabled = false; }
  });
  $("tr-copy").addEventListener("click", () => copyText($("tr-out").textContent));

  $("st-go").addEventListener("click", async () => {
    const text = $("st-input").value.trim();
    if (!text) return;
    const out = $("st-out");
    $("st-go").disabled = true;
    out.classList.remove("hidden");
    out.textContent = t("aiBusy");
    $("st-copy").classList.add("hidden");
    $("st-note").classList.add("hidden");
    try {
      const r = await callAi("/studio", { text, task: $("st-task").value, tone: $("st-tone").value, language: $("st-lang").value });
      out.textContent = r.result;
      $("st-copy").classList.remove("hidden");
      $("st-note").classList.remove("hidden");
    } catch (e) { out.textContent = t("aiFail") + errText(e); }
    finally { $("st-go").disabled = false; }
  });
  $("st-copy").addEventListener("click", () => copyText($("st-out").textContent));
  $("st-note").addEventListener("click", async () => {
    if (!Vault.isUnlocked()) return notice(t("stLocked"));
    const text = $("st-out").textContent;
    await Vault.addNote({ title: "Studio", text, pinned: false });
    await renderNotes();
    notice(t("stSaved"));
  });
}
