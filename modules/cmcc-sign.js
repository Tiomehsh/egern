// 2026/12/23
// 中国移动签到 - Egern 原生脚本版本
// 原作者：TG@ZenMoFiShi (Quantumult X 版)
// 适配：Egern 原生 JavaScript API (export default async function(ctx))

function cmHex(s) {
  var o = new Uint8Array(s.length / 2);
  for (var i = 0; i < o.length; i++) o[i] = parseInt(s.substr(i * 2, 2), 16);
  return o;
}

var CM_AES = (function () {
  var S = new Uint8Array(256), I = new Uint8Array(256), d = new Uint8Array(256);
  var i, x = 0, xi = 0;
  for (i = 0; i < 256; i++) d[i] = i < 128 ? i << 1 : (i << 1) ^ 0x11b;
  for (i = 0; i < 256; i++) {
    var s = xi ^ (xi << 1) ^ (xi << 2) ^ (xi << 3) ^ (xi << 4);
    s = (s >>> 8) ^ (s & 255) ^ 0x63;
    S[x] = s;
    I[s] = x;
    var x2 = d[x], x4 = d[x2], x8 = d[x4];
    if (!x) { x = xi = 1; } else { x = x2 ^ d[d[d[x8 ^ x2]]]; xi ^= d[d[xi]]; }
  }
  var T = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)];
  var U = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)];
  for (i = 0; i < 256; i++) {
    var a = S[i], a2 = d[a], a3 = a2 ^ a;
    var t = ((a2 << 24) | (a << 16) | (a << 8) | a3) >>> 0;
    T[0][i] = t; T[1][i] = ((t >>> 8) | (t << 24)) >>> 0; T[2][i] = ((t >>> 16) | (t << 16)) >>> 0; T[3][i] = ((t >>> 24) | (t << 8)) >>> 0;
    var b = I[i], b2 = d[b], b4 = d[b2], b8 = d[b4];
    var m9 = b8 ^ b, mb = b8 ^ b2 ^ b, md = b8 ^ b4 ^ b, me = b8 ^ b4 ^ b2;
    var u = ((me << 24) | (m9 << 16) | (md << 8) | mb) >>> 0;
    U[0][i] = u; U[1][i] = ((u >>> 8) | (u << 24)) >>> 0; U[2][i] = ((u >>> 16) | (u << 16)) >>> 0; U[3][i] = ((u >>> 24) | (u << 8)) >>> 0;
  }
  function expand(k) {
    var w = new Uint32Array(44), r = 1;
    for (var n = 0; n < 4; n++) w[n] = ((k[n * 4] << 24) | (k[n * 4 + 1] << 16) | (k[n * 4 + 2] << 8) | k[n * 4 + 3]) >>> 0;
    for (n = 4; n < 44; n++) {
      var v = w[n - 1];
      if (n % 4 === 0) {
        v = ((S[(v >>> 16) & 255] << 24) | (S[(v >>> 8) & 255] << 16) | (S[v & 255] << 8) | S[v >>> 24]) ^ (r << 24);
        r = d[r] & 255;
      }
      w[n] = (w[n - 4] ^ v) >>> 0;
    }
    return w;
  }
  function invExpand(w) {
    var o = new Uint32Array(44);
    for (var r = 0; r <= 10; r++) {
      for (var c = 0; c < 4; c++) {
        var v = w[(10 - r) * 4 + c];
        o[r * 4 + c] = (r === 0 || r === 10) ? v : (U[0][S[v >>> 24]] ^ U[1][S[(v >>> 16) & 255]] ^ U[2][S[(v >>> 8) & 255]] ^ U[3][S[v & 255]]) >>> 0;
      }
    }
    return o;
  }
  function be(b, p) { return ((b[p] << 24) | (b[p + 1] << 16) | (b[p + 2] << 8) | b[p + 3]) >>> 0; }
  function put(b, p, v) { b[p] = v >>> 24; b[p + 1] = (v >>> 16) & 255; b[p + 2] = (v >>> 8) & 255; b[p + 3] = v & 255; }
  function encrypt(pt, key, iv) {
    var w = expand(key), pad = 16 - (pt.length % 16), n = pt.length + pad, out = new Uint8Array(n);
    out.set(pt);
    for (var i = pt.length; i < n; i++) out[i] = pad;
    var c0 = be(iv, 0), c1 = be(iv, 4), c2 = be(iv, 8), c3 = be(iv, 12);
    var T0 = T[0], T1 = T[1], T2 = T[2], T3 = T[3];
    for (var p = 0; p < n; p += 16) {
      var a = (be(out, p) ^ c0 ^ w[0]) >>> 0, b = (be(out, p + 4) ^ c1 ^ w[1]) >>> 0, c = (be(out, p + 8) ^ c2 ^ w[2]) >>> 0, e = (be(out, p + 12) ^ c3 ^ w[3]) >>> 0;
      var k = 4;
      for (var r = 1; r < 10; r++) {
        var a1 = T0[a >>> 24] ^ T1[(b >>> 16) & 255] ^ T2[(c >>> 8) & 255] ^ T3[e & 255] ^ w[k++];
        var b1 = T0[b >>> 24] ^ T1[(c >>> 16) & 255] ^ T2[(e >>> 8) & 255] ^ T3[a & 255] ^ w[k++];
        var c1x = T0[c >>> 24] ^ T1[(e >>> 16) & 255] ^ T2[(a >>> 8) & 255] ^ T3[b & 255] ^ w[k++];
        var e1 = T0[e >>> 24] ^ T1[(a >>> 16) & 255] ^ T2[(b >>> 8) & 255] ^ T3[c & 255] ^ w[k++];
        a = a1 >>> 0; b = b1 >>> 0; c = c1x >>> 0; e = e1 >>> 0;
      }
      c0 = (((S[a >>> 24] << 24) | (S[(b >>> 16) & 255] << 16) | (S[(c >>> 8) & 255] << 8) | S[e & 255]) ^ w[k++]) >>> 0;
      c1 = (((S[b >>> 24] << 24) | (S[(c >>> 16) & 255] << 16) | (S[(e >>> 8) & 255] << 8) | S[a & 255]) ^ w[k++]) >>> 0;
      c2 = (((S[c >>> 24] << 24) | (S[(e >>> 16) & 255] << 16) | (S[(a >>> 8) & 255] << 8) | S[b & 255]) ^ w[k++]) >>> 0;
      c3 = (((S[e >>> 24] << 24) | (S[(a >>> 16) & 255] << 16) | (S[(b >>> 8) & 255] << 8) | S[c & 255]) ^ w[k++]) >>> 0;
      put(out, p, c0); put(out, p + 4, c1); put(out, p + 8, c2); put(out, p + 12, c3);
    }
    return out;
  }
  function decrypt(ct, key, iv) {
    if (!ct.length || ct.length % 16) return null;
    var w = invExpand(expand(key)), out = new Uint8Array(ct.length);
    var c0 = be(iv, 0), c1 = be(iv, 4), c2 = be(iv, 8), c3 = be(iv, 12);
    var U0 = U[0], U1 = U[1], U2 = U[2], U3 = U[3];
    for (var p = 0; p < ct.length; p += 16) {
      var n0 = be(ct, p), n1 = be(ct, p + 4), n2 = be(ct, p + 8), n3 = be(ct, p + 12);
      var a = (n0 ^ w[0]) >>> 0, b = (n1 ^ w[1]) >>> 0, c = (n2 ^ w[2]) >>> 0, e = (n3 ^ w[3]) >>> 0;
      var k = 4;
      for (var r = 1; r < 10; r++) {
        var a1 = U0[a >>> 24] ^ U1[(e >>> 16) & 255] ^ U2[(c >>> 8) & 255] ^ U3[b & 255] ^ w[k++];
        var b1 = U0[b >>> 24] ^ U1[(a >>> 16) & 255] ^ U2[(e >>> 8) & 255] ^ U3[c & 255] ^ w[k++];
        var c1x = U0[c >>> 24] ^ U1[(b >>> 16) & 255] ^ U2[(a >>> 8) & 255] ^ U3[e & 255] ^ w[k++];
        var e1 = U0[e >>> 24] ^ U1[(c >>> 16) & 255] ^ U2[(b >>> 8) & 255] ^ U3[a & 255] ^ w[k++];
        a = a1 >>> 0; b = b1 >>> 0; c = c1x >>> 0; e = e1 >>> 0;
      }
      var o0 = ((I[a >>> 24] << 24) | (I[(e >>> 16) & 255] << 16) | (I[(c >>> 8) & 255] << 8) | I[b & 255]) ^ w[k++];
      var o1 = ((I[b >>> 24] << 24) | (I[(a >>> 16) & 255] << 16) | (I[(e >>> 8) & 255] << 8) | I[c & 255]) ^ w[k++];
      var o2 = ((I[c >>> 24] << 24) | (I[(b >>> 16) & 255] << 16) | (I[(a >>> 8) & 255] << 8) | I[e & 255]) ^ w[k++];
      var o3 = ((I[e >>> 24] << 24) | (I[(c >>> 16) & 255] << 16) | (I[(b >>> 8) & 255] << 8) | I[a & 255]) ^ w[k++];
      put(out, p, (o0 ^ c0) >>> 0); put(out, p + 4, (o1 ^ c1) >>> 0); put(out, p + 8, (o2 ^ c2) >>> 0); put(out, p + 12, (o3 ^ c3) >>> 0);
      c0 = n0; c1 = n1; c2 = n2; c3 = n3;
    }
    var pad = out[out.length - 1];
    if (pad < 1 || pad > 16) return null;
    for (var q = out.length - pad; q < out.length; q++) if (out[q] !== pad) return null;
    return out.subarray(0, out.length - pad);
  }
  return { encrypt: encrypt, decrypt: decrypt };
})();

