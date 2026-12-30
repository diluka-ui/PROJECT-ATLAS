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

// Shrinks a photo on the device (max 1600 px, JPEG) so the upload stays small. Returns base64 without the data: prefix.
async function shrinkImage(file) {
  let bmp;
  try { bmp = await createImageBitmap(file); } catch (e) { throw new Error(t("trImgBad")); }
  let max = 1600, q = 0.82;
  for (let i = 0; i < 6; i++) {
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(bmp.width * k));
    c.height = Math.max(1, Math.round(bmp.height * k));
    const g = c.getContext("2d");
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(bmp, 0, 0, c.width, c.height);
    const url = c.toDataURL("image/jpeg", q);
    const b64 = url.slice(url.indexOf(",") + 1);
    if (b64.length <= 1900000) { if (bmp.close) bmp.close(); return b64; }
    max = Math.round(max * 0.75); q = Math.max(0.5, q - 0.08);
  }
  throw new Error(t("trImgBad"));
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

  $("tr-img-go").addEventListener("click", async () => {
    const f = $("tr-img").files[0];
    if (!f) return notice(t("trImgPick"));
    const out = $("tr-img-out"), orig = $("tr-img-orig");
    $("tr-img-go").disabled = true;
    out.classList.remove("hidden");
    orig.classList.add("hidden");
    $("tr-img-copy").classList.add("hidden");
    out.textContent = t("aiBusy");
    try {
      const image = await shrinkImage(f);
      const r = await callAi("/translate-image", { image, target: $("tr-target").value });
      out.textContent = r.translation;
      if (r.original) { orig.textContent = t("trImgOrig") + "\n" + r.original; orig.classList.remove("hidden"); }
      $("tr-img-copy").classList.remove("hidden");
    } catch (e) { out.textContent = t("aiFail") + errText(e); }
    finally { $("tr-img-go").disabled = false; }
  });
  $("tr-img-copy").addEventListener("click", () => copyText($("tr-img-out").textContent));

  $("tr-doc-go").addEventListener("click", async () => {
    const f = $("tr-doc").files[0];
    if (!f) return notice(t("trDocPick"));
    const out = $("tr-doc-out");
    ["tr-doc-copy", "tr-doc-docx", "tr-doc-pdf"].forEach((id) => $(id).classList.add("hidden"));
    $("tr-doc-go").disabled = true;
    out.classList.remove("hidden");
    out.textContent = t("aiBusy");
    try {
      const body = { target: $("tr-target").value };
      const name = f.name.toLowerCase();
      if (name.endsWith(".pdf") || f.type === "application/pdf") {
        if (f.size > 3000000) throw new Error(t("trDocBig"));
        const bytes = new Uint8Array(await f.arrayBuffer());
        let s = "";
        for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
        body.pdf = btoa(s);
      } else if (name.endsWith(".docx")) {
        try { body.text = await Docx.extractText(await f.arrayBuffer()); } catch (e) { throw new Error(t("trDocBad")); }
      } else if (name.endsWith(".txt") || f.type === "text/plain") {
        body.text = await f.text();
      } else throw new Error(t("trDocBad"));
      if (body.text !== undefined) {
        body.text = body.text.trim();
        if (!body.text) throw new Error(t("trDocEmpty"));
        if (body.text.length > 20000) throw new Error(t("trDocLong"));
      }
      const r = await callAi("/translate-document", body);
      out.textContent = r.translation;
      ["tr-doc-copy", "tr-doc-docx", "tr-doc-pdf"].forEach((id) => $(id).classList.remove("hidden"));
    } catch (e) { out.textContent = t("aiFail") + errText(e); }
    finally { $("tr-doc-go").disabled = false; }
  });
  $("tr-doc-copy").addEventListener("click", () => copyText($("tr-doc-out").textContent));
  $("tr-doc-docx").addEventListener("click", () => Docx.downloadDocx("atlas-translation-" + new Date().toISOString().slice(0, 10) + ".docx", "", $("tr-doc-out").textContent));
  $("tr-doc-pdf").addEventListener("click", () => Docx.printPdf("PROJECT-ATLAS Translation", $("tr-doc-out").textContent));

  $("st-go").addEventListener("click", async () => {
    const text = $("st-input").value.trim();
    if (!text) return;
    const out = $("st-out");
    $("st-go").disabled = true;
    out.classList.remove("hidden");
    out.textContent = t("aiBusy");
    $("st-copy").classList.add("hidden");
    $("st-note").classList.add("hidden");
    $("st-docx").classList.add("hidden");
    $("st-pdf").classList.add("hidden");
    try {
      const r = await callAi("/studio", { text, task: $("st-task").value, tone: $("st-tone").value, language: $("st-lang").value });
      out.textContent = r.result;
      $("st-copy").classList.remove("hidden");
      $("st-note").classList.remove("hidden");
      $("st-docx").classList.remove("hidden");
      $("st-pdf").classList.remove("hidden");
    } catch (e) { out.textContent = t("aiFail") + errText(e); }
    finally { $("st-go").disabled = false; }
  });
  $("st-docx").addEventListener("click", () => {
    Docx.downloadDocx("atlas-studio-" + new Date().toISOString().slice(0, 10) + ".docx", "", $("st-out").textContent);
  });
  $("st-pdf").addEventListener("click", () => Docx.printPdf("PROJECT-ATLAS Studio", $("st-out").textContent));
  $("st-copy").addEventListener("click", () => copyText($("st-out").textContent));
  $("st-note").addEventListener("click", async () => {
    if (!Vault.isUnlocked()) return notice(t("stLocked"));
    const text = $("st-out").textContent;
    await Vault.addNote({ title: "Studio", text, pinned: false });
    await renderNotes();
    notice(t("stSaved"));
  });
}
