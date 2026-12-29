const COLOR_KEYS = {
  'accent-color': '--col-accent',
  accent: '--col-accent',
  'heading-color': '--col-heading',
  heading: '--col-heading',
  'text-color': '--col-text',
  text: '--col-text',
  'bg-color': '--col-bg',
  background: '--col-bg',
};

function fixHex(val) {
  if (!val) return '';
  const trimmed = val.trim();
  if (/gradient\(/i.test(trimmed) || /^rgba?\(/i.test(trimmed)) return trimmed;
  const clean = trimmed.replace(/^#+/, '');
  return /^[0-9a-fA-F]{3,8}$/.test(clean) ? `#${clean}` : trimmed;
}

function fixSpacing(val) {
  if (!val) return '';
  return val
    .trim()
    .split(/\s+/)
    .map((part) => (/^-?\d+(\.\d+)?$/.test(part) ? `${part}px` : part))
    .join(' ');
}

function extractMergedSectionMetadata(block) {
  const section = block.closest('.section, .columns-container');
  let insideMetadata = false;

  [...block.children].forEach((row) => {
    const cells = [...row.children];
    const firstText = cells[0]?.textContent.trim().toLowerCase() || '';

    if (firstText === 'section-metadata') {
      insideMetadata = true;
      row.remove();
      return;
    }

    if (insideMetadata) {
      const val = cells[1]?.textContent.trim();
      if (section && firstText && val) {
        const camelKey = firstText.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
        section.dataset[camelKey] = val;
      }
      row.remove();
      return;
    }

    const cssVar = COLOR_KEYS[firstText];
    if (cssVar) {
      const val = cells[1]?.textContent.trim().replace(/;+$/, '');
      if (val) {
        block.style.setProperty(cssVar, val);
        if (section) section.style.setProperty(cssVar, val);
      }
      row.remove();
    }
  });
}

function applySectionMetadataVars(block) {
  const section = block.closest('.section, .columns-container');
  if (!section) return;

  const map = {
    background: [['--col-section-bg', '--col-bg'], fixHex],
    accentColor: [['--col-accent'], fixHex],
    headingColor: [['--col-heading-color', '--col-heading'], fixHex],
    headingAccentColor: [['--col-heading-accent-color', '--col-heading-accent'], fixHex],
    titleColor: [['--col-heading-color', '--col-heading'], fixHex],
    titleSize: [['--col-title-size'], fixSpacing],
    titleLineHeight: [['--col-title-line-height'], (v) => v.trim()],
    textColor: [['--col-text-color', '--col-text'], fixHex],
    textSize: [['--col-text-size'], fixSpacing],
    textLineHeight: [['--col-text-line-height'], (v) => v.trim()],
    imageRadius: [['--col-image-radius'], fixSpacing],
    imageWidth: [['--col-image-width'], fixSpacing],
    colWidth: [['--col-width'], fixSpacing],
    colGap: [['--col-gap'], fixSpacing],
    sectionPadding: [['--col-section-padding'], fixSpacing],
    sectionMargin: [['--col-section-margin'], fixSpacing],
    ctaBg: [['--col-cta-bg'], fixHex],
    ctaColor: [['--col-cta-color'], fixHex],
    ctaSize: [['--col-cta-size'], fixSpacing],
    ctaPadding: [['--col-cta-padding'], fixSpacing],
    ctaRadius: [['--col-cta-radius'], fixSpacing],
    ctaMargin: [['--cta-margin'], fixSpacing],
    dividerColor: [['--wb-divider-color', '--section-divider-color'], fixHex],
  };

  Object.entries(map).forEach(([dataKey, [cssVars, formatter]]) => {
    if (section.dataset[dataKey]) {
      const formatted = formatter(section.dataset[dataKey]);
      cssVars.forEach((cssVar) => {
        section.style.setProperty(cssVar, formatted);
        block.style.setProperty(cssVar, formatted);
      });
    }
  });
}

function applyChecklistMetadata(block) {
  if (!block.classList.contains('checklist')) return;
  const section = block.closest('.section, .columns-container');
  if (!section) return;

  const checklistMap = {
    background: ['--col-bg', fixHex],
    accentColor: ['--col-accent', fixHex],
    headingColor: ['--col-heading', fixHex],
    headingAccentColor: ['--col-heading-accent', fixHex],
    titleSize: ['--chk-title-size', fixSpacing],
    titleLineHeight: ['--chk-title-line-height', (v) => v.trim()],
    textColor: ['--col-text', fixHex],
    textSize: ['--chk-text-size', fixSpacing],
    textLineHeight: ['--chk-text-line-height', (v) => v.trim()],
    listTextColor: ['--chk-list-color', fixHex],
    listTextSize: ['--chk-list-size', fixSpacing],
    listLineHeight: ['--chk-list-line-height', (v) => v.trim()],
    colWidth: ['--chk-width', fixSpacing],
    colGap: ['--chk-col-gap', fixSpacing],
    gridColGap: ['--chk-grid-col-gap', fixSpacing],
    gridRowGap: ['--chk-grid-row-gap', fixSpacing],
    sectionPadding: ['--chk-section-padding', fixSpacing],
    sectionMargin: ['--chk-section-margin', fixSpacing],
  };

  Object.entries(checklistMap).forEach(([key, [cssVar, formatter]]) => {
    if (section.dataset[key]) {
      const formatted = formatter(section.dataset[key]);
      section.style.setProperty(cssVar, formatted);
      block.style.setProperty(cssVar, formatted);
    }
  });

  if (section.dataset.bulletType) {
    const rawType = section.dataset.bulletType.trim();
    const lower = rawType.toLowerCase();
    const presets = { check: 'check', arrow: '→', bullet: '•', x: '✕' };

    if (lower === 'check') {
      block.dataset.markerMode = 'check';
    } else {
      block.dataset.markerMode = 'glyph';
      const glyph = presets[lower] || rawType;
      block.style.setProperty('--chk-marker-glyph', `'${glyph.replace(/'/g, "\\'")}'`);
    }
  }
}

function initWhyBounteousVars(block) {
  if (!block.classList.contains('why-bounteous')) return;
  const section = block.closest('.section, .columns-container');
  if (!section) return;

  const wbMap = {
    background: ['--wb-bg', fixHex],
    headingColor: ['--wb-heading-color', fixHex],
    headingAccentColor: ['--wb-heading-accent', fixHex],
    titleSize: ['--wb-title-size', fixSpacing],
    titleLineHeight: ['--wb-title-line-height', (v) => v.trim()],
    textColor: ['--wb-text-color', fixHex],
    textSize: ['--wb-text-size', fixSpacing],
    textLineHeight: ['--wb-text-line-height', (v) => v.trim()],
    itemTextSize: ['--wb-item-size', fixSpacing],
    itemLineHeight: ['--wb-item-line-height', (v) => v.trim()],
    accentColor: ['--wb-accent-color', fixHex],
    colWidth: ['--wb-width', fixSpacing],
    sectionPadding: ['--wb-section-padding', fixSpacing],
    sectionMargin: ['--wb-section-margin', fixSpacing],
  };

  Object.entries(wbMap).forEach(([key, [cssVar, formatter]]) => {
    if (section.dataset[key]) {
      const formatted = formatter(section.dataset[key]);
      section.style.setProperty(cssVar, formatted);
      block.style.setProperty(cssVar, formatted);
    }
  });

  const heading = block.querySelector('h1, h2, h3');
  if (heading && !heading.querySelector('strong, .wb-accent')) {
    const words = heading.textContent.trim().split(/\s+/);
    if (words.length > 1) {
      const lastWord = words.pop();
      heading.innerHTML = `${words.join(' ')} <span class="wb-accent">${lastWord}</span>`;
    }
  }
}
function initPartnersColumns(block) {
  if (!block.classList.contains('partners')) return;
  const section = block.closest('.section, .columns-container');
  if (!section) return;

  const pMap = {
    background: ['--ptr-bg', fixHex],
    eyebrowColor: ['--ptr-eyebrow-color', fixHex],
    headingColor: ['--ptr-heading-color', fixHex],
    subheadColor: ['--ptr-subhead-color', fixHex],
    eyebrowSize: ['--ptr-eyebrow-size', fixSpacing], eyebrowWeight: ['--ptr-eyebrow-weight', (v) => v.trim()], eyebrowWeight: ['--ptr-eyebrow-weight', (v) => v.trim()], eyebrowWeight: ['--ptr-eyebrow-weight', (v) => v.trim()],
    headingSize: ['--ptr-heading-size', fixSpacing],
    headingWeight: ['--ptr-heading-weight', (v) => v.trim()],
    subheadSize: ['--ptr-subhead-size', fixSpacing],
    subheadWeight: ['--ptr-subhead-weight', (v) => v.trim()],
    textSize: ['--ptr-text-size', fixSpacing],
    textColor: ['--ptr-text-color', fixHex],
    logoMaxWidth: ['--ptr-logo-w', fixSpacing],
    logoMaxHeight: ['--ptr-logo-h', fixSpacing],
    logoGap: ['--ptr-logo-gap', fixSpacing],
    colWidth: ['--ptr-width', fixSpacing],
    sectionPadding: ['--ptr-padding', fixSpacing],
  };

  Object.entries(pMap).forEach(([key, [cssVar, formatter]]) => {
    if (section.dataset[key]) {
      const formatted = formatter(section.dataset[key]);
      section.style.setProperty(cssVar, formatted);
      block.style.setProperty(cssVar, formatted);
    }
  });

  if (block.dataset.partnersNormalized !== 'true') {
    block.dataset.partnersNormalized = 'true';
    const rows = [...block.children];
    const textCol = document.createElement('div');
    textCol.className = 'partners-text-col';
    const logoCol = document.createElement('div');
    logoCol.className = 'partners-logo-col';

    rows.forEach((row) => {
      [...row.children].forEach((cell) => {
        const pics = [...cell.querySelectorAll('picture, img')].filter(
          (el) => !(el.tagName === 'IMG' && el.closest('picture')),
        );

        if (pics.length > 0 && !cell.textContent.trim()) {
          pics.forEach((pic) => logoCol.append(pic));
        } else {
          pics.forEach((pic) => {
            const parentP = pic.closest('p, li');
            logoCol.append(pic);
            if (parentP && !parentP.textContent.trim()) parentP.remove();
          });

          [...cell.childNodes].forEach((node) => {
            if (node.nodeType === Node.TEXT_NODE && !node.textContent.trim()) return;
            if (node.nodeType === Node.ELEMENT_NODE && !node.textContent.trim()) return;
            textCol.append(node);
          });
        }
      });
    });

    const unifiedRow = document.createElement('div');
    unifiedRow.className = 'partners-unified-row';
    unifiedRow.append(textCol, logoCol);
    block.replaceChildren(unifiedRow);
  }

  const logoCol = block.querySelector('.partners-logo-col');
  if (logoCol) {
    const count = logoCol.querySelectorAll('picture, img').length;
    let gridCols = count <= 1 ? 1 : count <= 4 ? 2 : 3;
    if (section.dataset.logoCols && /^\d+$/.test(section.dataset.logoCols.trim())) {
      gridCols = Number(section.dataset.logoCols.trim());
    }
    logoCol.style.setProperty('--ptr-grid-cols', String(gridCols));
  }
}

function initMediaCardColumns(block) {
  if (!block.classList.contains('media-card')) return;
  const section = block.closest('.section, .columns-container');
  if (!section) return;

  const map = {
    background: ['--mc-bg', fixHex],
    cardBg: ['--mc-card-bg', fixHex],
    cardBorderColor: ['--mc-card-border', fixHex],
    cardRadius: ['--mc-radius', fixSpacing],
    cardPadding: ['--mc-card-padding', fixSpacing],
    colWidth: ['--mc-width', fixSpacing],
    colGap: ['--mc-gap', fixSpacing],
    sectionPadding: ['--mc-section-padding', fixSpacing],
    eyebrowColor: ['--mc-eyebrow-color', fixHex],
    eyebrowSize: ['--mc-eyebrow-size', fixSpacing],
    headingColor: ['--mc-heading-color', fixHex],
    titleSize: ['--mc-title-size', fixSpacing],
    titleLineHeight: ['--mc-title-line-height', (v) => v.trim()],
    textColor: ['--mc-text-color', fixHex],
    textSize: ['--mc-text-size', fixSpacing],
    textLineHeight: ['--mc-text-line-height', (v) => v.trim()],
    btnBg: ['--mc-btn-bg', fixHex],
    ctaBg: ['--mc-btn-bg', fixHex],
    ctaColor: ['--mc-cta-color', fixHex],
    ctaSize: ['--mc-cta-size', fixSpacing],
    ctaPadding: ['--mc-cta-padding', fixSpacing],
    ctaRadius: ['--mc-cta-radius', fixSpacing],
    ctaMargin: ['--mc-cta-margin', fixSpacing],
    imageFit: ['--mc-img-fit', (v) => v.trim()],
    imageGap: ['--mc-img-gap', fixSpacing],
  };

  Object.entries(map).forEach(([key, [cssVar, formatter]]) => {
    if (section.dataset[key]) {
      const formatted = formatter(section.dataset[key]);
      section.style.setProperty(cssVar, formatted);
      block.style.setProperty(cssVar, formatted);
    }
  });

  if (section.dataset.btnBorder) {
    const rawB = section.dataset.btnBorder.trim();
    const hasStyle = /\b(solid|dashed|dotted|double|groove|ridge|inset|outset|none)\b/i.test(rawB);
    const borderVal = hasStyle ? rawB : `1px solid ${fixHex(rawB)}`;
    section.style.setProperty('--mc-btn-border', borderVal);
    block.style.setProperty('--mc-btn-border', borderVal);
  }

  const row = block.firstElementChild;
  if (!row) return;
  [...row.children].forEach((col) => {
    if (col.querySelector('picture, img') && !col.textContent.trim()) {
      col.classList.add('media-card-img-col');
    } else {
      col.classList.add('media-card-text-col');
    }
  });
}

export default function decorate(block) {
  extractMergedSectionMetadata(block);
  applySectionMetadataVars(block);
  applyChecklistMetadata(block);
  initWhyBounteousVars(block);
  initPartnersColumns(block);
  initMediaCardColumns(block);

  const cols = block.firstElementChild ? [...block.firstElementChild.children] : [];
  if (cols.length) {
    block.classList.add(`columns-${cols.length}-cols`);
  }

  [...block.children].forEach((row) => {
    [...row.children].forEach((col) => {
      const pic = col.querySelector('picture');
      if (pic) {
        const picWrapper = pic.closest('div');
        if (picWrapper && picWrapper.children.length === 1) {
          picWrapper.classList.add('columns-img-col');
        }
      }
      col.querySelectorAll('a').forEach((a) => {
        a.classList.add('columns-cta');
      });
    });
  });

  if (block.classList.contains('checklist')) {
    const innerDiv = block.querySelector(':scope > div');
    if (innerDiv) innerDiv.classList.add('light-gray');
  }
}

function initOperationsCardGlow() {
  const cards = [...document.querySelectorAll('.columns.operations-card, .columns.platform-card')];
  if (!cards.length) return;

  const updateGlow = () => {
    const vh = window.innerHeight || 1;
    cards.forEach((card) => {
      const rect = card.getBoundingClientRect();
      const center = rect.top + rect.height / 2;
      const offset = Math.max(-1, Math.min(1, (center - vh / 2) / (vh / 2)));
      const intensity = Math.abs(offset) ** 1.4;
      const glowY = offset < 0 ? '0%' : '100%';

      card.style.setProperty('--edge-glow', intensity.toFixed(3));
      card.style.setProperty('--edge-glow-y', glowY);
    });
  };

  updateGlow();
  window.addEventListener('scroll', updateGlow, { passive: true });
  window.addEventListener('resize', updateGlow, { passive: true });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initOperationsCardGlow);
} else {
  initOperationsCardGlow();
}
