/* =========================================================
   1. Formatting & Mapping Helpers
   ========================================================= */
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

function fixGridColumns(val) {
  if (!val) return '';
  const trimmed = val.trim();
  return /^\d+$/.test(trimmed) ? `repeat(${trimmed}, 1fr)` : trimmed;
}

function fixBorder(val) {
  if (!val) return '';
  const trimmed = val.trim();
  const hasStyle = /\b(solid|dashed|dotted|double|groove|ridge|inset|outset|none)\b/i.test(trimmed);
  return hasStyle ? trimmed : `1px solid ${fixHex(trimmed)}`;
}

function fixVAlign(val) {
  if (!val) return '';
  const lower = val.trim().toLowerCase();
  const map = { top: 'flex-start', center: 'center', middle: 'center', bottom: 'flex-end', stretch: 'stretch' };
  return map[lower] || lower;
}

const trimVal = (v) => v.trim();

function applyVarMap(section, block, map) {
  Object.entries(map).forEach(([dataKey, [targets, formatter]]) => {
    if (!block.dataset[dataKey]) return;
    const formatted = formatter(block.dataset[dataKey]);
    const cssVars = Array.isArray(targets) ? targets : [targets];
    cssVars.forEach((cssVar) => {
      if (SECTION_KEYS.has(dataKey)) section.style.setProperty(cssVar, formatted);
      block.style.setProperty(cssVar, formatted);
    });
  });
}

/* =========================================================
   2. Unified Property Map (All Props + Legacy Aliases)
   ========================================================= */
