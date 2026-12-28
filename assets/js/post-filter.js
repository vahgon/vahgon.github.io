// Blog search and tag filter. State lives in the URL (?q=...&tag=...), so
// filtered views can be linked to and survive back/forward navigation.
(() => {
  const form = document.getElementById('post-filter');
  const status = document.getElementById('post-status');
  const input = form.elements.q;
  const buttons = [...form.querySelectorAll('button[data-tag]')];

  // kramdown emits curly quotes; people type straight ones
  const normalize = (text) =>
    text.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"');

  const posts = [...document.querySelectorAll('#post-list > li')].map((el) => {
    const tags = JSON.parse(el.dataset.tags);
    return { el, tags, text: normalize([el.dataset.title, ...tags].join(' ')) };
  });

  const params = new URLSearchParams(location.search);
  let tag = params.get('tag') ?? '';
  if (!buttons.some((b) => b.dataset.tag === tag)) tag = '';
  input.value = params.get('q') ?? '';

  function render() {
    const terms = normalize(input.value).split(/\s+/).filter(Boolean);
    let shown = 0;

    for (const { el, tags, text } of posts) {
      const match = (!tag || tags.includes(tag)) && terms.every((t) => text.includes(t));
      el.hidden = !match;
      if (match) shown++;
    }
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.tag === tag));

    status.textContent = shown ? '' : 'no matching posts';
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
        render();
      })
      .catch((err) => {
        index = undefined;
        console.warn(err);
      });
  }

  let urlTimer;
  function update() {
    render();
    clearTimeout(urlTimer);
    urlTimer = setTimeout(() => {
      const next = new URLSearchParams();
      if (input.value.trim()) next.set('q', input.value.trim());
      if (tag) next.set('tag', tag);
      const query = next.toString();
      history.replaceState(null, '', location.pathname + (query && `?${query}`));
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
      tag = b.dataset.tag;
      update();
    });
  }

  form.hidden = false;
  if (input.value) loadIndex();
  render();
})();
