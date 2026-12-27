// Password generator + strength checker (pure functions, no storage, no network)
const PwTools = (() => {
  const SETS = {
    lower: "abcdefghijkmnopqrstuvwxyz",
    upper: "ABCDEFGHJKLMNPQRSTUVWXYZ",
    digits: "23456789",
    symbols: "!@#$%^&*()-_=+[]{};:,.?",
  };

  const COMMON = ["password", "passw0rd", "12345678", "123456789", "1234567890", "qwerty", "qwertyuiop",
    "letmein", "iloveyou", "admin", "welcome", "abc123", "111111", "000000", "atlas", "monkey", "dragon"];

  // Unbiased random integer in [0, max)
  function randInt(max) {
    const limit = Math.floor(0x100000000 / max) * max;
    const a = new Uint32Array(1);
    do { crypto.getRandomValues(a); } while (a[0] >= limit);
    return a[0] % max;
  }

  function generate(length, opts) {
    const o = Object.assign({ lower: true, upper: true, digits: true, symbols: true }, opts || {});
    const kinds = Object.keys(SETS).filter((k) => o[k]);
    if (!kinds.length) throw new Error("Choose at least one character type");
    const len = Math.max(kinds.length, Math.min(128, Math.floor(length) || 16));
    const all = kinds.map((k) => SETS[k]).join("");
    const out = kinds.map((k) => SETS[k][randInt(SETS[k].length)]); // one of each chosen type
    while (out.length < len) out.push(all[randInt(all.length)]);
    for (let i = out.length - 1; i > 0; i--) { // Fisher-Yates
      const j = randInt(i + 1);
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out.join("");
  }

  // score 0..4 (very weak .. strong), plus an estimated entropy in bits
  function strength(pw) {
    pw = pw || "";
    if (!pw) return { score: 0, bits: 0 };
    const lower = pw.toLowerCase();
    if (COMMON.some((c) => lower === c || (lower.includes(c) && pw.length < c.length + 5))) {
      return { score: 0, bits: 10 };
    }
    let pool = 0;
    if (/[a-z]/.test(pw)) pool += 26;
    if (/[A-Z]/.test(pw)) pool += 26;
    if (/[0-9]/.test(pw)) pool += 10;
    if (/[^A-Za-z0-9]/.test(pw)) pool += 33;
    const unique = new Set(pw).size;
    let bits = Math.min(pw.length, unique * 2) * Math.log2(pool || 1);
    // simple sequences such as abcd or 1234 lose strength
    let seq = 0;
    for (let i = 2; i < pw.length; i++) {
      const a = pw.charCodeAt(i - 2), b = pw.charCodeAt(i - 1), c = pw.charCodeAt(i);
      if (b - a === 1 && c - b === 1) seq++;
    }
    bits -= seq * 4;
    bits = Math.max(0, bits);
    let score = bits < 30 ? 0 : bits < 45 ? 1 : bits < 60 ? 2 : bits < 80 ? 3 : 4;
    if (pw.length < 8) score = Math.min(score, 1);
    return { score, bits: Math.round(bits) };
  }

  return { generate, strength };
})();

if (typeof module !== "undefined") module.exports = PwTools;