var CM_B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function cmB64Dec(s) {
  s = s.replace(/\s+/g, "");
  if (!s.length || s.length % 4 || !/^[A-Za-z0-9+\/]+={0,2}$/.test(s)) return null;
  var map = cmB64Dec.m;
  if (!map) { map = cmB64Dec.m = new Uint8Array(256); for (var i = 0; i < 64; i++) map[CM_B64.charCodeAt(i)] = i; }
  var pad = s.charAt(s.length - 1) === "=" ? (s.charAt(s.length - 2) === "=" ? 2 : 1) : 0;
  var n = s.length / 4 * 3 - pad, o = new Uint8Array(n), p = 0;
  for (var j = 0; j < s.length; j += 4) {
    var v = (map[s.charCodeAt(j)] << 18) | (map[s.charCodeAt(j + 1)] << 12) | (map[s.charCodeAt(j + 2)] << 6) | map[s.charCodeAt(j + 3)];
    if (p < n) o[p++] = v >>> 16;
    if (p < n) o[p++] = (v >>> 8) & 255;
    if (p < n) o[p++] = v & 255;
  }
  return o;
}
function cmB64Enc(b) {
  var parts = [], cur = [], n = b.length;
  for (var i = 0; i < n; i += 3) {
    var a = b[i], c = i + 1 < n ? b[i + 1] : 0, e = i + 2 < n ? b[i + 2] : 0;
    cur.push(CM_B64.charAt(a >>> 2), CM_B64.charAt(((a & 3) << 4) | (c >>> 4)), i + 1 < n ? CM_B64.charAt(((c & 15) << 2) | (e >>> 6)) : "=", i + 2 < n ? CM_B64.charAt(e & 63) : "=");
    if (cur.length >= 8192) { parts.push(cur.join("")); cur = []; }
  }
  parts.push(cur.join(""));
  return parts.join("");
}
function cmUtf8Dec(b) {
  var parts = [], cur = [], i = 0, n = b.length;
  while (i < n) {
    var c = b[i++], u;
    if (c < 0x80) u = c;
    else if (c < 0xe0) u = ((c & 31) << 6) | (b[i++] & 63);
    else if (c < 0xf0) u = ((c & 15) << 12) | ((b[i++] & 63) << 6) | (b[i++] & 63);
    else u = ((c & 7) << 18) | ((b[i++] & 63) << 12) | ((b[i++] & 63) << 6) | (b[i++] & 63);
    if (u > 0xffff) { u -= 0x10000; cur.push(0xd800 + (u >> 10), 0xdc00 + (u & 1023)); } else cur.push(u);
    if (cur.length >= 4096) { parts.push(String.fromCharCode.apply(null, cur)); cur = []; }
  }
  parts.push(String.fromCharCode.apply(null, cur));
  return parts.join("");
}
function cmUtf8Enc(s) {
  var n = s.length, o = new Uint8Array(n * 3), p = 0;
  for (var i = 0; i < n; i++) {
    var c = s.charCodeAt(i);
    if (c >= 0xd800 && c < 0xdc00 && i + 1 < n) { c = 0x10000 + ((c - 0xd800) << 10) + (s.charCodeAt(++i) - 0xdc00); }
    if (c < 0x80) o[p++] = c;
    else if (c < 0x800) { o[p++] = 0xc0 | (c >> 6); o[p++] = 0x80 | (c & 63); }
    else if (c < 0x10000) { o[p++] = 0xe0 | (c >> 12); o[p++] = 0x80 | ((c >> 6) & 63); o[p++] = 0x80 | (c & 63); }
    else { o[p++] = 0xf0 | (c >> 18); o[p++] = 0x80 | ((c >> 12) & 63); o[p++] = 0x80 | ((c >> 6) & 63); o[p++] = 0x80 | (c & 63); }
  }
  return o.subarray(0, p);
}
function cmMd5(str) {
  var b = cmUtf8Enc(str), n = b.length, words = ((n + 8) >>> 6) + 1, X = new Int32Array(words * 16), i;
  for (i = 0; i < n; i++) X[i >> 2] |= b[i] << ((i % 4) * 8);
  X[n >> 2] |= 0x80 << ((n % 4) * 8);
  X[words * 16 - 2] = n * 8;
  var K = cmMd5.K;
  if (!K) { K = cmMd5.K = new Int32Array(64); for (i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0; }
  var R = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
  var A = 0x67452301, B = 0xefcdab89 | 0, C = 0x98badcfe | 0, D = 0x10325476;
  for (var o = 0; o < X.length; o += 16) {
    var a = A, c1 = B, c = C, d = D;
    for (i = 0; i < 64; i++) {
      var f, g, q = i >> 4;
      if (q === 0) { f = (c1 & c) | (~c1 & d); g = i; }
      else if (q === 1) { f = (d & c1) | (~d & c); g = (5 * i + 1) % 16; }
      else if (q === 2) { f = c1 ^ c ^ d; g = (3 * i + 5) % 16; }
      else { f = c ^ (c1 | ~d); g = (7 * i) % 16; }
      var s = R[q * 4 + (i % 4)], t = (a + f + K[i] + X[o + g]) | 0, tmp = d;
      d = c; c = c1; c1 = (c1 + ((t << s) | (t >>> (32 - s)))) | 0; a = tmp;
    }
    A = (A + a) | 0; B = (B + c1) | 0; C = (C + c) | 0; D = (D + d) | 0;
  }
  var out = "", arr = [A, B, C, D];
  for (i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { var v = (arr[i] >>> (j * 8)) & 255; out += (v < 16 ? "0" : "") + v.toString(16); }
  return out;
}

const CMCC_STORE = "cmcc_sign_egern_v1";
const CMCC_BASE = "https://wx.10086.cn";
const CMCC_ACTIVITY = "1021122301";
const CMCC_CHANNEL = "P00000132551";
const CMCC_HUB = "qwhdhub";
const CMCC_H5_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148/wkwebview leadeon/12.5.9/CMCCIT";
const CMCC_APP_UA = "ChinaMobile/12.5.9 (iPhone; iOS 27.0.1; Scale/3.00)";
const CMCC_REQ_KEY = "tVkdaRWRY0ZkV1Vr";
const CMCC_REQ_IV = "VjFSQ1ZtVkQxRTlQ";
const CMCC_RESP_KEY = "RYV0hCV1lV25KYVJ";
const CMCC_TOK_KEY = "bAIgvwAuA4tbDr9d";
const CMCC_TOK_IV = "9791027341711819";
const CMCC_SALT = "Leadeon/SecurityOrganization";

function cmccError(err) {
  return (err && (err.message || err.error)) || String(err || "未知错误");
}

function cmccLog(text) {
  console.log("[中国移动签到] " + text);
}

function cmccMaskPhone(p) {
  var s = String(p || "").replace(/\D/g, "");
  if (s.length === 11) return s.slice(0, 3) + "****" + s.slice(7);
  return s || "";
}

function cmccStatePhone(st) {
  if (!st) return "";
  if (st.base && st.base.userCheckId) {
    var n = parseInt(String(st.base.userCheckId), 16);
    if (n && String(n).length === 11) return String(n);
  }
  if (st.phone) return String(st.phone);
  return "";
}

function cmccLoad(ctx) {
  try {
    var raw = ctx.storage.get(CMCC_STORE);
    return JSON.parse(raw || "{}") || {};
  } catch (e) {
    return {};
  }
}

function cmccSave(ctx, state) {
  try {
    ctx.storage.set(CMCC_STORE, JSON.stringify(state));
  } catch (e) {}
}

function cmccUpdate(ctx, patch) {
  var st = cmccLoad(ctx);
  var keys = Object.keys(patch || {});
  for (var i = 0; i < keys.length; i++) {
    var k = keys[i];
    if (k === "base" && patch.base && st.base) st.base = Object.assign({}, st.base, patch.base);
    else st[k] = patch[k];
  }
  cmccSave(ctx, st);
  return st;
}

function cmccNotify(ctx, subtitle, body) {
  var st = cmccLoad(ctx);
  var ph = cmccMaskPhone(cmccStatePhone(st));
  var sub = (ph ? ph + " · " : "") + (subtitle || "");
  try {
    ctx.notify({
      title: "中国移动签到",
      subtitle: sub,
      body: body || ""
    });
  } catch (e) {}
}

function cmccCaptureNotify(ctx, detail) {
  var st = cmccLoad(ctx);
  var now = Date.now();
  if (st.ckNotifyAt && now - Number(st.ckNotifyAt) < 120000) return;
  st.ckNotifyAt = now;
  cmccSave(ctx, st);
  cmccNotify(ctx, "CK 已获取", detail || "之后会自动签到，也可先手动运行任务「中国移动签到」");
}

function cmccSleep(ms) {
  if (typeof setTimeout === "function") {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }
  return Promise.resolve();
}

function cmccPad(n) {
  return n < 10 ? "0" + n : String(n);
}

function cmccToday() {
  var d = new Date(Date.now() + 8 * 3600 * 1000);
  return String(d.getUTCFullYear()) + cmccPad(d.getUTCMonth() + 1) + cmccPad(d.getUTCDate());
}

function cmccBytes(s) {
  var out = new Uint8Array(s.length);
  for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i) & 255;
  return out;
}

function cmccAesEncStr(text, keyStr, ivStr) {
  return cmB64Enc(CM_AES.encrypt(cmUtf8Enc(text), cmccBytes(keyStr), cmccBytes(ivStr)));
}

function cmccAesDecStr(body, keyStr, ivStr) {
  if (typeof body !== "string") return null;
  var ct = cmB64Dec(body);
  if (!ct || !ct.length) return null;
  var pt = CM_AES.decrypt(ct, cmccBytes(keyStr), cmccBytes(ivStr));
  if (!pt) return null;
  return cmUtf8Dec(pt);
}

function cmccUuid() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    var r = Math.floor(Math.random() * 16);
    var v = c === "x" ? r : ((r & 3) | 8);
    return v.toString(16);
  });
}

