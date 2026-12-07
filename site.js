// Shared by every page: Language menu (English / Arabic), nav state, scroll reveal, counters.
// On the home page also the Ettenda map and the Advanced package's animation.
(function(){
  const root = document.documentElement;
  const AR = window.AR || {};
  const EN = {};
  const nodes = document.querySelectorAll("[data-i18n]");
  nodes.forEach(el => { const k = el.dataset.i18n; if (!(k in EN)) EN[k] = el.innerHTML; });
  const imgs = document.querySelectorAll("img[data-src-ar]");
  imgs.forEach(i => { i.dataset.srcEn = i.getAttribute("src"); });
  const links = document.querySelectorAll("a[data-href-ar]");
  links.forEach(a => { a.dataset.hrefEn = a.getAttribute("href"); });
  // page titles: from <html data-title-en / data-title-ar>, else the home page's
  const TITLES = {en: root.dataset.titleEn || "Blase Does It | Rental systems developer", ar: root.dataset.titleAr || "Blase Does It | مطوّر أنظمة تأجير"};

  // ---------- language ----------
  const btn = document.getElementById("langBtn");
  const list = document.getElementById("langList");
  const items = [...list.querySelectorAll("[data-lang]")];

  function setLang(l, save){
    const ar = l === "ar";
    const d = ar ? AR : EN;
    root.lang = l;
    root.dir = ar ? "rtl" : "ltr";
    nodes.forEach(el => { const v = d[el.dataset.i18n]; if (v != null) el.innerHTML = v; });
    imgs.forEach(i => { i.src = ar ? i.dataset.srcAr : i.dataset.srcEn; });
    links.forEach(a => { a.href = ar ? a.dataset.hrefAr : a.dataset.hrefEn; });
    items.forEach(b => b.setAttribute("aria-checked", String(b.dataset.lang === l)));
    document.title = TITLES[l];
    if (save) { try { localStorage.setItem("lang", l); } catch (e) {} }
    requestAnimationFrame(drawMap);
  }

  function openMenu(open){
    list.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
    if (open) (items.find(b => b.getAttribute("aria-checked") === "true") || items[0]).focus();
  }
  btn.addEventListener("click", e => { e.stopPropagation(); openMenu(list.hidden); });
  list.addEventListener("click", e => {
    const b = e.target.closest("[data-lang]");
    if (!b) return;
    setLang(b.dataset.lang, true);
    openMenu(false);
    btn.focus();
  });
  list.addEventListener("keydown", e => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const i = items.indexOf(document.activeElement);
    items[(i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length].focus();
  });
  document.addEventListener("click", e => { if (!list.hidden && !e.target.closest(".langmenu")) openMenu(false); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !list.hidden) { openMenu(false); btn.focus(); } });

  // ---------- nav gets solid after scrolling ----------
  const dock = document.querySelector(".dock");
  const onScroll = () => dock.classList.toggle("scrolled", window.scrollY > 30);
  window.addEventListener("scroll", onScroll, {passive: true});
  onScroll();

  // ---------- wires: curved lines with a dot running along each ----------
  // Used by the small Ettenda map (top to bottom) and the Advanced package's
  // animation (side to side, every part wired to the server).
  const NS = "http://www.w3.org/2000/svg";
  let wireNo = 0;
  function wire(svg, from, to, dur, delay){
    const id = "w" + (wireNo++);
    const path = document.createElementNS(NS, "path");
    path.id = id;
    const dot = document.createElementNS(NS, "circle");
    dot.setAttribute("r", "2.6");
    dot.setAttribute("class", "pulse");
    const move = document.createElementNS(NS, "animateMotion");
    move.setAttribute("dur", dur + "s");
    move.setAttribute("begin", delay.toFixed(2) + "s");
    move.setAttribute("repeatCount", "indefinite");
    const mp = document.createElementNS(NS, "mpath");
    mp.setAttribute("href", "#" + id);
    move.appendChild(mp);
    dot.appendChild(move);
    svg.appendChild(path);
    svg.appendChild(dot);
    return {from, to, path};
  }
  function layout(box, svg, list, sideways){
    const r = box.getBoundingClientRect();
    if (!r.width) return;
    svg.setAttribute("viewBox", `0 0 ${r.width} ${r.height}`);
    const f = v => v.toFixed(1);
    list.forEach(({from, to, path}) => {
      const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
      let d;
      if (sideways) {
        const ltr = a.left + a.width / 2 < b.left + b.width / 2;
        const x0 = (ltr ? a.right : a.left) - r.left, y0 = a.top + a.height / 2 - r.top;
        const x1 = (ltr ? b.left : b.right) - r.left, y1 = b.top + b.height / 2 - r.top, mx = (x0 + x1) / 2;
        d = `M${f(x0)} ${f(y0)} C${f(mx)} ${f(y0)} ${f(mx)} ${f(y1)} ${f(x1)} ${f(y1)}`;
      } else {
        const x0 = a.left + a.width / 2 - r.left, y0 = a.bottom - r.top;
        const x1 = b.left + b.width / 2 - r.left, y1 = b.top - r.top, my = (y0 + y1) / 2;
        d = `M${f(x0)} ${f(y0)} C${f(x0)} ${f(my)} ${f(x1)} ${f(my)} ${f(x1)} ${f(y1)}`;
      }
      path.setAttribute("d", d);
      path.style.setProperty("--len", path.getTotalLength().toFixed(1));
    });
  }

  // small Ettenda map: each node to every id in its data-to
  const map = document.getElementById("map");
  const mapSvg = map && map.querySelector(".map-lines");
  const mapWires = [];
  if (map) map.querySelectorAll("[data-to]").forEach(from => {
    from.dataset.to.split(/\s+/).forEach(id => {
      const to = document.getElementById(id);
      if (to) mapWires.push(wire(mapSvg, from, to, 2, mapWires.length * 0.35));
    });
  });
  mapWires.forEach((w, i) => { w.path.style.transitionDelay = (i * 0.1).toFixed(2) + "s"; });

  // Advanced package: parts on the left report in, parts on the right come out
  const sys = document.querySelector(".pk-anim.sys");
  const sysSvg = sys && sys.querySelector(".sys-lines");
  const server = sys && sys.querySelector(".server");
  const sysWires = sys ? [...sys.querySelectorAll("[data-wire]")].map((n, i) =>
    n.dataset.wire === "in" ? wire(sysSvg, n, server, 1.6, i * 0.4) : wire(sysSvg, server, n, 1.6, i * 0.4)) : [];

  function drawMap(){
    if (map) layout(map, mapSvg, mapWires, false);
    if (sys) layout(sys, sysSvg, sysWires, true);
  }
  window.addEventListener("resize", drawMap);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawMap);

  // ---------- reveal on scroll, staggered inside grids ----------
  document.querySelectorAll(".hero2 .wrap, .pgrid, .why3, .tms, .pkgrid, .ett-grid, .fin-grid, .contact-grid, .side-grid").forEach(p => {
    [...p.children].filter(c => c.classList.contains("rv")).forEach((c, i) => c.style.setProperty("--d", (i * 110) + "ms"));
  });
  document.querySelectorAll(".cmp-t tbody tr").forEach((tr, i) => tr.style.setProperty("--r", i));
  function countUp(el){
    const to = +el.dataset.to, pre = el.dataset.pre || "", t0 = performance.now(), dur = 1200;
    const step = t => {
      const p = Math.min(1, (t - t0) / dur);
      el.textContent = pre + Math.round(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    el.textContent = pre + "0";
    requestAnimationFrame(step);
  }
  const show = el => { el.classList.add("in"); if (el.classList.contains("count")) countUp(el); };
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const watched = document.querySelectorAll(".rv, .map, .count");
  if (!("IntersectionObserver" in window) || reduce) {
    watched.forEach(el => el.classList.add("in"));
  } else {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { show(e.target); io.unobserve(e.target); }
    }), {threshold: .15, rootMargin: "0px 0px -6% 0px"});
    watched.forEach(el => io.observe(el));
  }

  // ---------- start language: ?lang= (also from /ar and /en, and kept for the next pages),
  // then the last choice, then the browser's language ----------
  let start = "en", fromLink = false;
  try {
    const q = new URLSearchParams(location.search).get("lang");
    fromLink = q === "ar" || q === "en";
    start = (fromLink && q) || localStorage.getItem("lang") || ((navigator.language || "").startsWith("ar") ? "ar" : "en");
  } catch (e) {}
  setLang(start === "ar" ? "ar" : "en", fromLink);
})();
