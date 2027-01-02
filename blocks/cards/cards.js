import { createOptimizedPicture } from '../../scripts/aem.js';

function fixColor(val) {
  if (!val) return '';
  const trimmed = val.trim().replace(/;+$/, '');
  if (/gradient\(/i.test(trimmed) || /^rgba?\(/i.test(trimmed)) return trimmed;
  const clean = trimmed.replace(/^#+/, '');
  return /^[0-9a-fA-F]{3,8}$/.test(clean) ? `#${clean}` : trimmed;
}

function fixUnit(val) {
  if (!val) return '';
  const trimmed = val.trim().replace(/;+$/, '');
  return /^-?\d+(\.\d+)?$/.test(trimmed) ? `${trimmed}px` : trimmed;
}

function fixSpacing(val) {
  if (!val) return '';
  return val
    .trim()
    .replace(/;+$/, '')
    .split(/\s+/)
    .map((p) => (/^-?\d+(\.\d+)?$/.test(p) ? `${p}px` : p))
    .join(' ');
}

function fixGlowPosition(val) {
  if (!val) return '';
  const lower = val.trim().toLowerCase().replace(/;+$/, '');
  const presets = {
    left: '15% 50%',
    right: '85% 50%',
    upper: '50% 10%',
    top: '50% 10%',
    lower: '50% 90%',
    bottom: '50% 90%',
    'upper-left': '15% 10%',
    'top-left': '15% 10%',
    'upper-right': '85% 10%',
    'top-right': '85% 10%',
    'lower-left': '15% 90%',
    'bottom-left': '15% 90%',
    'lower-right': '85% 95%',
    'bottom-right': '85% 95%',
    center: '50% 50%',
  };
  return presets[lower] || lower;
}

function splitLines(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('br').forEach((br) => br.replaceWith('\n'));
  doc.querySelectorAll('p, div, h1, h2, h3, h4, h5, h6, li').forEach((el) => el.append('\n'));
  return doc.body.textContent
    .split('\n')
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

const STYLE_KEYS = {
  background: ['--ss-bg', fixColor],
  'bg-color': ['--ss-bg', fixColor],
  'glow-color': ['--ss-glow-primary', fixColor],
  'glow-primary': ['--ss-glow-primary', fixColor],
  'glow-secondary': ['--ss-glow-secondary', fixColor],
  'card-glow-color': ['--card-glow-color', fixColor],
  'hover-glow-color': ['--card-glow-color', fixColor],
  'glow-position': ['--card-glow-pos', fixGlowPosition],
  'card-glow-position': ['--card-glow-pos', fixGlowPosition],
  'eyebrow-color': ['--ss-eyebrow-color', fixColor],
  'eyebrow-size': ['--ss-eyebrow-size', fixUnit],
  'heading-color': ['--ss-heading-color', fixColor],
  'heading-accent-color': ['--ss-heading-accent', fixColor],
  'heading-size': ['--ss-heading-size', fixUnit],
  'heading-line-height': ['--ss-heading-lh', (v) => v.trim().replace(/;+$/, '')],
  'gallery-description-color': ['--card-gallery-desc-color', fixColor],
  'gallery-description-size': ['--card-gallery-desc-size', fixUnit],
  'title-size': ['--card-title-size', fixUnit],
  'header-size': ['--card-title-size', fixUnit],
  'title-color': ['--card-title-color', fixColor],
  'header-color': ['--card-title-color', fixColor],
  'title-weight': ['--card-title-weight', (v) => v.trim().replace(/;+$/, '')],
  'header-weight': ['--card-title-weight', (v) => v.trim().replace(/;+$/, '')],
  'title-line-height': ['--card-title-lh', (v) => v.trim().replace(/;+$/, '')],
  'header-line-height': ['--card-title-lh', (v) => v.trim().replace(/;+$/, '')],
  'title-margin': ['--card-title-margin', fixSpacing],
  'header-margin': ['--card-title-margin', fixSpacing],
  'title-padding': ['--card-title-padding', fixSpacing],
  'header-padding': ['--card-title-padding', fixSpacing],
  'title-align': ['--card-title-align', (v) => v.trim().toLowerCase().replace(/;+$/, '')],
  'header-align': ['--card-title-align', (v) => v.trim().toLowerCase().replace(/;+$/, '')],
  'title-letter-spacing': ['--card-title-ls', fixUnit],
  'header-letter-spacing': ['--card-title-ls', fixUnit],
  'title-transform': ['--card-title-transform', (v) => v.trim().toLowerCase().replace(/;+$/, '')],
  'header-transform': ['--card-title-transform', (v) => v.trim().toLowerCase().replace(/;+$/, '')],
  'description-size': ['--card-text-size', fixUnit],
  'text-size': ['--card-text-size', fixUnit],
  'description-color': ['--card-text-color', fixColor],
  'text-color': ['--card-text-color', fixColor],
  'description-weight': ['--card-text-weight', (v) => v.trim().replace(/;+$/, '')],
  'text-weight': ['--card-text-weight', (v) => v.trim().replace(/;+$/, '')],
  'description-line-height': ['--card-text-lh', (v) => v.trim().replace(/;+$/, '')],
  'text-line-height': ['--card-text-lh', (v) => v.trim().replace(/;+$/, '')],
  'description-margin': ['--card-text-margin', fixSpacing],
  'text-margin': ['--card-text-margin', fixSpacing],
  'description-padding': ['--card-text-padding', fixSpacing],
  'text-padding': ['--card-text-padding', fixSpacing],
  'description-align': ['--card-text-align', (v) => v.trim().toLowerCase().replace(/;+$/, '')],
  'text-align': ['--card-text-align', (v) => v.trim().toLowerCase().replace(/;+$/, '')],
  'description-letter-spacing': ['--card-text-ls', fixUnit],
  'text-letter-spacing': ['--card-text-ls', fixUnit],
  'description-transform': ['--card-text-transform', (v) => v.trim().toLowerCase().replace(/;+$/, '')],
  'text-transform': ['--card-text-transform', (v) => v.trim().toLowerCase().replace(/;+$/, '')],
  'cta-color': ['--card-cta-color', fixColor],
  'cta-size': ['--card-cta-size', fixUnit],
  'container-min-height': ['--card-container-min-height', fixUnit],
  'container-padding': ['--card-container-padding', fixSpacing],
  'card-width': ['--cards-width', fixUnit],
  'card-radius': ['--cards-radius', fixUnit],
  'card-gap': ['--cards-gap', fixSpacing],
};

function injectHeaderFromMeta(block, section, metaText) {
  if (!section) return;

  let wrapper = section.querySelector('.default-content-wrapper');
  if (!wrapper) {
    wrapper = document.createElement('div');
    wrapper.className = 'default-content-wrapper';
    const cardsWrapper = block.closest('.cards-wrapper') || block;
    section.insertBefore(wrapper, cardsWrapper);
  }

  wrapper.querySelectorAll('p, h1, h2, h3').forEach((el) => {
    if (!el.textContent.trim()) el.remove();
  });

  if (metaText.headerRow) {
    const cells = Array.from(metaText.headerRow.children).filter((c) => c.textContent.trim());
    const lines = splitLines(cells.map((c) => c.innerHTML).join('<br>'));

    if (lines.length >= 2) {
      const p = document.createElement('p');
      p.textContent = lines[0];
      wrapper.prepend(p);

      const h2 = document.createElement('h2');
      h2.textContent = lines.slice(1).join(' ');
      wrapper.append(h2);
    } else if (lines.length === 1) {
      const h2 = document.createElement('h2');
      h2.textContent = lines[0];
      wrapper.append(h2);
    }
    metaText.headerRow.remove();
    return;
  }

  if (metaText.eyebrow) {
    const p = document.createElement('p');
    p.textContent = metaText.eyebrow;
    wrapper.prepend(p);
  }

  if (metaText.heading) {
    const h2 = document.createElement('h2');
    if (metaText.headingAccent && metaText.heading.includes(metaText.headingAccent)) {
      const [before, ...rest] = metaText.heading.split(metaText.headingAccent);
      if (before) h2.append(document.createTextNode(before));
      const strong = document.createElement('strong');
      strong.textContent = metaText.headingAccent;
      h2.append(strong);
      if (rest.length) h2.append(document.createTextNode(rest.join(metaText.headingAccent)));
    } else {
      h2.textContent = metaText.heading;
    }
    wrapper.append(h2);
  }

  if (metaText.descriptions?.length) {
    metaText.descriptions.forEach((descText) => {
      descText.split(/\n+/).map((s) => s.trim()).filter(Boolean).forEach((line) => {
        const p = document.createElement('p');
        p.className = 'cards-gallery-description';
        p.textContent = line;
        wrapper.append(p);
      });
    });
  }
}

function applyCustomValue(block, section, rawKey, rawVal, metaText) {
  const key = rawKey?.trim().toLowerCase().replace(/[:;]+$/, '') || '';
  const val = rawVal?.replace(/\s+/g, ' ').trim().replace(/;+$/, '');
  if (!key || !val) return;

  if (key === 'eyebrow') {
    metaText.eyebrow = val;
    return;
  }
  if (key === 'heading' || key === 'section-heading') {
    metaText.heading = val;
    return;
  }
  if (key === 'heading-accent' || key === 'heading-accent-text') {
    metaText.headingAccent = val;
    return;
  }
  if (key === 'description' || key === 'subhead' || key === 'intro') {
    metaText.descriptions = metaText.descriptions || [];
    metaText.descriptions.push(rawVal.trim());
    return;
  }
  if (key === 'show-learn-more' || key === 'show-cta') {
    const show = ['true', 'yes', '1', 'always'].includes(val.toLowerCase());
    block.dataset.showLearnMore = show ? 'true' : 'false';
    return;
  }

  if (key === 'glow-color') {
    const color = fixColor(val);
    block.style.setProperty('--card-glow-color', color);
    if (section) section.style.setProperty('--card-glow-color', color);
  }

  if (key === 'container-justify-text' || key === 'justify-text' || key === 'text-align') {
    const align = val.toLowerCase();
    if (['left', 'right', 'center'].includes(align)) {
      const flexAlign = align === 'right' ? 'flex-end' : align === 'center' ? 'center' : 'flex-start';
      block.style.setProperty('--card-text-align', align);
      block.style.setProperty('--card-text-flex-align', flexAlign);
      if (section) {
        section.style.setProperty('--card-text-align', align);
        section.style.setProperty('--card-text-flex-align', flexAlign);
      }
    }
    return;
  }

  const entry = STYLE_KEYS[key];
  if (entry) {
    const [cssVar, formatter] = entry;
    const formatted = formatter(val);
    block.style.setProperty(cssVar, formatted);
    if (section) section.style.setProperty(cssVar, formatted);
  }
}
function applyCardConfig(block) {
  const section = block.closest('.section, .cards-container');
  const metaText = {};

  if (section) {
    Object.entries(section.dataset).forEach(([camelKey, val]) => {
      const kebabKey = camelKey.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
      applyCustomValue(block, section, kebabKey, val, metaText);
    });
  }

  const isTextOnlyVariant = block.classList.contains('services')
    || block.classList.contains('industries')
    || block.classList.contains('offerings') || block.classList.contains('solutions');

  const rows = Array.from(block.children);
  const contentRows = [];
  let inMergedMeta = false;

  rows.forEach((row) => {
    const cells = Array.from(row.children);
    const firstCellText = cells.at(0)?.textContent.trim().toLowerCase().replace(/[:;]+$/, '') || '';

    if (firstCellText === 'section-metadata' || firstCellText === 'sections-metadata') {
      inMergedMeta = true;
      row.remove();
      return;
    }

    if (inMergedMeta) {
      applyCustomValue(block, section, firstCellText, cells.at(1)?.textContent, metaText);
      row.remove();
      return;
    }

    const isConfig = firstCellText === 'justify-text'
      || firstCellText === 'container-justify-text'
      || firstCellText === 'text-align'
      || firstCellText === 'eyebrow'
      || firstCellText === 'heading'
      || firstCellText === 'section-heading'
      || firstCellText === 'heading-accent'
      || firstCellText === 'heading-accent-text'
      || firstCellText === 'description'
      || firstCellText === 'subhead'
      || firstCellText === 'intro'
      || firstCellText === 'show-learn-more'
      || firstCellText === 'show-cta'
      || Boolean(STYLE_KEYS[firstCellText]);

    if (isConfig && cells.length >= 2) {
      applyCustomValue(block, section, firstCellText, cells.at(1)?.textContent, metaText);
      row.remove();
    } else if (!isTextOnlyVariant && contentRows.length === 0 && cells.length === 1 && !row.querySelector('picture, img') && row.textContent.trim()) {
      metaText.headerRow = row;
    } else if (row.textContent.trim() || row.querySelector('picture, img')) {
      contentRows.push(row);
    }
  });

  injectHeaderFromMeta(block, section, metaText);
  return contentRows;
}

export default function decorate(block) {
  if (block.dataset.decorated === 'true') return;
  block.dataset.decorated = 'true';

  const contentRows = applyCardConfig(block);
  const ul = document.createElement('ul');

  contentRows.forEach((row) => {
    const li = document.createElement('li');
    const cols = Array.from(row.children);

    const imgCol = cols.find((col) => col.querySelector('picture, img'));
    if (imgCol) {
      const imgWrap = document.createElement('div');
      imgWrap.className = 'cards-card-image';
      const pic = imgCol.querySelector('picture');
      const img = imgCol.querySelector('img');
      if (pic) imgWrap.append(pic);
      else if (img) imgWrap.append(img);
      li.append(imgWrap);
    }

    const textCols = cols.filter((col) => col !== imgCol);
    const body = document.createElement('div');
    body.className = 'cards-card-body';

    const textGroup = document.createElement('div');
    textGroup.className = 'cards-card-text-group';

    let ctaEl = null;
    const lines = [];

    textCols.forEach((col) => {
      const link = col.querySelector('a[href]');
      if (link) {
        ctaEl = document.createElement('a');
        ctaEl.href = link.href;
        ctaEl.className = 'cards-card-cta';
        ctaEl.textContent = link.textContent.replace(/→/g, '').trim() || 'Learn more';
      }

      const rawLines = splitLines(col.innerHTML);

      rawLines.forEach((txt) => {
        if (/^(learn\s*more|see\s*how)/i.test(txt)) {
          if (!ctaEl) {
            ctaEl = document.createElement('span');
            ctaEl.className = 'cards-card-cta';
            ctaEl.textContent = 'Learn more';
          }
        } else if (!lines.some((existing) => existing.toLowerCase() === txt.toLowerCase())) {
          lines.push(txt);
        }
      });
    });

    if (lines.length > 0) {
      const titleEl = document.createElement('h3');
      titleEl.className = 'cards-card-title';
      titleEl.textContent = lines.at(0);
      textGroup.append(titleEl);
    }

    if (lines.length > 1) {
      const descEl = document.createElement('p');
      descEl.className = 'cards-card-description';
      descEl.textContent = lines.slice(1).join(' ');
      textGroup.append(descEl);
    }

    body.append(textGroup);

    if (ctaEl) {
      body.append(ctaEl);
      if (ctaEl.tagName === 'A') {
        li.classList.add('has-cta');
        li.addEventListener('click', (e) => {
          if (!e.target.closest('a')) ctaEl.click();
        });
      }
    }

    li.append(body);
    ul.append(li);
  });

  const section = block.closest('.section') || block.parentElement;
  const anchor = block.closest('.cards-wrapper') || block;
  const hasExistingHeader = section?.querySelector('.default-content-wrapper :is(h1, h2, h3)');
  const isDefaultCards = block.classList.length === 2
    && block.classList.contains('cards')
    && block.classList.contains('block');

  if (section && !section.querySelector('.cards-section-header') && !hasExistingHeader && isDefaultCards) {
    const eyebrowText = section.dataset.eyebrow || block.dataset.eyebrow || 'SOLUTIONS';
    const headingText = section.dataset.heading || block.dataset.heading || 'Enterprise AI solutions for organizations at every stage of adoption';
    const accentText = section.dataset.headingAccent || block.dataset.headingAccent || 'Enterprise AI solutions';

    const header = document.createElement('div');
    header.className = 'cards-section-header';

    const p = document.createElement('p');
    p.className = 'cards-eyebrow';
    p.textContent = eyebrowText;
    header.append(p);

    const h2 = document.createElement('h2');
    h2.className = 'cards-heading';
    if (accentText && headingText.includes(accentText)) {
      const [before, ...rest] = headingText.split(accentText);
      if (before) h2.append(document.createTextNode(before));
      const strong = document.createElement('strong');
      strong.textContent = accentText;
      h2.append(strong);
      if (rest.length) h2.append(document.createTextNode(rest.join(accentText)));
    } else {
      h2.textContent = headingText;
    }
    header.append(h2);
    anchor.before(header);
  }

  ul.querySelectorAll('picture > img').forEach((img) => {
    img.closest('picture').replaceWith(
      createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]),
    );
  });

  block.replaceChildren(ul);
}