function cmccLegacyReq() {
  try { return typeof $request !== "undefined" ? $request : null; } catch (e) { return null; }
}

function cmccLegacyResp() {
  try { return typeof $response !== "undefined" ? $response : null; } catch (e) { return null; }
}

function cmccHeaderOne(headers, name) {
  if (!headers) return "";
  if (typeof headers.get === "function") {
    var v = headers.get(name);
    if (v != null && String(v) !== "") return String(v);
  }
  var keys = Object.keys(headers);
  for (var i = 0; i < keys.length; i++) {
    if (keys[i].toLowerCase() === name.toLowerCase()) {
      var val = headers[keys[i]];
      if (val == null) return "";
      return Array.isArray(val) ? val.join(", ") : String(val);
    }
  }
  return "";
}

function cmccHeader(headers, name, fallbackHeaders) {
  var v = cmccHeaderOne(headers, name);
  if (v) return v;
  return fallbackHeaders ? cmccHeaderOne(fallbackHeaders, name) : "";
}

function cmccSetCookieRawOne(headers) {
  if (!headers) return "";
  if (typeof headers.getAll === "function") {
    var all = headers.getAll("set-cookie");
    if (Array.isArray(all) && all.length) return all;
  }
  var keys = Object.keys(headers);
  for (var i = 0; i < keys.length; i++) {
    if (keys[i].toLowerCase() === "set-cookie") {
      var raw = headers[keys[i]];
      if (Array.isArray(raw) && raw.length) return raw;
      if (raw != null && String(raw) !== "") return String(raw);
    }
  }
  return cmccHeaderOne(headers, "set-cookie");
}

