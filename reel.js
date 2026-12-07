/* Lecteur d'histoires : scènes animées, barres de progression, lecture automatique quand l'histoire
   est à l'écran, pause au survol ou au focus, flèches et espace au clavier, mouvement réduit respecté. */
(function () {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const reels = [...document.querySelectorAll(".reel")];

  function countUp(el) {
    const raw = el.dataset.count, end = parseFloat(raw);
    const dec = (raw.split(".")[1] || "").length;
    const pre = el.dataset.pre || "", suf = el.dataset.suf || "";
    const fmt = (v) => pre + v.toFixed(dec).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, " ") + suf;
    if (reduce) { el.textContent = fmt(end); return; }
    const t0 = performance.now(), T = 1300;
    (function f(t) {
      const p = Math.min(1, (t - t0) / T), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(end * e);
      if (p < 1) requestAnimationFrame(f);
    })(t0);
  }

  reels.forEach((reel) => {
    const scenes = [...reel.querySelectorAll(".rs")];
    const DUR = +(reel.dataset.dur || 6500);
    const bars = reel.querySelector(".reel-bars");
    bars.innerHTML = scenes.map((_, i) => `<button type="button" aria-label="Scène ${i + 1}"><b></b></button>`).join("");
    const bi = [...bars.children];
    const playB = reel.querySelector('[data-r="play"]');
    const cnt = reel.querySelector(".cnt");
    let k = 0, timer = null, playing = false, hold = false, started = 0, left = 0;

    function paint() {
      bi.forEach((b, i) => {
        const fill = b.firstChild;
        fill.style.transition = "none";
        fill.style.transform = i < k ? "scaleX(1)" : "scaleX(0)";
      });
    }
    function show(n, keep) {
      k = (n + scenes.length) % scenes.length;
      scenes.forEach((s, i) => {
        s.classList.remove("on");
        s.setAttribute("aria-hidden", String(i !== k));
        s.inert = i !== k;
      });
      void scenes[k].offsetWidth;          // relance les animations CSS de la scène
      scenes[k].scrollTop = 0;
      scenes[k].classList.add("on");
      scenes[k].querySelectorAll("[data-count]").forEach(countUp);
      cnt.textContent = `${k + 1} / ${scenes.length}`;
      paint();
      left = +(scenes[k].dataset.dur || DUR);
      if (playing && !keep) run();
    }
    function run() {
      clearTimeout(timer);
      if (hold) return;
      const fill = bi[k].firstChild;
      void fill.offsetWidth;
      const D = left;
      started = performance.now();
      if (!reduce) {
        const done = 1 - D / +(scenes[k].dataset.dur || DUR);
        fill.style.transition = "none"; fill.style.transform = `scaleX(${done})`;
        void fill.offsetWidth;
        fill.style.transition = `transform ${D}ms linear`; fill.style.transform = "scaleX(1)";
      }
      timer = setTimeout(() => { if (k < scenes.length - 1) show(k + 1); else stop(true); }, D);
    }
    function freeze() {   // pause temporaire (survol, focus) : garde la progression
      if (!playing) return;
      clearTimeout(timer);
      left = Math.max(300, left - (performance.now() - started));
      const fill = bi[k].firstChild, cur = getComputedStyle(fill).transform;
      fill.style.transition = "none"; fill.style.transform = cur;
    }
    function setBtn() {
      playB.setAttribute("aria-pressed", String(playing));
      playB.querySelector("span").textContent = playing ? "Pause" : (k === scenes.length - 1 && bi[k].classList.contains("end") ? "Revoir" : "Lecture");
      playB.dataset.state = playing ? "pause" : "play";
    }
    function play() {
      if (bi[k].classList.contains("end")) { bi[k].classList.remove("end"); playing = true; show(0); setBtn(); return; }
      playing = true; setBtn(); run();
    }
    function stop(end) {
      clearTimeout(timer); playing = false;
      if (end) { bi[k].classList.add("end"); bi[k].firstChild.style.transform = "scaleX(1)"; }
      else freeze();
      setBtn();
    }
    function go(d) { bi[k].classList.remove("end"); show(k + d); }

    playB.addEventListener("click", () => (playing ? stop() : play()));
    reel.querySelector('[data-r="prev"]').addEventListener("click", () => go(-1));
    reel.querySelector('[data-r="next"]').addEventListener("click", () => go(1));
    bi.forEach((b, i) => b.addEventListener("click", () => { bi[k].classList.remove("end"); show(i); }));
    reel.addEventListener("keydown", (e) => {
      if (e.target.closest("a")) return;
      if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
      else if (e.key === " " && e.target === reel) { e.preventDefault(); playing ? stop() : play(); }
    });
    const stage = reel.querySelector(".reel-stage");
    stage.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { hold = true; freeze(); } });
    stage.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && hold) { hold = false; if (playing) run(); } });
    // sur téléphone : toucher la moitié gauche ou droite de la scène change de scène
    stage.addEventListener("click", (e) => {
      if (matchMedia("(hover: hover)").matches || e.target.closest("a,button")) return;
      const r = stage.getBoundingClientRect();
      go(e.clientX - r.left < r.width / 3 ? -1 : 1);
    });

    reel._play = () => { if (!playing && !bi[k].classList.contains("end")) play(); };
    reel._pause = () => { if (playing) stop(); };
    show(0);
    setBtn();
  });

  // Lecture automatique de l'histoire visible, pause des autres
  if ("IntersectionObserver" in window && !reduce) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        const r = en.target;
        if (en.intersectionRatio >= 0.6 && !r.dataset.touched) r._play();
        else if (en.intersectionRatio < 0.25) r._pause();
      });
    }, { threshold: [0, 0.25, 0.6] });
    reels.forEach((r) => {
      io.observe(r);
      // dès que le visiteur met en pause lui-même, on ne relance plus automatiquement cette histoire
      r.querySelector('[data-r="play"]').addEventListener("click", () => { r.dataset.touched = "1"; });
    });
  }
})();

/* Thèmes, navigation active et apparition douce des sections */
(function () {
  const root = document.documentElement;
  document.querySelectorAll("[data-set-theme]").forEach((b) => {
    const sync = () => b.setAttribute("aria-pressed", String(root.dataset.theme === b.dataset.setTheme));
    sync();
    b.addEventListener("click", () => {
      root.dataset.theme = b.dataset.setTheme;
      try { localStorage.setItem("mp-theme", b.dataset.setTheme); } catch (e) {}
      document.querySelectorAll("[data-set-theme]").forEach((x) => x.setAttribute("aria-pressed", String(root.dataset.theme === x.dataset.setTheme)));
    });
  });

  const links = [...document.querySelectorAll(".nav a[href^='#']")];
  const secs = links.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => {
        if (!e.isIntersecting) return;
        links.forEach((a) => a.toggleAttribute("aria-current", a.getAttribute("href") === "#" + e.target.id));
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    secs.forEach((s) => io.observe(s));

    const rv = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); rv.unobserve(e.target); } });
    }, { threshold: 0.08 });
    document.querySelectorAll(".rv").forEach((el) => rv.observe(el));
  } else {
    document.querySelectorAll(".rv").forEach((el) => el.classList.add("in"));
  }
  document.documentElement.classList.add("js");
})();

/* Menu des thèmes : se ferme au clic à l'extérieur ou avec Échap. */
(function () {
  const menu = document.querySelector("details.themes");
  if (!menu) return;
  document.addEventListener("click", (e) => { if (!menu.contains(e.target)) menu.open = false; });
  menu.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { menu.open = false; menu.querySelector("summary").focus(); }
  });
})();
