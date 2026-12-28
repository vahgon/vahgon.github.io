// Puts two icons in the corner of every code block: one copies the code, the
// other opens it in a popup, as wide as its longest line if the window allows.
// Esc, the cross and a click next to the popup close it. Uses
// copyButton() and iconButton() from copy.js.
const corner = (pre, button) => {
  const buttons = document.createElement('div');
  buttons.className = 'code-buttons';
  buttons.append(copyButton('code', () => pre.textContent.trimEnd() + '\n'));
  buttons.append(button);
  return buttons;
};

// about 1px, but a whole number of screen pixels at any zoom; for the scrollbars
const setPx = () => {
  const ratio = devicePixelRatio;
  document.documentElement.style.setProperty('--px', `${Math.max(1, Math.round(ratio)) / ratio}px`);
};
addEventListener('resize', setPx); // zooming is a resize, too
setPx();

// A scrollbar that is easy to grab and the same in every browser, in place of the
// native one. It fills the blank line at the edge of the code; a press next to the
// thumb brings the thumb there.
const scrollbar = (pre, vertical) => {
  const [position, size, full, start, pointer] = vertical
    ? ['scrollTop', 'clientHeight', 'scrollHeight', 'top', 'clientY']
    : ['scrollLeft', 'clientWidth', 'scrollWidth', 'left', 'clientX'];
  const bar = document.createElement('div');
  bar.className = vertical ? 'scrollbar vertical' : 'scrollbar';
  bar.hidden = true; // until measured
  const thumb = document.createElement('div');
  bar.append(thumb);

  let track, length, hidden; // of the bar, of the thumb, and how much code is out of view
  const move = () => {
    // not translate, which browsers round to screen pixels apart from the track
    thumb.style[start] = `${pre[position] / hidden * (track - length)}px`;
  };
  const measure = () => {
    hidden = pre[full] - pre[size];
    bar.hidden = hidden < 2;
    if (bar.hidden) return;
    track = bar[size];
    length = Math.max(32, track * pre[size] / pre[full]);
    thumb.style[vertical ? 'height' : 'width'] = `${length}px`;
    move();
  };
  pre.addEventListener('scroll', () => bar.hidden || move(), { passive: true });
  new ResizeObserver(measure).observe(pre);

  let grab; // where on the thumb the pointer holds it
  const drag = (e) => {
    const offset = e[pointer] - bar.getBoundingClientRect()[start] - grab;
    pre[position] = offset / (track - length) * hidden;
  };
  bar.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    e.preventDefault(); // no text selection
    bar.setPointerCapture(e.pointerId);
    grab = e.target === thumb ? e[pointer] - thumb.getBoundingClientRect()[start] : length / 2;
    drag(e);
  });
  bar.addEventListener('pointermove', (e) => {
    if (bar.hasPointerCapture(e.pointerId)) drag(e);
  });
  return bar;
};

for (const pre of document.querySelectorAll('.text pre')) {
  const box = document.createElement('div');
  box.className = 'code';
  pre.replaceWith(box);

  const enlarge = iconButton('enlarge', 'Enlarge code', (e) => {
    const popup = document.createElement('dialog');
    popup.className = 'code code-popup';
    popup.setAttribute('aria-label', 'Code');
    const code = pre.cloneNode(true);
    popup.append(code, corner(code, iconButton('close', 'Close', () => popup.close())),
      scrollbar(code), scrollbar(code, true));
    // not inside the box, which would then count as hovered
    box.closest('.text').append(popup);

    // the code covers the whole popup, so only the backdrop hits the dialog itself
    popup.addEventListener('mousedown', (e) => {
      if (e.target === popup) popup.close();
    });
    popup.addEventListener('close', () => {
      popup.remove();
      enlarge.removeAttribute('aria-expanded');
      // the browser focuses the icon again, which would keep it visible after a
      // mouse click
      if (e.detail) enlarge.blur();
    });
    enlarge.setAttribute('aria-expanded', 'true'); // hides the icons of the box
    getSelection().removeAllRanges(); // or it can extend into the popup
    popup.showModal();
  });
  box.append(pre, corner(pre, enlarge), scrollbar(pre));
}
