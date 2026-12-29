import { createOptimizedPicture } from '../../scripts/aem.js';

function buildCard(row) {
  const [imageCell, textCell] = row.children;
  const card = document.createElement('li');

  const img = imageCell.querySelector('img');
  if (img) {
    card.append(createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]));
  }

  const body = document.createElement('div');
  body.className = 'insights-body';

  const link = textCell.querySelector('a[href]');
  const lines = [...textCell.querySelectorAll('h1, h2, h3, h4, h5, h6, p')]
    .filter((el) => !el.querySelector('a') && el.textContent.trim());
  const name = lines.pop();
  const label = lines.shift();

  if (label) {
    const category = document.createElement('p');
    category.className = 'insights-category';
    category.textContent = label.textContent;
    body.append(category);
  }

  const title = document.createElement('h3');
  title.textContent = name ? name.textContent : '';
  body.append(title);

  if (link) {
    const more = document.createElement('a');
    more.className = 'insights-more';
    more.href = link.href;
    more.textContent = 'Read more';
    more.setAttribute('aria-label', `Read more: ${title.textContent}`);
    body.append(more);
  }

  card.append(body);
  return card;
}

// section-metadata keys, as they appear in section.dataset
const SETTINGS = [
  'eyebrowColor', 'eyebrowSize', 'eyebrowMargin', 'headerColor', 'headerAccentColor',
  'headerMargin', 'titleColor', 'titleSize', 'titleLineheight', 'titleJustify',
  'ctaColor', 'ctaSize', 'ctaMargin', 'buttonBorderColor', 'buttonBgColor',
  'buttonGlow', 'buttonBorderColorHover',
];

function applySettings(block) {
  const data = block.closest('.section').dataset;

  SETTINGS.forEach((key) => {
    let value = (data[key] || '').trim().replace(/;+$/, '');
    if (key.endsWith('Margin')) {
      // all zeros keeps the default spacing
      if (/^[0\s]*$/.test(value)) return;
      value = value.split(/\s+/).map((v) => (/^-?[\d.]+$/.test(v) ? `${v}px` : v)).join(' ');
    }
    if (!value) return;
    const name = key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
    block.style.setProperty(`--${name}`, value);
  });

  block.classList.toggle('no-card-animate', data.hoverAnimateCard === 'false');
  block.classList.toggle('no-button-animate', data.buttonAnimate === 'false');
}

export default function decorate(block) {
  applySettings(block);
  const header = document.createElement('div');
  header.className = 'insights-header';
  const footer = document.createElement('div');
  footer.className = 'insights-footer';
  const list = document.createElement('ul');

  [...block.children].forEach((row) => {
    if (row.children.length > 1 && row.querySelector('picture')) {
      list.append(buildCard(row));
      return;
    }
    // one-cell rows: above the cards is the header, below is the button
    const target = list.children.length ? footer : header;
    target.append(...row.firstElementChild.childNodes);
  });

  // a lone line of text may arrive without a paragraph around it
  [...header.childNodes]
    .filter((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim())
    .forEach((node) => {
      const p = document.createElement('p');
      node.replaceWith(p);
      p.append(node);
    });

  const button = footer.querySelector('a[href]');
  if (button) button.className = 'insights-button';

  block.replaceChildren(header, list, footer);
}