/* ==========================================================================
   App Logic: Hash Routing, Audio Player, Annotations & Visible Comments
   ========================================================================== */
(function () {
  const state = {
    tab: "home",
    category: "All Poems",
    search: "",
    saved: new Set(JSON.parse(localStorage.getItem("savedPoems") || "[]")),
    currentSlug: null,
    typedInstance: null,
    howl: null,
    audioTimer: null,
    isPlaying: false,
    usingSpeech: false
  };

  // DOM Elements
  const topHeader = document.getElementById("top-header");
  const bottomNav = document.getElementById("bottom-nav");
  const welcomeView = document.getElementById("welcome-view");
  const libraryView = document.getElementById("library-view");
  const readerView = document.getElementById("reader-view");

  const searchInput = document.getElementById("search-input");
  const featuredCard = document.getElementById("featured-card");
  const categoryBar = document.getElementById("category-bar");
  const listHeading = document.getElementById("list-heading");
  const poemCount = document.getElementById("poem-count");
  const poemsGrid = document.getElementById("poems-grid");
  const emptyState = document.getElementById("empty-state");

  const audioPlayBtn = document.getElementById("audio-play-btn");
  const audioStopBtn = document.getElementById("audio-stop-btn");
  const audioModeLabel = document.getElementById("audio-mode-label");
  const audioTime = document.getElementById("audio-time");
  const audioProgress = document.getElementById("audio-progress");

  const marginNoteBox = document.getElementById("margin-note-box");
  const marginNoteText = document.getElementById("margin-note-text");
  const commentsMount = document.getElementById("comments-mount");
  const toast = document.getElementById("toast");

  // Initialize Site Text & Preferences
  function init() {
    document.getElementById("header-title").textContent = SITE_CONFIG.title;
    document.getElementById("welcome-title").textContent = SITE_CONFIG.title;
    document.getElementById("welcome-subtitle").textContent = SITE_CONFIG.subtitle;
    document.getElementById("welcome-tagline").innerHTML = SITE_CONFIG.tagline.replace(/\n/g, "<br />");

    const savedTheme = localStorage.getItem("poetryTheme") || "forest";
    const savedFont = localStorage.getItem("poetryFont") || "md";
    document.documentElement.setAttribute("data-theme", savedTheme);
    document.documentElement.setAttribute("data-font", savedFont);

    if (window.AOS) {
      AOS.init({ duration: 600, once: true, offset: 30 });
    }

    bindEvents();
    handleRoute();
  }

  function bindEvents() {
    document.getElementById("start-reading-btn").addEventListener("click", () => {
      window.location.hash = "#library";
    });

    document.getElementById("brand-btn").addEventListener("click", () => {
      stopAudio();
      window.location.hash = "";
    });

    document.getElementById("theme-btn").addEventListener("click", cycleTheme);
    document.getElementById("font-size-btn").addEventListener("click", cycleFontSize);

    searchInput.addEventListener("input", (e) => {
      state.search = e.target.value.trim().toLowerCase();
      renderLibrary();
    });

    document.getElementById("back-btn").addEventListener("click", () => {
      stopAudio();
      window.location.hash = "#library";
    });

    document.getElementById("copy-link-btn").addEventListener("click", () => {
      navigator.clipboard.writeText(window.location.href).then(() => {
        showToast("Poem link copied!");
      });
    });

    document.getElementById("reader-save-btn").addEventListener("click", () => {
      if (state.currentSlug) toggleSave(state.currentSlug);
      updateReaderSaveBtn();
    });

    document.getElementById("close-note-btn").addEventListener("click", () => {
      marginNoteBox.classList.add("hidden");
    });

    audioPlayBtn.addEventListener("click", toggleAudio);
    audioStopBtn.addEventListener("click", stopAudio);

    document.querySelectorAll(".bottom-nav-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        stopAudio();
        state.tab = btn.dataset.tab;
        document.querySelectorAll(".bottom-nav-item").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        window.location.hash = "#library";
        renderLibrary();
      });
    });

    window.addEventListener("hashchange", handleRoute);
  }

  // Routing: Direct #poem-slug links open the poem immediately
  function handleRoute() {
    stopAudio();
    const rawHash = window.location.hash.replace(/^#/, "");

    if (!rawHash) {
      showView("welcome");
      return;
    }

    if (rawHash === "library") {
      showView("library");
      renderLibrary();
      return;
    }

    const match = POEMS.find((p) => p.slug === rawHash);
    if (match) {
      showView("reader");
      renderReader(match);
    } else {
      showView("library");
      renderLibrary();
    }
  }

  function showView(name) {
    welcomeView.classList.toggle("hidden", name !== "welcome");
    libraryView.classList.toggle("hidden", name !== "library");
    readerView.classList.toggle("hidden", name !== "reader");
    topHeader.classList.toggle("hidden", name === "welcome");
    bottomNav.classList.toggle("hidden", name === "welcome");
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  // Library Rendering
  function renderLibrary() {
    const categories = ["All Poems", ...new Set(POEMS.map((p) => p.category))];
    categoryBar.innerHTML = "";
    categories.forEach((cat) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "category-pill" + (state.category === cat ? " active" : "");
      btn.textContent = cat;
      btn.addEventListener("click", () => {
        state.category = cat;
        renderLibrary();
      });
      categoryBar.appendChild(btn);
    });

    // Featured Card (first poem)
    const featured = POEMS[0];
    if (featured && state.tab === "home" && !state.search) {
      featuredCard.classList.remove("hidden");
      const firstLine = featured.body.split("\n")[0].replace(/\[\[|\]\]/g, "");
      featuredCard.innerHTML = `
        <span class="featured-eyebrow">Featured Poem &middot; ${featured.category}</span>
        <h2 class="featured-title">${escapeHtml(featured.title)}</h2>
        <p class="featured-excerpt">${escapeHtml(featured.epigraph || firstLine)}</p>
        <button class="sage-pill-btn" type="button" data-open="${featured.slug}">
          <span>Read Now</span>
          <span aria-hidden="true">&rarr;</span>
        </button>
      `;
      featuredCard.querySelector("[data-open]").addEventListener("click", () => {
        window.location.hash = "#" + featured.slug;
      });
    } else {
      featuredCard.classList.add("hidden");
    }

    // Filter Poems
    let filtered = POEMS.filter((p) => {
      if (state.tab === "saved" && !state.saved.has(p.slug)) return false;
      if (state.tab === "audio" && !p.audio && state.category === "All Poems") {
        // Still show all poems in Audio tab since all support Read Aloud, or prioritize MP3s
      }
      if (state.category !== "All Poems" && p.category !== state.category) return false;
      if (state.search) {
        const hay = `${p.title} ${p.category} ${p.body}`.toLowerCase();
        return hay.includes(state.search);
      }
      return true;
    });

    const tabTitles = {
      home: state.category === "All Poems" ? "All Poems" : state.category,
      poems: "Poem Collection",
      audio: "Listen & Read Aloud",
      saved: "Saved Poems"
    };
    listHeading.textContent = tabTitles[state.tab] || "All Poems";
    poemCount.textContent = `${filtered.length} ${filtered.length === 1 ? "poem" : "poems"}`;

    poemsGrid.innerHTML = "";
    emptyState.classList.toggle("hidden", filtered.length > 0);

    filtered.forEach((poem) => {
      const card = document.createElement("article");
      card.className = "glass-card poem-card";
      const snippet = poem.body.replace(/\[\[|\]\]/g, "").split("\n").slice(0, 2).join(" ");
      const isSaved = state.saved.has(poem.slug);

      card.innerHTML = `
        <div>
          <div class="poem-card-top">
            <span class="meta-pill">${escapeHtml(poem.category)}</span>
            <button class="card-heart-btn ${isSaved ? "saved" : ""}" type="button" aria-label="Save poem">
              ${isSaved ? "&#9829;" : "&#9825;"}
            </button>
          </div>
          <h3 class="poem-card-title">${escapeHtml(poem.title)}</h3>
          <p class="poem-card-snippet">${escapeHtml(snippet)}</p>
        </div>
        <div class="poem-card-foot">
          <span>${escapeHtml(poem.readTime)}</span>
          <span>${poem.audio ? "&#9835; Audio" : "Read Aloud"}</span>
        </div>
      `;

      card.addEventListener("click", (e) => {
        if (e.target.closest(".card-heart-btn")) {
          e.stopPropagation();
          toggleSave(poem.slug);
          renderLibrary();
          return;
        }
        window.location.hash = "#" + poem.slug;
      });

      poemsGrid.appendChild(card);
    });
  }

  // Reader Rendering
  function renderReader(poem) {
    state.currentSlug = poem.slug;
    document.title = `${poem.title} — ${SITE_CONFIG.title}`;
    document.getElementById("reader-category").textContent = poem.category;
    document.getElementById("reader-date").textContent = poem.date;
    document.getElementById("reader-readtime").textContent = poem.readTime;

    const epigraphEl = document.getElementById("reader-epigraph");
    if (poem.epigraph) {
      epigraphEl.textContent = poem.epigraph;
      epigraphEl.classList.remove("hidden");
    } else {
      epigraphEl.classList.add("hidden");
    }

    updateReaderSaveBtn();
    marginNoteBox.classList.add("hidden");

    // Typed.js Title Reveal
    const titleTarget = document.getElementById("reader-title-typed");
    if (state.typedInstance) {
      state.typedInstance.destroy();
    }
    titleTarget.textContent = "";
    if (window.Typed) {
      state.typedInstance = new Typed("#reader-title-typed", {
        strings: [poem.title],
        typeSpeed: 32,
        showCursor: false
      });
    } else {
      titleTarget.textContent = poem.title;
    }

    // Audio Setup
    audioModeLabel.textContent = poem.audio ? "Play Recorded Reading" : "Listen (Read Aloud)";
    audioTime.textContent = "0:00";
    audioProgress.style.width = "0%";

    // Render Stanzas with Marked + DOMPurify + AOS + Rough Notation
    const poemBodyEl = document.getElementById("poem-body");
    poemBodyEl.innerHTML = "";
    const stanzas = poem.body.trim().split(/\n\s*\n/);

    stanzas.forEach((stanzaText, idx) => {
      const div = document.createElement("div");
      div.className = "poem-stanza";
      div.setAttribute("data-aos", "fade-up");
      div.setAttribute("data-aos-delay", String(Math.min(idx * 70, 280)));

      let html = window.marked ? marked.parse(stanzaText) : `<p>${escapeHtml(stanzaText)}</p>`;
      if (window.DOMPurify) {
        html = DOMPurify.sanitize(html);
      }

      // Replace [[phrase]] markers with interactive spans
      html = html.replace(/\[\[(.+?)\]\]/g, (_, phrase) => {
        return `<span class="annotated-phrase" data-phrase="${escapeHtml(phrase)}">${phrase}</span>`;
      });

      div.innerHTML = html;
      poemBodyEl.appendChild(div);
    });

    if (window.AOS) AOS.refreshHard();

    // Attach Rough Notation to annotated phrases
    if (window.RoughNotation) {
      poemBodyEl.querySelectorAll(".annotated-phrase").forEach((el) => {
        const phrase = el.getAttribute("data-phrase");
        const noteData = poem.notes && poem.notes[phrase];
        if (!noteData) return;

        const annotation = RoughNotation.annotate(el, {
          type: noteData.type || "underline",
          color: noteData.color || "#b9d4a7",
          padding: 2,
          animationDuration: 700
        });
        annotation.show();

        el.addEventListener("click", () => {
          marginNoteText.textContent = noteData.text;
          marginNoteBox.classList.remove("hidden");
        });
      });
    }

    // Previous / Next Buttons
    const idx = POEMS.findIndex((p) => p.slug === poem.slug);
    const prevBtn = document.getElementById("prev-poem-btn");
    const nextBtn = document.getElementById("next-poem-btn");
    prevBtn.disabled = idx <= 0;
    nextBtn.disabled = idx >= POEMS.length - 1;
    prevBtn.onclick = () => idx > 0 && (window.location.hash = "#" + POEMS[idx - 1].slug);
    nextBtn.onclick = () => idx < POEMS.length - 1 && (window.location.hash = "#" + POEMS[idx + 1].slug);

    // Visible Reader Comments
    renderComments(poem);
  }

  // Audio Reading (Howler.js for MP3s, Web Speech API fallback)
  function toggleAudio() {
    const poem = POEMS.find((p) => p.slug === state.currentSlug);
    if (!poem) return;

    if (state.isPlaying) {
      pauseAudio();
      return;
    }

    if (poem.audio && window.Howl) {
      state.usingSpeech = false;
      if (!state.howl) {
        state.howl = new Howl({
          src: [poem.audio],
          html5: true,
          onend: stopAudio
        });
      }
      state.howl.play();
      state.isPlaying = true;
      audioPlayBtn.innerHTML = "&#10074;&#10074;";
      audioStopBtn.classList.remove("hidden");

      clearInterval(state.audioTimer);
      state.audioTimer = setInterval(() => {
        if (!state.howl) return;
        const seek = state.howl.seek() || 0;
        const dur = state.howl.duration() || 1;
        audioTime.textContent = formatTime(seek);
        audioProgress.style.width = `${Math.min((seek / dur) * 100, 100)}%`;
      }, 250);
    } else if ("speechSynthesis" in window) {
      state.usingSpeech = true;
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      } else {
        window.speechSynthesis.cancel();
        const cleanText = `${poem.title}. ${poem.body.replace(/\[\[|\]\]/g, "")}`;
        const utter = new SpeechSynthesisUtterance(cleanText);
        utter.rate = 0.92;
        utter.onend = stopAudio;
        window.speechSynthesis.speak(utter);
      }
      state.isPlaying = true;
      audioPlayBtn.innerHTML = "&#10074;&#10074;";
      audioStopBtn.classList.remove("hidden");
      audioTime.textContent = "Reading...";
      audioProgress.style.width = "100%";
    } else {
      showToast("Audio not supported in this browser.");
    }
  }

  function pauseAudio() {
    state.isPlaying = false;
    audioPlayBtn.innerHTML = "&#9654;";
    if (state.howl) state.howl.pause();
    if (state.usingSpeech && "speechSynthesis" in window) {
      window.speechSynthesis.pause();
    }
  }

  function stopAudio() {
    state.isPlaying = false;
    clearInterval(state.audioTimer);
    if (state.howl) {
      state.howl.stop();
      state.howl.unload();
      state.howl = null;
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    state.usingSpeech = false;
    audioPlayBtn.innerHTML = "&#9654;";
    audioStopBtn.classList.add("hidden");
    audioTime.textContent = "0:00";
    audioProgress.style.width = "0%";
  }

  // Visible Reader Comments (Giscus)
  function renderComments(poem) {
    commentsMount.innerHTML = "";
    const configured = Boolean(GISCUS_CONFIG.repoId && GISCUS_CONFIG.categoryId);

    if (!configured) {
      commentsMount.innerHTML = `
        <div class="comments-placeholder">
          <p><strong>Comments are ready to connect!</strong></p>
          <p style="margin-top:6px;">
            To let readers comment on <em>${escapeHtml(poem.title)}</em> and see their messages in your GitHub account,
            enable <strong>Discussions</strong> in your repo settings, install the <strong>giscus</strong> app, and paste your
            <code>repoId</code> and <code>categoryId</code> into <code>poems.js</code>.
          </p>
        </div>
      `;
      return;
    }

    const script = document.createElement("script");
    script.src = "https://giscus.app/client.js";
    script.async = true;
    script.crossOrigin = "anonymous";
    script.setAttribute("data-repo", GISCUS_CONFIG.repo);
    script.setAttribute("data-repo-id", GISCUS_CONFIG.repoId);
    script.setAttribute("data-category", GISCUS_CONFIG.category);
    script.setAttribute("data-category-id", GISCUS_CONFIG.categoryId);
    script.setAttribute("data-mapping", "specific");
    script.setAttribute("data-term", poem.slug);
    script.setAttribute("data-reactions-enabled", "1");
    script.setAttribute("data-input-position", "top");
    script.setAttribute("data-theme", "dark_dimmed");
    commentsMount.appendChild(script);
  }

  // Helpers
  function toggleSave(slug) {
    if (state.saved.has(slug)) state.saved.delete(slug);
    else state.saved.add(slug);
    localStorage.setItem("savedPoems", JSON.stringify([...state.saved]));
  }

  function updateReaderSaveBtn() {
    const btn = document.getElementById("reader-save-btn");
    const isSaved = state.saved.has(state.currentSlug);
    btn.classList.toggle("saved", isSaved);
    btn.innerHTML = isSaved ? "&#9829;" : "&#9825;";
  }

  function cycleTheme() {
    const order = ["forest", "sepia", "light"];
    const current = document.documentElement.getAttribute("data-theme") || "forest";
    const next = order[(order.indexOf(current) + 1) % order.length];
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("poetryTheme", next);
    showToast(`Theme: ${next}`);
  }

  function cycleFontSize() {
    const order = ["sm", "md", "lg"];
    const current = document.documentElement.getAttribute("data-font") || "md";
    const next = order[(order.indexOf(current) + 1) % order.length];
    document.documentElement.setAttribute("data-font", next);
    localStorage.setItem("poetryFont", next);
  }

  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.remove("hidden");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => toast.classList.add("hidden"), 2200);
  }

  function formatTime(secs) {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  init();
})();