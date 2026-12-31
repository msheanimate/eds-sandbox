const SETTINGS = ['background-color', 'text-color', 'text-size'];

const clean = (el) => el.textContent.trim().toLowerCase().replace(/:$/, '');

export default function decorate(block) {
  const bar = document.createElement('div');
  bar.className = 'site-banner announcement-bar';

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
        bar.style.setProperty(`--bar-${key}`, value);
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
  const section = block.closest('.section');
  const wrapper = block.parentElement;
  wrapper.style.display = 'none';
  if (section.children.length === 1) section.style.display = 'none';
  // let the menu re-check its position
  window.dispatchEvent(new Event('scroll'));
}