const BASE_PROP_MAP = {
  // Background & Outer Section
  background: [['--col-section-bg', '--col-bg', '--chk-bg', '--wb-bg', '--ptr-bg', '--mc-bg'], fixHex],
  bgColor: [['--col-section-bg', '--col-bg'], fixHex],
  sectionPadding: [['--col-section-padding', '--chk-section-padding', '--wb-section-padding', '--ptr-padding', '--mc-section-padding'], fixSpacing],
  sectionMargin: [['--col-section-margin', '--chk-section-margin', '--wb-section-margin'], fixSpacing],

  // Containers (Height, Width, Margin, Padding, Alignment)
  containerWidth: [['--col-container-width', '--col-width', '--chk-width', '--wb-width', '--ptr-width', '--mc-width'], fixSpacing],
  maxWidth: [['--col-container-width', '--col-width', '--chk-width', '--wb-width', '--ptr-width', '--mc-width'], fixSpacing],
  colWidth: [['--col-container-width', '--col-width', '--chk-width', '--wb-width', '--ptr-width', '--mc-width'], fixSpacing],
  containerHeight: [['--col-container-height'], fixSpacing],
  minHeight: [['--col-container-height'], fixSpacing],
  containerMargin: [['--col-container-margin'], fixSpacing],
  containerPadding: [['--col-container-padding'], fixSpacing],
  columnGap: [['--col-gap', '--chk-col-gap', '--mc-gap'], fixSpacing],
  colGap: [['--col-gap', '--chk-col-gap', '--mc-gap'], fixSpacing],
  verticalAlign: [['--col-valign'], fixVAlign],
  cellValign: [['--col-valign'], fixVAlign],

  // Heading Text (Margin, Padding, Size, Color, Weight, Line-Height, Align)
  headingColor: [['--col-heading-color', '--col-heading', '--wb-heading-color', '--ptr-heading-color', '--mc-heading-color'], fixHex],
  headerColor: [['--col-heading-color', '--col-heading'], fixHex],
  titleColor: [['--col-heading-color', '--col-heading'], fixHex],
  headingHighlightColor: [['--col-heading-accent-color', '--col-heading-accent', '--wb-heading-accent'], fixHex],
  headingAccentColor: [['--col-heading-accent-color', '--col-heading-accent', '--wb-heading-accent'], fixHex],
  accentColor: [['--col-accent', '--wb-accent-color'], fixHex],
  headingSize: [['--col-heading-size', '--chk-title-size', '--wb-title-size', '--ptr-heading-size', '--mc-title-size'], fixSpacing],
  titleSize: [['--col-heading-size', '--chk-title-size', '--wb-title-size', '--mc-title-size'], fixSpacing],
  headingWeight: [['--col-heading-weight', '--ptr-heading-weight'], trimVal],
  headingLineHeight: [['--col-heading-line-height', '--col-title-line-height', '--chk-title-line-height', '--wb-title-line-height', '--mc-title-line-height'], trimVal],
  titleLineHeight: [['--col-title-line-height'], trimVal],
  headingMargin: [['--col-heading-margin'], fixSpacing],
  headingPadding: [['--col-heading-padding'], fixSpacing],
  headingAlign: [['--col-heading-justify'], trimVal],
  headingJustify: [['--col-heading-justify'], trimVal],

  // Subhead Text (Margin, Padding, Size, Color, Weight, Line-Height, Align)
  subheadColor: [['--col-subhead-color', '--ptr-subhead-color'], fixHex],
  subheadSize: [['--col-subhead-size', '--ptr-subhead-size'], fixSpacing],
  subheadWeight: [['--col-subhead-weight', '--ptr-subhead-weight'], trimVal],
  subheadLineHeight: [['--col-subhead-line-height'], trimVal],
  subheadMargin: [['--col-subhead-margin'], fixSpacing],
  subheadPadding: [['--col-subhead-padding'], fixSpacing],
  subheadAlign: [['--col-subhead-justify'], trimVal],

  // Body Text (Margin, Padding, Size, Color, Weight, Line-Height, Align)
  bodyColor: [['--col-text-color', '--col-text', '--wb-text-color', '--ptr-text-color', '--mc-text-color'], fixHex],
  textColor: [['--col-text-color', '--col-text', '--wb-text-color', '--ptr-text-color', '--mc-text-color'], fixHex],
  bodySize: [['--col-text-size', '--chk-text-size', '--wb-text-size', '--ptr-text-size', '--mc-text-size'], fixSpacing],
  textSize: [['--col-text-size', '--chk-text-size', '--wb-text-size', '--ptr-text-size', '--mc-text-size'], fixSpacing],
  bodyWeight: [['--col-text-weight'], trimVal],
  textWeight: [['--col-text-weight'], trimVal],
  bodyLineHeight: [['--col-text-line-height', '--chk-text-line-height', '--wb-text-line-height', '--mc-text-line-height'], trimVal],
  textLineHeight: [['--col-text-line-height', '--chk-text-line-height', '--wb-text-line-height', '--mc-text-line-height'], trimVal],
  bodyMargin: [['--col-text-margin'], fixSpacing],
  textPadding: [['--col-text-padding'], fixSpacing],
  bodyPadding: [['--col-text-padding'], fixSpacing],
  bodyAlign: [['--col-text-justify'], trimVal],
  textJustify: [['--col-text-justify'], trimVal],

  // Grid Container (grid-template-columns, Margin, Padding, Width, Gaps)
  gridColumns: [['--col-grid-columns', '--ptr-grid-cols'], fixGridColumns],
  gridTemplateColumns: [['--col-grid-columns'], fixGridColumns],
  gridWidth: [['--col-grid-width'], fixSpacing],
  gridMargin: [['--col-grid-margin'], fixSpacing],
  gridPadding: [['--col-grid-padding'], fixSpacing],
  gridColumnGap: [['--col-grid-col-gap', '--chk-grid-col-gap'], fixSpacing],
  gridColGap: [['--col-grid-col-gap', '--chk-grid-col-gap'], fixSpacing],
  itemColumnGap: [['--col-grid-col-gap', '--chk-grid-col-gap'], fixSpacing],
  gridRowGap: [['--col-grid-row-gap', '--chk-grid-row-gap'], fixSpacing],
  gridRowWidth: [['--col-grid-row-gap', '--chk-grid-row-gap'], fixSpacing],
  itemRowGap: [['--col-grid-row-gap', '--chk-grid-row-gap'], fixSpacing],
  gridAlign: [['--col-grid-justify', '--chk-grid-justify'], trimVal],
  gridJustify: [['--col-grid-justify', '--chk-grid-justify'], trimVal],

  // Individual Cells (Dimensions, Spacing & Card Styling)
  cellWidth: [['--col-cell-width'], fixSpacing],
  cellHeight: [['--col-cell-height'], fixSpacing],
  cellMargin: [['--col-cell-margin'], fixSpacing],
  cellPadding: [['--col-cell-padding'], fixSpacing],
  cellBg: [['--col-cell-bg'], fixHex],
  cellBorder: [['--col-cell-border'], fixBorder],
  cellRadius: [['--col-cell-radius'], fixSpacing],

  // Checklist Items & Checkmarks
  checkmarkColor: [['--chk-bullet-color'], fixHex],
  checklistColor: [['--chk-bullet-color'], fixHex],
  checkListColor: [['--chk-bullet-color'], fixHex],
  itemColor: [['--chk-list-color'], fixHex],
  listTextColor: [['--chk-list-color'], fixHex],
  itemSize: [['--chk-list-size', '--wb-item-size'], fixSpacing],
  listTextSize: [['--chk-list-size'], fixSpacing],
  itemLineHeight: [['--chk-list-line-height', '--wb-item-line-height'], trimVal],
  listLineHeight: [['--chk-list-line-height'], trimVal],

  imageWidth: [['--col-image-width'], fixSpacing],
  imageHeight: [['--col-image-height'], fixSpacing],
  imageRadius: [['--col-image-radius'], fixSpacing],
  imageOffset: [['--col-image-offset', '--col-image-offset-x'], fixSpacing],
  imageOffsetX: [['--col-image-offset-x'], fixSpacing],
  imageOffsetY: [['--col-image-offset-y'], fixSpacing],
  buttonBg: [['--col-cta-bg', '--mc-btn-bg'], fixHex],
  ctaBg: [['--col-cta-bg', '--mc-btn-bg'], fixHex],
  buttonColor: [['--col-cta-color', '--mc-cta-color'], fixHex],
  ctaColor: [['--col-cta-color', '--mc-cta-color'], fixHex],
  buttonSize: [['--col-cta-size', '--mc-cta-size'], fixSpacing],
  ctaSize: [['--col-cta-size', '--mc-cta-size'], fixSpacing],
  buttonPadding: [['--col-cta-padding', '--mc-cta-padding'], fixSpacing],
  ctaPadding: [['--col-cta-padding', '--mc-cta-padding'], fixSpacing],
  buttonRadius: [['--col-cta-radius', '--mc-cta-radius'], fixSpacing],
  ctaRadius: [['--col-cta-radius', '--mc-cta-radius'], fixSpacing],
  buttonMargin: [['--cta-margin', '--mc-cta-margin'], fixSpacing],
  ctaMargin: [['--cta-margin', '--mc-cta-margin'], fixSpacing],
  dividerColor: [['--wb-divider-color', '--section-divider-color'], fixHex],
};

