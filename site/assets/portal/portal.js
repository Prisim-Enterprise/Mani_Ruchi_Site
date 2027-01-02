/* Made by build.mjs from portal/chef-registration.html. Do not edit. */
/* ------------------------------------------------------------------
   Backend connection. On this computer the portal talks to the local
   backend. On maniruchi.com (it is served at www.maniruchi.com/join/register)
   it talks to api.maniruchi.com. Anywhere else it expects the API on the
   same site under /api.
   Calls used: /auth/applicant/sign-in-methods, /auth/applicant/start, /auth/google/applicant, /auth/otp/request, /auth/otp/verify, /auth/refresh,
   /chefs/me/registration, /chefs/register, /chefs/documents, /uploads,
   /payments/chef-registration/razorpay, /payments/chef-registration/verify.
------------------------------------------------------------------- */
const IS_LOCAL = ["localhost", "127.0.0.1"].includes(location.hostname);
const ON_MANIRUCHI = /(^|\.)maniruchi\.com$/.test(location.hostname) && location.hostname !== "api.maniruchi.com";
const API = IS_LOCAL ? "http://localhost:3000/api" : ON_MANIRUCHI ? "https://api.maniruchi.com/api" : "/api";

const STEPS = [
  { label: "About you", hint: "Name and contact" }, { label: "Your kitchen", hint: "Name and address" },
  { label: "Licence and bank", hint: "FSSAI and payouts" }, { label: "What you cook", hint: "Food type and cuisines" },
  { label: "Documents", hint: "Proofs and photos" }, { label: "Payment", hint: "Registration fee" }, { label: "Review", hint: "Application and receipt" },
];
const LAST = 4; /* last step of the form; payment and review follow on their own pages */
const OPTIONS = {
  cuisines: ["Kannada / Local", "South Indian", "North Indian", "Andhra", "Kerala", "Tamil", "Maharashtrian", "Gujarati", "Bengali", "Chinese", "Continental", "Bakery"],
  foodCategories: ["Veg meals", "Non-veg meals", "Snacks", "Salads", "Pickles", "Sweets & desserts", "Breakfast", "Tiffin", "Biryani", "Bakery", "Beverages", "Bulk orders"],
};
const ICON = {
  user: '<path d="M12 12a4 4 0 100-8 4 4 0 000 8zM4 20c1.500-3.500 4.500-5 8-5s6.500 1.500 8 5"/>',
  shield: '<path d="M12 3l7 3v6c0 4.400-3 7.600-7 9-4-1.400-7-4.600-7-9V6z"/><path d="M9 12l2 2 4-4"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 10h4M7 14h7M16 10h1"/>',
  home: '<path d="M4 11l8-7 8 7v8a1 1 0 01-1 1h-4v-6h-6v6H5a1 1 0 01-1-1z"/>',
  bank: '<path d="M3 10l9-6 9 6M5 10v8M9.500 10v8M14.500 10v8M19 10v8M3 20h18"/>',
  pot: '<path d="M4 11h16v4a5 5 0 01-5 5H9a5 5 0 01-5-5zM2 11h20M9 7c0-1.500 1-1.500 1-3M14 7c0-1.500 1-1.500 1-3"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.500"/>',
  upload: '<path d="M12 16V5M7.500 9.500L12 5l4.500 4.500M5 19h14"/>',
};
const svg = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICON[n]}</svg>`;

/* via "register": the file URL travels inside the registration. via "document": sent to /chefs/documents with this type. */
const DOCS = [
  { key: "profilePhoto", title: "Your photo", desc: "A clear, recent photo of your face.", icon: "user", required: true, images: true, via: "register", folder: "chefs" },
  { key: "fssaiCertificate", title: "FSSAI certificate", desc: "Registration or licence certificate.", icon: "shield", required: true, via: "register", folder: "documents", type: "fssai_license" },
  { key: "aadhaarCard", title: "Aadhaar card", desc: "Front and back in one photo or PDF.", icon: "card", required: true, via: "document", type: "id_proof", label: "KYC: Aadhaar card" },
  { key: "panCard", title: "PAN card", desc: "A clear copy of your PAN card.", icon: "card", required: true, via: "document", type: "id_proof", label: "KYC: PAN card" },
  { key: "addressProof", title: "Address proof", desc: "Electricity bill or rental agreement.", icon: "home", required: false, via: "document", type: "address_proof" },
  { key: "bankProof", title: "Bank proof", desc: "Cancelled cheque or first page of passbook.", icon: "bank", required: true, via: "document", type: "bank_proof" },
  { key: "kitchenPhotos", title: "Kitchen photos", desc: "Cooking area, storage and washing area. Up to 5 photos.", icon: "camera", required: true, images: true, multiple: 5, via: "document", type: "kitchen_photo" },
  { key: "foodPhotos", title: "Food photos", desc: "Dishes you have cooked. Up to 10 photos.", icon: "pot", required: false, images: true, multiple: 10, via: "register", folder: "food" },
];
/* Aadhaar and PAN are stored as "id_proof" documents and told apart by their "KYC:" label. */
const isAadhaar = (d) => d.type === "id_proof" && d.label === "KYC: Aadhaar card", isPan = (d) => d.type === "id_proof" && d.label === "KYC: PAN card";
const MAX_BYTES = 5 * 1024 * 1024, IMG_TYPES = ["image/jpeg", "image/png", "image/webp"];

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const form = $("#form");
const state = { step: 0, reached: 0, phone: "", google: null, guest: false, chips: { cuisines: [], foodCategories: [] }, files: {}, existing: {}, server: null };
DOCS.forEach((d) => { state.files[d.key] = d.multiple ? [] : null; state.existing[d.key] = d.multiple ? [] : null; });

function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 7000); }
function show(view) { ["gate", "wizard", "pay", "status"].forEach((v) => ($("#" + v).hidden = v !== view)); $("#dock").hidden = view !== "wizard"; $("#toast").hidden = true; window.scrollTo(0, 0); }

/* ================= API ================= */
const session = { get token() { return sessionStorage.getItem("mr_token") || ""; }, set token(v) { v ? sessionStorage.setItem("mr_token", v) : sessionStorage.removeItem("mr_token"); } };
/* The portal keeps its own sign-in cookie ("as=applicant"), separate from the admin portal's, so the two never replace each other in one browser.
   Only the mobile-code sign-in on a server that predates this falls back to the shared cookie. */
async function refreshSession() {
  const ask = async (q) => { const r = await fetch(API + "/auth/refresh" + q, { method: "POST", credentials: "include" }).catch(() => null); const b = r && r.ok ? await r.json().catch(() => null) : null; return (b && b.accessToken) || ""; };
  return (await ask("?as=applicant")) || (!signIn.guest && !state.google ? await ask("") : "");
}
async function api(path, opts = {}, retry = true) {
  const headers = { ...(opts.json ? { "Content-Type": "application/json" } : {}), ...(session.token ? { Authorization: "Bearer " + session.token } : {}) };
  let res;
  try { res = await fetch(API + path, { method: opts.method || "GET", headers, credentials: "include", body: opts.json ? JSON.stringify(opts.json) : opts.body }); }
  catch (e) { throw new Error("Cannot reach the server. Check your connection and try again."); }
  if (res.status === 401 && retry && session.token && !path.startsWith("/auth/")) {
    const fresh = await refreshSession();
    if (fresh) { session.token = fresh; return api(path, opts, false); }
    signOut(); throw new Error("Your session has ended. Please sign in again.");
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) { const err = new Error([].concat(body.message || `Request failed (${res.status})`).join(". ")); err.status = res.status; throw err; }
  return body;
}

/* ================= Sign in ================= */
const otpInputs = [];
$("#otpRow").innerHTML = Array.from({ length: 6 }, (_, i) => `<input id="otp${i}" inputmode="numeric" maxlength="1" autocomplete="${i ? "off" : "one-time-code"}" aria-label="Digit ${i + 1}">`).join("");
$$("#otpRow input").forEach((el, i, all) => {
  otpInputs.push(el);
  el.addEventListener("input", () => { el.value = el.value.replace(/\D/g, "").slice(-1); if (el.value && all[i + 1]) all[i + 1].focus(); });
  el.addEventListener("keydown", (e) => { if (e.key === "Backspace" && !el.value && all[i - 1]) all[i - 1].focus(); });
  el.addEventListener("paste", (e) => { const d = (e.clipboardData.getData("text") || "").replace(/\D/g, "").slice(0, 6); if (d.length > 1) { e.preventDefault(); all.forEach((x, k) => (x.value = d[k] || "")); all[Math.min(d.length, 5)].focus(); } });
});
$("#devNote").hidden = !IS_LOCAL;
function fieldErr(id, msg) { const e = $(id); e.textContent = msg; e.style.display = msg ? "block" : "none"; }
let resendTimer;
function startResendWait() {
  let s = 60; const b = $("#resendOtp"), w = $("#resendWait"); b.disabled = true; clearInterval(resendTimer);
  resendTimer = setInterval(() => { s--; w.textContent = s > 0 ? `in ${s}s` : ""; if (s <= 0) { b.disabled = false; clearInterval(resendTimer); } }, 1000); w.textContent = "in 60s";
}
async function requestOtp(btn) {
  const mobile = $("#loginMobile").value.trim();
  if (!/^[6-9]\d{9}$/.test(mobile)) { fieldErr("#phoneErr", "Enter a valid 10-digit mobile number."); $("#loginMobile").focus(); return; }
  fieldErr("#phoneErr", ""); btn.disabled = true;
  try {
    await api("/auth/otp/request", { method: "POST", json: { mobile } });
    state.phone = mobile; $("#otpPhone").textContent = mobile; $("#phoneForm").hidden = true; $("#otpForm").hidden = false;
    otpInputs.forEach((x) => (x.value = "")); otpInputs[0].focus(); startResendWait();
  } catch (e) { fieldErr("#phoneErr", e.message); } finally { btn.disabled = false; }
}
$("#phoneForm").addEventListener("submit", (e) => { e.preventDefault(); requestOtp($("#sendOtp")); });
$("#loginMobile").addEventListener("input", (e) => (e.target.value = e.target.value.replace(/\D/g, "")));
$("#resendOtp").onclick = () => requestOtp($("#resendOtp"));
$("#changePhone").onclick = () => { $("#otpForm").hidden = true; $("#phoneForm").hidden = false; $("#loginMobile").focus(); };
$("#otpForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const code = otpInputs.map((x) => x.value).join("");
  if (code.length !== 6) { fieldErr("#otpErr", "Enter all 6 digits."); return; }
  fieldErr("#otpErr", ""); const btn = $("#verifyOtp"); btn.disabled = true;
  try {
    const verify = (extra) => api("/auth/otp/verify", { method: "POST", json: { mobile: state.phone, code, ...extra } });
    /* Sign in as a chef applicant. A server that has not been updated yet rejects the "applicant" field before it looks at the code,
       so the same code can be sent again the old way (as a basic account). */
    const out = await verify({ role: "chef", applicant: true }).catch((err) => {
      if (err.status === 400 && /applicant/i.test(err.message)) return verify({ role: "customer" });
      throw err;
    });
    session.token = out.accessToken; sessionStorage.setItem("mr_phone", state.phone);
    await enter();
  } catch (err) { fieldErr("#otpErr", err.message); } finally { btn.disabled = false; }
});
function signOut() {
  api("/auth/logout?as=applicant", { method: "POST" }, false).catch(() => {});
  session.token = ""; sessionStorage.removeItem("mr_phone"); sessionStorage.removeItem("mr_google"); state.google = null; state.phone = "";
  try { window.google.accounts.id.disableAutoSelect(); } catch (e) { /* Google sign-in not loaded */ }
  $("#who").hidden = true; $("#callLink").hidden = false;
  $("#otpForm").hidden = true; $("#phoneForm").hidden = !signIn.otp || signIn.guest; state.guest = false; show("gate");
}

/* Which sign-in choices to show comes from the server: Google when a client ID is set there, the mobile code unless it is switched off.
   A server that has not been updated yet does not answer, and the mobile code is shown as before. */
const signIn = { otp: true, google: null, guest: false };
async function setupSignIn() {
  try { const m = await api("/auth/applicant/sign-in-methods"); signIn.google = (m.google && m.google.clientId) || null; signIn.guest = m.guest === true; signIn.otp = m.otp !== false || (!signIn.google && !signIn.guest); } catch (e) { /* keep the mobile code */ }
  $("#signinWait").hidden = true;
  /* No sign-in at all: the form opens straight away and nothing else is offered. */
  if (signIn.guest) { $("#guestBox").hidden = false; $("#phoneForm").hidden = true; return; }
  $("#phoneForm").hidden = !signIn.otp;
  if (!signIn.google) return;
  $("#googleBox").hidden = false; $("#orLine").hidden = !signIn.otp; if (signIn.otp) { $("#phoneTitle").hidden = true; $("#phoneForm").style.marginTop = "1.25rem"; }
  const sc = document.createElement("script"); sc.src = "https://accounts.google.com/gsi/client"; sc.async = true;
  sc.onerror = () => fieldErr("#googleErr", "Google sign-in could not load. Check your connection, or switch off any ad blocker, and reload this page.");
  sc.onload = () => {
    window.google.accounts.id.initialize({ client_id: signIn.google, callback: onGoogle, auto_select: false, ux_mode: "popup" });
    window.google.accounts.id.renderButton($("#googleBtn"), { type: "standard", theme: "outline", size: "large", shape: "pill", text: "continue_with", logo_alignment: "left", width: Math.min(360, $("#googleBtn").clientWidth || 320) });
  };
  document.head.appendChild(sc);
}
/* No sign-in: show the empty form now. The server is asked for a session only when the form is sent (see ensureSession),
   so a visitor who only looks at the page creates nothing. */
function setMobileTyped(typed) {
  const mob = form.elements.mobileNumber; mob.readOnly = !typed; if (typed) mob.dataset.rule = "mobile"; else delete mob.dataset.rule;
  $("#mobileReq").hidden = !typed; $("#mobileHelp").textContent = typed ? "We will call this number to confirm it before approval." : "Confirmed by code.";
}
function openGuestForm() {
  state.guest = true; state.server = null; state.phone = ""; $("#who").hidden = true; $("#callLink").hidden = false;
  setMobileTyped(true); loadDraft();
  const mob = form.elements.mobileNumber; state.phone = /^[6-9]\d{9}$/.test(mob.value) ? mob.value : ""; mob.value = state.phone;
  startWizard();
}
$("#guestStart").onclick = openGuestForm;
async function ensureSession() {
  if (session.token || !state.guest) return;
  const out = await api("/auth/applicant/start", { method: "POST" });
  session.token = out.accessToken;
}
async function onGoogle(resp) {
  fieldErr("#googleErr", "");
  try {
    const out = await api("/auth/google/applicant", { method: "POST", json: { idToken: resp.credential } });
    session.token = out.accessToken; sessionStorage.removeItem("mr_phone");
    sessionStorage.setItem("mr_google", JSON.stringify({ id: out.user.id, email: out.user.email, name: out.user.name || "" }));
    await enter();
  } catch (err) { session.token = ""; fieldErr("#googleErr", err.message); }
}
$("#logout").onclick = signOut;

/* After sign in: load any existing application, then show the form or the status. */
async function enter() {
  try { state.google = JSON.parse(sessionStorage.getItem("mr_google") || "null"); } catch (e) { state.google = null; }
  const g = state.google;
  state.phone = g ? "" : sessionStorage.getItem("mr_phone") || state.phone;
  const data = await api("/chefs/me/registration");
  state.server = data; state.phone = (data.user && data.user.phone) || (g && data.registration && data.registration.mobileNumber) || state.phone;
  /* A session with no proven phone and no Google account is a no-sign-in application. It has no "Sign out": that would lose it. */
  state.guest = !g && !(data.user && data.user.phone);
  if (state.guest) state.phone = (data.registration && data.registration.mobileNumber) || "";
  $("#whoPhone").textContent = g ? g.email : "+91 " + state.phone; $("#who").hidden = state.guest; $("#callLink").hidden = !state.guest;
  /* A mobile number proved by a code is fixed. After Google sign-in the applicant types it, and the team confirms it by phone. */
  const mob = form.elements.mobileNumber, typed = (!!g || state.guest) && !(data.user && data.user.phone) && data.effectiveStatus !== "approved";
  mob.value = state.phone; setMobileTyped(typed);
  if (data.effectiveStatus === "under_verification" && !isPaid()) { renderPay(); show("pay"); }
  else if (["under_verification", "approved", "rejected", "suspended"].includes(data.effectiveStatus)) { renderStatus(); show("status"); }
  else {
    loadDraft(); prefillFromServer();
    if (g || state.guest) { if (!state.phone) state.phone = /^[6-9]\d{9}$/.test(mob.value) ? mob.value : ""; mob.value = state.phone; if (g) { if (!form.elements.fullName.value) setField("fullName", g.name); if (!form.elements.email.value) setField("email", g.email); } }
    startWizard();
  }
}

/* ================= Draft and prefill ================= */
const draftKey = () => "mr_chef_draft_" + (state.google ? "g_" + state.google.id : state.guest ? "guest" : state.phone);
function saveDraft() {
  const data = Object.fromEntries(new FormData(form).entries()); delete data.accountNumber; delete data.accountNumber2;
  localStorage.setItem(draftKey(), JSON.stringify({ data, chips: state.chips }));
}
function setField(k, v) {
  const el = form.elements[k]; if (!el || v == null || v === "") return;
  if (el instanceof RadioNodeList) el.value = v; else if (el.type === "checkbox") el.checked = v === true || v === "on"; else el.value = v;
}
function loadDraft() {
  try { const d = JSON.parse(localStorage.getItem(draftKey()) || "null"); if (!d) return;
    Object.entries(d.data || {}).forEach(([k, v]) => (k !== "mobileNumber" || state.google || state.guest) && setField(k, v)); Object.assign(state.chips, d.chips || {}); } catch (e) { /* ignore a damaged draft */ }
}
function prefillFromServer() {
  const r = state.server && state.server.registration; if (!r) return;
  ["fullName", "whatsappNumber", "email", "kitchenName", "areaLocality", "city", "pincode", "foodType", "fssaiNumber", "accountHolderName", "ifscCode", "bankName", "specialDishes", "dailyCapacity"].forEach((k) => setField(k, r[k]));
  setField("addressLine", (state.server.chefProfile && state.server.chefProfile.addressLine) || r.fullAddress);
  setField("accountNumber", r.accountNumber); setField("accountNumber2", r.accountNumber);
  setField("latitude", r.latitude); setField("longitude", r.longitude);
  if (Array.isArray(r.cuisines) && r.cuisines.length) state.chips.cuisines = r.cuisines.slice(0, 3);
  if (Array.isArray(r.foodCategories) && r.foodCategories.length) state.chips.foodCategories = r.foodCategories;
  /* Remember what the server already holds, so nothing has to be uploaded twice. */
  state.existing.profilePhoto = r.profilePhoto || null; state.existing.fssaiCertificate = r.fssaiCertificate || null;
  state.existing.foodPhotos = Array.isArray(r.foodPhotos) ? r.foodPhotos : [];
  const docs = state.server.documents || [];
  state.existing.aadhaarCard = docs.some(isAadhaar) || null; state.existing.panCard = docs.some(isPan) || null;
  state.existing.addressProof = docs.some((d) => d.type === "address_proof") || null;
  state.existing.bankProof = docs.some((d) => d.type === "bank_proof") || null;
  state.existing.kitchenPhotos = docs.filter((d) => d.type === "kitchen_photo" && !/^Food Photo/i.test(d.label || ""));
}
const hasExisting = (d) => (d.multiple ? state.existing[d.key].length > 0 : !!state.existing[d.key]);
const hasNew = (d) => (d.multiple ? state.files[d.key].length > 0 : !!state.files[d.key]);

/* ================= Wizard ================= */
function startWizard() { renderChips(); renderDocs(); $("#bioCount").textContent = form.elements.bio.value.length; if ($("#latitude").value) $("#locText").textContent = "Location captured."; state.reached = 0; show("wizard"); go(0); }
function renderSteps() {
  $("#steps").innerHTML = STEPS.map((s, i) => `<li class="${i === state.step ? "active" : i < state.reached ? "done" : ""}"><button type="button" data-go="${i}" ${i > state.reached || i > LAST ? "disabled" : ""} ${i === state.step ? 'aria-current="step"' : ""}>
    <span class="n">${i !== state.step && i < state.reached ? "✓" : String(i + 1).padStart(2, "0")}</span><span>${s.label}<small>${s.hint}</small></span></button></li>`).join("");
}
function go(n) {
  state.step = n; state.reached = Math.max(state.reached, n);
  $$(".panel").forEach((p) => p.classList.toggle("on", +p.dataset.step === n));
  $("#eyebrow").textContent = `Step ${String(n + 1).padStart(2, "0")} of ${String(STEPS.length).padStart(2, "0")}`;
  $("#dockBar").style.width = `${((n + 1) / STEPS.length) * 100}%`;
  $("#bar").style.width = `${((n + 1) / STEPS.length) * 100}%`;
  $("#back").style.visibility = n === 0 ? "hidden" : "";
  $("#next").textContent = n === LAST ? "Save and pay" : "Continue";
  $("#count").textContent = n === 4 ? docCountText() : STEPS[n].label;
  renderSteps(); window.scrollTo(0, 0);
}
const RULES = {
  required: (v) => v.length > 0, mobile: (v) => /^[6-9]\d{9}$/.test(v), email: (v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v),
  pincode: (v) => /^[1-9]\d{5}$/.test(v), fssai: (v) => /^\d{14}$/.test(v), account: (v) => /^\d{9,18}$/.test(v),
  ifsc: (v) => /^[A-Za-z]{4}0[A-Za-z0-9]{6}$/.test(v), upi: (v) => v === "" || /^[\w.\-]{2,}@[A-Za-z]{2,}$/.test(v),
};
function checkField(el) {
  const rule = el.dataset.rule; if (!rule) return true; const v = el.value.trim();
  const ok = rule.startsWith("match:") ? v !== "" && v === form.elements[rule.slice(6)].value.trim() : RULES[rule](v);
  el.closest(".field").classList.toggle("bad", !ok); el.setAttribute("aria-invalid", String(!ok)); return ok;
}
function validateStep(n) {
  const panel = $(`.panel[data-step="${n}"]`); let firstBad = null;
  $$("[data-rule]", panel).forEach((el) => { if (!checkField(el) && !firstBad) firstBad = el; });
  if (n === 3) [["g-foodType", !!form.elements.foodType.value], ["g-cuisines", state.chips.cuisines.length > 0], ["g-foodCategories", state.chips.foodCategories.length > 0]]
    .forEach(([id, ok]) => { $("#" + id).classList.toggle("bad", !ok); if (!ok && !firstBad) firstBad = $("#" + id + " input, #" + id + " button"); });
  if (n === 4) DOCS.forEach((d) => { const ok = !d.required || hasNew(d) || hasExisting(d); const box = $("#doc-" + d.key); box.classList.toggle("bad", !ok);
    if (!ok) { $(".err", box).textContent = "This document is required."; if (!firstBad) firstBad = $("[data-pick]", box); } });
  if (n === 4 && !firstBad) { const ok = $("#agreedToTerms").checked; $("#termsWrap").classList.toggle("bad-text", !ok); if (!ok) { firstBad = $("#agreedToTerms"); toast("Please tick the declaration to continue."); } }
  if (firstBad) { firstBad.focus(); firstBad.scrollIntoView({ block: "center", behavior: "smooth" }); }
  return !firstBad;
}
function renderChips() {
  $$("[data-chips]").forEach((wrap) => {
    const key = wrap.dataset.chips, max = +wrap.dataset.max;
    const all = [...new Set([...OPTIONS[key], ...state.chips[key]])];
    wrap.innerHTML = all.map((o) => `<button type="button" class="chip" aria-pressed="${state.chips[key].includes(o)}">${esc(o)}</button>`).join("");
    wrap.onclick = (e) => { const b = e.target.closest(".chip"); if (!b) return; const list = state.chips[key], i = list.indexOf(b.textContent);
      if (i >= 0) list.splice(i, 1); else if (list.length < max) list.push(b.textContent); else { toast(`You can choose up to ${max}.`); return; }
      b.setAttribute("aria-pressed", String(i < 0)); wrap.closest(".group").classList.remove("bad"); saveDraft(); };
  });
}

/* ================= Documents ================= */
const fmtSize = (b) => (b < 1048576 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1048576).toFixed(1)} MB`);
function fileProblem(file, d) {
  const allowed = d.images ? IMG_TYPES : [...IMG_TYPES, "application/pdf"];
  if (!allowed.includes(file.type)) return d.images ? "use a JPG, PNG or WEBP image." : "use a JPG, PNG, WEBP or PDF file.";
  if (file.size > MAX_BYTES) return `it is ${fmtSize(file.size)}; the limit is 5 MB.`; return "";
}
function docCountText() { const need = DOCS.filter((d) => d.required); return `${need.filter((d) => hasNew(d) || hasExisting(d)).length} of ${need.length} required documents added`; }
function renderDocs() {
  $("#docs").innerHTML = DOCS.map((d) => `<div class="doc ${d.multiple ? "wide" : ""}" id="doc-${d.key}">
    <div class="doc-head"><div class="doc-icon">${svg(d.icon)}</div><div><div class="doc-title">${d.title}</div><div class="doc-desc">${d.desc}</div></div><span class="tag" data-tag></span></div>
    <div data-body></div><div class="err" role="alert"></div>
    <input type="file" hidden ${d.multiple ? "multiple" : ""} accept="${(d.images ? IMG_TYPES : [...IMG_TYPES, "application/pdf"]).join(",")}"></div>`).join("");
  DOCS.forEach(bindDoc);
}
function bindDoc(d) {
  const box = $("#doc-" + d.key), input = $("input[type=file]", box), body = $("[data-body]", box), err = $(".err", box);
  const fail = (m) => { box.classList.add("bad"); err.textContent = m; }, clear = () => { box.classList.remove("bad"); err.textContent = ""; };
  const release = (it) => { if (it && it.url) URL.revokeObjectURL(it.url); };
  function add(list) {
    clear();
    for (const file of list) {
      const problem = fileProblem(file, d); if (problem) { fail(`${file.name}: ${problem}`); continue; }
      const item = { file, url: file.type.startsWith("image/") ? URL.createObjectURL(file) : "" };
      if (d.multiple) { if (state.files[d.key].length >= d.multiple) { fail(`You can add up to ${d.multiple} photos.`); break; } state.files[d.key].push(item); }
      else { release(state.files[d.key]); state.files[d.key] = item; }
    }
    draw();
  }
  function draw() {
    const f = state.files[d.key], fresh = hasNew(d), kept = hasExisting(d), tag = $("[data-tag]", box);
    tag.className = "tag " + (fresh || kept ? "ok" : d.required ? "must" : ""); tag.textContent = fresh ? "Added" : kept ? "On file" : d.required ? "Required" : "Optional";
    const keptLine = kept ? `<p class="kept">Already submitted${d.multiple ? ` (${state.existing[d.key].length})` : ""}. Add a file only if you want to ${d.multiple ? "send more" : "replace it"}.</p>` : "";
    if (d.multiple) {
      body.innerHTML = keptLine + `<div class="gallery">${f.map((it, i) => `<div class="shot"><img src="${it.url}" alt="${d.title} ${i + 1}"><button type="button" data-rm="${i}" aria-label="Remove photo ${i + 1}">×</button></div>`).join("")}
        ${f.length < d.multiple ? `<div class="add-shot" role="button" tabindex="0" data-pick>+ Add photo<br>${f.length} / ${d.multiple}</div>` : ""}</div>`;
    } else if (f) {
      body.innerHTML = `<div class="file">${f.url ? `<img class="thumb" src="${f.url}" alt="Preview of ${d.title}">` : '<div class="thumb">PDF</div>'}
        <div class="file-meta"><div class="file-name">${esc(f.file.name)}</div><div class="file-size">${fmtSize(f.file.size)} · ready to send</div></div>
        <div class="file-actions"><button type="button" class="textbtn" data-pick>Replace</button><button type="button" class="textbtn bad" data-rm="0">Remove</button></div></div>`;
    } else {
      body.innerHTML = keptLine + `<div class="drop" role="button" tabindex="0" data-pick aria-label="Upload ${d.title}">${svg("upload")}
        <strong>Drop the file here or <u>browse</u></strong><small>${d.images ? "JPG, PNG or WEBP" : "JPG, PNG, WEBP or PDF"} · up to 5 MB</small></div>`;
    }
    if (state.step === 4) $("#count").textContent = docCountText();
  }
  box.addEventListener("click", (e) => {
    const rm = e.target.closest("[data-rm]");
    if (rm) { if (d.multiple) release(state.files[d.key].splice(+rm.dataset.rm, 1)[0]); else { release(state.files[d.key]); state.files[d.key] = null; } clear(); draw(); return; }
    if (e.target.closest("[data-pick]")) input.click();
  });
  box.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-pick]")) { e.preventDefault(); input.click(); } });
  input.addEventListener("change", () => { add(input.files); input.value = ""; });
  const zone = () => $(".drop, .add-shot", box);
  ["dragenter", "dragover"].forEach((t) => box.addEventListener(t, (e) => { e.preventDefault(); zone() && zone().classList.add("over"); }));
  ["dragleave", "drop"].forEach((t) => box.addEventListener(t, (e) => { e.preventDefault(); zone() && zone().classList.remove("over"); }));
  box.addEventListener("drop", (e) => add(e.dataTransfer.files));
  draw();
}

