// Recipient side of Drive Share. No login, no supabase-js: one RPC call, then local decryption.
(function () {
  var SUPABASE_URL = "https://xhylsqklstulpyjffeod.supabase.co";
  var SUPABASE_KEY = "sb_publishable_0JULiVNL3jNJ6zJi6i7DgQ_3iieOtEL";
  var si = /^si/i.test(navigator.language || "");
  var T = si ? {
    title: "බෙදාගත් ගොනුවක්", info: "මෙම ගොනුව ඔබේ browser එකේදී විකේතනය කෙරේ. Download කිරීමෙන් අවසර ඇති downloads වලින් එකක් භාවිත වේ.",
    btn: "Download", busy: "විකේතනය කරමින්…", done: "සූදානම්. ගොනුව බාගත විය.",
    bad: "මෙම link එක වැරදියි, කල් ඉකුත් වී ඇත, අවලංගු කර ඇත, හෝ download සීමාව අවසන්.",
    foot: "End-to-end encrypted: server එකට ගොනුව හෝ එහි නම කියවිය නොහැක.",
  } : {
    title: "A shared file", info: "This file is decrypted in your browser. Downloading uses one of the allowed downloads.",
    btn: "Download", busy: "Decrypting…", done: "Done. The file was downloaded.",
    bad: "This link is invalid, expired, revoked, or has no downloads left.",
    foot: "End-to-end encrypted: the server cannot read the file or its name.",
  };
  function $(id) { return document.getElementById(id); }
  $("sp-title").textContent = T.title; $("sp-info").textContent = T.info; $("sp-btn").textContent = T.btn; $("sp-foot").textContent = T.foot;

  function unb64(s) { var b = atob(s), o = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o; }
  function unb64url(s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return unb64(s); }

  var m = /^#([A-Za-z0-9_-]{22})\.([A-Za-z0-9_-]{43})$/.exec(location.hash);
  if (!m) { $("sp-btn").disabled = true; $("sp-msg").textContent = T.bad; return; }
  var id = m[1], keyText = m[2];

  $("sp-btn").addEventListener("click", async function () {
    $("sp-btn").disabled = true; $("sp-msg").textContent = T.busy;
    try {
      var res = await fetch(SUPABASE_URL + "/rest/v1/rpc/share_fetch", {
        method: "POST",
        headers: { apikey: SUPABASE_KEY, Authorization: "Bearer " + SUPABASE_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ p_id: id }),
      });
      if (!res.ok) throw new Error("unavailable");
      var rows = await res.json();
      var row = Array.isArray(rows) ? rows[0] : rows;
      if (!row || !row.ciphertext) throw new Error("unavailable");
      var key = await crypto.subtle.importKey("raw", unb64url(keyText), "AES-GCM", false, ["decrypt"]);
      var plain = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(row.iv) }, key, unb64(row.ciphertext)));
      var hl = new DataView(plain.buffer).getUint32(0);
      var head = JSON.parse(new TextDecoder().decode(plain.subarray(4, 4 + hl)));
      var blob = new Blob([plain.subarray(4 + hl)], { type: "application/octet-stream" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = String(head.name || "file").replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_");
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
      $("sp-msg").textContent = T.done;
    } catch (e) {
      $("sp-msg").textContent = T.bad;
    }
    $("sp-btn").disabled = false;
  });
})();
