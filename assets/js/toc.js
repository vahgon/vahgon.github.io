// Tints a section for a moment after a link in the table of contents has scrolled to
// it. The scrolling itself is scroll-behavior in _sass/sections/_post.scss.
{
  let waiting = 0;

  const clear = () => document.querySelector('.section-highlight')?.remove();

  // from the heading to the next one of the same or a higher level
  const highlight = heading => {
    clear(); // first, or it would count as the end of the last section
    let last = heading;
    while (last.nextElementSibling && !(/^H[1-6]$/.test(last.nextElementSibling.tagName)
        && last.nextElementSibling.tagName <= heading.tagName)) last = last.nextElementSibling;

    const post = document.getElementById('post-content');
    const tint = document.createElement('div');
    const top = heading.getBoundingClientRect().top;
    tint.className = 'section-highlight';
    tint.style.top = `${top - post.getBoundingClientRect().top}px`;
    tint.style.height = `${last.getBoundingClientRect().bottom - top}px`;
    tint.addEventListener('animationend', () => tint.remove());
    post.append(tint);
  };

  document.addEventListener('click', event => {
    const link = event.target.closest('.toc a, .contents a');
    const heading = link && document.getElementById(decodeURIComponent(link.hash.slice(1)));
    if (!heading) return;

    // arrived once the page has not moved for a moment
    cancelAnimationFrame(waiting);
    clear();
    let position = scrollY;
    let since = performance.now();
    const wait = now => {
      if (scrollY !== position) {
        position = scrollY;
        since = now;
      }
      if (now - since > 120) highlight(heading);
      else waiting = requestAnimationFrame(wait);
    };
    waiting = requestAnimationFrame(wait);
  });
}
