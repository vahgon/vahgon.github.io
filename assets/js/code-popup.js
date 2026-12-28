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

for (const pre of document.querySelectorAll('.text pre')) {
  const box = document.createElement('div');
  box.className = 'code';
  pre.replaceWith(box);

  const enlarge = iconButton('enlarge', 'Enlarge code', (e) => {
    const popup = document.createElement('dialog');
    popup.className = 'code code-popup';
    popup.setAttribute('aria-label', 'Code');
    const code = pre.cloneNode(true);
    popup.append(code, corner(code, iconButton('close', 'Close', () => popup.close())));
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
  box.append(pre, corner(pre, enlarge));
}