/* ================= Submit ================= */
async function uploadFile(item, folder) { const fd = new FormData(); fd.append("file", item.file); fd.append("folder", folder); return (await api("/uploads", { method: "POST", body: fd })).url; }
async function submit() {
  const btn = $("#next"), say = (t) => (btn.textContent = t); btn.disabled = true; $("#back").disabled = true;
  try {
    await ensureSession();
    const g = (k) => form.elements[k].value.trim(), urls = {};
    const viaRegister = DOCS.filter((d) => d.via === "register"); let done = 0;
    const total = DOCS.reduce((n, d) => n + (d.multiple ? state.files[d.key].length : state.files[d.key] ? 1 : 0), 0);
    for (const d of viaRegister) {
      if (d.multiple) { urls[d.key] = [...state.existing[d.key]]; for (const it of state.files[d.key]) { say(`Uploading ${++done} of ${total}…`); urls[d.key].push(await uploadFile(it, d.folder)); } }
      else if (state.files[d.key]) { say(`Uploading ${++done} of ${total}…`); urls[d.key] = await uploadFile(state.files[d.key], d.folder); }
      else urls[d.key] = state.existing[d.key];
    }
    say("Saving your application…");
    const payload = {
      fullName: g("fullName"), mobileNumber: state.phone, whatsappNumber: g("whatsappNumber"), email: g("email"),
      kitchenName: g("kitchenName"), businessName: g("businessName") || g("kitchenName"),
      addressLine: g("addressLine"), areaLocality: g("areaLocality"), city: g("city"), pincode: g("pincode"),
      address: [g("addressLine"), g("areaLocality"), g("city"), g("pincode")].join(", "),
      ...(g("latitude") ? { latitude: +g("latitude"), longitude: +g("longitude") } : {}),
      foodType: g("foodType"), cuisines: state.chips.cuisines, foodCategories: state.chips.foodCategories,
      specialDishes: g("specialDishes"), dailyCapacity: g("dailyCapacity"), bio: g("bio"), fssaiNumber: g("fssaiNumber"),
      bankDetails: { accountHolderName: g("accountHolderName"), accountNumber: g("accountNumber"), ifscCode: g("ifscCode").toUpperCase(), bankName: g("bankName"), upiId: g("upiId") },
      documents: { profilePhoto: urls.profilePhoto, fssaiCertificate: urls.fssaiCertificate, foodPhotos: urls.foodPhotos || [] },
      agreedToTerms: true,
    };
    const exists = state.server && state.server.chefProfile;
    try { await api(exists ? "/chefs/me/registration" : "/chefs/register", { method: exists ? "PATCH" : "POST", json: payload }); }
    catch (e) { if (e.status === 409 && !exists) await api("/chefs/me/registration", { method: "PATCH", json: payload }); else throw e; }
    for (const d of DOCS.filter((x) => x.via === "document")) {
      const items = d.multiple ? state.files[d.key] : state.files[d.key] ? [state.files[d.key]] : [];
      for (const [i, it] of items.entries()) {
        say(`Uploading ${++done} of ${total}…`);
        const fd = new FormData(); fd.append("file", it.file); fd.append("type", d.type); fd.append("label", d.multiple ? `${d.title.replace(/s$/, "")} ${state.existing[d.key].length + i + 1}` : d.label || d.title);
        await api("/chefs/documents", { method: "POST", body: fd });
      }
    }
    localStorage.removeItem(draftKey());
    DOCS.forEach((d) => (state.files[d.key] = d.multiple ? [] : null));
    state.server = await api("/chefs/me/registration");
    if (isPaid()) { renderStatus(true); show("status"); } else { renderPay(); show("pay"); }
  } catch (e) { toast("We could not submit your application. " + e.message + " Your details are still here."); }
  finally { btn.disabled = false; $("#back").disabled = false; say("Save and pay"); }
}

