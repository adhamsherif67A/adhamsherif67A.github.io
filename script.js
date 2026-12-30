const { gsap, ScrollTrigger, Lenis } = VENDOR;
gsap.registerPlugin(ScrollTrigger);
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = matchMedia('(max-width: 899px)');
if (!calm) root.classList.add('motion');
if (matchMedia('(hover: hover) and (pointer: fine)').matches) root.classList.add('fine');

/* ---------- Smooth scrolling ---------- */
if (!calm) {
  const lenis = new Lenis({ anchors: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

/* ---------- Hero lens: shows Adham in an engineering hard hat ---------- */
async function heroLens() {
  const hero = $('.hero'), img = $('.portrait'), canvas = $('.lens'), ctx = canvas.getContext('2d');
  const alt = new Image(); alt.src = 'assets/portrait-alt.webp';
  const hat = new Image(); hat.src = 'assets/hat.webp';
  await Promise.all([img.decode(), alt.decode(), hat.decode()]);

  // where the hat sits, in pixels of the 600px-wide portrait
  const FACE = [335, 146], HAT = { x: 240.6, y: -11, w: 184.9 };
  const cap = document.createElement('canvas'), cc = cap.getContext('2d');
  let W, H, P, k, face, R, visible = true, target = null;
  const pos = { x: 0, y: 0, vx: 0, vy: 0 };
  function size() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = hero.clientWidth; H = hero.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    P = { x: img.offsetLeft - img.offsetWidth / 2, y: img.offsetTop, w: img.offsetWidth, h: img.offsetHeight };
    k = P.w / 600; face = { x: P.x + FACE[0] * k, y: P.y + FACE[1] * k };
    R = Math.max(105, 192 * k);
    cap.width = HAT.w * k * dpr; cap.height = cap.width * hat.naturalHeight / hat.naturalWidth;
    pos.x = face.x; pos.y = face.y;
  }

  function draw(t) {
    const goal = target || { x: face.x + Math.sin(t * .6) * 70 * k, y: face.y + 10 * k + Math.sin(t * .9) * 45 * k };
    const ease = calm ? 1 : .12;
    pos.vx = (goal.x - pos.x) * ease; pos.vy = (goal.y - pos.y) * ease; pos.x += pos.vx; pos.y += pos.vy;
    const v = Math.hypot(pos.vx, pos.vy), stretch = calm ? 0 : Math.min(v / 60, .4), dir = Math.atan2(pos.vy, pos.vx);
    const blob = new Path2D();
    for (let i = 0; i < 90; i++) {
      const a = i / 90 * Math.PI * 2, r = R * (1 + .014 * Math.sin(a * 3 + t * 1.6) + .01 * Math.sin(a * 5 - t * 2.1));
      const u = Math.cos(a - dir) * r * (1 + stretch), w = Math.sin(a - dir) * r * (1 - stretch * .4);
      blob.lineTo(pos.x + u * Math.cos(dir) - w * Math.sin(dir), pos.y + u * Math.sin(dir) + w * Math.cos(dir));
    }
    blob.closePath();

    ctx.clearRect(0, 0, W, H);
    ctx.save(); ctx.clip(blob);
    const bg = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, R * 1.4);
    bg.addColorStop(0, '#d3d3d0'); bg.addColorStop(1, '#f6f5f2');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(alt, P.x, P.y, P.w, P.h);
    // the lens carries a soft light, so the shine on the hat follows it
    const hx = P.x + HAT.x * k, hy = P.y + HAT.y * k, hw = HAT.w * k, hh = hw * cap.height / cap.width, u = cap.width / hw;
    const lx = (pos.x - hx) * u, ly = (pos.y - R * .55 - hy) * u;
    const shine = cc.createRadialGradient(lx, ly, 0, lx, ly, cap.width * .5);
    shine.addColorStop(0, 'rgba(255,250,225,.42)'); shine.addColorStop(1, 'rgba(255,250,225,0)');
    cc.globalCompositeOperation = 'copy'; cc.drawImage(hat, 0, 0, cap.width, cap.height);
    cc.globalCompositeOperation = 'soft-light'; cc.fillStyle = shine; cc.fillRect(0, 0, cap.width, cap.height);
    cc.globalCompositeOperation = 'destination-in'; cc.drawImage(hat, 0, 0, cap.width, cap.height);
    ctx.drawImage(cap, hx, hy, hw, hh);
    // glowing rim, brighter on the side it is leaving
    ctx.strokeStyle = '#fff'; ctx.shadowColor = '#fff';
    ctx.globalAlpha = .55; ctx.lineWidth = 26; ctx.shadowBlur = 34; ctx.stroke(blob);
    ctx.globalAlpha = .95; ctx.lineWidth = 7; ctx.shadowBlur = 14; ctx.stroke(blob);
    ctx.restore();
    ctx.strokeStyle = 'rgba(0,0,0,.16)'; ctx.lineWidth = 1; ctx.stroke(blob);
    if (target && root.classList.contains('fine')) { ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.beginPath(); ctx.arc(target.x, target.y, 4, 0, 7); ctx.fill(); ctx.stroke(); }
  }

  size(); draw(0);
  new ResizeObserver(() => { size(); draw(0); }).observe(hero);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hero);
  const follow = e => { const b = hero.getBoundingClientRect(); target = { x: e.clientX - b.left, y: e.clientY - b.top }; if (calm) draw(0); };
  hero.addEventListener('pointermove', follow); hero.addEventListener('pointerdown', follow);
  hero.addEventListener('pointerleave', () => { target = null; if (calm) draw(0); });
  if (!calm) gsap.ticker.add(t => { if (visible) draw(t); });
}
heroLens().catch(e => console.warn('Lens unavailable:', e));

