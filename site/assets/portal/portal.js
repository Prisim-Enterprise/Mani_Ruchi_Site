/* Made by build.mjs from portal/chef-registration.html. Do not edit. */
/* ------------------------------------------------------------------
   Backend connection. On this computer the portal talks to the local
   backend. On maniruchi.com (it is served at www.maniruchi.com/join/register)
   it talks to api.maniruchi.com. Anywhere else it expects the API on the
   same site under /api.
   Calls used: /auth/otp/request, /auth/otp/verify, /auth/refresh,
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
  { key: "aadhaar", title: "Aadhaar card", desc: "Front and back. You may hide the first 8 digits of the number.", icon: "card", required: true, via: "document", type: "aadhaar" },
  { key: "pan", title: "PAN card", desc: "A clear copy of your PAN card.", icon: "card", required: true, via: "document", type: "pan" },
  { key: "addressProof", title: "Address proof", desc: "Electricity bill, rental agreement or Aadhaar.", icon: "home", required: false, via: "document", type: "address_proof" },
  { key: "bankProof", title: "Cancelled cheque", desc: "A cancelled cheque, or the first page of your passbook.", icon: "bank", required: true, via: "document", type: "bank_proof" },
  { key: "bankStatement", title: "Bank statement", desc: "A recent statement showing your name and account number. Remove the PDF password first.", icon: "bank", required: true, via: "document", type: "bank_statement", maxMb: 10 },
  { key: "kitchenPhotos", title: "Kitchen photos", desc: "Cooking area, storage and washing area. Up to 5 photos.", icon: "camera", required: true, images: true, multiple: 5, via: "document", type: "kitchen_photo" },
  { key: "foodPhotos", title: "Food photos", desc: "Dishes you have cooked. Up to 10 photos.", icon: "pot", required: false, images: true, multiple: 10, via: "register", folder: "food" },
];
const IMG_TYPES = ["image/jpeg", "image/png", "image/webp"];

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const form = $("#form");
const state = { step: 0, reached: 0, phone: "", chips: { cuisines: [], foodCategories: [] }, files: {}, existing: {}, server: null };
DOCS.forEach((d) => { state.files[d.key] = d.multiple ? [] : null; state.existing[d.key] = d.multiple ? [] : null; });

function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 7000); }
function show(view) { ["gate", "wizard", "pay", "status"].forEach((v) => ($("#" + v).hidden = v !== view)); $("#dock").hidden = view !== "wizard"; $("#toast").hidden = true; window.scrollTo(0, 0); }

/* ================= API ================= */
const session = { get token() { return sessionStorage.getItem("mr_token") || ""; }, set token(v) { v ? sessionStorage.setItem("mr_token", v) : sessionStorage.removeItem("mr_token"); } };
async function api(path, opts = {}, retry = true) {
  const headers = { ...(opts.json ? { "Content-Type": "application/json" } : {}), ...(session.token ? { Authorization: "Bearer " + session.token } : {}) };
  let res;
  try { res = await fetch(API + path, { method: opts.method || "GET", headers, credentials: "include", body: opts.json ? JSON.stringify(opts.json) : opts.body }); }
  catch (e) { throw new Error("Cannot reach the server. Check your connection and try again."); }
  if (res.status === 401 && retry && session.token && !path.startsWith("/auth/")) {
    const r = await fetch(API + "/auth/refresh", { method: "POST", credentials: "include" }).catch(() => null);
    const body = r && r.ok ? await r.json().catch(() => null) : null;
    if (body && body.accessToken) { session.token = body.accessToken; return api(path, opts, false); }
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
    /* The backend only lets approved chefs sign in with the chef role, so a new applicant is confirmed as a basic account first. */
    const out = await api("/auth/otp/verify", { method: "POST", json: { mobile: state.phone, code, role: "customer" } });
    session.token = out.accessToken; sessionStorage.setItem("mr_phone", state.phone);
    await enter();
  } catch (err) { fieldErr("#otpErr", err.message); } finally { btn.disabled = false; }
});
function signOut() {
  api("/auth/logout", { method: "POST" }, false).catch(() => {});
  session.token = ""; sessionStorage.removeItem("mr_phone"); $("#who").hidden = true; $("#callLink").hidden = false;
  $("#otpForm").hidden = true; $("#phoneForm").hidden = false; show("gate");
}
$("#logout").onclick = signOut;

/* After sign in: load any existing application, then show the form or the status. */
async function enter() {
  state.phone = sessionStorage.getItem("mr_phone") || state.phone;
  const data = await api("/chefs/me/registration");
  state.server = data; state.phone = (data.user && data.user.phone) || state.phone;
  $("#whoPhone").textContent = "+91 " + state.phone; $("#who").hidden = false; $("#callLink").hidden = true;
  form.elements.mobileNumber.value = state.phone;
  if (data.effectiveStatus === "under_verification" && !isPaid()) { renderPay(); show("pay"); }
  else if (["under_verification", "approved", "rejected", "suspended"].includes(data.effectiveStatus)) { renderStatus(); show("status"); }
  else { loadDraft(); prefillFromServer(); startWizard(); }
}

