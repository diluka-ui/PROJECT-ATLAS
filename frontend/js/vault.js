// Device-based encrypted storage (Web Crypto + IndexedDB) + encrypted backup
const Vault = (() => {
  const enc = new TextEncoder();
  const dec = new TextDecoder();
  const ITER = 310000;
  let key = null;
  let salt = null; // base64 salt of the unlocked vault
  let db = null;

  const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
  const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

  function openDb(userId) {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open("atlas-" + userId, 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore("meta");
        req.result.createObjectStore("notes", { keyPath: "id" });
      };
      req.onsuccess = () => resolve(req.result);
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

  async function listNotes() {
    const rows = await tx("notes", "readonly", (s) => s.getAll());
    const out = [];
    for (const r of rows || []) {
      try { out.push({ id: r.id, created: r.created, text: await decrypt(r) }); } catch (e) {}
    }
    return out.sort((a, b) => b.created - a.created);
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

    lock() {
      key = null;
      salt = null;
      if (db) { db.close(); db = null; }
    },

    async addNote(text) {
      const note = { id: crypto.randomUUID(), created: Date.now(), ...(await encrypt(text)) };
      await tx("notes", "readwrite", (s) => s.put(note));
    },

    listNotes,

    async deleteNote(id) {
      await tx("notes", "readwrite", (s) => s.delete(id));
    },

    // Returns a JSON string: only salt + ciphertext, safe to store in the cloud
    async exportBackup() {
      const notes = await listNotes();
      const payload = await encrypt(JSON.stringify(notes));
      return JSON.stringify({ v: 1, salt, iv: payload.iv, data: payload.data });
    },

    // Decrypts a backup with the password used when it was created and merges notes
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
        const rec = { id: n.id, created: n.created, ...(await encrypt(n.text)) };
        await tx("notes", "readwrite", (s) => s.put(rec));
        added++;
      }
      return added;
    },
  };
})();