/* ================= Payment (Razorpay) ================= */
const rupees = (paise) => "₹" + (paise / 100).toFixed(2);
const isPaid = () => !!(state.server && state.server.registration && state.server.registration.registrationFeeStatus === "paid");
const fee = () => { const r = (state.server && state.server.registration) || {}; return { base: r.registrationFeeBasePaise || 49900, gst: r.registrationFeeGstPaise || 8982, total: r.registrationFeeTotalPaise || 58882 }; };
function payMsg(msg) { const e = $("#payErr"); e.hidden = !msg; e.textContent = msg || ""; if (msg && $("#pay").hidden) toast(msg); }
function renderPay() {
  const r = state.server.registration || {}, f = fee();
  $("#payKitchen").textContent = r.kitchenName || "Your kitchen";
  $("#payBase").textContent = rupees(f.base); $("#payGst").textContent = rupees(f.gst); $("#payTotal").textContent = rupees(f.total);
  $("#payNow").textContent = "Pay " + rupees(f.total); payMsg("");
}
function loadCheckout() {
  return new Promise((ok, fail) => {
    if (window.Razorpay) return ok();
    const s = document.createElement("script"); s.src = "https://checkout.razorpay.com/v1/checkout.js"; s.onload = ok;
    s.onerror = () => { s.remove(); fail(new Error("Could not open the Razorpay payment window. Check your internet connection and try again.")); };
    document.head.appendChild(s);
  });
}
/* Opens Razorpay Checkout and resolves with its signed response once the payment goes through. */
function openCheckout(order) {
  return new Promise((ok, fail) => {
    const r = state.server.registration || {}; let failure = "";
    const rz = new Razorpay({
      key: order.keyId, order_id: order.razorpayOrderId, amount: order.amount, currency: order.currency || "INR",
      name: "Mani Ruchi", description: "Chef registration fee",
      prefill: { name: r.fullName || "", contact: "+91" + state.phone, ...(r.email ? { email: r.email } : {}) },
      notes: { kitchen: r.kitchenName || "" }, theme: { color: "#f2a93b" },
      handler: ok,
      modal: { ondismiss: () => fail(new Error(failure ? "The payment failed: " + failure + " No money has been taken for a failed payment. You can try again." : "Payment was not completed. You can try again when you are ready.")) },
    });
    rz.on("payment.failed", (res) => { failure = (res.error && res.error.description) || "the bank declined it."; });
    rz.open();
  });
}
async function showPaid(justPaid) { state.server = await api("/chefs/me/registration"); renderStatus(false, justPaid); show("status"); }
async function pay(btn) {
  const label = btn.textContent; btn.disabled = true; btn.textContent = "Opening payment…"; payMsg("");
  try {
    const order = await api("/payments/chef-registration/razorpay", { method: "POST", json: {} });
    if (order.alreadyPaid) return await showPaid(false);
    await loadCheckout();
    const res = await openCheckout(order);
    btn.textContent = "Confirming payment…";
    try {
      await api("/payments/chef-registration/verify", { method: "POST", json: { razorpay_order_id: res.razorpay_order_id, razorpay_payment_id: res.razorpay_payment_id, razorpay_signature: res.razorpay_signature } });
    } catch (e) {
      throw new Error(`Your payment went through at Razorpay (payment ID ${res.razorpay_payment_id}) but we could not confirm it yet. Please do not pay again. Wait a minute and press “Check status again”, or call us with this payment ID.`);
    }
    await showPaid(true);
    paidPop(true);
  } catch (e) {
    const off = /not configured/i.test(e.message) || e.status >= 500;
    payMsg(off ? "Online payment is not switched on yet. Please try again later or call us." + (IS_LOCAL ? " (For the developer: check that RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in the backend .env file are real keys, then restart the backend.)" : "") : e.message);
  } finally { btn.disabled = false; btn.textContent = label; }
}
function paidPop(open) { $("#paidPop").hidden = !open; if (open) $("#paidPopOk").focus(); }
$("#paidPopOk").onclick = () => paidPop(false);
$("#paidPop").onclick = (e) => { if (e.target === e.currentTarget) paidPop(false); };
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#paidPop").hidden) paidPop(false); });
$("#payNow").onclick = (e) => pay(e.currentTarget);
$("#stPay").onclick = (e) => pay(e.currentTarget);
$("#payLater").onclick = () => { renderStatus(); show("status"); };

