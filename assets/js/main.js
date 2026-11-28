(function () {
  const PHRASE = "My Portfolio";
  const root = document.documentElement;
  const brand = document.getElementById("brand");
  const typed = document.getElementById("typed");
  const caret = document.getElementById("caret");
  const anchor = document.getElementById("brandAnchor");
  const header = document.getElementById("header");
  const runway = document.getElementById("intro");
  const veil = document.getElementById("introVeil");
  const menu = document.getElementById("menu");
  const nav = document.getElementById("nav");
  const footerYear = document.getElementById("footerYear");
  const navLinks = Array.from(nav.querySelectorAll("a"));
  const sections = Array.from(document.querySelectorAll("[data-section]"));
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  footerYear.textContent = String(new Date().getFullYear());

  const skipIntro = reduce;
  let mode = skipIntro ? "docked" : "intro";
  let introSize = 64;
  let endSize = 18;
  let startCenter = { x: 0, y: 0 };
  let endCenter = { x: 0, y: 0 };
  let anchorPos = { x: 0, y: 0 };
  let shown = skipIntro ? 1 : 0;
  let typedCount = reduce || skipIntro ? PHRASE.length : 0;
  let typing = false;

  if (mode === "intro") root.classList.add("is-intro");

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function lerp(from, to, amount) {
    return from + (to - from) * amount;
  }

  function renderTyped() {
    typed.textContent = PHRASE.slice(0, typedCount);
    caret.classList.toggle("is-done", typedCount >= PHRASE.length);
  }

  function measure() {
    const saved = typedCount;
    typedCount = PHRASE.length;
    renderTyped();

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    endSize = parseFloat(getComputedStyle(anchor).fontSize);
    const anchorRect = anchor.getBoundingClientRect();
    anchorPos = { x: anchorRect.left, y: anchorRect.top };
    endCenter = {
      x: anchorRect.left + anchorRect.width / 2,
      y: anchorRect.top + anchorRect.height / 2,
    };

    introSize = Math.min(vw * 0.12, vh * 0.16, 104);
    brand.style.fontSize = introSize + "px";
    let width = brand.offsetWidth;
    const maxW = vw - 48;
    if (width > maxW && width > 0) {
      introSize *= maxW / width;
      brand.style.fontSize = introSize + "px";
    }

    startCenter = { x: vw / 2, y: vh * 0.46 };
    runway.style.height = "0px";

    typedCount = saved;
    renderTyped();
  }

  function easeInOut(amount) {
    const t = clamp(amount, 0, 1);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function pose(progress) {
    const visual = clamp(progress, 0, 1);
    const chrome = clamp((visual - 0.55) / 0.45, 0, 1);
    const cover = clamp((0.84 - visual) / 0.5, 0, 1);

    brand.style.fontSize = lerp(introSize, endSize, visual) + "px";
    const width = brand.offsetWidth;
    const height = brand.offsetHeight;
    const cx = lerp(startCenter.x, endCenter.x, visual);
    const cy = lerp(startCenter.y, endCenter.y, visual);

    if (visual > 0.995) {
      brand.style.fontSize = endSize + "px";
      brand.style.left = anchorPos.x + "px";
      brand.style.top = anchorPos.y + "px";
    } else {
      brand.style.left = cx - width / 2 + "px";
      brand.style.top = cy - height / 2 + "px";
    }

    root.style.setProperty("--p", visual.toFixed(4));
    root.style.setProperty("--chrome", chrome.toFixed(4));
    root.style.setProperty("--veil", cover.toFixed(4));
    header.classList.toggle("is-live", chrome > 0.9);
    veil.classList.toggle("is-gone", cover < 0.02);
    navLinks.forEach((link) => {
      if (chrome > 0.9) link.removeAttribute("tabindex");
      else link.setAttribute("tabindex", "-1");
    });

    if (visual > 0.01) caret.classList.add("is-done");
  }

  function updateNav() {
    if (mode !== "docked") return;
    let current = "home";
    const marker = Math.max(140, window.innerHeight * 0.35);
    sections.forEach((section) => {
      if (section.getBoundingClientRect().top <= marker) current = section.id;
    });
    navLinks.forEach((link) => {
      link.classList.toggle("is-active", link.getAttribute("href") === "#" + current);
    });
  }

  function finishFlight() {
    mode = "docked";
    shown = 1;
    pose(1);
    updateNav();
    root.classList.remove("is-intro");
    revealInView();
  }

  function beginFlight() {
    if (mode !== "intro") return;
    mode = "flight";
    typedCount = PHRASE.length;
    renderTyped();
    typing = false;
    if (reduce) {
      finishFlight();
      return;
    }
    const started = performance.now();
    const duration = 1100;
    function tick(now) {
      const linear = Math.min(1, (now - started) / duration);
      shown = easeInOut(linear);
      pose(shown);
      if (linear < 1) {
        requestAnimationFrame(tick);
        return;
      }
      finishFlight();
    }
    requestAnimationFrame(tick);
  }

  function onWheel(event) {
    if (mode === "docked") return;
    event.preventDefault();
    if (mode === "intro") beginFlight();
  }

  let touchStart = null;
  function onTouchStart(event) {
    if (mode !== "intro") return;
    touchStart = event.touches[0].clientY;
  }

  function onTouchMove(event) {
    if (mode === "docked") return;
    if (mode === "flight") {
      event.preventDefault();
      return;
    }
    if (touchStart == null) return;
    if (touchStart - event.touches[0].clientY > 8) {
      event.preventDefault();
      beginFlight();
    }
  }

  function onKey(event) {
    if (mode !== "intro") return;
    if (event.key === "ArrowDown" || event.key === "PageDown" || event.key === " " || event.key === "Spacebar") {
      event.preventDefault();
      beginFlight();
    }
  }

  function typeNext() {
    if (!typing) return;
    if (mode !== "intro") {
      typedCount = PHRASE.length;
      renderTyped();
      typing = false;
      return;
    }
    typedCount += 1;
    renderTyped();
    pose(shown);
    if (typedCount < PHRASE.length) {
      window.setTimeout(typeNext, 95);
    } else {
      typing = false;
    }
  }

  function closeMenu() {
    header.classList.remove("is-open");
    menu.setAttribute("aria-expanded", "false");
    menu.setAttribute("aria-label", "Open menu");
  }

  async function init() {
    if (document.fonts && document.fonts.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => window.setTimeout(resolve, 1800)),
      ]);
    }

    measure();
    if (mode === "docked") finishFlight();
    else pose(0);
    root.classList.add("is-booted");
    brand.classList.add("is-ready");
    renderTyped();

    if (mode === "intro" && typedCount < PHRASE.length) {
      typing = true;
      window.setTimeout(typeNext, 360);
    }

    menu.addEventListener("click", () => {
      const open = header.classList.toggle("is-open");
      menu.setAttribute("aria-expanded", open ? "true" : "false");
      menu.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
    navLinks.forEach((link) => link.addEventListener("click", closeMenu));
    document.addEventListener("click", (event) => {
      const link = event.target.closest("a[href^='#']");
      if (!link) return;
      const id = link.getAttribute("href");
      if (!id || id.length < 2) return;
      const target = document.querySelector(id);
      if (!target) return;
      event.preventDefault();
      closeMenu();
      const top = Math.floor(target.getBoundingClientRect().top + window.scrollY);
      window.scrollTo({ top: Math.max(0, top), behavior: reduce ? "auto" : "smooth" });
      history.pushState(null, "", id);
    });

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", updateNav, { passive: true });
    window.addEventListener("resize", () => {
      measure();
      pose(shown);
    });

    setupGoals();
    setupSocials();
    setupSchoolLine();
    setupProjects();
    setupContact();
    setupReveal();
  }

  let revealInView = function () {};

  function setupReveal() {
    const nodes = Array.from(document.querySelectorAll(".reveal"));
    nodes.forEach((node) => {
      const siblings = Array.from(node.parentElement.children).filter((child) => child.classList.contains("reveal"));
      const index = siblings.indexOf(node);
      if (index > 0) node.style.setProperty("--reveal", index * 120 + "ms");
    });

    if (reduce) {
      nodes.forEach((node) => node.classList.add("is-in"));
      return;
    }

    revealInView = function () {
      if (mode !== "docked") return;
      nodes.forEach((node) => {
        if (node.classList.contains("is-in")) return;
        const rect = node.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.86 && rect.bottom > 40) node.classList.add("is-in");
      });
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) revealInView();
      });
    }, { threshold: 0.18, rootMargin: "0px 0px -8% 0px" });

    nodes.forEach((node) => observer.observe(node));
    window.addEventListener("scroll", revealInView, { passive: true });
    revealInView();
  }

  const GOALS = "My goal is to continuously improve my knowledge and skills, especially in the field of technology and web development. I want to become a successful IT professional who can create useful, innovative, and meaningful projects that can help other people. I will work hard, stay focused on my dreams, learn from my mistakes, and never give up despite the challenges I may face. My ultimate goal is to build a successful career, support my family, and become someone I can be proud of.";

  function setupGoals() {
    const text = document.getElementById("goalsText");
    const mark = document.getElementById("goalsCaret");
    const section = document.getElementById("goals");
    if (!text || !section) return;

    if (reduce) {
      text.textContent = GOALS;
      mark.classList.add("is-done");
      return;
    }

    mark.classList.add("is-done");
    text.textContent = GOALS;
    const line = text.parentElement;
    line.style.minHeight = line.offsetHeight + "px";
    text.textContent = "";
    mark.classList.remove("is-done");

    let count = 0;
    function step() {
      count += 1;
      text.textContent = GOALS.slice(0, count);
      if (count < GOALS.length) {
        window.setTimeout(step, 12);
      } else {
        mark.classList.add("is-done");
      }
    }

    const watch = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      watch.disconnect();
      window.setTimeout(step, 180);
    }, { threshold: 0.35 });
    watch.observe(section);
  }

  function setupSocials() {
    document.querySelectorAll(".social").forEach((link) => {
      let timer = 0;
      const reveal = () => link.classList.add("is-named");
      link.addEventListener("mouseenter", () => {
        reveal();
        if (reduce) return;
        window.clearTimeout(timer);
        link.classList.remove("is-lit");
        void link.offsetWidth;
        link.classList.add("is-lit");
        timer = window.setTimeout(() => {
          link.classList.remove("is-lit");
        }, 900 + 1500);
      });
      link.addEventListener("focus", reveal);
    });
  }

  function setupSchoolLine() {
    const list = document.querySelector(".school-list");
    const rail = document.querySelector(".school-rail");
    const light = document.querySelector(".school-rail-light");
    const dots = Array.from(document.querySelectorAll(".school-dot"));
    if (!list || !rail || !light || dots.length < 2) return;

    function place() {
      const listTop = list.getBoundingClientRect().top + window.scrollY;
      const centers = dots.map((dot) => {
        const box = dot.getBoundingClientRect();
        return box.top + window.scrollY + box.height / 2;
      });
      const span = Math.max(centers[centers.length - 1] - centers[0], 1);
      rail.style.top = (centers[0] - listTop) + "px";
      rail.style.height = span + "px";

      const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 0);
      const start = centers[0] - window.innerHeight * 0.72;
      const end = Math.min(centers[centers.length - 1] - window.innerHeight * 0.4, maxScroll);
      let progress = (window.scrollY - start) / Math.max(end - start, 1);
      progress = Math.min(1, Math.max(0, progress));
      if (reduce) progress = 1;

      light.style.height = progress * span + "px";
      dots.forEach((dot, index) => {
        const lit = progress + 0.03 >= index / (dots.length - 1);
        dot.classList.toggle("is-lit", lit);
        const school = dot.closest(".school");
        if (school) school.classList.toggle("is-lit", lit);
      });
    }

    window.addEventListener("scroll", place, { passive: true });
    window.addEventListener("resize", place);
    place();
  }

  function setupProjects() {
    const imageReel = document.getElementById("projectReel");
    const copyReel = document.getElementById("projectCopy");
    const button = document.getElementById("projectNext");
    if (!imageReel || !copyReel || !button) return;

    const articles = Array.from(copyReel.querySelectorAll(".project"));
    const count = articles.length - 1;
    let index = 0;
    let busy = false;

    function shift(animate) {
      const move = "translate3d(" + (-index * 100) + "%, 0, 0)";
      const timing = animate && !reduce ? "" : "none";
      imageReel.style.transition = timing;
      copyReel.style.transition = timing;
      imageReel.style.transform = move;
      copyReel.style.transform = move;
      const showing = index % count;
      articles.forEach((article, item) => {
        article.setAttribute("aria-hidden", item === count || item !== showing ? "true" : "false");
      });
    }

    function snapToStart() {
      index = 0;
      imageReel.style.transition = "none";
      copyReel.style.transition = "none";
      imageReel.style.transform = "translate3d(0, 0, 0)";
      copyReel.style.transform = "translate3d(0, 0, 0)";
      articles.forEach((article, item) => {
        article.setAttribute("aria-hidden", item === 0 ? "false" : "true");
      });
      imageReel.getBoundingClientRect();
      imageReel.style.transition = "";
      copyReel.style.transition = "";
    }

    button.addEventListener("click", () => {
      if (busy || count < 1) return;
      index += 1;
      if (reduce) {
        if (index >= count) index = 0;
        shift(false);
        return;
      }
      busy = true;
      shift(true);
    });

    imageReel.addEventListener("transitionend", (event) => {
      if (event.target !== imageReel || event.propertyName !== "transform") return;
      if (index >= count) snapToStart();
      busy = false;
    });

    shift(false);
  }

  function setupContact() {
    const form = document.getElementById("contactForm");
    if (!form) return;
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const name = String(data.get("name") || "").trim();
      const email = String(data.get("email") || "").trim();
      const message = String(data.get("message") || "").trim();
      const subject = "Message from " + name;
      const body = "Name: " + name + "\nEmail: " + email + "\n\n" + message;
      window.location.href = "mailto:hello@example.com?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
    });
  }

  init();
})();