/* =========================================================
   3. Metadata Extraction & Base Application
   ========================================================= */
const EXTRA_VARIANT_KEYS = new Set([
  'checkmarkStyle', 'bulletType',
  'eyebrowColor', 'eyebrowSize', 'eyebrowWeight',
  'logoMaxWidth', 'logoMaxHeight', 'logoGap', 'logoCols',
  'cardBg', 'cardBorderColor', 'cardRadius', 'cardPadding',
  'btnBg', 'btnBorder', 'imageFit', 'imageGap', 'imagePosition',
]);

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

    const rawVal = cells[1]?.textContent.trim().replace(/;+$/, '');
    const camelKey = firstText.replace(/-([a-z])/g, (_, c) => c.toUpperCase());

    if (insideMetadata) {
      if (section && firstText && rawVal) {
        section.dataset[camelKey] = rawVal;
      }
      row.remove();
      return;
    }

    // <-- Replace your old `if (firstText && rawVal && section)` block with these 5 lines:
    const isKnownProp = Object.hasOwn(BASE_PROP_MAP, camelKey) || EXTRA_VARIANT_KEYS.has(camelKey);
    if (!isKnownProp) return;
    if (rawVal) block.dataset[camelKey] = rawVal;
    row.remove();
  });

  if (!section) return;
  Object.entries(section.dataset).forEach(([key, value]) => {
    const isProp = Object.hasOwn(BASE_PROP_MAP, key) || EXTRA_VARIANT_KEYS.has(key);
    if (isProp && !block.dataset[key]) block.dataset[key] = value;
  });
}

