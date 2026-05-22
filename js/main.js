/* =====================================================
   Tamar & Nuts — Interactions
   - Custom cursor
   - Loader
   - Sticky nav
   - Parallax
   - Reveal on scroll (IntersectionObserver)
   - Horizontal scroll progress + wheel-to-horizontal
   - Cinema video play
   - WhatsApp links + dynamic year
   ===================================================== */

/* ===== CONFIG ===== */
const WHATSAPP_NUMBER = "966581607508"; // ← غيّر الرقم هنا (بدون + أو 00)
const WHATSAPP_MESSAGE = "السلام عليكم، أحب أطلب من تمر محشي";

/* ===== Helpers ===== */
const $  = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const lerp = (a, b, n) => (1 - n) * a + n * b;

/* ===== Loader ===== */
window.addEventListener("load", () => {
  const loader = $("#loader");
  setTimeout(() => loader.classList.add("is-done"), 700);
  setTimeout(() => loader.remove(), 1800);
});

/* ===== Year ===== */
$("#year").textContent = new Date().getFullYear();

/* ===== WhatsApp links ===== */
(function setupWA(){
  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`;
  ["#waBtn", "#waFootBtn", "#waFloat"].forEach(sel => {
    const el = $(sel);
    if (el) el.href = url;
  });
})();

/* ===== Custom Cursor ===== */
(function cursor(){
  const c  = $("#cursor");
  const d  = $("#cursorDot");
  if (!c || !d) return;
  if (window.matchMedia("(max-width: 900px)").matches) {
    c.style.display = "none"; d.style.display = "none";
    return;
  }
  let mx = 0, my = 0, cx = 0, cy = 0;
  window.addEventListener("mousemove", e => {
    mx = e.clientX; my = e.clientY;
    d.style.transform = `translate(${mx}px, ${my}px) translate(-50%,-50%)`;
  });
  function loop(){
    cx = lerp(cx, mx, .18);
    cy = lerp(cy, my, .18);
    c.style.transform = `translate(${cx}px, ${cy}px) translate(-50%,-50%)`;
    requestAnimationFrame(loop);
  }
  loop();

  // hover variants
  document.addEventListener("mouseover", e => {
    const t = e.target.closest("[data-cursor]");
    c.classList.remove("is-link","is-cta","is-product","is-play");
    if (!t) return;
    const v = t.dataset.cursor;
    if (v) c.classList.add(`is-${v}`);
  });
})();

/* ===== Sticky Nav ===== */
(function nav(){
  const n = $("#nav");
  const onScroll = () => n.classList.toggle("is-scrolled", window.scrollY > 40);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
})();

/* ===== Reveal on scroll ===== */
(function reveal(){
  const els = $$("[data-reveal]");
  if (!("IntersectionObserver" in window)){
    els.forEach(el => el.classList.add("is-in")); return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (en.isIntersecting){
        en.target.classList.add("is-in");
        io.unobserve(en.target);
      }
    });
  }, { threshold: .15, rootMargin: "0px 0px -60px 0px" });
  els.forEach(el => io.observe(el));
})();

/* ===== Parallax ===== */
(function parallax(){
  const items = $$("[data-parallax]");
  if (!items.length) return;
  let ticking = false;
  function update(){
    const vh = window.innerHeight;
    items.forEach(el => {
      const speed = parseFloat(el.dataset.parallax) || 0.1;
      const rect  = el.getBoundingClientRect();
      const center = rect.top + rect.height / 2;
      const delta  = (center - vh / 2) * -speed;
      el.style.transform = `translate3d(0, ${delta.toFixed(2)}px, 0)`;
    });
    ticking = false;
  }
  window.addEventListener("scroll", () => {
    if (!ticking){ requestAnimationFrame(update); ticking = true; }
  }, { passive: true });
  update();
})();

/* ===== Horizontal scroll: progress + drag + arrows + keyboard =====
   (kept for backward compatibility; auto-exits if section is removed) */
(function hscroll(){
  const wrap   = $("#hscroll");
  const track  = $("#hscrollTrack");
  const bar    = $("#hscrollBar");
  const prevBt = $("#hPrev");
  const nextBt = $("#hNext");
  if (!wrap || !track || !bar) return;

  // Progress bar (uses absolute scroll distance so it works in both LTR/RTL engines)
  function progress(){
    const max = track.scrollWidth - track.clientWidth;
    if (max <= 0){ bar.style.width = "100%"; return; }
    const pos = Math.abs(track.scrollLeft);
    const p   = Math.min(1, pos / max);
    bar.style.width = (p * 100) + "%";
  }
  track.addEventListener("scroll", progress, { passive: true });
  window.addEventListener("resize", progress);
  progress();

  // Step distance = one card + gap
  function stepSize(){
    const card = track.querySelector(".product");
    if (!card) return 320;
    const styles = getComputedStyle(track);
    const gap = parseFloat(styles.columnGap || styles.gap || "20") || 20;
    return card.getBoundingClientRect().width + gap;
  }
  // In RTL the visual "next" (towards left side of screen) decreases scrollLeft
  // (negative direction in Chrome/Firefox modern, positive in some others).
  // We detect the direction sign once.
  let rtlSign = -1;
  (function detectRTL(){
    const max = track.scrollWidth - track.clientWidth;
    if (max <= 0) return;
    // If scrollLeft can be positive on initial load → it's "default" RTL (positive),
    // otherwise modern negative RTL.
    rtlSign = (track.scrollLeft > 0) ? 1 : -1;
  })();

  function scrollByStep(dir){
    track.scrollBy({ left: dir * stepSize() * rtlSign, behavior: "smooth" });
  }
  if (prevBt) prevBt.addEventListener("click", () => scrollByStep(-1));
  if (nextBt) nextBt.addEventListener("click", () => scrollByStep(+1));

  // Keyboard arrows when carousel is focused/hovered
  let isHover = false;
  wrap.addEventListener("mouseenter", () => isHover = true);
  wrap.addEventListener("mouseleave", () => isHover = false);
  window.addEventListener("keydown", (e) => {
    if (!isHover) return;
    if (e.key === "ArrowRight") { e.preventDefault(); scrollByStep(-1); }
    if (e.key === "ArrowLeft")  { e.preventDefault(); scrollByStep(+1); }
  });

  // Drag to scroll (mouse + touch via pointer events)
  let isDown = false, startX = 0, startScroll = 0, moved = false;
  track.addEventListener("pointerdown", (e) => {
    // Don't hijack clicks on links/buttons inside the cards
    if (e.target.closest("a, button")) return;
    isDown = true; moved = false;
    startX = e.clientX;
    startScroll = track.scrollLeft;
    track.classList.add("is-dragging");
    track.setPointerCapture(e.pointerId);
  });
  track.addEventListener("pointermove", (e) => {
    if (!isDown) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 4) moved = true;
    track.scrollLeft = startScroll - dx;
  });
  function endDrag(e){
    if (!isDown) return;
    isDown = false;
    track.classList.remove("is-dragging");
    try { track.releasePointerCapture(e.pointerId); } catch(_) {}
  }
  track.addEventListener("pointerup", endDrag);
  track.addEventListener("pointercancel", endDrag);
  track.addEventListener("pointerleave", endDrag);

  // Prevent accidental click after a drag
  track.addEventListener("click", (e) => {
    if (moved){ e.preventDefault(); e.stopPropagation(); moved = false; }
  }, true);
})();

/* ===== Cinema video ===== */
(function cinema(){
  const video   = $("#cinemaVideo");
  const overlay = $("#cinemaOverlay");
  const btn     = $("#cinemaPlay");
  if (!video || !btn) return;

  btn.addEventListener("click", () => {
    video.muted = false;
    const p = video.play();
    if (p && typeof p.then === "function"){
      p.then(() => overlay.classList.add("is-hidden"))
       .catch(() => {
         // Autoplay/permission fallback: keep muted then play
         video.muted = true;
         video.play().then(() => overlay.classList.add("is-hidden")).catch(()=>{});
       });
    }
  });

  // Tap on video to toggle pause/play overlay
  video.addEventListener("click", () => {
    if (video.paused){
      video.play().then(() => overlay.classList.add("is-hidden")).catch(()=>{});
    } else {
      video.pause();
      overlay.classList.remove("is-hidden");
    }
  });
})();

/* ===== Smooth anchor offset for sticky nav ===== */
document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const id = a.getAttribute("href");
  if (id.length < 2) return;
  const target = document.querySelector(id);
  if (!target) return;
  e.preventDefault();
  const top = target.getBoundingClientRect().top + window.scrollY - 70;
  window.scrollTo({ top, behavior: "smooth" });
});
