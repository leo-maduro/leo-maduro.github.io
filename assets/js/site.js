/* Léo Maduro · comportements de la page : vidéo d'accueil sans son, en-tête, menu, animations, questions, formulaire. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const G = window.gsap, ST = window.ScrollTrigger;
  if (!G || !ST) document.documentElement.classList.remove('js-anim');   // bibliothèque absente : tout reste visible

  /* ---------- vidéo d'accueil : lancée sans son dès le chargement ---------- */
  const vid = $('#heroVid'), son = $('#son'), play = $('#play');
  vid.muted = true; vid.defaultMuted = true; vid.setAttribute('muted', '');
  const showPlay = () => { play.hidden = false; };
  if (RM) { vid.removeAttribute('autoplay'); vid.pause(); showPlay(); }   // mouvement réduit : rien ne bouge sans un geste
  else { const p = vid.play(); if (p && p.catch) p.catch(showPlay); }    // lecture automatique refusée : bouton « Lire »
  play.addEventListener('click', () => { vid.play().then(() => { play.hidden = true; }).catch(() => {}); });
  vid.addEventListener('playing', () => { play.hidden = true; });
  // son et volume : le réglage apparaît quand le son est actif ; volume retenu pour la prochaine visite (confort seulement)
  const vol = $('#vol'), volR = $('#volR');
  const volNatif = (() => { const v0 = vid.volume; try { vid.volume = 0.5; } catch (e) { return false; } const ok = Math.abs(vid.volume - 0.5) < 0.01; vid.volume = v0; return ok; })();   // iPhone : volume fixe (boutons du téléphone)
  try { const v = parseInt(localStorage.getItem('lm-volume'), 10); if (v >= 5 && v <= 100) volR.value = v; } catch (e) {}
  const peint = () => volR.style.setProperty('--p', volR.value + '%');
  const etatSon = () => {
    son.setAttribute('aria-pressed', String(!vid.muted));
    son.querySelector('span').textContent = vid.muted ? 'Activer le son' : 'Couper le son';
    vol.hidden = vid.muted || !volNatif;
  };
  son.addEventListener('click', () => {
    vid.muted = !vid.muted;
    if (!vid.muted) { if (+volR.value === 0) volR.value = 70; vid.volume = volR.value / 100; peint(); if (vid.paused) vid.play().catch(() => {}); }
    etatSon();
  });
  volR.addEventListener('input', () => {
    vid.volume = volR.value / 100; peint();
    if (+volR.value === 0) { vid.muted = true; etatSon(); }
    try { if (+volR.value > 0) localStorage.setItem('lm-volume', volR.value); } catch (e) {}
  });
  peint();
  // la vidéo ne tourne que quand on la voit
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => {
    if (RM || !play.hidden) return;
    if (e.isIntersecting) vid.play().catch(() => {}); else vid.pause();
  }, { threshold: 0.05 }).observe(vid);

  /* ---------- en-tête : transparent sur la vidéo, plein ensuite ; se cache en descendant ---------- */
  const hdr = $('#hdr'), hero = $('#accueil'), menuBtn = $('.hdr__menu'), mnav = $('#mnav');
  let lastY = window.scrollY;
  const onScroll = () => {
    const y = window.scrollY, past = y > hero.offsetHeight - 80;
    hdr.classList.toggle('is-solid', past);
    if (!mnav.hidden) return;
    hdr.classList.toggle('is-hidden', past && y > lastY + 2);
    if (y < lastY - 2 || !past) hdr.classList.remove('is-hidden');
    lastY = y;
  };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  // lien actif selon la section visible
  const links = $$('.hdr__nav a');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) links.forEach(a => a.classList.toggle('is-on', a.getAttribute('href') === '#' + e.target.id));
    }), { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach(s => io.observe(s));
  }
  // menu mobile
  const setMenu = open => { mnav.hidden = !open; menuBtn.setAttribute('aria-expanded', String(open)); menuBtn.textContent = open ? 'Fermer' : 'Menu'; document.body.style.overflow = open ? 'hidden' : ''; hdr.classList.remove('is-hidden'); };
  menuBtn.addEventListener('click', () => setMenu(mnav.hidden));
  mnav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !mnav.hidden) setMenu(false); });

  /* ---------- animations (jamais si mouvement réduit) ---------- */
  if (!RM && G && ST) {
    G.registerPlugin(ST);
    const inHero = el => hero.contains(el);
    $$('[data-lines]').forEach(h => {
      const lines = $$('.ln > span', h);
      G.set(lines, { yPercent: 108 });
      const tw = { yPercent: 0, duration: 1.15, stagger: 0.09, ease: 'expo.out' };
      if (inHero(h)) G.to(lines, { ...tw, delay: 0.35 });
      else G.to(lines, { ...tw, scrollTrigger: { trigger: h, start: 'top 88%', once: true } });
    });
    $$('[data-fade]').forEach(el => {
      const tw = { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1.1, ease: 'power4.out', clearProps: 'filter,transform' };
      G.set(el, { opacity: 0, y: 14, filter: 'blur(6px)' });
      if (inHero(el)) G.to(el, { ...tw, delay: 0.75 });
      else G.to(el, { ...tw, delay: 0.15, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });
    // services : les cellules apparaissent en diagonale, les icônes se dessinent (et se redessinent au survol)
    const cells = $$('.svc'), grid = $('.svc-grid');
    if (grid && cells.length) {
    const cols = () => Math.max(1, Math.round(grid.offsetWidth / cells[0].offsetWidth));
    G.set(cells, { opacity: 0, y: 22 }); G.set($$('.svc svg path'), { strokeDashoffset: 1 });
    ST.create({ trigger: grid, start: 'top 82%', once: true, onEnter: () => {
      const c = cols();
      cells.forEach((cell, i) => {
        const d = ((i % c) + Math.floor(i / c)) * 0.09;
        G.to(cell, { opacity: 1, y: 0, duration: 0.9, delay: d, ease: 'power4.out' });
        G.to($('svg path', cell), { strokeDashoffset: 0, duration: 1.3, delay: d + 0.2, ease: 'power2.inOut' });
      });
    } });
    cells.forEach(cell => cell.addEventListener('mouseenter', () => G.fromTo($('svg path', cell), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.9, ease: 'power2.inOut', overwrite: true })));
    }
    // méthode : escalier 50 / 100 / 150 px ramené à zéro au défilement (écran large seulement)
    G.matchMedia().add('(min-width: 861px)', () => {
      if ($('.steps')) $$('[data-step]').forEach((s, i) => G.fromTo(s, { y: 50 * (i + 1) }, { y: 0, ease: 'none', scrollTrigger: { trigger: '.steps', start: 'top bottom', end: 'top 35%', scrub: true } }));
    });
    // photos : légère montée à l'apparition
    $$('.bento__i').forEach((f, i) => G.from(f, { opacity: 0, y: 30, duration: 1.1, delay: (i % 2) * 0.12, ease: 'power4.out', scrollTrigger: { trigger: f, start: 'top 90%', once: true } }));
    // fond du formulaire en parallaxe
    G.fromTo('.cta__bg', { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: '.cta', start: 'top bottom', end: 'bottom top', scrub: true } });
    window.addEventListener('load', () => ST.refresh());
    // filet de sécurité : si l'affichage ne rafraîchit pas (onglet figé, économie d'énergie), le texte se montre quand même
    setTimeout(() => {
      if (G.ticker.frame > 3) return;
      G.set($$('[data-lines] .ln > span'), { yPercent: 0 });
      G.set($$('[data-fade], .svc, .bento__i'), { opacity: 1, y: 0, filter: 'none' });
      G.set($$('.svc svg path'), { strokeDashoffset: 0 });
      $$('[data-count]').forEach(el => { el.textContent = el.dataset.count; });
    }, 3000);
  }

  /* ---------- photos des soirées : sans survol possible (écran tactile), pleine lumière au centre de l'écran ---------- */
  if (window.matchMedia('(hover: none)').matches && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('is-vue', e.isIntersecting)), { rootMargin: '-30% 0px -30% 0px' });
    $$('.bento__i').forEach(f => io.observe(f));
  }

  /* ---------- galerie : la rangée est doublée pour défiler sans couture ---------- */
  $$('[data-galerie] .gal__rang').forEach(r => {
    Array.from(r.children).forEach(li => { const c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.querySelector('img').alt = ''; r.appendChild(c); });
  });

  /* ---------- chiffres comptés à l'apparition (2,4 s, ralentit en fin de course) ---------- */
  if (!RM && G && ST) $$('[data-count]').forEach(el => {
    const fin = +el.dataset.count, o = { v: 0 };
    el.textContent = '0';
    ST.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => G.to(o, { v: fin, duration: 2.4, ease: 'power3.out', onUpdate: () => { el.textContent = Math.round(o.v); } }) });
  });

  /* ---------- questions : un seul ouvert à la fois, ouverture et fermeture glissées ---------- */
  const items = $$('#faq details');
  const slide = (d, open) => {
    const a = $('.faq__a', d);
    if (RM || !G) { d.open = open; return; }
    if (open) { d.open = true; G.fromTo(a, { height: 0 }, { height: 'auto', duration: 0.55, ease: 'power3.out' }); }
    else G.to(a, { height: 0, duration: 0.45, ease: 'power3.inOut', onComplete: () => { d.open = false; G.set(a, { clearProps: 'height' }); } });
  };
  items.forEach(d => $('summary', d).addEventListener('click', e => {
    e.preventDefault();
    const willOpen = !d.open;
    items.forEach(o => { if (o !== d && o.open) slide(o, false); });
    slide(d, willOpen);
  }));

  /* ---------- formulaire : choix uniques, champs requis, envoi réel ou e-mail prérempli (jamais de fausse confirmation) ---------- */
  const form = $('#brief'), st = $('#briefSt');
  $$('.chx', form).forEach(fs => fs.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const on = b.getAttribute('aria-pressed') !== 'true';
    $$('button', fs).forEach(x => x.setAttribute('aria-pressed', 'false'));
    b.setAttribute('aria-pressed', String(on)); fs.classList.remove('is-err');
  }));
  $$('input, textarea', form).forEach(f => f.addEventListener('input', () => f.classList.remove('is-err')));
  const say = (t, err) => { st.textContent = t; st.classList.toggle('is-err', !!err); };
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const manque = [];
    const projet = $('.chx[data-name="Projet"] [aria-pressed="true"]', form);
    if (!projet) { $('.chx[data-name="Projet"]', form).classList.add('is-err'); manque.push('votre projet'); }
    $$('[required]', form).forEach(f => {
      const ok = f.value.trim() && (f.type !== 'email' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value.trim()));
      f.classList.toggle('is-err', !ok);
      if (!ok) manque.push(f.closest('label').querySelector('.lab').textContent.toLowerCase());
    });
    if (manque.length) { say('À compléter : ' + manque.join(', ') + '.', true); return; }
    const champs = [];
    $$('.chx', form).forEach(fs => { const b = $('[aria-pressed="true"]', fs); if (b) champs.push([fs.dataset.name, b.textContent]); });
    $$('input, textarea', form).forEach(f => { if (f.value.trim()) champs.push([f.name, f.value.trim()]); });
    const btn = $('button[type="submit"]', form), envoi = form.dataset.envoi;
    if (envoi) {   // envoi réel vers le service choisi ; accusé seulement après une réponse positive
      btn.disabled = true; say('Envoi en cours…');
      try {
        const json = form.dataset.format === 'json';
        const r = await fetch(envoi, { method: 'POST', headers: json ? { 'Content-Type': 'application/json', Accept: 'application/json' } : { Accept: 'application/json' },
          body: json ? JSON.stringify(Object.fromEntries(champs)) : (() => { const fd = new FormData(); champs.forEach(([k, v]) => fd.append(k, v)); return fd; })() });
        if (!r.ok) throw new Error(r.status);
        say('Merci, votre demande est bien partie. Nous revenons vers vous rapidement.'); form.reset(); $$('.chx button', form).forEach(x => x.setAttribute('aria-pressed', 'false'));
      } catch (err) { say("L'envoi n'a pas abouti. Réessayez, ou écrivez-nous directement.", true); }
      btn.disabled = false; return;
    }
    // sans service d'envoi : la messagerie de l'internaute s'ouvre avec la demande
    const dest = form.dataset.email, objet = `Demande — ${projet.textContent}${champs.find(c => c[0] === 'Établissement') ? ' — ' + champs.find(c => c[0] === 'Établissement')[1] : ''}`;
    const corps = champs.map(([k, v]) => `${k} : ${v}`).join('\n');
    window.location.href = `mailto:${dest}?subject=${encodeURIComponent(objet)}&body=${encodeURIComponent(corps)}`;
    say(`Votre messagerie s'ouvre avec votre demande. Si rien ne s'ouvre, écrivez à ${dest}.`);
  });
})();
