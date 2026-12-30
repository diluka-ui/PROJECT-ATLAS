// Device-based encrypted storage (Web Crypto + IndexedDB): notes, files, encrypted backup
const Vault = (() => {
  const enc = new TextEncoder();
  const dec = new TextDecoder();
  const ITER = 310000;
  let key = null;
  let salt = null;
  let db = null;

  const b64 = (buf) => {
    const bytes = new Uint8Array(buf);
    let s = "";
    for (let i = 0; i < bytes.length; i += 0x8000) {
      s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    }
    return btoa(s);
  };
  const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

  const readBuf = (blob) =>
    blob.arrayBuffer
      ? blob.arrayBuffer()
      : new Promise((res, rej) => {
          const r = new FileReader();
          r.onload = () => res(r.result);
          r.onerror = () => rej(r.error);
          r.readAsArrayBuffer(blob);
        });

  function openDb(userId) {
    if (db) { db.close(); db = null; }
    return new Promise((resolve, reject) => {
      const req = indexedDB.open("atlas-" + userId, 4);
      req.onupgradeneeded = () => {
        const d = req.result;
        if (!d.objectStoreNames.contains("meta")) d.createObjectStore("meta");
        if (!d.objectStoreNames.contains("notes")) d.createObjectStore("notes", { keyPath: "id" });
        if (!d.objectStoreNames.contains("files")) d.createObjectStore("files", { keyPath: "id" });
        if (!d.objectStoreNames.contains("passwords")) d.createObjectStore("passwords", { keyPath: "id" });
        if (!d.objectStoreNames.contains("records")) d.createObjectStore("records", { keyPath: "id" });
      };
      req.onsuccess = () => {
        const d = req.result;
        d.onversionchange = () => d.close();
        resolve(d);
      };
      req.onerror = () => reject(req.error);
    });
  }

  const tx = (store, mode, fn) =>
    new Promise((resolve, reject) => {
      const t = db.transaction(store, mode);
      const r = fn(t.objectStore(store));
      t.oncomplete = () => resolve(r && r.result);
      t.onerror = () => reject(t.error);
    });

  async function deriveKey(password, saltBytes) {
    const base = await crypto.subtle.importKey(
      "raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]
    );
    return crypto.subtle.deriveKey(
      { name: "PBKDF2", salt: saltBytes, iterations: ITER, hash: "SHA-256" },
      base,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  }

  async function encryptWith(k, text) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, enc.encode(text));
    return { iv: b64(iv), data: b64(ct) };
  }

  async function decryptWith(k, obj) {
    const pt = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: unb64(obj.iv) }, k, unb64(obj.data)
    );
    return dec.decode(pt);
  }

  const encrypt = (text) => encryptWith(key, text);
  const decrypt = (obj) => decryptWith(key, obj);

  // Old notes were plain text; new notes are JSON {title, text, pinned}
  function parseNote(text) {
    try {
      const o = JSON.parse(text);
      if (o && typeof o === "object" && typeof o.text === "string") {
        return { title: o.title || "", text: o.text, pinned: !!o.pinned };
      }
    } catch (e) {}
    return { title: "", text, pinned: false };
  }

  async function listNotes() {
    const rows = await tx("notes", "readonly", (s) => s.getAll());
    const out = [];
    for (const r of rows || []) {
      try {
        const body = parseNote(await decrypt(r));
        out.push({ id: r.id, created: r.created, updated: r.updated || r.created, ...body });
      } catch (e) {}
    }
    return out.sort((a, b) => (b.pinned - a.pinned) || (b.updated - a.updated));
  }

  return {
    isSupported: () => !!(window.crypto && crypto.subtle && window.indexedDB),
    isUnlocked: () => !!key,

    async hasVault(userId) {
      db = await openDb(userId);
      const meta = await tx("meta", "readonly", (s) => s.get("vault"));
      return !!meta;
    },

    async create(userId, password) {
      db = await openDb(userId);
      const saltBytes = crypto.getRandomValues(new Uint8Array(16));
      key = await deriveKey(password, saltBytes);
      salt = b64(saltBytes);
      const check = await encrypt("atlas-vault-ok");
      await tx("meta", "readwrite", (s) => s.put({ salt, check }, "vault"));
    },

    async unlock(userId, password) {
      db = await openDb(userId);
      const meta = await tx("meta", "readonly", (s) => s.get("vault"));
      if (!meta) throw new Error("No vault");
      const k = await deriveKey(password, unb64(meta.salt));
      try {
        if ((await decryptWith(k, meta.check)) !== "atlas-vault-ok") throw new Error();
      } catch (e) {
        throw new Error("Wrong vault password");
      }
      key = k;
      salt = meta.salt;
    },

    // Re-encrypts notes and files with a key from a new password and a new salt.
    // Everything is written in ONE IndexedDB transaction: it all succeeds or nothing changes.
    // Items that cannot be decrypted with the current key are kept untouched (counted as skipped).
    async changePassword(oldPass, newPass) {
      if (!key || !db) throw new Error("Vault is locked");

      const meta = await tx("meta", "readonly", (s) => s.get("vault"));
      if (!meta) throw new Error("No vault");

      const oldKey = await deriveKey(oldPass, unb64(meta.salt));
      try {
        if ((await decryptWith(oldKey, meta.check)) !== "atlas-vault-ok") throw new Error();
      } catch (e) {
        throw new Error("Wrong vault password");
      }

      const newSaltBytes = crypto.getRandomValues(new Uint8Array(16));
      const newKey = await deriveKey(newPass, newSaltBytes);
      const newCheck = await encryptWith(newKey, "atlas-vault-ok");

      const noteRows = (await tx("notes", "readonly", (s) => s.getAll())) || [];
      const fileRows = (await tx("files", "readonly", (s) => s.getAll())) || [];
      const pwRows = (await tx("passwords", "readonly", (s) => s.getAll())) || [];
      const recRows = (await tx("records", "readonly", (s) => s.getAll())) || [];

      let skipped = 0;
      const notes = [];
      for (const r of noteRows) {
        try {
          const plain = await decryptWith(oldKey, r);
          notes.push({ ...r, ...(await encryptWith(newKey, plain)) });
        } catch (e) {
          skipped++;
          notes.push(r);
        }
      }

      const files = [];
      for (const r of fileRows) {
        try {
          const metaText = await decryptWith(oldKey, r.meta);
          const plain = await crypto.subtle.decrypt(
            { name: "AES-GCM", iv: unb64(r.iv) }, oldKey, r.data
          );
          const iv = crypto.getRandomValues(new Uint8Array(12));
          const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, newKey, plain);
          files.push({ ...r, meta: await encryptWith(newKey, metaText), iv: b64(iv), data });
        } catch (e) {
          skipped++;
          files.push(r);
        }
      }

      const passwords = [];
      for (const r of pwRows) {
        try {
          const plain = await decryptWith(oldKey, r);
          passwords.push({ ...r, ...(await encryptWith(newKey, plain)) });
        } catch (e) {
          skipped++;
          passwords.push(r);
        }
      }

      const records = [];
      for (const r of recRows) {
        try {
          const plain = await decryptWith(oldKey, r);
          records.push({ ...r, ...(await encryptWith(newKey, plain)) });
        } catch (e) {
          skipped++;
          records.push(r);
        }
      }

      const newSalt = b64(newSaltBytes);

      await new Promise((resolve, reject) => {
        const t = db.transaction(["meta", "notes", "files", "passwords", "records"], "readwrite");
        t.objectStore("meta").put({ salt: newSalt, check: newCheck }, "vault");
        notes.forEach((n) => t.objectStore("notes").put(n));
        files.forEach((f) => t.objectStore("files").put(f));
        passwords.forEach((p) => t.objectStore("passwords").put(p));
        records.forEach((r) => t.objectStore("records").put(r));
        t.oncomplete = () => resolve();
        t.onerror = () => reject(t.error);
        t.onabort = () => reject(t.error || new Error("Vault update was cancelled"));
      });

      key = newKey;
      salt = newSalt;
      return { notes: notes.length, files: files.length, passwords: passwords.length, records: records.length, skipped };
    },

    lock() {
      key = null;
      salt = null;
      if (db) { db.close(); db = null; }
    },

    // ---------- Notes ----------
    listNotes,

    async addNote({ title, text, pinned }) {
      const now = Date.now();
      const body = JSON.stringify({ title: title || "", text, pinned: !!pinned });
      const rec = { id: crypto.randomUUID(), created: now, updated: now, ...(await encrypt(body)) };
      await tx("notes", "readwrite", (s) => s.put(rec));
    },

    async updateNote(id, { title, text, pinned }) {
      const old = await tx("notes", "readonly", (s) => s.get(id));
      if (!old) throw new Error("Note not found");
      const body = JSON.stringify({ title: title || "", text, pinned: !!pinned });
      const rec = { id, created: old.created, updated: Date.now(), ...(await encrypt(body)) };
      await tx("notes", "readwrite", (s) => s.put(rec));
    },

    async deleteNote(id) {
      await tx("notes", "readwrite", (s) => s.delete(id));
    },

    // ---------- Passwords (encrypted on device) ----------
    async listPasswords() {
      const rows = await tx("passwords", "readonly", (s) => s.getAll());
      const out = [];
      for (const r of rows || []) {
        try {
          const o = JSON.parse(await decrypt(r));
          out.push({
            id: r.id, created: r.created, updated: r.updated || r.created,
            title: o.title || "", user: o.user || "", password: o.password || "",
            url: o.url || "", note: o.note || "", totp: o.totp || "",
          });
        } catch (e) {}
      }
      return out.sort((a, b) => a.title.toLowerCase().localeCompare(b.title.toLowerCase()));
    },

    async addPassword(o) {
      const now = Date.now();
      const body = JSON.stringify({ title: o.title, user: o.user || "", password: o.password, url: o.url || "", note: o.note || "", totp: o.totp || "" });
      const rec = { id: crypto.randomUUID(), created: now, updated: now, ...(await encrypt(body)) };
      await tx("passwords", "readwrite", (s) => s.put(rec));
    },

    async updatePassword(id, o) {
      const old = await tx("passwords", "readonly", (s) => s.get(id));
      if (!old) throw new Error("Entry not found");
      const body = JSON.stringify({ title: o.title, user: o.user || "", password: o.password, url: o.url || "", note: o.note || "", totp: o.totp || "" });
      const rec = { id, created: old.created, updated: Date.now(), ...(await encrypt(body)) };
      await tx("passwords", "readwrite", (s) => s.put(rec));
    },

    async deletePassword(id) {
      await tx("passwords", "readwrite", (s) => s.delete(id));
    },

    // ---------- Records: contacts, projects, tasks, reminders (one encrypted store) ----------
    async listRecords(kind) {
      const rows = await tx("records", "readonly", (s) => s.getAll());
      const out = [];
      for (const r of rows || []) {
        try {
          const o = JSON.parse(await decrypt(r));
          if (o.kind !== kind) continue;
          out.push({ ...o, id: r.id, created: r.created, updated: r.updated || r.created });
        } catch (e) {}
      }
      return out;
    },

    // data must not contain id/created/updated; kind is added here
    async saveRecord(kind, data, id) {
      const now = Date.now();
      let created = now;
      if (id) {
        const old = await tx("records", "readonly", (s) => s.get(id));
        if (old) created = old.created;
      }
      const clean = { ...data };
      delete clean.id; delete clean.created; delete clean.updated; delete clean.kind;
      const rec = {
        id: id || crypto.randomUUID(), created, updated: now,
        ...(await encrypt(JSON.stringify({ kind, ...clean }))),
      };
      await tx("records", "readwrite", (s) => s.put(rec));
      return rec.id;
    },

    async deleteRecord(id) {
      await tx("records", "readwrite", (s) => s.delete(id));
    },

    // ---------- Snapshots (Backup Vault): notes + passwords + records, one encrypted blob ----------
    async exportSnapshot() {
      const notes = await listNotes();
      const pwRows = (await tx("passwords", "readonly", (s) => s.getAll())) || [];
      const recRows = (await tx("records", "readonly", (s) => s.getAll())) || [];
      const passwords = [];
      for (const r of pwRows) {
        try { passwords.push({ id: r.id, created: r.created, updated: r.updated || r.created, body: JSON.parse(await decrypt(r)) }); } catch (e) {}
      }
      const records = [];
      for (const r of recRows) {
        try { records.push({ id: r.id, created: r.created, updated: r.updated || r.created, body: JSON.parse(await decrypt(r)) }); } catch (e) {}
      }
      const payload = await encrypt(JSON.stringify({ notes, passwords, records }));
      const blob = JSON.stringify({ v: 2, kind: "snapshot", salt, iv: payload.iv, data: payload.data });
      return { blob, counts: { notes: notes.length, passwords: passwords.length, records: records.length } };
    },

    // Merge: add what is missing; replace an item only if the backup copy is newer.
    // Empty password = use the current vault key (only works if the vault password has not changed since).
    async importSnapshot(blobString, password) {
      let blob;
      try { blob = JSON.parse(blobString); } catch (e) { throw new Error("Backup is corrupted"); }
      if (!blob || blob.v !== 2 || blob.kind !== "snapshot") throw new Error("Unknown backup format");

      let k;
      if (password) k = await deriveKey(password, unb64(blob.salt));
      else if (blob.salt === salt) k = key;
      else throw new Error("Wrong password for this backup");

      let snap;
      try { snap = JSON.parse(await decryptWith(k, blob)); } catch (e) { throw new Error("Wrong password for this backup"); }

      const res = { added: 0, updated: 0 };
      const merge = async (store, existingRows, incoming, make) => {
        const have = new Map(existingRows.map((r) => [r.id, r]));
        for (const it of incoming || []) {
          const cur = have.get(it.id);
          if (cur && (cur.updated || cur.created) >= (it.updated || it.created)) continue;
          const rec = await make(it);
          await tx(store, "readwrite", (s) => s.put(rec));
          if (cur) res.updated++; else res.added++;
        }
      };

      await merge("notes", (await tx("notes", "readonly", (s) => s.getAll())) || [], snap.notes, async (n) => ({
        id: n.id, created: n.created, updated: n.updated || n.created,
        ...(await encrypt(JSON.stringify({ title: n.title || "", text: n.text || "", pinned: !!n.pinned }))),
      }));
      for (const [store, list] of [["passwords", snap.passwords], ["records", snap.records]]) {
        await merge(store, (await tx(store, "readonly", (s) => s.getAll())) || [], list, async (x) => ({
          id: x.id, created: x.created, updated: x.updated || x.created,
          ...(await encrypt(JSON.stringify(x.body))),
        }));
      }
      return res;
    },

    // ---------- Files (encrypted on device) ----------
    async addFile(file) {
      const buf = await readBuf(file);
      const meta = await encrypt(JSON.stringify({
        name: file.name,
        type: file.type || "application/octet-stream",
        size: file.size,
      }));
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, buf);
      const rec = { id: crypto.randomUUID(), created: Date.now(), meta, iv: b64(iv), data };
      await tx("files", "readwrite", (s) => s.put(rec));
    },

    async listFiles() {
      const rows = await tx("files", "readonly", (s) => s.getAll());
      const out = [];
      for (const r of rows || []) {
        try {
          const m = JSON.parse(await decrypt(r.meta));
          out.push({ id: r.id, created: r.created, name: m.name, type: m.type, size: m.size });
        } catch (e) {}
      }
      return out.sort((a, b) => b.created - a.created);
    },

    async readFile(id) {
      const r = await tx("files", "readonly", (s) => s.get(id));
      if (!r) throw new Error("File not found");
      const m = JSON.parse(await decrypt(r.meta));
      const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(r.iv) }, key, r.data);
      return { name: m.name, blob: new Blob([plain], { type: m.type }) };
    },

    async deleteFile(id) {
      await tx("files", "readwrite", (s) => s.delete(id));
    },

    // JSON string (ciphertext + salt only), safe to store in the cloud
    async exportFile(id) {
      const r = await tx("files", "readonly", (s) => s.get(id));
      if (!r) throw new Error("File not found");
      return JSON.stringify({
        v: 1, salt, id: r.id, created: r.created,
        meta: r.meta, iv: r.iv, data: b64(r.data),
      });
    },

    // Returns true if added, false if it already exists on this device
    async importFile(jsonString, password, cache) {
      let rec;
      try { rec = JSON.parse(jsonString); } catch (e) { throw new Error("Backup is corrupted"); }
      if (!rec || rec.v !== 1 || !rec.salt) throw new Error("Unknown backup format");
      cache = cache || {};
      if (!cache[rec.salt]) cache[rec.salt] = await deriveKey(password, unb64(rec.salt));
      const k = cache[rec.salt];

      let metaText, plain;
      try {
        metaText = await decryptWith(k, rec.meta);
        plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(rec.iv) }, k, unb64(rec.data));
      } catch (e) {
        throw new Error("Wrong password for this backup");
      }

      const exists = await tx("files", "readonly", (s) => s.get(rec.id));
      if (exists) return false;

      const meta = await encrypt(metaText);
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plain);
      await tx("files", "readwrite", (s) =>
        s.put({ id: rec.id, created: rec.created, meta, iv: b64(iv), data })
      );
      return true;
    },

    // ---------- Notes backup ----------
    async exportBackup() {
      const notes = await listNotes();
      const payload = await encrypt(JSON.stringify(notes));
      return JSON.stringify({ v: 1, salt, iv: payload.iv, data: payload.data });
    },

    async importBackup(blobString, password) {
      let blob;
      try { blob = JSON.parse(blobString); } catch (e) { throw new Error("Backup is corrupted"); }
      if (!blob || blob.v !== 1) throw new Error("Unknown backup format");

      const k = await deriveKey(password, unb64(blob.salt));
      let notes;
      try {
        notes = JSON.parse(await decryptWith(k, blob));
      } catch (e) {
        throw new Error("Wrong password for this backup");
      }

      const existing = new Set((await listNotes()).map((n) => n.id));
      let added = 0;
      for (const n of notes) {
        if (existing.has(n.id)) continue;
        const body = JSON.stringify({ title: n.title || "", text: n.text || "", pinned: !!n.pinned });
        const rec = {
          id: n.id,
          created: n.created,
          updated: n.updated || n.created,
          ...(await encrypt(body)),
        };
        await tx("notes", "readwrite", (s) => s.put(rec));
        added++;
      }
      return added;
    },
  };
})();