/* ================= Status ================= */
function renderStatus(justSent, justPaid) {
  const s = state.server, r = s.registration || {}, st = s.effectiveStatus, p = s.chefProfile || {};
  const paid = isPaid();
  const map = {
    under_verification: ["wait", "Under review", justPaid ? "Payment <em>received</em>" : justSent ? "Application <em>received</em>" : paid ? "We are <em>checking</em> your application" : "Your fee is <em>not paid</em> yet",
      paid ? (justPaid ? "Thank you. Your registration fee is paid and your application is with our team. " : "Our team is checking your details and documents. ") + "Sign in here with the same mobile number at any time to see where it stands."
           : "Your details and documents are saved. Pay the registration fee below to complete your application."],
    approved: ["ok", "Approved", "Welcome to <em>Mani Ruchi</em>", "Your kitchen is approved" + (r.chefCode ? " (Chef ID " + r.chefCode + ")" : "") + ". Our team will give you a password. Sign in to the Mani Ruchi Chef app with this mobile number and that password, then choose your own password. Your Chef ID is only a reference for our team; it is not used to sign in."],
    rejected: ["no", "Needs changes", "Your application needs <em>changes</em>", "Our team could not approve the application as it stands. Read the note below, correct the details and send it again."],
    suspended: ["no", "On hold", "Your account is <em>on hold</em>", "Please call us so we can help."],
  }[st] || ["wait", st, "Your application", ""];
  $("#stPill").className = "pillstat " + map[0]; $("#stPill").textContent = map[1]; $("#stTitle").innerHTML = map[2]; $("#stLede").textContent = map[3];
  const reason = $("#stReason"); reason.hidden = !(st === "rejected" && r.rejectionReason);
  reason.innerHTML = `<span class="mono" style="color:var(--bad)">Note from the team</span><p style="margin-top:.4rem">${esc(r.rejectionReason)}</p>`;
  $("#stKitchen").textContent = r.kitchenName || p.businessName || "Your kitchen";
  const when = (d, time) => new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", ...(time ? { hour: "numeric", minute: "2-digit" } : {}) });
  $("#stDate").textContent = r.submittedAt ? "Sent " + when(r.submittedAt) : "";
  const steps = [["Application sent", true], ["Registration fee paid", paid], ["Documents checked", st === "approved"], ["Kitchen approved", st === "approved"]];
  const nowAt = ["rejected", "suspended"].includes(st) ? -1 : steps.findIndex(([, d]) => !d);
  $("#stTimeline").innerHTML = steps.map(([t, d], i) => `<li class="${d ? "done" : i === nowAt ? "now" : ""}">${t}${i === nowAt ? `<small>${i === 1 ? "Waiting for your payment" : "In progress"}</small>` : ""}</li>`).join("");
  const docs = s.documents || [], have = (t) => docs.filter((d) => d.type === t);
  const lines = [["Your photo", r.profilePhoto ? 1 : 0], ["FSSAI certificate", have("fssai_license").length], ["Aadhaar card", docs.filter(isAadhaar).length ? 1 : 0], ["PAN card", docs.filter(isPan).length ? 1 : 0], ["Address proof", have("address_proof").length], ["Bank proof", have("bank_proof").length], ["Kitchen and food photos", have("kitchen_photo").length]];
  $("#stDocs").innerHTML = lines.map(([t, n]) => `<li><span class="dot ${n ? "y" : ""}">${n ? "✓" : ""}</span>${t}${n > 1 ? ` (${n})` : ""}</li>`).join("");

  /* Fee still due, or the receipt once it is paid. */
  const f = fee();
  $("#stFee").textContent = rupees(f.total); $("#stFeeBox").hidden = paid || ["rejected", "suspended"].includes(st); /* a rejected application is corrected and sent again before any fee is asked for */ $("#stPay").textContent = "Pay " + rupees(f.total); $("#stPay").hidden = st === "suspended";
  const rows = (list) => list.filter(([, v]) => v !== undefined && v !== null && v !== "").map(([k, v, cls]) => `<dt>${k}</dt><dd${cls ? ` class="${cls}"` : ""}>${esc(v)}</dd>`).join("");
  const method = { upi: "UPI", card: "Card", netbanking: "Net banking", wallet: "Wallet", emi: "EMI" };
  $("#stTxn").hidden = !paid; $("#stPrint").hidden = !paid; $("#stInvoice").hidden = !paid; $("#stMark").toggleAttribute("hidden", !(paid && ["under_verification", "approved"].includes(st)));
  $("#stTxnRows").innerHTML = paid ? rows([
    ["Transaction ID", r.registrationTransactionId, "txn-id"], ["Razorpay payment ID", r.registrationPaymentId, "txn-id"],
    ["Paid on", r.registrationPaidAt ? when(r.registrationPaidAt, true) : ""], ["Paid by", method[r.registrationPaymentMethod] || r.registrationPaymentMethod],
    ["Registration fee", rupees(f.base)], ["GST", rupees(f.gst)], ["Total paid", rupees(f.total), "big"], ["Paid for", "Chef registration, " + (r.kitchenName || "your kitchen")],
  ]) : "";

  /* What the applicant submitted. */
  const acct = String(r.accountNumber || ""), list = (v) => (Array.isArray(v) ? v.join(", ") : v);
  const group = (title, body) => (body ? `<p class="mono" style="color:var(--accent);margin:1.1rem 0 .6rem">${title}</p><dl class="rows">${body}</dl>` : "");
  $("#stApp").innerHTML =
    group("About you", rows([["Full name", r.fullName], ["Mobile", "+91 " + state.phone], ["WhatsApp", r.whatsappNumber ? "+91 " + r.whatsappNumber : ""], ["Email", r.email]])) +
    group("Your kitchen", rows([["Kitchen name", r.kitchenName], ["Address", [r.fullAddress || p.addressLine, r.areaLocality, r.city, r.pincode].filter((x, i, all) => x && (i === 0 || !String(all[0] || "").includes(x))).join(", ")]])) +
    group("Licence and bank", rows([["FSSAI number", r.fssaiNumber], ["Account holder", r.accountHolderName], ["Account number", acct ? "•••• " + acct.slice(-4) : ""], ["IFSC", r.ifscCode], ["Bank", r.bankName], ["UPI ID", r.upiId]])) +
    group("What you cook", rows([["Food type", r.foodType], ["Cuisines", list(r.cuisines)], ["Categories", list(r.foodCategories)], ["Dishes you cook best", r.specialDishes], ["Daily capacity", r.dailyCapacity]]));
  $("#stEdit").hidden = !["rejected", "under_verification"].includes(st); $("#stEdit").textContent = st === "rejected" ? "Edit and resubmit" : "Edit my details";
}
$("#stRefresh").onclick = async (e) => { e.target.disabled = true; try { state.server = await api("/chefs/me/registration"); renderStatus(); } catch (err) { toast(err.message); } finally { e.target.disabled = false; } };
$("#stPrint").onclick = () => window.print();
/* ================= Tax invoice ================= */
/* The server issues the invoice number and all figures; this only lays them out and saves a PDF. */
const PDF_LIB = { src: "https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js", integrity: "sha384-Yv5O+t3uE3hunW8uyrbpPW3iw6/5/Y7HitWJBLgqfMoA36NogMmy+8wWZMpn3HWc" };
const inr = (paise) => (paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function invoiceHtml(v) {
  const G = "#1f4d36", O = "#d98a2b", C = "#faf5e9", INK = "#1b231f", MUTE = "#6f7873", LINE = "#e8e3d5", s = v.supplier, b = v.billTo;
  const sans = `'Anek Latin',Arial,Helvetica,sans-serif`, serif = `'Fraunces',Georgia,serif`, mono = `'DM Mono',Consolas,monospace`;
  const cap = `font:600 10px ${sans};letter-spacing:1.4px;text-transform:uppercase;color:${MUTE}`;
  const row = (k, val) => `<tr><td style="padding:2px 12px 2px 0;color:${MUTE};white-space:nowrap;vertical-align:top">${esc(k)}</td><td style="padding:2px 0;vertical-align:top">${esc(val)}</td></tr>`;
  const party = (title, name, lines) => `<td style="width:50%;vertical-align:top;padding:0"><div style="${cap};margin-bottom:8px">${title}</div><div style="font:600 16px ${sans};margin-bottom:6px">${esc(name)}</div><table style="border-collapse:collapse;font:400 12px ${sans};line-height:1.45">${lines.map(([k, val]) => row(k, val)).join("")}</table></td>`;
  const fact = (k, val, m) => `<td style="padding:14px 16px;vertical-align:top"><div style="${cap};margin-bottom:5px">${esc(k)}</div><div style="font:500 ${m ? `12px ${mono}` : `13.5px ${sans}`}">${esc(val)}</div></td>`;
  const th = (t, extra = "") => `<th style="padding:0 10px 9px;border-bottom:1.5px solid ${INK};${cap};text-align:left;${extra}">${t}</th>`;
  const td = (t, extra = "") => `<td style="padding:14px 10px;border-bottom:1px solid ${LINE};font:400 13px ${sans};vertical-align:top;${extra}">${t}</td>`;
  const sum = (label, paise) => `<tr><td style="padding:6px 0;font:400 13px ${sans};color:${MUTE}">${esc(label)}</td><td style="padding:6px 0;font:500 13.5px ${sans};font-variant-numeric:tabular-nums;text-align:right">${inr(paise)}</td></tr>`;
  return `<div style="width:794px;height:1120px;overflow:hidden;box-sizing:border-box;background:#fff;color:${INK};font-family:${sans};line-height:1.35;position:relative">
    <div style="height:8px;background:linear-gradient(90deg,${G} 0%,${G} 62%,${O} 62%,${O} 100%)"></div>
    <div style="padding:40px 56px 0">
      <table style="width:100%;border-collapse:collapse"><tr>
        <td style="width:84px;vertical-align:middle;padding:0"><div style="width:68px;height:68px;border-radius:16px;background:#0d0d0d;display:flex;align-items:center;justify-content:center;overflow:hidden"><img src="${esc($(".logo img").src)}" alt="" style="width:60px;height:60px;object-fit:contain"></div></td>
        <td style="vertical-align:middle;padding:0"><div style="font:600 27px ${serif};color:${G};letter-spacing:-.2px">Mani Ruchi</div><div style="font:400 11.5px ${sans};color:${MUTE};margin-top:1px">Freshly Prepared &middot; Healthy &amp; Tasty &middot; 100% Homemade</div></td>
        <td style="vertical-align:middle;text-align:right;padding:0"><div style="${cap};color:${O}">Tax Invoice</div><div style="font:600 22px ${sans};font-variant-numeric:tabular-nums;margin:3px 0 7px;letter-spacing:.2px">${esc(v.invoiceNumber)}</div>
          <span style="display:inline-block;padding:4px 12px 3px;border-radius:999px;background:#e3f1e7;color:${G};font:600 10.5px ${sans};letter-spacing:1.2px">${esc(v.paymentStatus)}</span></td></tr></table>
      <div style="border-top:1px solid ${LINE};margin:26px 0 24px"></div>
      <table style="width:100%;border-collapse:collapse"><tr>
        ${party("From", s.legalName, [["Trade name", s.tradeName], ["Address", s.address], ["GSTIN", s.gstin], ["State", s.state], ...(s.contact ? [["Contact", s.contact]] : [])])}
        ${party("Billed to", b.name, [["Chef ID", b.chefId || "To be assigned on approval"], ["Address", b.address || "-"], ["State", b.state || "-"], ["GSTIN", b.gstin], ["Mobile", b.mobile || "-"]]).replace('padding:0">', 'padding:0 0 0 28px">')}</tr></table>
      <table style="width:100%;border-collapse:separate;border-spacing:0;background:${C};border-radius:14px;margin-top:26px"><tr>
        ${fact("Invoice date", v.invoiceDate)}${fact("Place of supply", v.placeOfSupply)}${fact("Payment reference", v.paymentReference || "-", true)}${fact("Reverse charge", v.reverseCharge)}</tr></table>
      <table style="width:100%;border-collapse:collapse;margin-top:32px"><tr>${th("#", "width:22px")}${th("Description of service")}${th("SAC", "width:66px")}${th("Qty", "width:38px;text-align:right")}${th("Rate (₹)", "width:88px;text-align:right")}${th("Taxable value (₹)", "width:128px;text-align:right")}</tr>
        ${v.items.map((it, i) => `<tr>${td(i + 1, `color:${MUTE}`)}${td(`<b style="font-weight:600">${esc(it.description)}</b>`)}${td(esc(it.sac) || "—", `font-family:${mono};font-size:12px`)}${td(it.quantity, "text-align:right")}${td(inr(it.ratePaise), `text-align:right;font-variant-numeric:tabular-nums`)}${td(inr(it.taxableValuePaise), `text-align:right;font-variant-numeric:tabular-nums`)}</tr>`).join("")}</table>
      <table style="width:100%;border-collapse:collapse;margin-top:22px"><tr>
        <td style="vertical-align:top;padding:6px 40px 0 0"><div style="${cap};margin-bottom:6px">Amount in words</div><div style="font:400 13px ${sans};line-height:1.5">${esc(v.amountInWords)}.</div></td>
        <td style="width:300px;vertical-align:top;padding:0"><table style="width:100%;border-collapse:collapse">${sum("Taxable value", v.taxableValuePaise)}${v.taxes.map((t) => sum(t.label, t.paise)).join("")}${sum("Round off", v.roundOffPaise)}</table>
          <table style="width:100%;border-collapse:separate;border-spacing:0;background:${G};border-radius:12px;margin-top:10px"><tr><td style="padding:14px 16px;font:600 10.5px ${sans};letter-spacing:1.3px;text-transform:uppercase;color:#cfe3d6">Total invoice value</td><td style="padding:14px 16px;font:600 21px ${sans};font-variant-numeric:tabular-nums;color:#fff;text-align:right;white-space:nowrap">₹ ${inr(v.totalPaise)}</td></tr></table></td></tr></table>
    </div>
    <div style="position:absolute;left:56px;right:56px;bottom:34px">
      <table style="width:100%;border-collapse:collapse;border-top:1px solid ${LINE}"><tr>
        <td style="padding:18px 30px 0 0;vertical-align:top"><div style="${cap};margin-bottom:7px">Notes</div><div style="font:400 11.5px ${sans};color:${MUTE};line-height:1.55">1. This invoice is for the one-time home chef registration / onboarding service.<br>2. No monthly subscription is charged under the stated plan.<br>3. Platform fee treatment on individual orders is separate; refer to the chef agreement / order statements.</div></td>
        <td style="width:210px;padding:18px 0 0;vertical-align:top"><div style="${cap};margin-bottom:7px">For Mani Ruchi</div><div style="height:40px;border-bottom:1px solid ${INK};margin-bottom:6px"></div><div style="font:600 12px ${sans}">${esc(s.signatory)}</div><div style="font:400 11px ${sans};color:${MUTE}">Authorized Signatory</div></td></tr></table>
      <div style="text-align:center;font:400 11px ${sans};color:${MUTE};margin-top:22px">Thank you for joining Mani Ruchi. Let's grow your homemade food business together!<br>This is a computer-generated invoice.</div>
    </div></div>`;
}
function loadPdfLib() {
  if (window.html2pdf) return Promise.resolve();
  return new Promise((ok, fail) => { const s = document.createElement("script"); s.src = PDF_LIB.src; s.integrity = PDF_LIB.integrity; s.crossOrigin = "anonymous"; s.onload = ok; s.onerror = () => fail(new Error("pdf library")); document.head.appendChild(s); });
}
$("#stInvoice").onclick = async (e) => {
  const btn = e.currentTarget, label = btn.textContent; btn.disabled = true; btn.textContent = "Preparing invoice…";
  const holder = document.createElement("div"); holder.style.cssText = "position:absolute;left:0;top:0;width:794px;height:0;overflow:hidden;pointer-events:none";
  try {
    const invoice = await api("/payments/chef-registration/invoice");
    holder.innerHTML = invoiceHtml(invoice); document.body.appendChild(holder);
    const img = $("img", holder); if (img && !img.complete) await new Promise((r) => { img.onload = img.onerror = r; });
    if (document.fonts) { await Promise.all(['600 16px "Anek Latin"', '500 16px "Anek Latin"', '400 16px "Anek Latin"', '600 20px "Fraunces"', '500 16px "DM Mono"'].map((f) => document.fonts.load(f).catch(() => null))); }
    const name = `Mani-Ruchi-Invoice-${invoice.invoiceNumber.replace(/[^A-Za-z0-9]+/g, "-")}`;
    try {
      await loadPdfLib();
      await window.html2pdf().set({ margin: 0, filename: name + ".pdf", image: { type: "jpeg", quality: 0.98 }, html2canvas: { scale: 2, useCORS: true, backgroundColor: "#ffffff", scrollX: 0, scrollY: 0 }, pagebreak: { mode: "avoid-all" }, jsPDF: { unit: "px", format: [794, 1123], hotfixes: ["px_scaling"] } }).from(holder.firstElementChild).save();
    } catch (pdfErr) {
      /* The PDF library could not load: open the invoice on its own page so it can be saved with Print → Save as PDF. */
      const w = window.open("", "_blank");
      if (!w) throw new Error("Allow pop-ups for this page to open your invoice.");
      w.document.write(`<!DOCTYPE html><title>${esc(name)}</title><body style="margin:0">${holder.innerHTML}</body>`); w.document.close(); w.focus(); setTimeout(() => w.print(), 400);
    }
  } catch (err) { toast(err.message); }
  finally { holder.remove(); btn.disabled = false; btn.textContent = label; }
};
$("#ready").innerHTML = DOCS.map((d) => `<div><span class="doc-icon">${svg(d.icon)}</span><div><b>${d.title}</b><small>${d.desc}${d.required ? "" : " Optional."}</small></div></div>`).join("");
$("#stEdit").onclick = () => { prefillFromServer(); startWizard(); };

/* ================= Wiring ================= */
$("#next").onclick = () => { if (!validateStep(state.step)) return; state.step === LAST ? submit() : go(state.step + 1); };
$("#back").onclick = () => go(Math.max(0, state.step - 1));
document.addEventListener("click", (e) => { const b = e.target.closest("[data-go]"); if (b && !b.disabled) go(+b.dataset.go); });
form.addEventListener("input", (e) => {
  const el = e.target;
  if (el.inputMode === "numeric") el.value = el.value.replace(/\D/g, "");
  if (el.closest(".field.bad")) checkField(el);
  if (el.id === "mobileNumber" && !el.readOnly) { state.phone = el.value; if ($("#sameWa").checked) form.elements.whatsappNumber.value = el.value; }
  if (el.id === "bio") $("#bioCount").textContent = el.value.length;
  if (el.name === "foodType") $("#g-foodType").classList.remove("bad");
  if (el.id === "agreedToTerms") $("#termsWrap").classList.remove("bad-text");
  saveDraft();
});
form.addEventListener("focusout", (e) => { if (e.target.dataset && e.target.dataset.rule && e.target.value) checkField(e.target); });
form.addEventListener("submit", (e) => e.preventDefault());
$("#sameWa").onchange = (e) => { const wa = form.elements.whatsappNumber; wa.readOnly = e.target.checked; if (e.target.checked) { wa.value = state.phone; checkField(wa); saveDraft(); } };
$("#locate").onclick = () => {
  const out = $("#locText"); if (!navigator.geolocation) { out.textContent = "This browser cannot share location."; return; }
  out.textContent = "Finding your location…";
  navigator.geolocation.getCurrentPosition(
    (p) => { $("#latitude").value = p.coords.latitude.toFixed(6); $("#longitude").value = p.coords.longitude.toFixed(6); out.textContent = `Location captured (${p.coords.latitude.toFixed(4)}, ${p.coords.longitude.toFixed(4)}).`; saveDraft(); },
    () => { out.textContent = "Could not get your location. Allow location access and try again."; }, { enableHighAccuracy: true, timeout: 10000 });
};

/* Returning visitor with a live session goes straight in. */
async function boot() {
  await setupSignIn();
  if (session.token) return enter();
  if (!signIn.guest) return show("gate");
  /* No sign-in: a returning applicant is recognised by this browser's saved session; anyone else gets the empty form. */
  const fresh = await refreshSession();
  if (fresh) { session.token = fresh; return enter(); }
  openGuestForm();
}
show("gate"); boot().catch(() => { session.token = ""; signIn.guest ? openGuestForm() : show("gate"); });
