(function () {
  const projects = window.PROJECTS || [];
  const grid = document.getElementById('grid');
  const filters = document.querySelectorAll('.filter[data-filter]');
  let visible = projects.slice();

  document.getElementById('year').textContent = new Date().getFullYear();

  /* ---------- Hero slideshow ---------- */
  const slides = document.querySelectorAll('.slide');
  let current = 0;
  if (slides.length > 1 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    setInterval(() => {
      slides[current].classList.remove('is-active');
      current = (current + 1) % slides.length;
      slides[current].classList.add('is-active');
    }, 5500);
  }

  /* ---------- Grid ---------- */
  function render(filter) {
    visible = filter === 'all' ? projects.slice() : projects.filter(p => p.cats.includes(filter));
    grid.innerHTML = '';
    visible.forEach((p, i) => {
      const card = document.createElement('article');
      card.className = 'card';
      card.tabIndex = 0;
      card.style.animationDelay = Math.min(i * 40, 600) + 'ms';
      card.innerHTML =
        '<img src="' + p.cover + '" alt="' + p.title.replace(/"/g, '&quot;') + '" loading="lazy">' +
        '<div class="card-info"><h3></h3><span>— view —</span></div>';
      card.querySelector('h3').textContent = p.title;
      card.addEventListener('click', () => open(i));
      card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i); } });
      grid.appendChild(card);
    });
  }

  filters.forEach(btn => btn.addEventListener('click', () => {
    filters.forEach(b => b.classList.remove('is-active'));
    btn.classList.add('is-active');
    render(btn.dataset.filter);
  }));

  /* ---------- Project viewer ---------- */
  const viewer = document.getElementById('viewer');
  const vImages = document.getElementById('v-images');
  let openIndex = -1;

  function linkify(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML.replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  }

  function open(i) {
    openIndex = (i + visible.length) % visible.length;
    const p = visible[openIndex];
    document.getElementById('v-tag').textContent = p.tag;
    document.getElementById('v-title').textContent = p.title;
    document.getElementById('v-desc').innerHTML = linkify(p.desc);
    document.getElementById('v-link').href = p.url;
    vImages.innerHTML = '';
    p.images.forEach((src, n) => {
      const img = document.createElement('img');
      img.src = src;
      img.alt = p.title + ' — image ' + (n + 1);
      img.loading = n < 2 ? 'eager' : 'lazy';
      vImages.appendChild(img);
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
    history.replaceState(null, '', '#work');
    const cards = grid.querySelectorAll('.card');
    if (cards[openIndex]) cards[openIndex].focus({ preventScroll: true });
  }

  document.getElementById('v-close').addEventListener('click', close);
  document.getElementById('v-prev').addEventListener('click', () => open(openIndex - 1));
  document.getElementById('v-next').addEventListener('click', () => open(openIndex + 1));
  document.addEventListener('keydown', e => {
    if (viewer.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight') open(openIndex + 1);
    if (e.key === 'ArrowLeft') open(openIndex - 1);
  });

  render('all');

  /* Open a project directly from a shared link like .../#988gzo */
  const hash = location.hash.slice(1);
  const fromHash = visible.findIndex(p => p.id === hash);
  if (fromHash >= 0) open(fromHash);
})();
