// Scroll-driven movement. Styles are in style.css. boot.js adds the "motion" class unless the visitor prefers reduced motion.
(() => {
  const root = document.documentElement;
  const $ = (q, el = document) => el.querySelector(q);
  const $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const moving = root.classList.contains('motion');
  const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (lo, hi, n) => { const t = clamp((n - lo) / (hi - lo)); return t * t * (3 - 2 * t); };
  const still = () => root.classList.contains('still');

  // Desserts: the picture and the highlight follow the row you point at, focus or scroll to.
  const sweets = $$('.sweetlist a');
  const windows = $$('.window img');
  const pick = i => [sweets, windows].forEach(list => list.forEach((el, n) => el.classList.toggle('on', n === i)));
  const letters = [...'ಅಆಇಈಉಊಎಏಒಓಕಗಚಜಟಡತದನಪಬಮಯರಲವಶಸಹ'];
  const split = s => window.Intl?.Segmenter ? [...new Intl.Segmenter('kn').segment(s)].map(x => x.segment) : [...s];
  const scramble = (el, to) => {
    clearInterval(el.timer);
    if (!moving || still()) { el.textContent = to; return; }
    const goal = split(to);
    let n = 0;
    el.timer = setInterval(() => {
      n += .5;
      el.textContent = goal.map((ch, i) => i < n || ch === ' ' ? ch : letters[Math.random() * letters.length | 0]).join('');
      if (n >= goal.length) clearInterval(el.timer);
    }, 32);
  };
  sweets.forEach((a, i) => {
    const name = $('[data-kn]', a);
    const english = name.textContent;
    const enter = () => { pick(i); scramble(name, name.dataset.kn); };
    const leave = () => scramble(name, english);
    if (mouse) { a.addEventListener('pointerenter', enter); a.addEventListener('pointerleave', leave); }
    a.addEventListener('focus', () => { if (a.matches(':focus-visible')) enter(); });
    a.addEventListener('blur', leave);
  });
  if (sweets.length && !mouse) {
    const middle = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) pick(sweets.indexOf(e.target)); }), { rootMargin: '-45% 0px -45% 0px' });
    sweets.forEach(a => middle.observe(a));
  }

  if (!moving) return;

  // ---------- Loading screen ----------
  if (root.classList.contains('loading')) {
    const count = $('[data-count]');
    const bar = $('.loader i');
    const began = performance.now();
    let ready = false;
    Promise.allSettled([document.fonts.ready, $('.course .plate').decode()]).then(() => { ready = true; });
    const tick = now => {
      const t = clamp((now - began) / 1300);
      const n = Math.round((ready ? 1 : .9) * 100 * (1 - (1 - t) ** 2));
      count.textContent = n;
      bar.style.setProperty('--done', n / 100);
      if (n < 100 && root.classList.contains('loading')) return requestAnimationFrame(tick);
      setTimeout(() => { root.classList.add('loaded'); root.classList.remove('loading'); }, 200);
    };
    requestAnimationFrame(tick);
  }

  // ---------- Arriving on screen ----------
  $$('[data-split]').forEach(el => {
    let n = 0;
    const wrapWords = node => [...node.childNodes].forEach(child => {
      if (child.nodeType !== 3) return wrapWords(child);
      child.replaceWith(...child.textContent.split(/(\s+)/).map(word => {
        if (!word.trim()) return word;
        const w = document.createElement('span');
        const inner = document.createElement('span');
        w.className = 'w';
        inner.textContent = word;
        inner.style.setProperty('--l', n++);
        w.append(inner);
        return w;
      }));
    });
    wrapWords(el);
  });
  const arrive = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('seen');
    if (e.target.classList.contains('rise')) { e.target.classList.add('risen'); e.target.classList.remove('rise'); }
    arrive.unobserve(e.target);
  }), { rootMargin: '0px 0px -8% 0px' });
  $$('[data-split]').forEach(el => arrive.observe(el));
  $$('.row, .sweetlist a, .dish, .chef, .scene, .steps li, .ticks li, .promises li, .contacts a, .slip, .faqs details, .credits li, .policy section, .statement .btn').forEach(el => {
    if (el.offsetParent !== null && el.getBoundingClientRect().top < innerHeight) return;
    el.style.setProperty('--wait', `${([...el.parentElement.children].indexOf(el) % 4) * 70}ms`);
    el.classList.add('rise');
    arrive.observe(el);
  });
  const away = new IntersectionObserver(entries => entries.forEach(e => e.target.classList.toggle('away', !e.isIntersecting)));
  $$('.stage, .ribbons, .fire').forEach(el => away.observe(el));

  const big = $('[data-to]');
  if (big) {
    const to = Number(big.dataset.to);
    new IntersectionObserver((entries, self) => {
      if (!entries[0].isIntersecting) return;
      self.disconnect();
      const began = performance.now();
      const tick = now => {
        const t = clamp((now - began) / 1600);
        big.textContent = Math.round(to * (1 - (1 - t) ** 4));
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, { threshold: .5 }).observe(big);
  }

  // ---------- Words that light up ----------
  const lit = $('[data-lit]');
  const litWords = [];
  if (lit) {
    const mark = node => [...node.childNodes].forEach(child => {
      if (child.nodeType === 1 && child.tagName !== 'IMG') return mark(child);
      if (child.nodeType === 1) { child.classList.add('lit'); litWords.push(child); return; }
      child.replaceWith(...child.textContent.split(/(\s+)/).map(word => {
        if (!word.trim()) return word;
        const s = document.createElement('span');
        s.className = 'lit';
        s.textContent = word;
        litWords.push(s);
        return s;
      }));
    });
    mark(lit);
  }

  // ---------- Dish stage ----------
  const stage = $('.stage');
  const courses = $$('.course').map(el => ({ el, box: $('.platebox', el), tilt: $('.tilt3d', el), accent: el.dataset.accent, burst: el.dataset.burst, steam: 'steam' in el.dataset }));
  const jumps = $$('[data-course]');
  let current = -1;
  courses.forEach(c => {
    c.el.style.setProperty('--accent', c.accent);
    $$('.word b', c.el).forEach((b, i) => b.style.setProperty('--l', i));
  });

  // Small ingredient pictures, drawn once and then reused.
  const sprite = (w, h, draw) => {
    const c = document.createElement('canvas');
    c.width = w * 2; c.height = h * 2;
    const x = c.getContext('2d');
    x.scale(2, 2);
    draw(x, w, h);
    return c;
  };
  const grain = (a, b) => sprite(40, 12, x => {
    const g = x.createLinearGradient(0, 0, 0, 12);
    g.addColorStop(0, a); g.addColorStop(1, b);
    x.fillStyle = g; x.beginPath(); x.ellipse(20, 6, 19, 4.4, 0, 0, 7); x.fill();
  });
  const leaf = (a, b) => sprite(60, 30, x => {
    const g = x.createLinearGradient(0, 0, 60, 30);
    g.addColorStop(0, a); g.addColorStop(1, b);
    x.fillStyle = g; x.beginPath(); x.moveTo(2, 15); x.quadraticCurveTo(26, -8, 58, 15); x.quadraticCurveTo(26, 38, 2, 15); x.fill();
    x.strokeStyle = '#d6e8a066'; x.lineWidth = 1; x.beginPath(); x.moveTo(3, 15); x.lineTo(56, 15);
    for (let i = 12; i < 50; i += 8) { x.moveTo(i, 15); x.lineTo(i + 7, 8); x.moveTo(i, 15); x.lineTo(i + 7, 22); }
    x.stroke();
  });
  const crumb = (a, b) => sprite(16, 16, x => {
    const g = x.createRadialGradient(5, 5, 1, 8, 8, 8);
    g.addColorStop(0, a); g.addColorStop(1, b);
    x.fillStyle = g; x.beginPath(); x.moveTo(2, 7); x.lineTo(7, 1); x.lineTo(14, 5); x.lineTo(13, 12); x.lineTo(6, 15); x.closePath(); x.fill();
  });

  // Each kind: [picture, how many, size as a share of the dish].
  const picture = name => {
    const small = document.createElement('canvas');
    small.width = small.height = 1;
    const i = new Image();
    i.src = `/assets/img/cutouts/${name}.webp`;
    // A small copy is much quicker to draw many times.
    i.decode().then(() => {
      small.width = 240; small.height = Math.round(240 * i.naturalHeight / i.naturalWidth);
      const x = small.getContext('2d');
      x.imageSmoothingQuality = 'high';
      x.drawImage(i, 0, 0, small.width, small.height);
    }).catch(() => {});
    return small;
  };
  const makeKinds = () => {
    const onion = sprite(60, 60, x => {
      [[26, '#e9c9dd'], [20, '#f6e6ef'], [14, '#d9a5c6']].forEach(([r, col]) => { x.strokeStyle = col; x.lineWidth = 3; x.beginPath(); x.ellipse(30, 30, r, r * .86, 0, 0, 7); x.stroke(); });
    });
    const chilli = picture('chilli'), tomato = picture('tomato'), sprig = picture('curry-leaf');
    const rice = grain('#fffdf5', '#d9cdb4'), saffron = grain('#ffc65a', '#d97a12'), flake = grain('#ffffff', '#e8ddcc');
    const green = leaf('#7fae3d', '#2f5a1c'), dark = leaf('#4d8030', '#1c3d14');
    const red = crumb('#ff8a4d', '#9c2c0d'), gold = crumb('#ffd27a', '#b36a12'), brown = crumb('#a8683a', '#4a2410');
    return {
      rice: [[rice, 60, .075], [saffron, 26, .075], [green, 9, .13], [chilli, 2, .24], [onion, 5, .13], [brown, 14, .03]],
      masala: [[red, 46, .028], [gold, 30, .025], [chilli, 4, .25], [onion, 6, .15], [tomato, 3, .17], [green, 7, .13], [brown, 14, .03]],
      leaf: [[green, 16, .14], [dark, 9, .12], [sprig, 3, .34], [tomato, 4, .17], [gold, 26, .016], [chilli, 2, .22]],
      coconut: [[flake, 80, .06], [gold, 22, .025], [brown, 16, .04], [dark, 4, .11]],
    };
  };
  // Repeatable random numbers, so a burst looks the same when you scroll back.
  const random = seed => () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
  const makeBurst = (list, seed) => {
    const r = random(seed * 7919 + 13);
    return list.flatMap(([pic, count, size]) => Array.from({ length: count }, () => ({
      pic, size: size * mix(.7, 1.25, r()), angle: r() * Math.PI * 2, reach: mix(.3, 1.02, Math.sqrt(r())), lift: r() * .34,
      near: mix(-1, 1, r()), turn: r() * 6.3, spin: mix(-3.5, 3.5, r()), phase: r() * 6.3, late: r() * .16,
    })));
  };

  const progress = $('.cue i');
  const back = $('.stage .back'), front = $('.stage .front');
  const layers = stage ? [back, front].map(c => c.getContext('2d')) : [];
  let kinds, puff;
  let plateX = 0, plateY = 0, plateSize = 1, stageRatio = 1;
  const prepareStage = () => {
    kinds = makeKinds();
    puff = sprite(128, 128, x => {
      const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, '#fff3e02e'); g.addColorStop(.5, '#fff3e012'); g.addColorStop(1, '#fff3e000');
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    });
    courses.forEach((c, i) => { c.bits = makeBurst(kinds[c.burst], i + 1); });
  };
  const sizeCanvas = c => {
    // Sharp on phones, lighter on very large screens.
    const ratio = Math.min(devicePixelRatio || 1, c.clientWidth < 900 ? 2 : 1.25, 1920 / c.clientWidth);
    c.width = Math.round(c.clientWidth * ratio); c.height = Math.round(c.clientHeight * ratio);
    return ratio;
  };
  const setCourse = i => {
    if (i === current) return;
    current = i;
    courses.forEach((c, n) => { c.el.classList.toggle('on', n === i); c.el.classList.toggle('past', n < i); });
    jumps.forEach((b, n) => { if (n === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    stage.style.setProperty('--accent', courses[i].accent);
  };
  const drawStage = (p, time) => {
    const last = courses.length - 1;
    setCourse(clamp(Math.floor(p), 0, last));
    progress.style.setProperty('--through', clamp(p / courses.length).toFixed(4));
    layers.forEach(x => { x.setTransform(stageRatio, 0, 0, stageRatio, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, back.clientWidth, back.clientHeight); });
    courses.forEach((c, i) => {
      const u = p - i;
      const shown = (i ? ease(-.07, .07, u) : 1) * (i === last ? 1 : 1 - ease(.93, 1.07, u));
      c.box.style.visibility = shown ? 'visible' : 'hidden';
      if (!shown) return;
      const open = ease(.02, .7, u);
      c.box.style.opacity = shown.toFixed(3);
            c.tilt.style.transform = `translateY(${mix(5, -3, open).toFixed(2)}%) rotateX(${mix(56, 14, open).toFixed(2)}deg) rotateZ(${mix(-24, 46, u).toFixed(2)}deg) scale(${mix(.98, 1.04, open).toFixed(3)})`;

      if (c.steam) {
        for (let n = 0; n < 12; n++) {
          const life = (time * .00011 * (1 + n % 3 * .2) + n / 12) % 1;
          const size = plateSize * mix(.22, .62, life);
          const x = layers[n % 2];
          x.globalAlpha = shown * Math.sin(life * Math.PI) * mix(1, .45, open);
          x.drawImage(puff, plateX + Math.sin(n * 2.4 + life * 3.2) * plateSize * .2 - size / 2, plateY - plateSize * mix(.02, .62, life) - size / 2, size, size);
        }
      }
      const burst = ease(.08, .8, u);
      if (!burst) return;
      for (const b of c.bits) {
        const pic = b.pic;
        if (pic.width === 1) continue;
        const t = clamp((burst - b.late) / (1 - b.late));
        if (!t) continue;
        const out = 1 - (1 - t) ** 2.4;
        const float = Math.sin(time * .0009 + b.phase) * 5 * out;
        const depth = 1 + b.near * .35 * out;
        const px = plateX + Math.cos(b.angle) * b.reach * out * plateSize * .84 * depth;
        const py = plateY + (Math.sin(b.angle) * b.reach * .56 * out - b.lift * Math.sin(t * Math.PI * .62) + .07 * t * t) * plateSize * depth + float;
        const w = b.size * plateSize * depth;
        const h = w * pic.height / pic.width;
        const x = layers[b.near > -.15 ? 1 : 0];
        x.globalAlpha = shown * clamp(t * 7) * (b.near < -.5 ? .6 : 1);
        x.translate(px, py);
        x.rotate(b.turn + b.spin * out + float * .02);
        x.drawImage(pic, -w / 2, -h / 2, w, h);
        x.setTransform(stageRatio, 0, 0, stageRatio, 0, 0);
      }
    });
  };
  jumps.forEach((b, i) => b.addEventListener('click', () => {
    scrollTo({ top: stage.offsetTop + (stage.offsetHeight - innerHeight) * (i + (i ? .12 : 0)) / courses.length });
  }));

  // ---------- Embers ----------
  const fire = $('.fire canvas');
  const fireX = fire?.getContext('2d');
  let fireRatio = 1;
  const embers = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), size: mix(.6, 2.6, Math.random() ** 2), speed: mix(.00003, .00011, Math.random()), sway: Math.random() * 6.3 }));
  const spark = fire && sprite(32, 32, x => {
    const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, '#ffe0a8'); g.addColorStop(.14, '#ffb45c'); g.addColorStop(.3, '#ff5a1c55'); g.addColorStop(1, '#ff5a1c00');
    x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  });
  const drawFire = time => {
    const w = fire.clientWidth, h = fire.clientHeight;
    fireX.setTransform(fireRatio, 0, 0, fireRatio, 0, 0);
    fireX.clearRect(0, 0, w, h);
    fireX.globalCompositeOperation = 'lighter';
    for (const e of embers) {
      const life = (e.y + time * e.speed) % 1;
      const x = (e.x + Math.sin(time * .0006 + e.sway) * .02) * w, y = h * (1.02 - life * 1.05);
      const size = e.size * 11;
      fireX.globalAlpha = clamp(Math.sin(life * Math.PI) * (.55 + .45 * Math.sin(time * .006 + e.sway * 5)));
      fireX.drawImage(spark, x - size / 2, y - size / 2, size, size);
    }
  };

  // ---------- Positions ----------
  const sideways = $('.sideways'), track = $('.track');
  const reveal = $('.reveal'), cover = $('.cover'), zoomWord = $('.cover span'), caption = $('.caption'), revealPhoto = $('.reveal img');
  const words = $('.words'), says = $$('.says > *'), drifters = $$('.drifter');
  const spins = $$('[data-spin]');
  const at = new Map();
  let travel = 0, vh = innerHeight;
  const measure = () => {
    vh = innerHeight;
    if (sideways) {
      const pinned = getComputedStyle($('.pin', sideways)).position === 'sticky';
      travel = pinned ? Math.max(0, track.scrollWidth - root.clientWidth) : 0;
      sideways.style.height = pinned ? `${travel + vh}px` : '';
      if (!pinned) track.style.transform = '';
    }
    [stage, lit, sideways, reveal, words, ...spins.map(el => el.parentElement)].filter(Boolean).forEach(el => {
      const r = el.getBoundingClientRect();
      at.set(el, { top: r.top + scrollY, height: r.height });
    });
    if (stage) {
      stageRatio = sizeCanvas(back); sizeCanvas(front);
      const box = courses[0].box;
      plateX = box.offsetLeft + box.offsetWidth / 2; plateY = box.offsetTop + box.offsetHeight / 2; plateSize = box.offsetWidth;
    }
    if (fire) fireRatio = sizeCanvas(fire);
  };
  // How far through a pinned section the page is, from 0 to 1.
  const through = (el, y) => { const s = at.get(el); return clamp((y - s.top) / Math.max(1, s.height - vh)); };
  const near = (el, y) => { const s = at.get(el); return y > s.top - vh * 1.1 && y < s.top + s.height + vh * .1; };

  const render = (y, time) => {
    if (stage && near(stage, y)) drawStage(through(stage, y) * courses.length, time);
    if (fire && !fire.parentElement.classList.contains('away')) drawFire(time);
    if (lit && near(lit, y)) {
      const s = at.get(lit);
      const n = clamp((y + vh * .82 - s.top) / (s.height + vh * .32)) * litWords.length;
      litWords.forEach((w, i) => w.classList.toggle('now', i < n));
    }
    if (travel) track.style.transform = `translate3d(${(-through(sideways, y) * travel).toFixed(1)}px, 0, 0)`;
    if (reveal && near(reveal, y)) {
      const p = through(reveal, y);
      zoomWord.style.transform = `scale(${(1 + ease(.04, .62, p) ** 2.4 * 26).toFixed(3)})`;
      cover.style.opacity = 1 - ease(.5, .62, p);
      revealPhoto.style.transform = `scale(${mix(1.25, 1, p).toFixed(3)})`;
      caption.style.opacity = ease(.66, .8, p);
      caption.style.transform = `translateY(${mix(40, 0, ease(.66, .85, p)).toFixed(1)}px)`;
    }
    if (words && near(words, y)) {
      const p = through(words, y);
      says.forEach((el, i) => {
        const t = ease(i * .2, i * .2 + .3, p);
        el.style.opacity = mix(.06, 1, t).toFixed(3);
        el.style.transform = `translateX(${((1 - t) * (i % 2 ? 22 : -22)).toFixed(2)}vw)`;
      });
      drifters.forEach((el, i) => { el.style.transform = `translateY(${mix(75 + i * 22, -35 - i * 18, p).toFixed(1)}vh) rotate(${(mix(-7, 6, p) * (i % 2 ? -1 : 1)).toFixed(2)}deg)`; });
    }
    spins.forEach(el => {
      const s = at.get(el.parentElement);
      if (y > s.top - vh && y < s.top + s.height) el.style.rotate = `${((y - s.top) / vh * 55).toFixed(2)}deg`;
    });
  };

  // One loop drives everything. It follows the scroll position with a soft delay.
  let y = scrollY, clock = 0, then = performance.now(), changed = false;
  const loop = now => {
    const gap = clamp(now - then, 0, 50);
    then = now;
    if (!still()) clock += gap;
    if (changed) { changed = false; measure(); }
    const goal = scrollY;
    y = still() || Math.abs(goal - y) < .3 || Math.abs(goal - y) > vh * 3 ? goal : mix(y, goal, 1 - Math.exp(-gap / 95));
    render(y, clock);
    requestAnimationFrame(loop);
  };
  if (stage) prepareStage();
  measure();
  new ResizeObserver(() => { changed = true; }).observe(document.body);
  addEventListener('resize', () => { changed = true; });
  requestAnimationFrame(loop);

  // Keyboard: bring a focused card into view in the sideways gallery.
  track?.addEventListener('focusin', e => {
    const card = e.target.closest('.kind');
    if (!travel || !card || !card.matches(':focus-visible')) return;
    $('.pin', sideways).scrollLeft = 0;
    scrollTo({ top: at.get(sideways).top + clamp((card.offsetLeft + card.offsetWidth / 2 - innerWidth / 2) / travel) * travel });
  });

  // The header steps aside while you scroll down.
  let lastY = scrollY;
  addEventListener('scroll', () => {
    if (Math.abs(scrollY - lastY) < 8) return;
    root.classList.toggle('headaway', scrollY > lastY && scrollY > 120 && !$('#nav').classList.contains('open'));
    lastY = scrollY;
  }, { passive: true });

  // ---------- Mouse: a ring that follows, and dish photos beside the menu list ----------
  if (mouse) {
    const add = cls => {
      const el = document.createElement('div');
      el.className = cls;
      el.setAttribute('aria-hidden', 'true');
      document.body.append(el);
      return el;
    };
    const ring = add('ring');
    const rows = $$('.row');
    const peek = rows.length ? add('peek') : null;
    let mx = 0, my = 0, rx = 0, ry = 0, px = 0, py = 0, seen = false;
    addEventListener('pointermove', e => {
      mx = e.clientX; my = e.clientY;
      if (!seen) { seen = true; rx = px = mx; ry = py = my; ring.style.opacity = 1; }
      ring.classList.toggle('hot', !!e.target.closest?.('a, button, summary'));
    }, { passive: true });
    root.addEventListener('pointerleave', () => { seen = false; ring.style.opacity = 0; });
    rows.forEach(row => {
      row.addEventListener('pointerenter', () => {
        const next = new Image();
        next.alt = '';
        next.src = $('.thumb', row).src;
        peek.append(next);
        if (!still()) next.animate([{ clipPath: 'inset(100% 0 0)', scale: 1.25 }, { clipPath: 'inset(0)', scale: 1 }], { duration: 550, easing: 'cubic-bezier(.2,.8,.2,1)' });
        while (peek.children.length > 3) peek.firstChild.remove();
        peek.classList.add('open');
      });
      row.addEventListener('pointerleave', () => peek.classList.remove('open'));
    });
    const follow = () => {
      rx = mix(rx, mx, .22); ry = mix(ry, my, .22); px = mix(px, mx, .11); py = mix(py, my, .11);
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      if (peek) {
        const left = clamp(px + 28, 0, innerWidth - peek.offsetWidth - 16);
        peek.style.transform = `translate3d(${left}px, ${py - peek.offsetHeight / 2}px, 0) rotate(${clamp((mx - px) * .06, -8, 8)}deg)`;
      }
      requestAnimationFrame(follow);
    };
    requestAnimationFrame(follow);
  }

  // Stops all movement that runs by itself. Movement tied to scrolling stays.
  $$('[data-motion]').forEach(b => {
    b.hidden = false;
    b.addEventListener('click', () => { b.textContent = root.classList.toggle('still') ? 'Play animations' : 'Pause animations'; });
  });
})();
