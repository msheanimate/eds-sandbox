import { createOptimizedPicture } from '../../scripts/aem.js';

function normalizeColor(val) {
  if (!val) return '';
  const trimmed = val.trim();
  return /^[0-9a-fA-F]{3,8}$/.test(trimmed) ? `#${trimmed}` : trimmed;
}

export default function decorate(block) {
  const section = block.closest('.section');

  // Apply section-metadata styling variables if present
  if (section) {
    const styleMap = {
      background: '--cards-section-bg',
      titleColor: '--cards-title-color',
      titleSize: '--cards-title-size',
      titleLineHeight: '--cards-title-line-height',
      textColor: '--cards-text-color',
      textSize: '--cards-text-size',
      textLineHeight: '--cards-text-line-height',
      ctaBg: '--cards-cta-bg',
      ctaColor: '--cards-cta-color',
    };

    Object.entries(styleMap).forEach(([dataKey, cssVar]) => {
      const rawVal = section.dataset[dataKey];
      if (rawVal) {
        const isColor = dataKey.toLowerCase().includes('color')
          || dataKey === 'background'
          || dataKey === 'ctaBg';
        section.style.setProperty(cssVar, isColor ? normalizeColor(rawVal) : rawVal.trim());
      }
    });
  }

  const ul = document.createElement('ul');

  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    const cols = [...row.children];

    // Supports both 3-col (Title | Body | Image/CTA) and 4-col (Image | Title | Body | CTA)
    const firstHasPic = cols[0]?.querySelector('picture, img');

    if (firstHasPic) {
      cols.forEach((div) => {
        if (div.children.length === 1 && div.querySelector('picture')) {
          div.className = 'cards-card-image';
        } else if (div.textContent.trim() || div.querySelector('a, picture, img')) {
          div.className = 'cards-card-body';
        }
        if (div.className) li.append(div);
      });
    } else {
      const [titleCol, bodyCol, extraCol] = cols;

      if (extraCol && extraCol.querySelector('picture, img')) {
        extraCol.className = 'cards-card-image';
        li.append(extraCol);
      }

      const bodyWrap = document.createElement('div');
      bodyWrap.className = 'cards-card-body';

      if (titleCol && titleCol.textContent.trim()) {
        const heading = document.createElement('h3');
        heading.className = 'cards-card-title';
        heading.innerHTML = titleCol.innerHTML.trim();
        bodyWrap.append(heading);
      }

      if (bodyCol && bodyCol.textContent.trim()) {
        const desc = document.createElement('div');
        desc.className = 'cards-card-text';
        desc.innerHTML = bodyCol.innerHTML.trim();
        bodyWrap.append(desc);
      }

      if (extraCol && !extraCol.querySelector('picture, img') && extraCol.textContent.trim()) {
        extraCol.className = 'cards-card-cta';
        bodyWrap.append(extraCol);
      }

      li.append(bodyWrap);
    }

    ul.append(li);
  });

  ul.querySelectorAll('picture > img').forEach((img) => {
    img.closest('picture').replaceWith(
      createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]),
    );
  });

  block.replaceChildren(ul);
}

// Ensure section-metadata data attributes always bind to CSS custom properties
document.querySelectorAll('main .section').forEach((sec) => {
  if (!sec.querySelector('.cards.arc-pillars')) return;

  const fixHex = (val) => {
    if (!val) return '';
    const clean = val.trim().replace(/^#+/, '');
    return /^[0-9a-fA-F]{3,8}$/.test(clean) ? `#${clean}` : val.trim();
  };

  const map = {
    background: ['--cards-section-bg', true],
    headingColor: ['--cards-heading-color', true],
    headingAccentColor: ['--cards-heading-accent-color', true],
    titleColor: ['--cards-title-color', true],
    titleSize: ['--cards-title-size', false],
    titleLineHeight: ['--cards-title-line-height', false],
    textColor: ['--cards-text-color', true],
    textSize: ['--cards-text-size', false],
    textLineHeight: ['--cards-text-line-height', false],
    ctaBg: ['--cards-cta-bg', true],
    ctaColor: ['--cards-cta-color', true],
  };

  Object.entries(map).forEach(([key, [cssVar, isColor]]) => {
    if (sec.dataset[key]) {
      sec.style.setProperty(cssVar, isColor ? fixHex(sec.dataset[key]) : sec.dataset[key].trim());
    }
  });
});

