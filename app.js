(() => {
  "use strict";

  // --- Platform metadata -------------------------------------------------
  const PLATFORMS = {
    youtube:  { name: "YouTube",   color: "#ff0033", hosts: ["youtube.com", "youtu.be", "youtube-nocookie.com"] },
    tiktok:   { name: "TikTok",    color: "#25f4ee", hosts: ["tiktok.com", "vm.tiktok.com"] },
    facebook: { name: "Facebook",  color: "#1877f2", hosts: ["facebook.com", "fb.watch", "fb.com"] },
    instagram:{ name: "Instagram", color: "#e1306c", hosts: ["instagram.com", "instagr.am"] },
    x:        { name: "X",         color: "#ffffff", hosts: ["x.com", "twitter.com", "t.co"] }
  };

  const ICONS = {
    youtube:  '<svg viewBox="0 0 24 24" fill="#ff0033"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8zM9.6 15.6V8.4l6.2 3.6-6.2 3.6z"/></svg>',
    tiktok:   '<svg viewBox="0 0 24 24" fill="#25f4ee"><path d="M16.6 5.8c-1-.7-1.6-1.7-1.8-2.8h-3v12.1c0 1.4-1.1 2.5-2.5 2.5s-2.5-1.1-2.5-2.5 1.1-2.5 2.5-2.5c.3 0 .5 0 .8.1V9.2c-.3 0-.5-.1-.8-.1-3 0-5.5 2.5-5.5 5.5s2.5 5.5 5.5 5.5 5.5-2.5 5.5-5.5V9.4c1.1.8 2.5 1.3 3.9 1.3V7.7c-.8 0-1.6-.3-2.3-.7-.1-.4-.2-.8-.3-1.2z"/></svg>',
    facebook: '<svg viewBox="0 0 24 24" fill="#1877f2"><path d="M24 12a12 12 0 1 0-13.9 11.9v-8.4H7v-3.5h3.1V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9v2.2h3.4l-.5 3.5h-2.9v8.4A12 12 0 0 0 24 12z"/></svg>',
    instagram:'<svg viewBox="0 0 24 24" fill="#e1306c"><path d="M12 2.2c3.2 0 3.6 0 4.9.1 1.2.1 1.8.3 2.2.4.6.2 1 .4 1.4.9.5.4.7.8.9 1.4.1.4.3 1 .4 2.2.1 1.3.1 1.7.1 4.9s0 3.6-.1 4.9c-.1 1.2-.3 1.8-.4 2.2-.2.6-.4 1-.9 1.4-.4.5-.8.7-1.4.9-.4.1-1 .3-2.2.4-1.3.1-1.7.1-4.9.1s-3.6 0-4.9-.1c-1.2-.1-1.8-.3-2.2-.4-.6-.2-1-.4-1.4-.9-.5-.4-.7-.8-.9-1.4-.1-.4-.3-1-.4-2.2C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.9c.1-1.2.3-1.8.4-2.2.2-.6.4-1 .9-1.4.4-.5.8-.7 1.4-.9.4-.1 1-.3 2.2-.4 1.3-.1 1.7-.1 4.9-.1zM12 5.8a6.2 6.2 0 1 0 0 12.4 6.2 6.2 0 0 0 0-12.4zm0 10.2a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.4-10.4a1.4 1.4 0 1 1-2.9 0 1.4 1.4 0 0 1 2.9 0z"/></svg>',
    x:        '<svg viewBox="0 0 24 24" fill="#ffffff"><path d="M18.2 2h3.3l-7.2 8.3L22.8 22h-6.6l-5.2-6.8L4.9 22H1.6l7.7-8.8L1.2 2h6.8l4.7 6.2L18.2 2zm-1.2 18h1.8L7.1 3.9H5.2L17 20z"/></svg>'
  };

  // --- State -------------------------------------------------------------
  const state = {
    platform: "youtube",   // currently selected pill
    detected: null,        // platform detected from the link
    format: "video",
    quality: "4k"
  };

  // --- DOM ---------------------------------------------------------------
  const $ = (id) => document.getElementById(id);
  const el = {
    platforms: $("platforms"),
    input: $("linkInput"),
    pasteBtn: $("pasteBtn"),
    clearBtn: $("clearBtn"),
    inputWrap: $("inputWrap"),
    detected: $("detected"),
    detectedIcon: $("detectedIcon"),
    detectedName: $("detectedName"),
    options: $("options"),
    qualityBlock: $("qualityBlock"),
    formatToggle: $("formatToggle"),
    qualityGrid: $("qualityGrid"),
    downloadBtn: $("downloadBtn"),
    downloadLabel: $("downloadLabel"),
    bottomBar: $("bottomBar"),
    bottomText: $("bottomText"),
    toast: $("toast")
  };

  // --- Helpers -----------------------------------------------------------
  function setAccent(color) {
    document.documentElement.style.setProperty("--active", color);
    el.platforms.querySelectorAll(".platform").forEach((b) => {
      b.style.setProperty("--active", b.dataset.color);
    });
  }

  function detectPlatform(url) {
    let host;
    try { host = new URL(url).hostname.replace(/^www\./, "").toLowerCase(); }
    catch { return null; }
    for (const [key, p] of Object.entries(PLATFORMS)) {
      if (p.hosts.some((h) => host === h || host.endsWith("." + h))) return key;
    }
    return null;
  }

  function selectPlatform(key) {
    state.platform = key;
    el.platforms.querySelectorAll(".platform").forEach((b) => {
      b.classList.toggle("active", b.dataset.platform === key);
    });
    setAccent(PLATFORMS[key].color);
    updateDownloadLabel();
  }

  function updateDownloadLabel() {
    const pName = PLATFORMS[state.detected || state.platform].name;
    const what = state.format === "audio" ? "audio" : "video";
    el.downloadLabel.textContent = `Descargar ${what} de ${pName}`;
  }

  function showToast(msg, isError = false, ms = 3200) {
    el.toast.textContent = msg;
    el.toast.classList.toggle("error", isError);
    el.toast.hidden = false;
    requestAnimationFrame(() => el.toast.classList.add("show"));
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      el.toast.classList.remove("show");
      setTimeout(() => (el.toast.hidden = true), 250);
    }, ms);
  }

  function refreshLinkState() {
    const url = el.input.value.trim();
    const hasText = url.length > 0;
    el.clearBtn.hidden = !hasText;
    el.pasteBtn.hidden = hasText;

    const detected = hasText ? detectPlatform(url) : null;
    state.detected = detected;

    if (detected) {
      // ----- PANTALLA 2: enlace válido detectado -----
      selectPlatform(detected);
      el.detectedIcon.innerHTML = ICONS[detected];
      el.detectedName.textContent = PLATFORMS[detected].name;
      el.detected.hidden = false;
      el.inputWrap.classList.add("detected-on");
      el.options.hidden = false;
      el.bottomBar.classList.add("hidden-bar");
    } else {
      // ----- PANTALLA 1: sin enlace válido -----
      el.detected.hidden = true;
      el.inputWrap.classList.remove("detected-on");
      el.options.hidden = true;
      el.bottomBar.classList.remove("hidden-bar");
      el.bottomBar.classList.toggle("invalid", hasText);
      el.bottomText.textContent = hasText
        ? "Ese enlace no es de una plataforma soportada"
        : "Pega un enlace para comenzar";
    }
    updateDownloadLabel();
  }

  // --- Download flow (backend local con yt-dlp) --------------------------
  function filenameFromHeader(res, fallback) {
    const cd = res.headers.get("Content-Disposition") || "";
    const m = cd.match(/filename="?([^"]+)"?/i);
    return m ? decodeURIComponent(m[1]) : fallback;
  }

  function saveBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  async function handleDownload() {
    const url = el.input.value.trim();
    if (!url) { showToast("Pega un enlace primero.", true); return; }
    if (!state.detected) { showToast("El enlace no parece de una plataforma soportada.", true); return; }

    el.downloadBtn.disabled = true;
    const original = el.downloadLabel.textContent;
    el.downloadLabel.textContent = "Procesando… esto puede tardar";

    try {
      const res = await fetch("/api/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, format: state.format, quality: state.quality })
      });

      if (!res.ok) {
        let msg = "El servidor no pudo procesar el enlace.";
        try { const j = await res.json(); if (j.error) msg = j.error; } catch {}
        throw new Error(msg);
      }

      const blob = await res.blob();
      const ext = state.format === "audio" ? "mp3" : "mp4";
      const filename = filenameFromHeader(res, `${PLATFORMS[state.detected].name}-video.${ext}`);
      saveBlob(blob, filename);
      showToast("Descarga enviada al dispositivo: " + filename);
    } catch (err) {
      const offline = /Failed to fetch|NetworkError/i.test(err.message);
      showToast(
        offline
          ? "No hay conexión con el servidor. Inícialo con: python3 server.py"
          : "No se pudo descargar: " + err.message,
        true, 6000
      );
    } finally {
      el.downloadBtn.disabled = false;
      el.downloadLabel.textContent = original;
    }
  }

  // --- Events ------------------------------------------------------------
  el.platforms.addEventListener("click", (e) => {
    const btn = e.target.closest(".platform");
    if (btn) selectPlatform(btn.dataset.platform);
  });

  el.input.addEventListener("input", refreshLinkState);

  el.input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && state.detected) handleDownload();
  });

  el.pasteBtn.addEventListener("click", async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) { el.input.value = text.trim(); refreshLinkState(); }
      else showToast("El portapapeles está vacío.", true);
    } catch {
      el.input.focus();
      showToast("Tu navegador bloqueó el portapapeles. Pega con Ctrl/Cmd+V.", true);
    }
  });

  el.clearBtn.addEventListener("click", () => {
    el.input.value = "";
    refreshLinkState();
    el.input.focus();
  });

  el.formatToggle.addEventListener("click", (e) => {
    const btn = e.target.closest(".fmt");
    if (!btn) return;
    state.format = btn.dataset.format;
    el.formatToggle.querySelectorAll(".fmt").forEach((b) => b.classList.toggle("active", b === btn));
    // El audio no usa calidad de video.
    el.qualityBlock.style.display = state.format === "audio" ? "none" : "";
    updateDownloadLabel();
  });

  el.qualityGrid.addEventListener("click", (e) => {
    const btn = e.target.closest(".quality");
    if (!btn) return;
    state.quality = btn.dataset.quality;
    el.qualityGrid.querySelectorAll(".quality").forEach((b) => b.classList.toggle("active", b === btn));
  });

  el.downloadBtn.addEventListener("click", handleDownload);

  // --- Init --------------------------------------------------------------
  setAccent(PLATFORMS[state.platform].color);
  refreshLinkState();
})();
