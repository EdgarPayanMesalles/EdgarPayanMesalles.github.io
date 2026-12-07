(function () {
  const projects = window.PROJECTS || [];
  const grid = document.getElementById('grid');
  const gamesList = document.getElementById('games-list');
  const filters = document.querySelectorAll('.filter[data-filter]');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.getElementById('year').textContent = new Date().getFullYear();

  /* ---------- Hero slideshow with dots ---------- */
  const slides = document.querySelectorAll('.slide');
  const dotsBox = document.querySelector('.slide-dots');
  let current = 0, timer;
  slides.forEach((slide, i) => {
    const active = i === 0;
    if (slide.tagName === 'A') {
      slide.tabIndex = active ? 0 : -1;
      slide.setAttribute('aria-hidden', active ? 'false' : 'true');
    }
    const b = document.createElement('button');
    b.setAttribute('aria-label', 'Show image ' + (i + 1));
    if (active) b.classList.add('is-active');
    b.addEventListener('click', () => { show(i); restart(); });
    dotsBox.appendChild(b);
  });
  dotsBox.removeAttribute('aria-hidden');
  const dots = dotsBox.querySelectorAll('button');
  function show(i) {
    slides[current].classList.remove('is-active');
    dots[current].classList.remove('is-active');
    if (slides[current].tagName === 'A') {
      slides[current].tabIndex = -1;
      slides[current].setAttribute('aria-hidden', 'true');
    }
    current = (i + slides.length) % slides.length;
    slides[current].classList.add('is-active');
    dots[current].classList.add('is-active');
    if (slides[current].tagName === 'A') {
      slides[current].tabIndex = 0;
      slides[current].setAttribute('aria-hidden', 'false');
    }
  }
  function restart() { clearInterval(timer); if (!reduceMotion) timer = setInterval(() => show(current + 1), 5500); }
  restart();


  /* ---------- Underline the section you're in (like Derek's active link) ---------- */
  const navLinks = [...document.querySelectorAll('.topbar-links a')];
  const sections = navLinks.map(a => document.querySelector(a.getAttribute('href')));
  function setActive() {
    const y = window.scrollY + window.innerHeight * 0.35;
    let idx = -1;
    sections.forEach((s, i) => { if (s && s.offsetTop <= y) idx = i; });
    navLinks.forEach((a, i) => a.classList.toggle('is-active', i === idx));
  }
  window.addEventListener('scroll', setActive, { passive: true });
  window.addEventListener('resize', setActive);
  setActive();

  /* ---------- Viewer (works for any list of projects) ---------- */
  const viewer = document.getElementById('viewer');
  const vImages = document.getElementById('v-images');
  const vTools = document.getElementById('v-tools');
  const vNav = document.querySelector('.viewer-nav');
  let list = [], openIndex = -1, returnFocus = null;

  function linkify(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML.replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
  }

  function open(items, i, from) {
    list = items;
    openIndex = (i + list.length) % list.length;
    if (from) returnFocus = from;
    const p = list[openIndex];
    document.getElementById('v-tag').textContent = p.studio || p.tag;
    document.getElementById('v-title').textContent = p.title;
    document.getElementById('v-desc').innerHTML = linkify(p.desc);
    if (Array.isArray(p.tools) && p.tools.length) {
      vTools.textContent = 'Software: ' + p.tools.join(' · ');
      vTools.hidden = false;
    } else {
      vTools.textContent = '';
      vTools.hidden = true;
    }
    document.getElementById('v-link').href = p.url;
    vNav.hidden = list.length <= 1;
    vImages.innerHTML = '';
    p.images.forEach((entry, n) => {
      const item = typeof entry === 'string' ? { type: 'image', src: entry } : entry;
      let mediaEl;
      if (item.type === 'video') {
        const video = document.createElement('video');
        video.src = item.src;
        if (item.poster) video.poster = item.poster;
        video.controls = true;
        video.playsInline = true;
        video.preload = 'metadata';
        mediaEl = video;
      } else {
        const img = document.createElement('img');
        img.src = item.src;
        img.alt = item.caption || (p.title + ' — image ' + (n + 1));
        img.loading = n < 2 ? 'eager' : 'lazy';
        mediaEl = img;
      }
      if (item.caption) {
        const fig = document.createElement('figure');
        fig.className = 'viewer-item';
        fig.appendChild(mediaEl);
        const cap = document.createElement('figcaption');
        cap.className = 'viewer-caption';
        cap.textContent = item.caption;
        fig.appendChild(cap);
        vImages.appendChild(fig);
      } else {
        vImages.appendChild(mediaEl);
      }
    });
    viewer.hidden = false;
    viewer.scrollTop = 0;
    document.body.classList.add('no-scroll');
    history.replaceState(null, '', '#' + p.id);
    document.getElementById('v-close').focus();
  }

  function close() {
    viewer.hidden = true;
    document.body.classList.remove('no-scroll');
    history.replaceState(null, '', location.pathname + location.search);
    if (returnFocus) returnFocus.focus({ preventScroll: true });
  }

  document.getElementById('v-close').addEventListener('click', close);
  viewer.addEventListener('click', e => { if (e.target === viewer) close(); });
  document.getElementById('v-prev').addEventListener('click', () => open(list, openIndex - 1));
  document.getElementById('v-next').addEventListener('click', () => open(list, openIndex + 1));
  document.addEventListener('keydown', e => {
    if (viewer.hidden) return;
    if (e.key === 'Escape') close();
    if (list.length > 1 && e.key === 'ArrowRight') open(list, openIndex + 1);
    if (list.length > 1 && e.key === 'ArrowLeft') open(list, openIndex - 1);
  });

  function clickable(el, items, i) {
    el.tabIndex = 0;
    el.addEventListener('click', () => open(items, i, el));
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(items, i, el); } });
  }

  /* ---------- Portfolio grid ---------- */
  const PORTFOLIO_CLICK_ENABLED = false;
  let currentFilter = 'all';
  let lastColCount = 0;

  function getColCount() {
    return window.innerWidth <= 640 ? 2 : 3;
  }

  function renderGrid(filter) {
    currentFilter = filter;
    const visible = projects.filter(p => !p.hidden);
    const items = filter === 'all' ? visible : visible.filter(p => p.cats.includes(filter));
    const colCount = getColCount();
    lastColCount = colCount;

    grid.innerHTML = '';
    const cols = [];
    for (let c = 0; c < colCount; c++) {
      const col = document.createElement('div');
      col.className = 'grid-col';
      cols.push(col);
      grid.appendChild(col);
    }

    items.forEach((p, i) => {
      const hasExternalLink = !PORTFOLIO_CLICK_ENABLED && p.url;
      const card = document.createElement(hasExternalLink ? 'a' : 'article');
      card.className = (PORTFOLIO_CLICK_ENABLED || hasExternalLink) ? 'card' : 'card is-static';
      if (hasExternalLink) {
        card.href = p.url;
        card.target = '_blank';
        card.rel = 'noopener noreferrer';
      }
      card.style.animationDelay = Math.min(i * 40, 600) + 'ms';
      card.innerHTML = '<img loading="lazy" alt=""><div class="card-info"><h3></h3><span></span></div>';
      card.querySelector('img').src = p.cover;
      card.querySelector('img').alt = p.title;
      card.querySelector('h3').textContent = p.title;
      card.querySelector('span').textContent = '— view —';
      if (PORTFOLIO_CLICK_ENABLED) clickable(card, items, i);
      cols[i % colCount].appendChild(card);
    });
  }

  window.addEventListener('resize', () => {
    if (getColCount() !== lastColCount) renderGrid(currentFilter);
  });

  filters.forEach(btn => btn.addEventListener('click', () => {
    filters.forEach(b => b.classList.remove('is-active'));
    btn.classList.add('is-active');
    renderGrid(btn.dataset.filter);
  }));
  renderGrid('all');

  /* ---------- Games (Play Store card layout) ---------- */
  const GAMES_CLICK_ENABLED = true;
  const DEFAULT_GAME_BANNER = 'banner-placeholder.svg';
  const PLACEHOLDER_STUDIOS = [
    'TellmeWow · Casual',
    'TellmeWow · Board & Party',
    'Edujoy Educational Games',
    'The Breach Studios · Arcade',
    'Barcelona Indie Studio',
    'Mobile Arcade · Action'
  ];
  const PLACEHOLDER_RATINGS = ['4.7', '4.5', '4.8', '4.4', '4.6', '4.9'];

  const games = projects.filter(p => p.cats.includes('games') && !p.gamesHidden);
  const clickableGames = games.filter(g => GAMES_CLICK_ENABLED || Boolean(g.detailsEnabled));
  games.forEach((p, i) => {
    const isClickable = GAMES_CLICK_ENABLED || Boolean(p.detailsEnabled);
    const el = document.createElement('article');
    el.className = isClickable ? 'game' : 'game is-static';
    el.innerHTML =
      '<div class="game-banner">' +
        '<img loading="lazy" alt="">' +
      '</div>' +
      '<div class="game-meta">' +
        '<div class="game-icon"><img loading="lazy" alt=""></div>' +
        '<div class="game-text">' +
          '<h3></h3>' +
          '<p class="game-sub"></p>' +
          '<p class="game-rating"><span class="rating-val"></span><span class="rating-star" aria-hidden="true">★</span></p>' +
        '</div>' +
      '</div>';

    const bannerImg = el.querySelector('.game-banner img');
    bannerImg.src = p.banner || DEFAULT_GAME_BANNER;
    bannerImg.alt = p.title + ' banner';

    const iconImg = el.querySelector('.game-icon img');
    iconImg.src = p.cover;
    iconImg.alt = p.title + ' icon';

    el.querySelector('h3').textContent = p.title;
    el.querySelector('.game-sub').textContent = p.studio || PLACEHOLDER_STUDIOS[i % PLACEHOLDER_STUDIOS.length];
    el.querySelector('.rating-val').textContent = p.rating || PLACEHOLDER_RATINGS[i % PLACEHOLDER_RATINGS.length];

    if (isClickable) clickable(el, clickableGames, clickableGames.indexOf(p));
    gamesList.appendChild(el);
  });

  /* ---------- Experience tabs (Professional / Education) ---------- */
  const expTabs = [...document.querySelectorAll('.exp-tab[data-exp-tab]')];
  const expPanels = [...document.querySelectorAll('.exp-panel[data-exp-panel]')];
  expTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.expTab;
      expTabs.forEach(t => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      expPanels.forEach(panel => {
        panel.hidden = panel.dataset.expPanel !== target;
      });
    });
  });

  /* Open a project directly from a shared link like .../#988gzo */
  const hash = location.hash.slice(1);
  const hashGameIdx = clickableGames.findIndex(p => p.id === hash);
  if (hashGameIdx >= 0) {
    open(clickableGames, hashGameIdx);
  } else if (PORTFOLIO_CLICK_ENABLED) {
    const fromHash = projects.findIndex(p => p.id === hash);
    if (fromHash >= 0) open(projects, fromHash);
  }
})();
