const SETTINGS = [
  'bgColor', 'textColor', 'textSize', 'ctaColor', 'ctaSize', 'ctaBackground', 'glowColor',
];

export default function decorate(block) {
  const data = block.closest('.section').dataset;
  SETTINGS.forEach((key) => {
    const value = (data[key] || '').trim().replace(/;+$/, '');
    const name = key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
    if (value) block.closest('.section').style.setProperty(`--sp-${name}`, value);
  });

  const cells = block.firstElementChild?.children;
  if (!cells || cells.length < 2) return;
  cells[0].className = 'spotlight-media';
  cells[1].className = 'spotlight-text';
}
