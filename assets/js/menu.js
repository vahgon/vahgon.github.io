// The menu on phones (_includes/menu.html) lies under the right side of the page. A swipe
// to the left anywhere pushes the page away with the finger, one to the right brings it
// back. Where it ends up is decided when the finger lifts, and it can be caught again at
// any moment.
{
  const root = document.documentElement;
  const menu = document.getElementById('menu');
  const shade = document.getElementById('menu-shade');
  const toggle = document.getElementById('menu-toggle');
  const moving = () => document.querySelectorAll('.slides'); // everything that does, see _banner.scss
  // the same as the mixin for-phones in _sass/base/_mixin.scss
  const phone = matchMedia('(max-width: 40rem) and (any-pointer: coarse) and (scripting: enabled)');
  let drag = null;
  let arrival = 0;
  let gliding = 0;
  let hint;
  let tapped = -Infinity; // when a tap was dealt with here instead of on its click

  const isOpen = () => root.classList.contains('menu-open');
  // 0 is closed, minus the width of the menu is open
  const position = () => new DOMMatrix(getComputedStyle(document.getElementById('site')).transform).m41;

  // Animations are only on during a glide: Chrome shortly takes a page for one of a wide
  // window when it loads or restores it, and would then animate the way back.
  const rest = () => {
    root.style.removeProperty('--time');
    menu.inert = !isOpen(); // only now, so its links still work while the page slides over them
  };

  // glides there from where it is, about as fast as the finger was (in px per ms)
  const settle = (open, speed = 0, longest = 250) => {
    clearTimeout(arrival);
    const distance = Math.abs(position() + (open ? menu.offsetWidth : 0));
    const time = speed ? Math.min(longest, Math.max(80, distance / Math.abs(speed))) : longest;
    root.style.setProperty('--time', `${time}ms`);
    root.classList.remove('menu-dragging');
    root.classList.toggle('menu-open', open);
    for (const element of moving()) element.style.transform = '';
    if (open) {
      menu.inert = false;
      prepare();
    }
    clearTimeout(gliding);
    gliding = setTimeout(rest, time && time + 50);
    // or a short menu would scroll the page behind it
    menu.style.touchAction = menu.scrollHeight > menu.clientHeight ? '' : 'none';
    toggle.setAttribute('aria-expanded', open);
  };

  // the page slides back over the menu after a moment, unless a finger comes first
  const arrive = () => {
    clearTimeout(arrival);
    if (!drag?.active) arrival = setTimeout(() => settle(false, 0, 380), 140);
  };

  // The pages in the menu are not loaded by the browser, which would show something else in
  // between and ignore the finger until it is done. Only the content is exchanged, below the
  // open menu, and what is left of the old page is removed.
  const pages = '.root, .tree a';
  const loaded = new Map();
  let shown = location.pathname;
  let latest;

  const load = url => {
    if (!loaded.has(url)) {
      const page = fetch(url).then(response => {
        if (!response.ok) throw new Error(`${url}: ${response.status}`);
        return response.text();
      });
      page.catch(() => loaded.delete(url));
      loaded.set(url, page);
    }
    return loaded.get(url);
  };
  // as soon as the menu opens, so that a tap finds them there
  const prepare = () => {
    for (const link of menu.querySelectorAll(pages)) {
      if (link.pathname !== shown) load(link.href);
    }
  };

  const visit = async (url, back) => {
    latest = url;
    let html;
    try {
      html = await load(url);
    } catch {
      location.href = url; // the browser shows what is wrong
      return;
    }
    if (latest !== url) return; // another one was tapped meanwhile
    const next = new DOMParser().parseFromString(html, 'text/html');
    if (!back) {
      history.replaceState({ ...history.state, scroll: scrollY }, ''); // see also post-filter.js
      history.pushState(null, '', url);
    }
    shown = location.pathname;
    document.title = next.title;
    document.querySelector('.reading-progress')?.remove();
    hint?.remove();
    for (const id of ['banner', 'page', 'menu']) {
      document.getElementById(id).replaceChildren(...next.getElementById(id).childNodes);
    }
    // scripts that arrive this way do not run by themselves
    for (const old of document.querySelectorAll('#page script[src]')) {
      const script = document.createElement('script');
      script.src = old.src;
      old.replaceWith(script);
    }
    scrollTo({ top: back?.scroll ?? 0, behavior: 'instant' });
    if (isOpen()) arrive();
  };

  // back and forward between pages that were exchanged
  addEventListener('popstate', event => {
    if (location.pathname === shown) return; // a section of the page
    const url = location.origin + location.pathname;
    if ([...menu.querySelectorAll(pages)].some(link => link.href === url)) visit(url, event.state ?? {});
    else location.reload();
  });

  addEventListener('pointerdown', event => {
    tapped = -Infinity;
    clearTimeout(arrival);
    const code = event.target.closest('.text pre');
    const ignore = !phone.matches
      || event.pointerType === 'mouse'
      || visualViewport.scale > 1.01 // zoomed in
      || event.target.closest('input, dialog')
      || (code && code.scrollWidth > code.clientWidth); // scrolls sideways itself
    if (drag?.active) return; // a second finger
    drag = ignore || !event.isPrimary ? null
      : { id: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp };
  });

  addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id) return;
    const x = event.clientX - drag.x;
    const y = event.clientY - drag.y;

    if (!drag.active) {
      if (Math.max(Math.abs(x), Math.abs(y)) < 8) return;
      const width = menu.offsetWidth;
      const from = position();
      const nowhere = x < 0 ? from <= -width : from === 0;
      if (Math.abs(y) > Math.abs(x) || nowhere || !getSelection().isCollapsed) {
        drag = null;
        return;
      }
      clearTimeout(gliding);
      menu.inert = false;
      hint?.remove();
      prepare();
      drag = { id: drag.id, active: true, x: event.clientX, from, width, at: from, speed: 0, time: event.timeStamp, moving: moving() };
      root.classList.add('menu-dragging');
    } else {
      const at = Math.min(0, Math.max(-drag.width, drag.from + x));
      const passed = event.timeStamp - drag.time;
      if (passed > 0) drag.speed = .4 * drag.speed + .6 * (at - drag.at) / passed;
      drag.at = at;
      drag.time = event.timeStamp;
    }
    for (const element of drag.moving) element.style.transform = `translateX(${drag.at}px)`;
  });

  // a flick decides by its direction, a slow drag by where it was let go
  const release = event => {
    if (event.pointerId !== drag?.id) return;
    if (drag.active) {
      const speed = event.timeStamp - drag.time > 80 ? 0 : drag.speed; // held still
      settle(Math.abs(speed) > .3 ? speed < 0 : drag.at < -drag.width / 2, speed);
    } else if (event.type === 'pointerup' && event.timeStamp - drag.time < 500) {
      // not on click, which Chrome leaves out if a tap follows a swipe quickly
      // and by what is there now: the page may have moved off the link since it was touched
      const link = document.elementFromPoint(event.clientX, event.clientY)?.closest('#menu a');
      if (link || event.target === shade) tapped = event.timeStamp;
      if (link) link.click();
      else if (event.target === shade) settle(false);
    }
    drag = null;
  };
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);

  // the browser's own click of that tap would follow the link twice, or one below the shade
  addEventListener('click', event => {
    if (!event.isTrusted || event.timeStamp - tapped > 500) return;
    event.preventDefault();
    event.stopPropagation();
  }, true);

  menu.addEventListener('click', event => {
    const link = event.target.closest('a');
    // a section of the same page
    if (link?.hash) settle(false);
    // another page of the site
    else if (link?.matches(pages) && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
      event.preventDefault();
      if (link.pathname === shown) {
        latest = null; // another one may still be on its way
        settle(false);
      } else visit(link.href);
    }
  });
  toggle.addEventListener('click', () => settle(!isOpen()));
  addEventListener('keydown', event => {
    if (event.key === 'Escape' && isOpen()) settle(false);
  });

  // the first page of a visit: arrows at the edge show for a moment where to swipe
  if (phone.matches && !sessionStorage.getItem('menu-hinted')) {
    sessionStorage.setItem('menu-hinted', 'yes');
    hint = document.createElement('div');
    hint.id = 'menu-hint';
    hint.ariaHidden = true;
    hint.innerHTML = '<span>&lt;</span><span>&lt;</span>';
    hint.onanimationend = event => event.target === hint && hint.remove();
    document.body.append(hint);

    // as close to the middle as possible without covering text
    const { left, height } = hint.getBoundingClientRect();
    const taken = [...document.querySelectorAll('#site input')].map(input => input.getBoundingClientRect());
    const texts = document.createTreeWalker(document.getElementById('site'), NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    while (texts.nextNode()) {
      range.selectNodeContents(texts.currentNode);
      taken.push(...range.getClientRects());
    }
    const beside = taken.filter(rect => rect.width && rect.right > left - 8);
    const isFree = y => beside.every(rect => rect.bottom < y - height / 2 || rect.top > y + height / 2);
    const middle = innerHeight / 2;
    for (let away = 0; away < middle - height; away += 4) {
      const y = [middle - away, middle + away].find(isFree);
      if (y === undefined) continue;
      hint.style.top = `${y}px`;
      break;
    }
  }

  addEventListener('pagehide', () => root.style.removeProperty('--time'));
  // Went back to a page that was left with the menu open (to github, for example): browsers
  // show it as it was.
  addEventListener('pageshow', event => {
    if (event.persisted && isOpen()) arrive();
  });
  // turned the phone; Chrome also reports short-lived changes while it loads or restores a page
  phone.addEventListener('change', () => setTimeout(() => {
    if (!phone.matches && isOpen()) settle(false, 0, 0);
  }, 300));
}