function cmccSetCookieRaw(headers, fallbackHeaders) {
  var v = cmccSetCookieRawOne(headers);
  if (Array.isArray(v) ? v.length : Boolean(v)) return v;
  return fallbackHeaders ? cmccSetCookieRawOne(fallbackHeaders) : "";
}

async function cmccReadBody(obj, legacy) {
  if (obj && typeof obj.text === "function" && obj.body != null) {
    try {
      var t = await obj.text();
      if (typeof t === "string" && t.length) return t;
    } catch (e) {}
  }
  try {
    if (legacy && typeof legacy.body === "string" && legacy.body.length) return legacy.body;
  } catch (e) {}
  if (obj && typeof obj.body === "string" && obj.body.length) return obj.body;
  return "";
}

function cmccCookieList(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.map(function (x) { return String(x || ""); });
  return String(raw).split(/,(?=\s*[A-Za-z][A-Za-z0-9_\-]*=)/);
}

function cmccCookieMap(raw) {
  var list = cmccCookieList(raw), map = {};
  for (var i = 0; i < list.length; i++) {
    var seg = String(list[i] || "").trim().split(";")[0];
    var eq = seg.indexOf("=");
    if (eq < 1) continue;
    var k = seg.slice(0, eq).trim();
    var v = seg.slice(eq + 1).trim();
    if (k) map[k] = v;
  }
  return map;
}

function cmccAppTokenFromHeaders(headers, fallbackHeaders) {
  var list = cmccCookieList(cmccSetCookieRaw(headers, fallbackHeaders));
  for (var i = 0; i < list.length; i++) {
    var sc = String(list[i] || "").trim();
    if (/(?:^|;\s*)JSESSIONID=/.test(sc)) return sc;
  }
  return "";
}

function cmccPickParams(text, out) {
  if (!text) return;
  var s = String(text);
  var m = /\/qwhdmark\/(\d+)/.exec(s);
  if (m && m[1]) out.activityId = m[1];
  var c = /[?&]channelId=([A-Za-z0-9]+)/.exec(s);
  if (c && c[1]) out.channelId = c[1];
}