/* ================= Draft and prefill ================= */
const draftKey = () => "mr_chef_draft_" + state.phone;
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
    Object.entries(d.data || {}).forEach(([k, v]) => k !== "mobileNumber" && setField(k, v)); Object.assign(state.chips, d.chips || {}); } catch (e) { /* ignore a damaged draft */ }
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
  /* A document the team rejected does not count: it has to be uploaded again. */
  const docs = (state.server.documents || []).filter((d) => d.status !== "rejected"), kept = (t) => docs.some((d) => d.type === t) || null;
  state.existing.profilePhoto = r.profilePhoto || null; state.existing.fssaiCertificate = kept("fssai_license") ? r.fssaiCertificate || null : null;
  state.existing.foodPhotos = Array.isArray(r.foodPhotos) ? r.foodPhotos : [];
  state.existing.addressProof = kept("address_proof"); state.existing.bankProof = kept("bank_proof");
  state.existing.aadhaar = kept("aadhaar"); state.existing.pan = kept("pan"); state.existing.bankStatement = kept("bank_statement");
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
  $("#next").textContent = n === LAST ? saveLabel() : "Continue";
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
  const mb = d.maxMb || 5; if (file.size > mb * 1048576) return `it is ${fmtSize(file.size)}; the limit is ${mb} MB.`; return "";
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
        <strong>Drop the file here or <u>browse</u></strong><small>${d.images ? "JPG, PNG or WEBP" : "JPG, PNG, WEBP or PDF"} · up to ${d.maxMb || 5} MB</small></div>`;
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
const saveLabel = () => (isPaid() ? "Save changes" : "Save and pay");
async function submit() {
  const btn = $("#next"), say = (t) => (btn.textContent = t); btn.disabled = true; $("#back").disabled = true;
  try {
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
        const fd = new FormData(); fd.append("file", it.file); fd.append("type", d.type); fd.append("label", d.multiple ? `${d.title.replace(/s$/, "")} ${state.existing[d.key].length + i + 1}` : d.title);
        await api("/chefs/documents", { method: "POST", body: fd });
      }
    }
    localStorage.removeItem(draftKey());
    DOCS.forEach((d) => (state.files[d.key] = d.multiple ? [] : null));
    state.server = await api("/chefs/me/registration");
    if (isPaid()) { renderStatus(true); show("status"); } else { renderPay(); show("pay"); }
  } catch (e) { toast("We could not submit your application. " + e.message + " Your details are still here."); }
  finally { btn.disabled = false; $("#back").disabled = false; say(saveLabel()); }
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
  } catch (e) {
    const off = /not configured/i.test(e.message) || e.status >= 500;
    payMsg(off ? "Online payment is not switched on yet. Please try again later or call us." + (IS_LOCAL ? " (For the developer: check that RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in the backend .env file are real keys, then restart the backend.)" : "") : e.message);
  } finally { btn.disabled = false; btn.textContent = label; }
}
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
  /* Each document with what the team decided: being checked, verified, or rejected with the reason. */
  const checked = (list) => {
    const bad = list.find((d) => d.status === "rejected");
    if (bad) return ` <small style="color:var(--bad)">Rejected${bad.rejectionReason ? ": " + esc(bad.rejectionReason) : ""}. Use "Edit my details" to upload it again.</small>`;
    if (!list.length) return "";
    return list.every((d) => d.status === "verified") ? ' <small style="color:var(--soft)">Verified</small>' : ' <small style="color:var(--soft)">Being checked</small>';
  };
  const lines = [["Your photo", r.profilePhoto ? [{}] : [], true], ["FSSAI certificate", have("fssai_license")], ["Aadhaar card", have("aadhaar")], ["PAN card", have("pan")], ["Cancelled cheque", have("bank_proof")], ["Bank statement", have("bank_statement")], ["Address proof", have("address_proof")], ["Kitchen and food photos", have("kitchen_photo")]];
  $("#stDocs").innerHTML = lines.map(([t, list, plain]) => `<li><span class="dot ${list.length ? "y" : ""}">${list.length ? "✓" : ""}</span>${t}${list.length > 1 ? ` (${list.length})` : ""}${plain ? "" : checked(list)}</li>`).join("");

  /* Fee still due, or the receipt once it is paid. */
  const f = fee();
  $("#stFee").textContent = rupees(f.total); $("#stFeeBox").hidden = paid; $("#stPay").textContent = "Pay " + rupees(f.total); $("#stPay").hidden = st === "suspended";
  const rows = (list) => list.filter(([, v]) => v !== undefined && v !== null && v !== "").map(([k, v, cls]) => `<dt>${k}</dt><dd${cls ? ` class="${cls}"` : ""}>${esc(v)}</dd>`).join("");
  const method = { upi: "UPI", card: "Card", netbanking: "Net banking", wallet: "Wallet", emi: "EMI" };
  $("#stTxn").hidden = !paid; $("#stPrint").hidden = !paid; $("#stMark").toggleAttribute("hidden", !(paid && ["under_verification", "approved"].includes(st)));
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
if (session.token) enter().catch(() => { session.token = ""; show("gate"); }); else show("gate");
