// Device-based encrypted storage (Web Crypto + IndexedDB)
const Vault = (() => {
  const enc = new TextEncoder();
  const dec = new TextDecoder();
  const ITER = 310000;
  let key = null;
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

  async function deriveKey(password, salt) {
    const base = await crypto.subtle.importKey(
      "raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]
    );
    return crypto.subtle.deriveKey(
      { name: "PBKDF2", salt, iterations: ITER, hash: "SHA-256" },
      base,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  }

  async function encrypt(text) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(text));
    return { iv: b64(iv), data: b64(ct) };
  }

  async function decrypt(obj) {
    const pt = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: unb64(obj.iv) }, key, unb64(obj.data)
    );
    return dec.decode(pt);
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
      const salt = crypto.getRandomValues(new Uint8Array(16));
      key = await deriveKey(password, salt);
      const check = await encrypt("atlas-vault-ok");
      await tx("meta", "readwrite", (s) => s.put({ salt: b64(salt), check }, "vault"));
    },

    async unlock(userId, password) {
      db = await openDb(userId);
      const meta = await tx("meta", "readonly", (s) => s.get("vault"));
      if (!meta) throw new Error("No vault");
      const k = await deriveKey(password, unb64(meta.salt));
      const old = key;
      key = k;
      try {
        if ((await decrypt(meta.check)) !== "atlas-vault-ok") throw new Error();
      } catch (e) {
        key = old;
        throw new Error("Wrong vault password");
      }
    },

    lock() {
      key = null;
      if (db) { db.close(); db = null; }
    },

    async addNote(text) {
      const note = { id: crypto.randomUUID(), created: Date.now(), ...(await encrypt(text)) };
      await tx("notes", "readwrite", (s) => s.put(note));
    },

    async listNotes() {
      const rows = await tx("notes", "readonly", (s) => s.getAll());
      const out = [];
      for (const r of rows || []) {
        try { out.push({ id: r.id, created: r.created, text: await decrypt(r) }); } catch (e) {}
      }
      return out.sort((a, b) => b.created - a.created);
    },

    async deleteNote(id) {
      await tx("notes", "readwrite", (s) => s.delete(id));
    },
  };
})();