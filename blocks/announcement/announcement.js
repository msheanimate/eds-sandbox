const SETTINGS = ['background', 'background-color', 'text-color', 'text-size'];

const clean = (el) => el.textContent.trim().toLowerCase().replace(/:$/, '');

export default function decorate(block) {
  const bar = document.createElement('div');
  bar.className = 'site-banner announcement-bar';
  [...block.classList]
    .filter((cls) => cls !== 'announcement-bar' && cls !== 'block')
    .forEach((cls) => bar.classList.add(cls));

  const section = block.closest('.section');
  if (section) {
    [...section.classList]
      .filter((cls) => !['section', 'announcement-bar-container'].includes(cls))
      .forEach((cls) => bar.classList.add(cls));
  }

  // read cells in order, so side-by-side and stacked tables both work
  const cells = [...block.querySelectorAll(':scope > div > div')]
    .filter((cell) => cell.textContent.trim());

  for (let i = 0; i < cells.length; i += 1) {
    const cell = cells[i];
    const key = clean(cell);
    if (SETTINGS.includes(key)) {
      const next = cells[i + 1];
      // an empty setting is followed by another setting name, not a value
      if (next && !SETTINGS.includes(clean(next))) {
        let value = next.textContent.trim().replace(/;+$/, '');
        if (key === 'text-size' && /^[\d.]+$/.test(value)) value = `${value}px`;
        if ((key === 'background' || key === 'background-color' || key === 'text-color') && /^[0-9a-fA-F]{3,8}$/.test(value)) {
          value = `#${value}`;
        }
        const cssProp = key === 'background' ? 'background-color' : key;
        bar.style.setProperty(`--bar-${cssProp}`, value);
        i += 1;
      }
    } else if (key !== 'text') {
      if (cell.querySelector(':scope > p')) bar.append(...cell.children);
      else {
        const p = document.createElement('p');
        p.append(...cell.childNodes);
        bar.append(p);
      }
    }
  }

  bar.querySelectorAll('a').forEach((a) => { a.className = ''; });
  document.querySelector('.site-banner')?.remove();
  document.body.prepend(bar);

  // hide the table; hide the section too only if nothing else is in it
  const wrapper = block.parentElement;
  wrapper.style.display = 'none';
  if (section.children.length === 1) section.style.display = 'none';
  // let the menu re-check its position
  window.dispatchEvent(new Event('scroll'));
}