// Only these also style the section around the block
const SECTION_KEYS = new Set(['background', 'bgColor', 'sectionPadding', 'sectionMargin']);

function applySectionMetadataVars(block) {
  const section = block.closest('.section, .columns-container');
  if (!section) return;
  applyVarMap(section, block, BASE_PROP_MAP);

  const offsetX = fixSpacing(block.getAttribute('data-image-offset-x') || block.getAttribute('data-image-offset') || '');
  const offsetY = fixSpacing(block.getAttribute('data-image-offset-y') || '');
  const textPad = fixSpacing(block.getAttribute('data-text-padding') || '');
  const imgRadius = fixSpacing(block.getAttribute('data-image-radius') || '');

  if (offsetX) {
    block.style.setProperty('--col-image-offset-x', offsetX);
  }
  if (offsetY) {
    block.style.setProperty('--col-image-offset-y', offsetY);
  }
  if (textPad) {
    block.style.setProperty('--col-text-padding', textPad);
  }
  if (imgRadius) {
    block.style.setProperty('--col-image-radius', imgRadius);
    block.querySelectorAll('.columns-img-col, picture, img').forEach((el) => {
      el.style.setProperty('border-radius', imgRadius, 'important');
      el.style.setProperty('overflow', 'hidden', 'important');
    });
  }
}
/* =========================================================
4. Variant Initializers
========================================================= */
function applyChecklistMetadata(block) {
  if (!block.classList.contains('checklist') && !block.classList.contains('checkboxes')) return;
  const section = block.closest('.section, .columns-container');
  if (!section) return;
  const markerRaw = block.dataset.checkmarkStyle || block.dataset.bulletType;
  if (markerRaw) {
    const rawType = markerRaw.trim();
    const lower = rawType.toLowerCase();
    const presets = {
      check: 'check',
      arrow: '→',
      bullet: '•',
      x: '✕',
    };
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
    eyebrowColor: ['--ptr-eyebrow-color', fixHex],
    eyebrowSize: ['--ptr-eyebrow-size', fixSpacing],
    eyebrowWeight: ['--ptr-eyebrow-weight', trimVal],
    logoMaxWidth: ['--ptr-logo-w', fixSpacing],
    logoMaxHeight: ['--ptr-logo-h', fixSpacing],
    logoGap: ['--ptr-logo-gap', fixSpacing],
  };
  applyVarMap(section, block, pMap);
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
    let gridCols = 3;
    if (count <= 1) {
      gridCols = 1;
    } else if (count <= 4) {
      gridCols = 2;
    }
    if (block.dataset.logoCols && /^\d+$/.test(block.dataset.logoCols.trim())) {
      gridCols = Number(block.dataset.logoCols.trim());
    }
    logoCol.style.setProperty('--ptr-grid-cols', String(gridCols));
  }
}
function initMediaCardColumns(block) {
  if (!block.classList.contains('media-card')) return;
  const section = block.closest('.section, .columns-container');
  if (!section) return;
  const map = {
    cardBg: ['--mc-card-bg', fixHex],
    cardBorderColor: ['--mc-card-border', fixHex],
    cardRadius: ['--mc-radius', fixSpacing],
    cardPadding: ['--mc-card-padding', fixSpacing],
    eyebrowColor: ['--mc-eyebrow-color', fixHex],
    eyebrowSize: ['--mc-eyebrow-size', fixSpacing],
    btnBg: ['--mc-btn-bg', fixHex],
    imageFit: ['--mc-img-fit', trimVal],
    imageGap: ['--mc-img-gap', fixSpacing],
  };
  applyVarMap(section, block, map);
  if (block.dataset.btnBorder) {
    const borderVal = fixBorder(block.dataset.btnBorder);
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
/* =========================================================
5. Main Block Decorator & Card Edge Glow
========================================================= */
export default function decorate(block) {
  const slug = window.location.pathname.replace(/^\/|\/$/g, '').split('/').pop() || 'home';
  block.classList.add(`page-${slug}`);
  block.classList.add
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
  if (block.classList.contains('checklist') || block.classList.contains('checkboxes')) {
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