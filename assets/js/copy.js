// Icon buttons for code blocks (code-popup.js), and the email address in the footer.
const icons = {
  copy: 'M4.5 4.5h6v6h-6zM2.5 7.5h-1v-6h6v1',
  copied: 'M1.5 6.5l3 3 6-7',
  enlarge: 'M1.5 4.5v-3h3M7.5 1.5h3v3M10.5 7.5v3h-3M4.5 10.5h-3v-3',
  close: 'M1.5 1.5l8 8M9.5 1.5l-8 8',
};

const setIcon = (button, name, label) => {
  button.setAttribute('aria-label', label);
  const size = name === 'close' ? 11 : 12;
  button.innerHTML = `<svg class="${name}" viewBox="0 0 ${size} ${size}" fill="none" stroke="currentColor" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
};

const iconButton = (name, label, onClick) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'icon-button';
  setIcon(button, name, label);
  button.addEventListener('click', onClick);
  return button;
};

// Empty where copying is not possible: browsers allow it only on https or localhost
const copyButton = (what, text) => {
  if (!navigator.clipboard) return '';
  let timer;
  const button = iconButton('copy', `Copy ${what}`, async () => {
    try {
      await navigator.clipboard.writeText(text());
    } catch {
      return; // the icon only changes if it worked
    }
    setIcon(button, 'copied', 'Copied');
    clearTimeout(timer);
    timer = setTimeout(() => setIcon(button, 'copy', `Copy ${what}`), 1500);
  });
  return button;
};

// The email address in the footer is a button that copies it. The page only ever
// contains the spelled-out address, to keep it from crawlers: the real one is put
// together on a click and goes nowhere but the clipboard.
const email = document.querySelector('#footer .email');
if (email && navigator.clipboard) {
  const text = email.textContent.trim();
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'email';
  button.textContent = text;
  email.replaceWith(button);

  let timer;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(
        text.replace(/\s*\[at\]\s*/, '\x40').replace(/\s*\(dot\)\s*/g, '.'));
    } catch {
      return;
    }
    button.style.minWidth = `${button.offsetWidth}px`; // same size with the shorter text
    button.textContent = 'copied to clipboard';
    button.classList.add('copied');
    clearTimeout(timer);
    timer = setTimeout(() => {
      button.textContent = text;
      button.classList.remove('copied');
    }, 1500);
  });
}
