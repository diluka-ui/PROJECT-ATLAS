// Time-based one-time passwords (RFC 6238) for the Password Manager. Pure WebCrypto, no network.
const Totp = (() => {
  const ALGOS = { SHA1: "SHA-1", SHA256: "SHA-256", SHA512: "SHA-512" };

  function base32Decode(s) {
    const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    s = String(s).toUpperCase().replace(/[\s-]/g, "").replace(/=+$/, "");
    if (!s) throw new Error("empty");
    let bits = 0, val = 0;
    const out = [];
    for (const ch of s) {
      const i = A.indexOf(ch);
      if (i < 0) throw new Error("bad char");
      val = (val << 5) | i; bits += 5;
      if (bits >= 8) { bits -= 8; out.push((val >> bits) & 255); }
    }
    if (out.length < 10) throw new Error("too short"); // RFC 4226 recommends at least 128 bits; 80 is the practical floor
    return new Uint8Array(out);
  }

  // Accepts a bare base32 key or an otpauth://totp/... link. Returns {secret, algo, digits, period} or throws.
  function parse(input) {
    input = String(input || "").trim();
    let secretText = input, algo = "SHA1", digits = 6, period = 30;
    if (/^otpauth:\/\//i.test(input)) {
      let u;
      try { u = new URL(input); } catch (e) { throw new Error("bad link"); }
      if (u.hostname.toLowerCase() !== "totp") throw new Error("not totp");
      secretText = u.searchParams.get("secret") || "";
      algo = (u.searchParams.get("algorithm") || "SHA1").toUpperCase();
      digits = parseInt(u.searchParams.get("digits") || "6", 10);
      period = parseInt(u.searchParams.get("period") || "30", 10);
    }
    if (!ALGOS[algo]) throw new Error("bad algorithm");
    if (![6, 7, 8].includes(digits)) throw new Error("bad digits");
    if (!(period >= 5 && period <= 120)) throw new Error("bad period");
    return { secret: base32Decode(secretText), algo, digits, period };
  }

  async function code(cfg, timeMs) {
    const counter = Math.floor((timeMs === undefined ? Date.now() : timeMs) / 1000 / cfg.period);
    const msg = new Uint8Array(8);
    new DataView(msg.buffer).setUint32(0, Math.floor(counter / 4294967296));
    new DataView(msg.buffer).setUint32(4, counter >>> 0);
    const key = await crypto.subtle.importKey("raw", cfg.secret, { name: "HMAC", hash: ALGOS[cfg.algo] }, false, ["sign"]);
    const h = new Uint8Array(await crypto.subtle.sign("HMAC", key, msg));
    const o = h[h.length - 1] & 15;
    const bin = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
    return String(bin % Math.pow(10, cfg.digits)).padStart(cfg.digits, "0");
  }

  function secondsLeft(cfg, timeMs) {
    const p = cfg.period;
    return p - (Math.floor((timeMs === undefined ? Date.now() : timeMs) / 1000) % p);
  }

  return { parse, code, secondsLeft, base32Decode };
})();
if (typeof module !== "undefined") module.exports = Totp;
