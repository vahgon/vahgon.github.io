// A line down the left edge of the window that grows while reading a post: nothing at
// the top of the page, full height once the end of the post is in view.
{
  const article = document.querySelector('article');
  const progress = document.createElement('div');
  progress.className = 'reading-progress slides';
  progress.setAttribute('aria-hidden', 'true');
  document.body.append(progress); // outside of the page, see .reading-progress

  const update = () => {
    if (!progress.isConnected) { // left through the menu of phones
      removeEventListener('scroll', update);
      removeEventListener('resize', update);
      resized.disconnect();
      return;
    }
    const end = article.getBoundingClientRect().bottom + scrollY - innerHeight;
    // posts that fit the window have none
    const read = end > 0 ? Math.min(1, Math.max(0, scrollY / end)) : 0;
    progress.style.height = `${read * 100}%`;
  };
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  const resized = new ResizeObserver(update); // the contents were opened, for example
  resized.observe(article);
}
