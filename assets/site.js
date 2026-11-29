/* SmartParts website: shared behaviour for every page */
(() => {
  const CONFIG = window.SMARTPARTS_CONFIG || {};
  const get = (path) => path.split(".").reduce((o, k) => (o ? o[k] : undefined), CONFIG);
  const isValidUrl = (v) => typeof v === "string" && /^https:\/\/\S+$/.test(v);
  const isValidEmail = (v) => typeof v === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

  /* ---------- Mobile menu ---------- */
  const menuBtn = document.querySelector(".menu-btn");
  const nav = document.getElementById("site-nav");
  if (menuBtn && nav) {
    const close = () => { nav.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); };
    menuBtn.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
    window.addEventListener("resize", () => { if (window.innerWidth > 960) close(); });
  }

  /* ---------- Links from config ----------
     data-config="liveAppUrl"  → sets href (or mailto for email)
     data-requires="liveAppUrl" → element is hidden when the value is empty
     data-missing="liveAppUrl"  → element is shown ONLY when the value is empty */
  document.querySelectorAll("[data-config]").forEach((el) => {
    const key = el.dataset.config;
    const value = get(key);
    if (key === "email") {
      if (!isValidEmail(value)) return;
      el.href = "mailto:" + value;
      if (el.dataset.fillText !== undefined) el.textContent = value;
    } else if (isValidUrl(value)) {
      el.href = value;
    }
  });
  const hasValue = (key) => (key === "email" ? isValidEmail(get(key)) : isValidUrl(get(key)));
  document.querySelectorAll("[data-requires]").forEach((el) => {
    const keys = el.dataset.requires.split(" ");
    const any = el.dataset.requiresMode === "any";
    const ok = any ? keys.some(hasValue) : keys.every(hasValue);
    if (!ok) el.hidden = true;
  });
  document.querySelectorAll("[data-missing]").forEach((el) => {
    if (hasValue(el.dataset.missing)) el.hidden = true;
  });

  /* ---------- Team emails (Contact page) ---------- */
  const teamBox = document.getElementById("team-emails");
  if (teamBox) {
    const icon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>';
    const list = (CONFIG.teamEmails || []).filter((t) => isValidEmail(t.email));
    list.forEach((t) => {
      const li = document.createElement("li");
      li.className = "contact-card";
      li.innerHTML = `<div class="pic">${icon}</div>`;
      const name = document.createElement("h2");
      name.textContent = t.name;
      const mail = document.createElement("a");
      mail.className = "mail";
      mail.href = "mailto:" + t.email;
      mail.textContent = t.email;
      const btn = document.createElement("a");
      btn.className = "btn btn-primary";
      btn.href = "mailto:" + t.email + "?subject=" + encodeURIComponent("Hello from the SmartParts website");
      btn.textContent = "Send an email";
      btn.setAttribute("aria-label", "Send an email to " + t.name);
      li.append(name, mail, btn);
      teamBox.appendChild(li);
    });
    if (list.length) teamBox.hidden = false;
  }

  /* ---------- Demo video ---------- */
  const video = document.getElementById("demo-video");
  if (video && isValidUrl(CONFIG.videoEmbedUrl)) {
    const iframe = document.createElement("iframe");
    iframe.src = CONFIG.videoEmbedUrl;
    iframe.title = "SmartParts demo video";
    iframe.loading = "lazy";
    iframe.allow = "accelerometer; encrypted-media; picture-in-picture";
    iframe.allowFullscreen = true;
    video.appendChild(iframe);
  }

  /* ---------- Year ---------- */
  document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ---------- Setup reminder: only on the team's own computer ---------- */
  const local = location.protocol === "file:" || ["localhost", "127.0.0.1"].includes(location.hostname);
  if (local) {
    const missing = [];
    if (!isValidEmail(CONFIG.email)) missing.push("email");
    (CONFIG.teamEmails || []).forEach((t) => { if (!isValidEmail(t.email)) missing.push(`teamEmails (${t.name})`); });
    if (missing.length) {
      const bar = document.createElement("div");
      bar.className = "setup-banner";
      bar.innerHTML = `<div class="wrap"><strong>Team note (only shown on your computer):</strong> fill these in assets/config.js before publishing: ${missing.join(", ")}.</div>`;
      document.body.prepend(bar);
    }
  }

})();
