(() => {
  const PAGE_SIZE = 48;
  const GATE_KEY = "kuroqnt_2000s_unlocked";

  let allGames = [];
  let filteredGames = [];
  let activeGenre = "All";
  let searchQuery = "";
  let renderedCount = 0;

  let currentGame = null;
  let currentSwfUrl = null;
  let currentPlayer = null;
  let isMuted = false;

  const $ = (id) => document.getElementById(id);
  const gameGrid = $("gameGrid");
  const searchInput = $("searchInput");
  const clearSearch = $("clearSearch");
  const showingCount = $("showingCount");
  const totalCount = $("totalCount");
  const titleCount = $("titleCount");
  const emptyState = $("emptyState");
  const loadMoreWrap = $("loadMoreWrap");
  const loadMoreBtn = $("loadMoreBtn");
  const genreTabs = $("genreTabs");
  const playerModal = $("playerModal");
  const playerTitle = $("playerTitle");
  const playerLoading = $("playerLoading");
  const loaderStatus = $("loaderStatus");
  const ruffleMount = $("ruffleMount");
  const relatedStrip = $("relatedStrip");
  const taskGameTab = $("taskGameTab");
  const taskGameName = $("taskGameName");
  const taskMainTab = $("taskMainTab");
  const muteGameBtn = $("muteGameBtn");

  // Live Windows XP taskbar clock
  function updateClock() {
    const now = new Date();
    const h = now.getHours();
    const m = String(now.getMinutes()).padStart(2, "0");
    const ampm = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 || 12;
    $("trayClock").textContent = `${h12}:${m} ${ampm}`;
  }
  updateClock();
  setInterval(updateClock, 15000);

  // @Mnilax-style Follow-Gate
  function initFollowGate() {
    const params = new URLSearchParams(location.search);
    if (params.get("preview") === "1") return;
    try {
      if (localStorage.getItem(GATE_KEY) === "1") return;
    } catch {}

    const gate = $("followGate");
    const followBtn = $("followCtaBtn");
    const stepInit = $("gateStepInitial");
    const stepCount = $("gateStepCounting");
    const countdownEl = $("gateCountdown");
    const progFill = $("gateProgressFill");

    gate.hidden = false;
    let started = false;

    followBtn.addEventListener("click", () => {
      if (started) return;
      started = true;
      stepInit.hidden = true;
      stepCount.hidden = false;

      let left = 5;
      countdownEl.textContent = String(left);
      progFill.style.width = "10%";

      const tick = setInterval(() => {
        left -= 1;
        const pct = Math.min(100, ((5 - left) / 5) * 100);
        progFill.style.width = pct + "%";
        countdownEl.textContent = String(Math.max(0, left));
        if (left <= 0) {
          clearInterval(tick);
          try { localStorage.setItem(GATE_KEY, "1"); } catch {}
          gate.hidden = true;
        }
      }, 1000);
    });
  }

  function formatPlays(n) {
    if (!n) return "Classic";
    if (n >= 100000) return Math.round(n / 1000) + "K plays";
    if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, "") + "K plays";
    return n + " plays";
  }

  function fallbackThumb(title) {
    const safe = (title || "Flash").slice(0, 22).replace(/[<>&"]/g, "");
    return "data:image/svg+xml," + encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
        <rect width="320" height="240" fill="#182C54"/>
        <rect x="12" y="12" width="296" height="216" rx="6" fill="#23417B" stroke="#FF8C1A" stroke-width="3"/>
        <text x="160" y="114" fill="#FF8C1A" font-family="Tahoma,sans-serif" font-size="14" font-weight="bold" text-anchor="middle">FLASH CARTRIDGE</text>
        <text x="160" y="142" fill="#FFFFFF" font-family="Tahoma,sans-serif" font-size="16" font-weight="bold" text-anchor="middle">${safe}</text>
      </svg>`
    );
  }

  function buildCard(game, idx) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "game-card";
    btn.dataset.id = game.id;

    const thumbUrl = `https://archive.org/services/img/${encodeURIComponent(game.id)}`;
    const eager = idx < 24 ? "eager" : "lazy";

    btn.innerHTML = `
      <div class="card-thumb-wrap">
        <img class="card-thumb" src="${thumbUrl}" alt="${game.t.replace(/"/g, "&quot;")}" loading="${eager}" decoding="async">
        ${game.i ? '<span class="badge-iconic">★ ICONIC</span>' : ""}
        <span class="badge-year">${game.y}</span>
        <div class="card-play-overlay"><span class="play-pill">▶ PLAY</span></div>
      </div>
      <div class="card-meta">
        <div class="card-title" title="${game.t.replace(/"/g, "&quot;")}">${game.t}</div>
        <div class="card-sub">
          <span class="card-genre">${game.g}</span>
          <span>${formatPlays(game.d)}</span>
        </div>
      </div>
    `;

    const img = btn.querySelector("img");
    img.addEventListener("error", () => {
      if (!img.dataset.fb) {
        img.dataset.fb = "1";
        img.src = fallbackThumb(game.t);
      }
    });

    btn.addEventListener("click", () => openGame(game));
    return btn;
  }

  function applyFilters() {
    const q = searchQuery.trim().toLowerCase();
    filteredGames = allGames.filter((g) => {
      if (activeGenre === "Iconic" && !g.i) return false;
      if (activeGenre !== "All" && activeGenre !== "Iconic" && g.g !== activeGenre) return false;
      if (q && !g.t.toLowerCase().includes(q) && !g.g.toLowerCase().includes(q) && !g.y.includes(q)) return false;
      return true;
    });

    gameGrid.innerHTML = "";
    renderedCount = 0;
    renderMore();
  }

  function renderMore() {
    const slice = filteredGames.slice(renderedCount, renderedCount + PAGE_SIZE);
    const frag = document.createDocumentFragment();
    slice.forEach((game, i) => frag.appendChild(buildCard(game, renderedCount + i)));
    gameGrid.appendChild(frag);
    renderedCount += slice.length;

    emptyState.hidden = filteredGames.length > 0;
    loadMoreWrap.hidden = renderedCount >= filteredGames.length;
    showingCount.textContent = `Showing ${renderedCount.toLocaleString()} of ${filteredGames.length.toLocaleString()} games`;
  }

  async function resolveSwfUrl(game) {
    if (game.s) {
      return `https://cors.archive.org/cors/${encodeURIComponent(game.id)}/${encodeURIComponent(game.s)}`;
    }
    loaderStatus.textContent = "Fetching game cartridge metadata...";
    const res = await fetch(`https://archive.org/metadata/${encodeURIComponent(game.id)}`);
    if (!res.ok) throw new Error("Metadata fetch failed");
    const meta = await res.json();
    const swfs = (meta.files || []).filter(
      (f) => typeof f.name === "string" && f.name.toLowerCase().endsWith(".swf") && !f.name.startsWith("__")
    );
    if (!swfs.length) throw new Error("No SWF file found in archive item");
    swfs.sort((a, b) => (Number(b.size) || 0) - (Number(a.size) || 0));
    game.s = swfs[0].name;
    return `https://cors.archive.org/cors/${encodeURIComponent(game.id)}/${encodeURIComponent(game.s)}`;
  }

  function waitForRuffle(timeoutMs = 12000) {
    return new Promise((resolve, reject) => {
      if (window.RufflePlayer) return resolve(window.RufflePlayer);
      const start = Date.now();
      const t = setInterval(() => {
        if (window.RufflePlayer) {
          clearInterval(t);
          resolve(window.RufflePlayer);
        } else if (Date.now() - start > timeoutMs) {
          clearInterval(t);
          reject(new Error("Ruffle engine failed to initialize"));
        }
      }, 100);
    });
  }

  async function mountRuffle(swfUrl) {
    ruffleMount.innerHTML = "";
    playerLoading.hidden = false;
    loaderStatus.textContent = `Loading ${currentGame.t}...`;

    try {
      const rp = await waitForRuffle();
      const ruffle = rp.newest();
      const player = ruffle.createPlayer();
      player.style.width = "100%";
      player.style.height = "100%";
      ruffleMount.appendChild(player);
      currentPlayer = player;

      await player.load({
        url: swfUrl,
        autoplay: "on",
        unmuteOverlay: "hidden",
        backgroundColor: "#0B0D12",
        letterbox: "on",
        allowScriptAccess: false,
        warnOnUnsupportedContent: false,
        contextMenu: "off",
        splashScreen: false,
      });

      if (isMuted) {
        try { player.volume = 0; } catch {}
      }
      playerLoading.hidden = true;
      player.focus();
    } catch (err) {
      console.error("Ruffle load error:", err);
      loaderStatus.textContent = "Could not stream this SWF — try another cartridge!";
    }
  }

  async function openGame(game) {
    currentGame = game;
    playerTitle.textContent = `${game.t} (${game.y}) — Macromedia Flash Player (Ruffle)`;
    taskGameName.textContent = game.t;
    taskGameTab.hidden = false;
    taskGameTab.classList.add("active");
    taskMainTab.classList.remove("active");
    playerModal.hidden = false;

    // Populate Related Iconic Games
    const pool = allGames.filter((g) => g.i && g.id !== game.id);
    const rel = pool.sort(() => Math.random() - 0.5).slice(0, 5);
    relatedStrip.innerHTML = "";
    rel.forEach((rg) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "rel-chip";
      chip.textContent = `▶ ${rg.t}`;
      chip.addEventListener("click", () => openGame(rg));
      relatedStrip.appendChild(chip);
    });

    try {
      currentSwfUrl = await resolveSwfUrl(game);
      await mountRuffle(currentSwfUrl);
    } catch (err) {
      console.error(err);
      loaderStatus.textContent = "Cartridge unavailable — pick another game below.";
    }
  }

  function closePlayer() {
    playerModal.hidden = true;
    ruffleMount.innerHTML = "";
    currentPlayer = null;
    currentGame = null;
    taskGameTab.hidden = true;
    taskMainTab.classList.add("active");
  }

  // Prevent arrow keys & spacebar from scrolling background while playing
  window.addEventListener("keydown", (e) => {
    if (!playerModal.hidden) {
      if (e.key === "Escape") {
        closePlayer();
        return;
      }
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault();
      }
    }
  });

  // UI Event Wiring
  genreTabs.addEventListener("click", (e) => {
    const tab = e.target.closest(".g-tab");
    if (!tab) return;
    genreTabs.querySelectorAll(".g-tab").forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    activeGenre = tab.dataset.genre;
    applyFilters();
  });

  searchInput.addEventListener("input", () => {
    searchQuery = searchInput.value;
    clearSearch.hidden = !searchQuery;
    applyFilters();
  });

  clearSearch.addEventListener("click", () => {
    searchInput.value = "";
    searchQuery = "";
    clearSearch.hidden = true;
    applyFilters();
  });

  $("resetFiltersBtn").addEventListener("click", () => {
    searchInput.value = "";
    searchQuery = "";
    clearSearch.hidden = true;
    activeGenre = "All";
    genreTabs.querySelectorAll(".g-tab").forEach((t) => t.classList.toggle("active", t.dataset.genre === "All"));
    applyFilters();
  });

  loadMoreBtn.addEventListener("click", renderMore);
  $("closePlayerBtn").addEventListener("click", closePlayer);

  $("restartGameBtn").addEventListener("click", () => {
    if (currentGame && currentSwfUrl) mountRuffle(currentSwfUrl);
  });

  muteGameBtn.addEventListener("click", () => {
    isMuted = !isMuted;
    muteGameBtn.textContent = isMuted ? "🔇 Sound: Off" : "🔊 Sound: On";
    if (currentPlayer) {
      try { currentPlayer.volume = isMuted ? 0 : 1; } catch {}
    }
  });

  function toggleFullscreen() {
    const stage = $("playerStage");
    if (!document.fullscreenElement) {
      stage.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }
  $("fullscreenBtn").addEventListener("click", toggleFullscreen);
  $("fsToolbarBtn").addEventListener("click", toggleFullscreen);

  $("luckyBtn").addEventListener("click", () => {
    const iconics = allGames.filter((g) => g.i);
    const pick = iconics[Math.floor(Math.random() * iconics.length)] || allGames[0];
    if (pick) openGame(pick);
  });

  // Boot

  // Subtle 2000s Holiday Lights + Gentle Snowfall
  function initHolidayVibe() {
    const strip = $("holidayLights");
    if (strip) {
      const colors = ["b-red", "b-gold", "b-grn", "b-blue"];
      const count = window.innerWidth < 720 ? 18 : 38;
      const frag = document.createDocumentFragment();
      for (let i = 0; i < count; i++) {
        const b = document.createElement("span");
        b.className = "h-bulb " + colors[i % colors.length];
        frag.appendChild(b);
      }
      strip.innerHTML = "";
      strip.appendChild(frag);
    }

    const canvas = $("snowCanvas");
    const toggleBtn = $("snowToggleBtn");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let snowOn = true;
    let rafId = null;
    let w = 0, h = 0;

    function resize() {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    const flakeCount = window.innerWidth < 720 ? 34 : 68;
    const flakes = Array.from({ length: flakeCount }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1.4 + Math.random() * 2.5,
      vy: 0.5 + Math.random() * 1.0,
      vx: -0.25 + Math.random() * 0.5,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.48 + Math.random() * 0.45,
    }));

    function drawSnow() {
      if (!snowOn) return;
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.vy;
        f.phase += 0.016;
        f.x += f.vx + Math.sin(f.phase) * 0.38;
        if (f.y > h + 6) { f.y = -6; f.x = Math.random() * w; }
        if (f.x > w + 6) f.x = -6;
        if (f.x < -6) f.x = w + 6;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(242, 249, 255, " + f.alpha + ")";
        ctx.fill();
      }
      rafId = requestAnimationFrame(drawSnow);
    }
    drawSnow();

    toggleBtn?.addEventListener("click", () => {
      snowOn = !snowOn;
      toggleBtn.textContent = snowOn ? "❄ Snow: On" : "❄ Snow: Off";
      toggleBtn.classList.toggle("off", !snowOn);
      if (snowOn) {
        drawSnow();
      } else {
        if (rafId) cancelAnimationFrame(rafId);
        ctx.clearRect(0, 0, w, h);
      }
    });
  }

  async function init() {
    initHolidayVibe();
    initFollowGate();
    const res = await fetch("games.json");
    allGames = await res.json();
    const totalStr = allGames.length.toLocaleString();
    totalCount.textContent = totalStr;
    titleCount.textContent = totalStr;
    applyFilters();
  }

  init().catch((err) => console.error("Boot failed:", err));
})();
