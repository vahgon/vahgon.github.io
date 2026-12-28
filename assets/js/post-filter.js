// Blog search, tag filter and order. What was chosen is kept in the state of the history
// entry, so that it is still there after a reload or going back, without changing the URL.
// Links to a tag (?tag=...) are only read.
(() => {
  const form = document.getElementById('post-filter');
  const status = document.getElementById('post-status');
  const input = form.elements.q;
  const buttons = [...form.querySelectorAll('button[data-tag]')];
  const sortButtons = [...form.querySelectorAll('button[data-sort]')];
  const list = document.getElementById('post-list');
  const toggle = document.getElementById('tag-toggle');

  // kramdown emits curly quotes; people type straight ones
  const normalize = (text) =>
    text.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"');

  const posts = [...list.children].map((el) => {
    const tags = JSON.parse(el.dataset.tags);
    return { el, tags, text: normalize([el.dataset.title, ...tags].join(' ')) };
  });

  const saved = history.state?.filter;
  // several tags: posts must have all of them
  const chosen = new Set((saved?.tags ?? new URLSearchParams(location.search).getAll('tag'))
    .filter((tag) => buttons.some((b) => b.dataset.tag === tag)));
  input.value = saved?.q ?? '';
  let sort = saved?.sort ?? '';

  function render() {
    const terms = normalize(input.value).split(/\s+/).filter(Boolean);
    const left = new Set(); // tags of the posts shown
    let shown = 0;

    for (const { el, tags, text } of posts) {
      const match = [...chosen].every((tag) => tags.includes(tag)) && terms.every((t) => text.includes(t));
      el.hidden = !match;
      if (!match) continue;
      shown++;
      for (const tag of tags) left.add(tag);
    }
    status.textContent = shown ? '' : 'no matching posts';

    if (!toggle) return; // no post has tags
    for (const b of buttons) {
      const { tag } = b.dataset;
      const on = chosen.has(tag);
      b.setAttribute('aria-pressed', String(on));
      b.disabled = !on && !left.has(tag); // would leave no post
    }
    const names = buttons.map((b) => b.dataset.tag).filter((tag) => chosen.has(tag));
    toggle.textContent = names.length ? `tags: ${names.join(', ')}` : 'tags';
  }

  // The same, but the footer slides to its new place instead of jumping. The page itself is
  // laid out only once: animating its height would mean doing that for every frame.
  const footer = document.getElementById('footer');
  const site = document.getElementById('site');
  let sliding = [];
  function renderSmoothly() {
    const place = () => footer.getBoundingClientRect().top;
    const before = place(); // on the way, if still moving
    const scrolled = scrollY;
    for (const animation of sliding) animation.cancel();
    sliding = [];
    render();
    const after = place();
    const jumped = scrolled - scrollY; // the page got too short to stay scrolled that far
    const way = before - after + jumped;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const slide = (element, from, to) =>
      sliding.push(element.animate([from, to], { duration: 300, easing: 'cubic-bezier(.2, .7, .3, 1)' }));
    if (jumped) slide(site, { translate: `0 ${-jumped}px` }, { translate: '0 0' });
    if (!way) return;
    slide(footer, { translate: `0 ${way}px` }, { translate: '0 0' });
    // posts further down appear as the footer uncovers them
    const below = list.getBoundingClientRect().bottom - after;
    const clip = (bottom) => ({ clipPath: `inset(-1lh -100vw ${bottom}px)` });
    if (way < 0) slide(list, clip(below - way), clip(below));
  }

  // the page lists the newest first
  function reorder() {
    const items = posts.map(({ el }) => el);
    list.append(...(sort ? items.reverse() : items));
    for (const b of sortButtons) b.setAttribute('aria-pressed', String(b.dataset.sort === sort));
  }

  // Post bodies are only fetched once someone searches. Until then (or if the
  // request fails) titles and tags are still searchable.
  let index;
  function loadIndex() {
    index ??= fetch(form.dataset.index)
      .then((res) => {
        if (!res.ok) throw new Error(`search index: ${res.status}`);
        return res.json();
      })
      .then((bodies) => {
        for (const post of posts) {
          post.text += ' ' + normalize(bodies[post.el.dataset.url] ?? '');
        }
        renderSmoothly();
      })
      .catch((err) => {
        index = undefined;
        console.warn(err);
      });
  }

  let timer;
  function update() {
    renderSmoothly();
    clearTimeout(timer);
    const path = location.pathname;
    timer = setTimeout(() => {
      if (location.pathname !== path) return; // left through the menu of phones
      const filter = { q: input.value.trim(), tags: [...chosen], sort };
      history.replaceState({ ...history.state, filter }, '', path);
    }, 200);
  }

  input.addEventListener('focus', loadIndex);
  input.addEventListener('input', () => {
    loadIndex();
    update();
  });
  form.addEventListener('submit', (e) => e.preventDefault());
  for (const b of buttons) {
    b.addEventListener('click', () => {
      const { tag } = b.dataset;
      if (!chosen.delete(tag)) chosen.add(tag);
      update();
    });
  }

  // the popup with the tags closes on Escape and on a click or tap anywhere else
  const popup = document.getElementById('tag-list');
  let opened;
  const close = () => {
    opened?.abort();
    popup.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
  };
  toggle?.addEventListener('click', () => {
    if (!popup.hidden) return close();
    popup.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    opened = new AbortController();
    const { signal } = opened;
    const outside = ({ target }) => !popup.contains(target) && !toggle.contains(target);
    document.addEventListener('pointerdown', (e) => outside(e) && close(), { signal });
    document.addEventListener('focusin', (e) => outside(e) && close(), { signal });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (popup.contains(document.activeElement)) toggle.focus();
      close();
    }, { signal });
  });

  for (const b of sortButtons) {
    b.addEventListener('click', () => {
      sort = b.dataset.sort;
      reorder();
      update();
    });
  }

  // following the link to this very page starts over; browsers would keep the state
  for (const a of document.querySelectorAll('#banner a')) {
    if (a.pathname !== location.pathname) continue;
    a.addEventListener('click', (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return; // opens elsewhere
      clearTimeout(timer);
      history.replaceState({ ...history.state, filter: undefined }, '');
    });
  }

  if (sort) reorder();
  if (input.value) loadIndex();
  render();
})();