function cmccLearnParams(ctx, url, referer) {
  var patch = {};
  function add(s) {
    if (!s) return;
    var str = String(s);
    cmccPickParams(str, patch);
    try {
      var dec = decodeURIComponent(str);
      if (dec !== str) cmccPickParams(dec, patch);
      var m = /[?&]actUrl=([^&#]+)/.exec(dec);
      if (m) {
        var au = decodeURIComponent(m[1]);
        cmccPickParams(au, patch);
        try { cmccPickParams(decodeURIComponent(au), patch); } catch (e) {}
      }
    } catch (e) {}
  }
  add(url);
  add(referer);
  if (Object.keys(patch).length) cmccUpdate(ctx, patch);
}

async function cmccFetch(ctx, req) {
  var method = String(req.method || "GET").toLowerCase();
  var fn = ctx.http[method];
  if (typeof fn !== "function") throw new Error("不支持的 HTTP 方法：" + method);
  var opts = {
    headers: req.headers || {},
    timeout: req.timeout || 20000,
    credentials: "omit"
  };
  if (req.body !== undefined && req.body !== null) opts.body = req.body;
  if (req.redirect) opts.redirect = req.redirect;
  var resp = await fn.call(ctx.http, req.url, opts);
  var body = "";
  try {
    body = typeof resp.text === "function" ? await resp.text() : String(resp.body || "");
  } catch (e) {}
  return { statusCode: resp.status, headers: resp.headers, body: body };
}

function cmccOnRequestHeader(ctx) {
  var legacyReq = cmccLegacyReq();
  var url = (ctx.request && ctx.request.url) || (legacyReq && legacyReq.url) || "";
  var headers = (ctx.request && ctx.request.headers) || null;
  var fallbackHeaders = (legacyReq && legacyReq.headers) || null;
  if (/\/qwhdhub\/api\/mark\//.test(url)) {
    var ck = cmccHeader(headers, "cookie", fallbackHeaders);
    var m = /(?:^|;\s*)QWHD_SESSION_TOKEN=([^;]+)/.exec(ck);
    if (m) {
      var patch = { h5Token: m[1], h5At: Date.now(), h5Cookie: ck };
      var ref = cmccHeader(headers, "referer", fallbackHeaders);
      if (/\/qwhdmark\//.test(ref)) patch.referer = ref;
      cmccUpdate(ctx, patch);
      cmccCaptureNotify(ctx, "活动 CK 已获取");
    }
    cmccLearnParams(ctx, url, cmccHeader(headers, "referer", fallbackHeaders));
  }
}

async function cmccOnRequestBody(ctx) {
  var legacyReq = cmccLegacyReq();
  var url = (ctx.request && ctx.request.url) || (legacyReq && legacyReq.url) || "";
  var headers = (ctx.request && ctx.request.headers) || null;
  var fallbackHeaders = (legacyReq && legacyReq.headers) || null;
  var body = await cmccReadBody(ctx.request, legacyReq);
  if (/\/qwhdsso\/appTokenLogin/i.test(url)) {
    var obj = null;
    try { obj = JSON.parse(body); } catch (e) {}
    if (!obj) return;
    var patch = {};
    if (obj.token && /JSESSIONID=/.test(String(obj.token))) {
      patch.appToken = String(obj.token);
      patch.appTokenAt = Date.now();
    }
    if (obj.jwtToken) patch.jwt = String(obj.jwtToken);
    var base = {};
    ["provinceCode", "cityCode", "userCheckId", "carrierOperator", "appVersionCode"].forEach(function (k) {
      if (obj[k]) base[k] = String(obj[k]);
    });
    if (Object.keys(base).length) patch.base = base;
    var ua = cmccHeader(headers, "user-agent", fallbackHeaders);
    if (ua) patch.h5Ua = ua;
    cmccUpdate(ctx, patch);
    cmccLearnParams(ctx, url, cmccHeader(headers, "referer", fallbackHeaders));
    if (patch.appToken || patch.base) cmccCaptureNotify(ctx, "App CK 已保存，之后可自动签到");
    return;
  }
  if (/\/biz-orange\/LN\/.+\/autoLogin/i.test(url)) {
    var plain = cmccAesDecStr(body, CMCC_REQ_KEY, CMCC_REQ_IV);
    if (!plain) return;
    var tpl = null;
    try { tpl = JSON.parse(plain); } catch (e) {}
    if (!tpl || !tpl.xk) return;
    var p = { tpl: plain, xk: String(tpl.xk), tplUrl: url, tplAt: Date.now() };
    var ua2 = cmccHeader(headers, "user-agent", fallbackHeaders);
    if (ua2) p.tplUa = ua2;
    if (tpl.tel) p.phone = String(tpl.tel);
    var hadTpl = !!cmccLoad(ctx).tpl;
    cmccUpdate(ctx, p);
    if (!hadTpl) cmccCaptureNotify(ctx, "自动登录模板已保存，可自动刷新 CK");
  }
}

async function cmccOnResponse(ctx) {
  var legacyReq = cmccLegacyReq();
  var legacyResp = cmccLegacyResp();
  var headers = (ctx.response && ctx.response.headers) || null;
  var fallbackHeaders = (legacyResp && legacyResp.headers) || null;
  var reqUrl = (ctx.request && ctx.request.url) || (legacyReq && legacyReq.url) || "";
  var map = cmccCookieMap(cmccSetCookieRaw(headers, fallbackHeaders));
  if (map.QWHD_SESSION_TOKEN) {
    var parts = [];
    if (map.qwhd_center_router) parts.push("qwhd_center_router=" + map.qwhd_center_router);
    if (map.yx) parts.push("yx=" + map.yx);
    parts.push("QWHD_SESSION_TOKEN=" + map.QWHD_SESSION_TOKEN);
    var patch = { h5Token: map.QWHD_SESSION_TOKEN, h5At: Date.now(), h5Cookie: parts.join("; ") };
    if (/\/qwhdmark\//.test(reqUrl)) patch.referer = reqUrl;
    cmccUpdate(ctx, patch);
    cmccCaptureNotify(ctx, "活动 CK 已获取");
  }
  if (!/\/qwhdsso\/appTokenLogin|\/biz-orange\/LN\/.+autoLogin/i.test(reqUrl)) return;
  var body = await cmccReadBody(ctx.response, legacyResp);
  if (typeof body !== "string" || !body.length) return;
  var obj = null;
  try { obj = JSON.parse(body); } catch (e) {}
  if (obj) {
    if (obj.code === "SUCCESS" && obj.data && obj.data.jwt) {
      cmccUpdate(ctx, { jwt: String(obj.data.jwt), jwtAt: Date.now() });
      cmccCaptureNotify(ctx, "登录凭证已更新");
      if (obj.data.url) {
        try { cmccLearnParams(ctx, "", decodeURIComponent(obj.data.url)); } catch (e) { cmccLearnParams(ctx, "", obj.data.url); }
      }
    }
    return;
  }
  if (body.length > 200000 || !/^[A-Za-z0-9+/=\s]+$/.test(body)) return;
  var dec = cmccAesDecStr(body, CMCC_RESP_KEY, CMCC_REQ_IV);
  if (!dec) return;
  var d = null;
  try { d = JSON.parse(dec); } catch (e) {}
  if (d && String(d.retCode) === "000000") {
    var at = cmccAppTokenFromHeaders(headers, fallbackHeaders);
    if (at) {
      var okPatch = { appToken: at, appTokenAt: Date.now() };
      if (d.rspBody && /^1\d{10}$/.test(String(d.rspBody.userName || ""))) okPatch.phone = String(d.rspBody.userName);
      cmccUpdate(ctx, okPatch);
      cmccCaptureNotify(ctx, "App CK 已获取");
    }
  }
}

function cmccEnsureBase(st) {
  var tpl = null;
  try { tpl = JSON.parse(st.tpl || "{}"); } catch (e) { tpl = null; }
  var b = st.base || {};
  if (!b.provinceCode && tpl && tpl.prov) b.provinceCode = String(tpl.prov);
  if (!b.cityCode && tpl && tpl.city) b.cityCode = String(tpl.city);
  if (!b.userCheckId) {
    var ph = st.phone || (tpl && tpl.tel) || "";
    if (/^1\d{10}$/.test(String(ph))) b.userCheckId = parseInt(String(ph), 10).toString(16);
  }
  if (!b.appVersionCode && tpl && tpl.cv) b.appVersionCode = String(tpl.cv);
  if (!b.carrierOperator) b.carrierOperator = "002";
  if (!b.provinceCode) b.provinceCode = "571";
  if (!b.cityCode) b.cityCode = "0579";
  if (!b.appVersionCode) b.appVersionCode = "12.5.9";
  st.base = b;
  return b;
}

function cmccMintAllowed(st) {
  var tpl = null;
  try { tpl = JSON.parse(st.tpl || "{}"); } catch (e) { tpl = null; }
  if (!tpl || !st.xk) return false;
  if (st.base && st.base.userCheckId && tpl.tel) {
    var dec = String(parseInt(String(st.base.userCheckId), 16));
    if (dec !== String(tpl.tel)) return false;
  }
  return true;
}

async function cmccGetLoginPage(ctx, st) {
  var activityId = st.activityId || CMCC_ACTIVITY;
  var channelId = st.channelId || CMCC_CHANNEL;
  var actUrl = CMCC_BASE + "/" + CMCC_HUB + "/qwhdmark/" + activityId + "?channelId=" + channelId;
  var loginUrl = CMCC_BASE + "/qwhdsso/login?dlwmh=true&actUrl=" + encodeURIComponent(actUrl);
  var res = await cmccFetch(ctx, {
    url: loginUrl,
    method: "GET",
    headers: {
      "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "zh-CN,zh-Hans;q=0.9",
      "User-Agent": st.h5Ua || CMCC_H5_UA
    }
  });
  if (res.statusCode < 200 || res.statusCode >= 300) throw new Error("登录页 HTTP " + res.statusCode);
  var html = String(res.body || "");
  var m = /loginPath\s*=\s*['"]([^'"]+)['"]/.exec(html);
  if (!m) m = /(\/appTokenLogin\?sid=[A-Za-z0-9]+)/.exec(html);
  if (!m) throw new Error("登录页未返回 sid");
  var p = m[1];
  if (p.charAt(0) !== "/") p = "/" + p;
  if (p.indexOf("/qwhdsso/") !== 0) p = "/qwhdsso" + p;
  return { url: CMCC_BASE + p, actUrl: actUrl, loginUrl: loginUrl };
}

async function cmccPostLogin(ctx, st, lp, kind, value) {
  var base = cmccEnsureBase(st);
  var body = {
    jwtToken: kind === "jwt" ? value : null,
    token: kind === "jwt" ? "" : value,
    provinceCode: base.provinceCode,
    cityCode: base.cityCode,
    userCheckId: base.userCheckId,
    carrierOperator: base.carrierOperator || "002",
    appVersionCode: base.appVersionCode || "12.5.9",
    took: 60 + Math.floor(Math.random() * 300)
  };
  var res = await cmccFetch(ctx, {
    url: lp.url,
    method: "POST",
    headers: {
      "Accept": "*/*",
      "Content-Type": "application/json;charset=UTF-8",
      "Origin": CMCC_BASE,
      "Referer": lp.loginUrl,
      "Accept-Language": "zh-CN,zh-Hans;q=0.9",
      "User-Agent": st.h5Ua || CMCC_H5_UA
    },
    body: JSON.stringify(body)
  });
  var json = null;
  try { json = JSON.parse(res.body || ""); } catch (e) {}
  if (!json) throw new Error("登录返回无法解析（HTTP " + res.statusCode + "）");
  return json;
}

async function cmccMint(ctx, st) {
  var now = Date.now();
  if (!cmccMintAllowed(st)) throw new Error("缺少可用的自动登录模板，请冷启动中国移动 App 一次");
  if (st.blockedUntil && Number(st.blockedUntil) > now) throw new Error("登录风控静默中，暂不自动刷新 CK");
  if (st.mintAt && now - Number(st.mintAt) < 10 * 60 * 1000) throw new Error("距上次自动刷新不足 10 分钟");
  var url = st.tplUrl || "https://client.app.coc.10086.cn/biz-orange/LN/uamrandcodelogin/autoLogin";
  var plain = String(st.tpl || "");
  var xk = String(st.xk || "");
  var ts = String(now);
  var nonce = String(10000000 + Math.floor(Math.random() * 90000000));
  var jsid = cmccUuid();
  var path = url.replace(/^https?:\/\/[^/]+/, "");
  var tok = cmB64Enc(CM_AES.encrypt(cmUtf8Enc(xk + "_" + path + "_" + ts + "_" + nonce), cmccBytes(CMCC_TOK_KEY), cmccBytes(CMCC_TOK_IV)));
  var xs = cmMd5(url + "_" + plain + "_" + CMCC_SALT);
  var sign = cmMd5(tok + "_" + ts + "_" + nonce + "_" + jsid);
  var payload = cmccAesEncStr(plain, CMCC_REQ_KEY, CMCC_REQ_IV);
  st.mintAt = now;
  cmccSave(ctx, st);
  var res = await cmccFetch(ctx, {
    url: url,
    method: "POST",
    headers: {
      "Accept": "*/*",
      "xs": xs,
      "x-sign": sign,
      "x-nonce": nonce,
      "x-token": tok,
      "x-qen": "14",
      "x-time": ts,
      "Accept-Encoding": "deflate",
      "Accept-Language": "zh-Hans-CN;q=1",
      "Content-Type": "application/Json",
      "User-Agent": st.tplUa || CMCC_APP_UA,
      "Cookie": "JSESSIONID=" + jsid + "; UID=placeholder"
    },
    body: payload
  });
  var dec = cmccAesDecStr(res.body, CMCC_RESP_KEY, CMCC_REQ_IV);
  var obj = null;
  try { obj = JSON.parse(dec || ""); } catch (e) {}
  if (!obj) throw new Error("自动登录返回无法解密（HTTP " + res.statusCode + "）");
  var code = String(obj.retCode || "");
  if (code !== "000000") {
    var block = 0;
    if (code === "214100") block = 2 * 3600 * 1000;
    else if (code === "214103") block = 24 * 3600 * 1000;
    else if (code === "213245") block = 2 * 3600 * 1000;
    else if (code === "233031") block = 10 * 60 * 1000;
    else if (code === "420000") block = 2 * 3600 * 1000;
    if (block) {
      st.blockedUntil = Date.now() + block;
      st.blockedCode = code;
      cmccSave(ctx, st);
    }
    throw new Error("自动登录失败：" + code + " " + (obj.retDesc || ""));
  }
  var at = cmccAppTokenFromHeaders(res.headers);
  if (!at) throw new Error("自动登录未返回新的 App 会话");
  st.appToken = at;
  st.appTokenAt = Date.now();
  st.blockedUntil = 0;
  st.blockedCode = "";
  cmccSave(ctx, st);
  cmccLog("已自动刷新 App CK");
  return at;
}

async function cmccEstablish(ctx, st, force) {
  var now = Date.now();
  if (!force && st.h5Cookie && st.referer && now - Number(st.h5At || 0) < 20 * 60 * 1000) {
    return { cookie: st.h5Cookie, referer: st.referer };
  }
  var lp = await cmccGetLoginPage(ctx, st);
  var resp = null;
  if (st.jwt) {
    resp = await cmccPostLogin(ctx, st, lp, "jwt", st.jwt);
    if (resp.code !== "SUCCESS") resp = null;
  }
  if (!resp && st.appToken) {
    resp = await cmccPostLogin(ctx, st, lp, "token", st.appToken);
    if (resp.code !== "SUCCESS") resp = null;
  }
  if (!resp) {
    var fresh = await cmccMint(ctx, st);
    resp = await cmccPostLogin(ctx, st, lp, "token", fresh);
    if (resp.code !== "SUCCESS") throw new Error("App 登录失败：" + (resp.code || "") + " " + (resp.msg || ""));
  }
  var data = resp.data || {};
  if (!data.url) throw new Error("登录响应缺少活动页地址");
  if (data.jwt) {
    st.jwt = String(data.jwt);
    st.jwtAt = now;
  }
  var curUrl = data.url;
  var finalUrl = data.url;
  var map = {};
  var cookieJar = {};
  for (var hop = 0; hop < 5; hop++) {
    var reqHeaders = {
      "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "zh-CN,zh-Hans;q=0.9",
      "User-Agent": st.h5Ua || CMCC_H5_UA
    };
    var jarKeys = Object.keys(cookieJar);
    if (jarKeys.length) {
      reqHeaders["Cookie"] = jarKeys.map(function (k) { return k + "=" + cookieJar[k]; }).join("; ");
    }
    var res = await cmccFetch(ctx, {
      url: curUrl,
      method: "GET",
      headers: reqHeaders,
      redirect: "manual"
    });
    if (res.statusCode < 200 || res.statusCode >= 400) throw new Error("活动页 HTTP " + res.statusCode);
    var hopMap = cmccCookieMap(cmccSetCookieRaw(res.headers));
    var hk = Object.keys(hopMap);
    for (var hi = 0; hi < hk.length; hi++) {
      map[hk[hi]] = hopMap[hk[hi]];
      cookieJar[hk[hi]] = hopMap[hk[hi]];
    }
    if (map.QWHD_SESSION_TOKEN) {
      finalUrl = curUrl;
      break;
    }
    if (res.statusCode >= 300 && res.statusCode < 400) {
      var loc = cmccHeader(res.headers, "location");
      if (!loc) break;
      if (/^https?:\/\//i.test(loc)) curUrl = loc;
      else if (loc.charAt(0) === "/") curUrl = CMCC_BASE + loc;
      else curUrl = curUrl.replace(/[^/]*$/, "") + loc;
      finalUrl = curUrl;
      continue;
    }
    break;
  }
  if (!map.QWHD_SESSION_TOKEN) throw new Error("活动会话未下发 QWHD_SESSION_TOKEN");
  var parts = [];
  if (map.qwhd_center_router) parts.push("qwhd_center_router=" + map.qwhd_center_router);
  if (map.yx) parts.push("yx=" + map.yx);
  parts.push("QWHD_SESSION_TOKEN=" + map.QWHD_SESSION_TOKEN);
  st.h5Cookie = parts.join("; ");
  st.h5Token = map.QWHD_SESSION_TOKEN;
  st.h5At = now;
  st.referer = finalUrl;
  cmccSave(ctx, st);
  cmccLog("活动 CK 已刷新");
  cmccLearnParams(ctx, "", finalUrl);
  return { cookie: st.h5Cookie, referer: finalUrl };
}

async function cmccMarkApi(ctx, st, session, path, body) {
  var res = await cmccFetch(ctx, {
    url: CMCC_BASE + "/" + CMCC_HUB + "/api/mark/" + path,
    method: "POST",
    headers: {
      "Accept": "*/*",
      "Content-Type": "application/json;charset=UTF-8",
      "Origin": CMCC_BASE,
      "Referer": session.referer,
      "login-check": "1",
      "x-requested-with": "XMLHttpRequest",
      "Accept-Language": "zh-CN,zh-Hans;q=0.9",
      "User-Agent": st.h5Ua || CMCC_H5_UA,
      "Cookie": session.cookie
    },
    body: JSON.stringify(body || {})
  });
  if (res.statusCode < 200 || res.statusCode >= 300) throw new Error("接口 HTTP " + res.statusCode);
  var json = null;
  try { json = JSON.parse(res.body || ""); } catch (e) {}
  if (!json) throw new Error("接口返回无法解析");
  return json;
}

async function cmccTask(ctx, opts) {
  var doSign = !opts || opts.doSign !== false;
  var doAward = !opts || opts.doAward !== false;
  var st = cmccLoad(ctx);
  cmccEnsureBase(st);
  if (!st.jwt && !st.appToken && !st.tpl) {
    cmccNotify(ctx, "尚未获取 CK", "请打开中国移动 App → 我的 → 签到有礼，进入签到页一次后自动获取");
    return;
  }
  var today = cmccToday();
  var session = await cmccEstablish(ctx, st, false);
  var status = await cmccMarkApi(ctx, st, session, "mark31/markstatus", {});
  if (!status || status.code !== "SUCCESS") {
    session = await cmccEstablish(ctx, st, true);
    status = await cmccMarkApi(ctx, st, session, "mark31/markstatus", {});
  }
  if (!status || status.code !== "SUCCESS") {
    throw new Error("查询签到状态失败：" + ((status && ((status.code || "") + " " + (status.msg || ""))) || "无返回"));
  }
  var data = status.data || {};
  var list = Array.isArray(data.markstatus) ? data.markstatus : [];
  var item = null;
  for (var i = 0; i < list.length; i++) {
    if (String(list[i].date) === today) { item = list[i]; break; }
  }
  var signed = !!item && (String(item.status) === "1" || String(item.status) === "2");
  var acc = data.userinfo && data.userinfo.accumulateTimes != null ? data.userinfo.accumulateTimes : "?";
  var lines = [];
  if (doSign) {
    if (signed) {
      lines.push("今日已签到（累计 " + acc + " 天）");
    } else {
      var mark = await cmccMarkApi(ctx, st, session, "mark31/domark", { date: today });
      var mcode = mark && mark.code;
      var mmsg = (mark && mark.msg) || "";
      var mstatus = (mark && mark.status) || "";
      if (!(mcode === "SUCCESS" || mstatus === "HAVE_MARKED" || /已签/.test(mmsg))) {
        throw new Error("签到失败：" + (mcode || "") + " " + (mstatus || "") + " " + mmsg);
      }
      var again = await cmccMarkApi(ctx, st, session, "mark31/markstatus", {});
      if (again && again.code === "SUCCESS") {
        data = again.data || data;
        acc = data.userinfo && data.userinfo.accumulateTimes != null ? data.userinfo.accumulateTimes : acc;
      } else if (mark && mark.data && Array.isArray(mark.data.taskAwardChance)) {
        data.taskAwardChance = mark.data.taskAwardChance;
      }
      if (mstatus === "HAVE_MARKED") {
        lines.push("今日已签到（累计 " + acc + " 天）");
      } else {
        var prize = mark.data && mark.data.markPrize && mark.data.markPrize.name ? mark.data.markPrize.name : "";
        lines.push("签到成功（累计 " + acc + " 天）" + (prize ? "，获得：" + prize : ""));
      }
    }
  }
  if (doAward) {
    var chances = Array.isArray(data.taskAwardChance) ? data.taskAwardChance : [];
    if (!chances.length) lines.push("可领奖励：无");
    for (var j = 0; j < chances.length; j++) {
      var t = chances[j] || {};
      if (!t.id) continue;
      var r = await cmccMarkApi(ctx, st, session, "mark31/taskAward/" + encodeURIComponent(String(t.id)), {});
      var pn = r && r.data && r.data.prizeName ? r.data.prizeName : "";
      if (r && r.code === "SUCCESS" && pn) lines.push("领奖：" + pn);
      else lines.push("领奖 " + t.id + "：" + ((r && (r.msg || r.status || r.code)) || "失败"));
      await cmccSleep(1200);
    }
  }
  if (!lines.length) return;
  st.lastRun = new Date().toISOString();
  st.lastDate = today;
  st.lastResult = lines.join("；");
  cmccSave(ctx, st);
  cmccLog(lines.join(" | "));
  if (lines.length === 1) cmccNotify(ctx, lines[0], "");
  else cmccNotify(ctx, lines[0], lines.slice(1).join("\n"));
}

async function cmccRewrite(ctx) {
  if (ctx.response && (ctx.response.status || ctx.response.headers || ctx.response.body != null)) {
    await cmccOnResponse(ctx);
    return;
  }
  if (ctx.request && ctx.request.url) {
    var url = ctx.request.url || "";
    if (/\/qwhdsso\/appTokenLogin/i.test(url) || /\/biz-orange\/LN\/.+\/autoLogin/i.test(url)) {
      await cmccOnRequestBody(ctx);
    } else if (/\/qwhdhub\/api\/mark\//.test(url)) {
      cmccOnRequestHeader(ctx);
    }
  }
}

export default async function (ctx) {
  var env = (ctx && ctx.env) || {};
  if (!ctx.request && !ctx.response) {
    var doSign = String(env.CMCC_SIGN) !== "false";
    var doAward = String(env.CMCC_AWARD) !== "false";
    if (!doSign && !doAward) return {};
    try {
      await cmccTask(ctx, { doSign: doSign, doAward: doAward });
    } catch (err) {
      var msg = cmccError(err);
      cmccLog("任务失败：" + msg);
      if (/CK|登录|会话|sid|风控|模板|App/.test(msg)) {
        cmccNotify(ctx, "CK 已失效，请重新获取", msg + "\n请打开中国移动 App → 我的 → 签到有礼 进入签到页一次");
      } else {
        cmccNotify(ctx, "签到失败", msg.slice(0, 160));
      }
    }
    return {};
  }

  if (String(env.CMCC_CAPTURE) === "false") return {};
  try {
    await cmccRewrite(ctx);
  } catch (e) {
    cmccLog("CK 捕获失败：" + cmccError(e));
  }
  return {};
}