/* ---------- Journey: the line is the ROV's tether ---------- */
const track = $('.track'), line = $('.tether .line'), tip = $('.tether .tip'), stops = $$('li', track);
let len = 0;
function buildTether() {
  const mid = track.clientWidth / 2;
  const pts = stops.map((li, i) => [small.matches ? 20 : mid + (i % 2 ? 34 : -34), li.offsetTop + 15]);
  pts.unshift([small.matches ? 20 : mid, -70]); pts.push([small.matches ? 20 : mid, track.clientHeight - 60]);
  const d = pts.map(([x, y], i) => { if (!i) return `M${x} ${y}`; const [px, py] = pts[i - 1], m = (y - py) / 2; return `C${px} ${py + m} ${x} ${y - m} ${x} ${y}`; }).join('');
  line.setAttribute('d', d); $('.tether .ghost').setAttribute('d', d);
  len = line.getTotalLength(); drawTether();
}
function drawTether() {
  const y = calm ? Infinity : innerHeight * .62 - track.getBoundingClientRect().top;
  let lo = 0, hi = len; // y only grows along the line, so binary search works
  for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; line.getPointAtLength(m).y < y ? lo = m : hi = m; }
  line.style.strokeDasharray = `${lo} ${len + 1}`;
  const p = line.getPointAtLength(lo);
  tip.setAttribute('transform', `translate(${p.x} ${p.y})`);
  stops.forEach(li => li.classList.toggle('on', li.offsetTop + 10 < y));
}
new ResizeObserver(buildTether).observe(track);

/* ---------- Everything below needs motion; without it the page is a plain document ---------- */
if (!calm) {
  addEventListener('scroll', drawTether, { passive: true });

  // the hero sinks back and softens as the page moves on
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: .5 } })
    .to('.stage', { yPercent: 16, scale: .93, opacity: 0, filter: 'blur(10px)', ease: 'power1.in' }, 0)
    .to('.title', { yPercent: -45, opacity: 0 }, 0).to('.hero nav, .social, .where', { opacity: 0, duration: .25 }, 0);

  // each section heading drifts a little slower than the page
  $$('.journey > h2, .tools > h2, .work > h2').forEach(el => gsap.fromTo(el, { y: 60 }, { y: -40, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'top top', scrub: .5 } }));

  // statement fills in word by word
  const fill = $('.fill');
  fill.innerHTML = fill.textContent.split(' ').map(w => `<span>${w}</span>`).join(' ');
  gsap.fromTo(fill.children, { opacity: .13 }, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: fill, start: 'top 78%', end: 'bottom 48%', scrub: true } });
}

/* ---------- Sections ---------- */
if (!calm) {
  // logos arrive one after another
  gsap.from('.logos li', { opacity: 0, y: 30, filter: 'blur(10px)', stagger: .08, duration: .7, scrollTrigger: { trigger: '.logos', start: 'top 82%' } });

  // words travel sideways while the page is held, and a dark lens glides across them
  const words = $$('.strip p'), glass = $('.glass'), eye = { x: -30, r: 24 };
  const look = () => { glass.style.clipPath = `circle(${eye.r}vmax at ${eye.x}% 50%)`; };
  look();
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.strip', start: 'top top', end: () => '+=' + (words[0].offsetWidth - innerWidth) * .8, pin: true, scrub: .6, invalidateOnRefresh: true } })
    .to(words, { x: () => innerWidth - words[0].offsetWidth, duration: 1 }, 0)
    .to(eye, { x: 130, duration: 1, ease: 'sine.inOut', onUpdate: look }, 0);

  // project text swaps with the image in view; a project can have several images
  const jobs = $$('article'), texts = $$('.text'), dots = $$('.count i'), figures = $$('article figure');
  $('.list').style.setProperty('--rows', figures.length + 1);
  const show = i => { texts.forEach((el, j) => el.classList.toggle('on', i === j)); dots.forEach((el, j) => el.classList.toggle('on', i === j)); $('.count b').textContent = `0${i + 1}`; };
  show(0);
  figures.forEach(f => {
    const i = jobs.indexOf(f.closest('article')), box = f.firstElementChild;
    ScrollTrigger.create({ trigger: f, start: 'top 55%', end: 'bottom 55%', onToggle: s => s.isActive && show(i) });
    // the frame opens as it arrives, while the picture inside settles more slowly
    gsap.timeline({ scrollTrigger: { trigger: box, start: 'top 98%', end: 'top 30%', scrub: .5 } })
      .fromTo(box, { clipPath: 'inset(16% 12% 16% 12% round 40px)', opacity: .2 }, { clipPath: 'inset(0% 0% 0% 0% round 14px)', opacity: 1, ease: 'power2.out' }, 0)
      .fromTo(box.firstElementChild, { scale: 1.28 }, { scale: 1.08, ease: 'power1.out' }, 0);
    gsap.fromTo(box.firstElementChild, { yPercent: -3.5 }, { yPercent: 3.5, ease: 'none', scrollTrigger: { trigger: box, start: 'top bottom', end: 'bottom top', scrub: .5 } });
  });

  $$('.rv:not(h2), .record h2, .contact h2, .journey li > :not(i)').forEach(el => gsap.from(el, { opacity: 0, y: 26, filter: 'blur(12px)', duration: .85, ease: 'power2.out', clearProps: 'filter,transform', scrollTrigger: { trigger: el, start: 'top 84%' } }));

  document.fonts.ready.then(() => ScrollTrigger.refresh());
}
