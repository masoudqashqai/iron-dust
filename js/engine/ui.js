const symbols = {
  solo: '<path d="M7 2h6v2h2v5h-2v2H7V9H5V4h2zm-2 11h10v2h3v5H2v-5h3z"/>',
  coop: '<path d="M4 3h4v1h2v5H8v2H4V9H2V4h2zm9 1h4v1h2v4h-2v2h-4V9h-1V5h1zM3 13h7v2h2v5H0v-5h3zm10 0h5v2h2v5h-6v-6h-1z"/>',
  options: '<path fill-rule="evenodd" d="m8 1 4 0 1 3 2 1 3-1 2 4-2 2v2l2 2-2 4-3-1-2 1-1 3H8l-1-3-2-1-3 1-2-4 2-2v-2L0 8l2-4 3 1 2-1zm2 6a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/>',
  credits: '<path d="M3 2h14v18H3z M6 5v2h8V5zm0 5v1h8v-1zm0 3v1h6v-1zm0 3v1h5v-1z" fill-rule="evenodd"/>',
};
export const menuButton = (label, icon = '') => `<button class="menu-item" type="button"><span class="menu-inner">${icon ? `<svg class="menu-icon" viewBox="0 0 20 22" aria-hidden="true">${symbols[icon]}</svg>` : ''}<span class="menu-text">${label}</span></span></button>`;

export function buttonList(parent, selector, activate, initial = 0, onNavigate) {
  const buttons = [...parent.querySelectorAll(selector)];
  // A setting can also be a label wrapping a native volume slider.
  const controls = buttons.map(button => button.control ?? button);
  let index = initial;
  function set(n) {
    const previous = index;
    index = (n + buttons.length) % buttons.length;
    buttons.forEach((button, i) => button.classList.toggle('active', i === index));
    if (previous !== index) onNavigate?.();
  }
  buttons.forEach((button, i) => {
    // A row appearing under a stationary mouse must not steal keyboard selection.
    button.addEventListener('pointermove', () => set(i));
    controls[i].addEventListener('focus', () => set(i));
    if (controls[i] === button) button.addEventListener('click', () => activate(i));
  });
  set(initial);
  return {
    key(event) {
      if (['ArrowDown', 'KeyS', 'ArrowUp', 'KeyW'].includes(event.code)) {
        const step = ['ArrowDown', 'KeyS'].includes(event.code) ? 1 : -1;
        set(index + step);
        controls[index].focus({ preventScroll: true });
        return true;
      }
      if (['Enter', 'NumpadEnter', 'Space', 'KeyJ'].includes(event.code)) {
        if (!event.repeat && controls[index] === buttons[index]) activate(index);
        return true;
      }
      return false;
    },
  };
}

export const header = (kicker, title) => `<header class="scene-head"><div><p class="eyebrow section-kicker">${kicker}</p><h1 class="section-title">${title}</h1></div><button class="control back" type="button">‹ Back</button></header>`;
