const SETTINGS = [
  'background', 'bgColor', 'lineColor', 'textColor', 'textSize', 'textWeight', 'textPadding', 'textMargin',
  'headingColor', 'headingAccentColor', 'headingSize', 'headingWeight', 'headingPadding',
  'headingMargin',
];

export default function decorate(block) {
  const section = block.closest('.section');
  SETTINGS.forEach((key) => {
    let value = (section.dataset[key] || '').trim().replace(/;+$/, '');
    if (!value) return;
    // add px to bare numbers in sizes and spacing
    if (/(Size|Padding|Margin)$/.test(key)) {
      value = value.split(/\s+/).map((v) => (/^-?[\d.]+$/.test(v) ? `${v}px` : v)).join(' ');
    }
    if (key.endsWith('Color') || key === 'background') {
      const hex = value.replace(/^#+/, '');
      if (/^[0-9a-fA-F]{3,8}$/.test(hex)) value = `#${hex}`;
    }
    const mappedKey = key === 'background' ? 'bgColor' : key;
    const name = mappedKey.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
    section.style.setProperty(`--vp-${name}`, value);
  });

  block.classList.toggle('has-accent', Boolean((section.dataset.headingAccentColor || '').trim()));

  const [top, ...rows] = block.children;
  if (!top) return;
  top.className = 'value-props-top';

  // with nothing bolded, the last word of the heading gets the heavy accent style
  const heading = top.querySelector('h1, h2, h3');
  if (heading && !heading.querySelector('strong')) {
    const words = heading.textContent.trim().split(/\s+/);
    if (words.length > 1) {
      const strong = document.createElement('strong');
      strong.textContent = words.pop();
      heading.replaceChildren(`${words.join(' ')} `, strong);
    }
  }

  // every filled cell below the first row is one column
  const list = document.createElement('ul');
  rows.flatMap((row) => [...row.children])
    .filter((cell) => cell.textContent.trim())
    .forEach((cell) => {
      const item = document.createElement('li');
      item.append(...cell.childNodes);
      list.append(item);
    });

  block.replaceChildren(top, list);
}
