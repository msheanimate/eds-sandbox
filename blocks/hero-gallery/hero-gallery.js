const VALID_LOCATIONS = new Set([
  'top-left',
  'top-right',
  'bottom-left',
  'bottom-right',
  'top',
  'bottom',
  'left',
  'right',
]);

function fixColor(val) {
  if (!val) return '';
  const trimmed = val.trim();
  if (/gradient\(/i.test(trimmed) || /^rgba?\(/i.test(trimmed)) return trimmed;
  const clean = trimmed.replace(/^#+/, '');
  return /^[0-9a-fA-F]{3,8}$/.test(clean) ? `#${clean}` : trimmed;
}

function fixUnit(val) {
  if (!val) return '';
  const trimmed = val.trim();
  return /^\d+(\.\d+)?$/.test(trimmed) ? `${trimmed}px` : trimmed;
}

function fixSpacing(val) {
  if (!val) return '';
  return val
    .trim()
    .split(/\s+/)
    .map((p) => (/^-?\d+(\.\d+)?$/.test(p) ? `${p}px` : p))
    .join(' ');
}

function applyHeroGalleryMetadata(block) {
  const section = block.closest('.section');
  if (!section) return;

  const metaMap = {
    background: ['--hg-bg', fixColor],
    headingColor: ['--hg-heading-color', fixColor], eyebrowColor: ['--hg-eyebrow-color', fixColor], eyebrowSize: ['--hg-eyebrow-size', fixUnit], eyebrowWeight: ['--hg-eyebrow-weight', (v) => v.trim()],
    headingAccentColor: ['--hg-accent-color', fixColor],
    titleSize: ['--hg-title-size', fixUnit],
    titleLineHeight: ['--hg-title-line-height', (v) => v.trim()],
    ctaColor: ['--hg-cta-color', fixColor],
    ctaSize: ['--hg-cta-size', fixUnit],
    dotColor: ['--hg-dot-color', fixColor],
    announcementBg: ['--hg-ann-bg', fixColor],
    announcementColor: ['--hg-ann-color', fixColor],
    minHeight: ['--hg-min-height', fixUnit],
    height: ['--hg-min-height', fixUnit],
    overlay: ['--hg-overlay', (v) => v.trim()],
    arrowSize: ['--hg-arrow-size', fixUnit],
    arrowColor: ['--hg-arrow-color', fixColor],
    arrowMargin: ['--hg-arrow-margin', fixSpacing],
    arrowGap: ['--hg-arrow-gap', fixSpacing],
  };
  Object.entries(metaMap).forEach(([key, [cssVar, formatter]]) => {
    if (section.dataset[key]) {
      const val = formatter(section.dataset[key]);
      section.style.setProperty(cssVar, val);
      block.style.setProperty(cssVar, val);
    }
  });

  const { dataset } = section;
  const rawOffset = dataset.textOffset || dataset.contentOffset;
  if (rawOffset) {
    const parts = rawOffset
      .trim()
      .split(/\s+/)
      .map((p) => (/^-?\d+(\.\d+)?$/.test(p) ? `${p}px` : p));
    block.style.setProperty('--hg-text-offset-x', parts[0] || '0px');
    block.style.setProperty('--hg-text-offset-y', parts[1] || '0px');
  }

  if (dataset.textOffsetX) {
    block.style.setProperty('--hg-text-offset-x', fixSpacing(dataset.textOffsetX));
  }
  if (dataset.textOffsetY) {
    block.style.setProperty('--hg-text-offset-y', fixSpacing(dataset.textOffsetY));
  }


  const rawH = null;
  if (rawH) {
    const h = fixUnit(rawH);
    block.style.setProperty('min-height', h, 'important');
    const slidesBox = block.querySelector('.hg-slides');
    if (slidesBox) slidesBox.style.setProperty('min-height', h, 'important');
    block.querySelectorAll('.hg-slide').forEach((s) => {
      s.style.setProperty('min-height', h, 'important');
    });
  }

  const fallbackLoc = (dataset.tickerPosition || dataset.tickerLocation || '')
    .trim()
    .toLowerCase();
  const dotsLoc = (dataset.dotsLocation || dataset.dotsPosition || fallbackLoc)
    .trim()
    .toLowerCase();
  const linesLoc = (dataset.linesLocation || dataset.linesPosition || fallbackLoc)
    .trim()
    .toLowerCase();
  const arrowLoc = (dataset.arrowLocation || dataset.arrowPosition || '')
    .trim()
    .toLowerCase();

  if (VALID_LOCATIONS.has(dotsLoc)) block.dataset.dotsLocation = dotsLoc;
  if (VALID_LOCATIONS.has(linesLoc)) block.dataset.linesLocation = linesLoc;
  if (VALID_LOCATIONS.has(arrowLoc)) block.dataset.arrowLocation = arrowLoc;

  const rawTicker = (dataset.tickerStyle || dataset.tickers || '')
    .trim()
    .toLowerCase();
  if (rawTicker.includes('minimal')) {
    block.dataset.linesMinimal = 'true';
  }

  const rawDetails = (dataset.showSlideDetails || dataset.slideDetails || '')
    .trim()
    .toLowerCase();
  if (['false', '0', 'no', 'hide'].includes(rawDetails)) {
    block.dataset.showSlideDetails = 'false';
  } else if (['true', '1', 'yes', 'show'].includes(rawDetails)) {
    block.dataset.showSlideDetails = 'true';
  }
}
export default function decorate(block) {
  const section = block.closest('.section');
  const rawRows = [...block.children];
  if (!rawRows.length) return;

  const rows = [];
  let inMergedMeta = false;
  rawRows.forEach((row) => {
    const cells = [...row.children];
    const key = cells[0]?.textContent.trim().toLowerCase() || '';
    if (key === 'section-metadata') {
      inMergedMeta = true;
      return;
    }
    if (inMergedMeta) {
      const val = cells[1]?.textContent.trim();
      if (section && key && val) {
        const camel = key.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
        section.dataset[camel] = val;
      }
      return;
    }
    if (!row.querySelector('picture, img') && !row.textContent.trim()) return;
    rows.push(row);
  });

  applyHeroGalleryMetadata(block);
  if (!rows.length) return;

  let announcementEl = null;
  const firstCells = [...rows[0].children];
  const firstHasImg = Boolean(rows[0].querySelector('picture, img'));
  const secondCellEmpty = !firstCells[1] || !firstCells[1].textContent.trim();

  if (!firstHasImg && secondCellEmpty && rows.length > 1) {
    rows.shift();
    announcementEl = document.createElement('div');
    announcementEl.className = 'hg-announcement';
    const annInner = document.createElement('div');
    annInner.className = 'hg-announcement-pill';

    [...firstCells[0].childNodes].forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE && !node.textContent.trim()) return;
      annInner.append(node);
    });

    annInner.querySelectorAll('a').forEach((a) => {
      a.classList.remove('button');
      a.className = 'hg-ann-link';
      const p = a.closest('p');
      if (p) p.classList.remove('button-container');
    });

    announcementEl.append(annInner);
  }

  const slidesContainer = document.createElement('div');
  slidesContainer.className = 'hg-slides';

  const navRail = document.createElement('div');
  navRail.className = 'hg-nav-rail';
  navRail.setAttribute('role', 'tablist');
  navRail.setAttribute('aria-label', 'Hero slides');

  const navLine = document.createElement('span');
  navLine.className = 'hg-nav-line';
  navRail.append(navLine);

  const bottomTabs = document.createElement('div');
  bottomTabs.className = 'hg-bottom-tabs';

  const slides = [];
  const dots = [];
  const tabs = [];

  rows.forEach((row, index) => {
    const cells = [...row.children];
    const slide = document.createElement('div');
    slide.className = 'hg-slide';
    if (index === 0) slide.classList.add('is-active');
    slide.setAttribute('aria-hidden', index === 0 ? 'false' : 'true');

    const imgCell = cells.find((c) => c.querySelector('picture, img'));
    const textCell = cells.find((c) => c !== imgCell) || cells[0];

    const mediaWrap = document.createElement('div');
    mediaWrap.className = 'hg-media';
    if (imgCell) {
      const pic = imgCell.querySelector('picture') || imgCell.querySelector('img');
      if (pic) mediaWrap.append(pic);
    }

    const innerWrap = document.createElement('div');
    innerWrap.className = 'hg-inner';
    const contentWrap = document.createElement('div');
    contentWrap.className = 'hg-content';

    if (textCell && textCell !== imgCell) {
      [...textCell.childNodes].forEach((node) => {
        if (node.nodeType === Node.TEXT_NODE && !node.textContent.trim()) return;
        contentWrap.append(node);
      });
    } else if (textCell === imgCell) {
      [...textCell.childNodes].forEach((node) => {
        if (node.nodeType === Node.TEXT_NODE && !node.textContent.trim()) return;
        if (node.nodeType === Node.ELEMENT_NODE && node.querySelector?.('picture, img')) return;
        contentWrap.append(node);
      });
    }

    contentWrap.querySelectorAll('a').forEach((a) => {
      a.classList.remove('button');
      a.className = 'hg-cta';
      a.textContent = a.textContent.replace(/⇨/g, '').trim();
      const pWrap = a.closest('p, h1, h2, h3, h4');
      if (pWrap && pWrap !== contentWrap) {
        pWrap.classList.remove('button-container');
        pWrap.querySelectorAll('br').forEach((br) => br.remove());
        contentWrap.append(a);
      }
    });

    let titleEl = contentWrap.querySelector('h1, h2, h3, h4');
    if (!titleEl) {
      titleEl = [...contentWrap.querySelectorAll('p')].find((p) => !p.querySelector('a.hg-cta'));
    }
    if (titleEl) {
      titleEl.classList.add('hg-title');
      if (!contentWrap.querySelector('.hg-cta')) {
        const extraP = [...contentWrap.querySelectorAll('p')].find((p) => p !== titleEl && p.textContent.trim());
        if (extraP) {
          extraP.classList.add('hg-cta');
          extraP.textContent = extraP.textContent.replace(/⇨/g, '').trim();
        } else if (titleEl.querySelector('br')) {
          const nodes = [...titleEl.childNodes];
          const lastBrIdx = nodes.map((n) => n.nodeName).lastIndexOf('BR');
          if (lastBrIdx > -1) {
            const ctaNodes = nodes.slice(lastBrIdx + 1);
            nodes.slice(lastBrIdx).forEach((n) => n.remove());
            const ctaText = ctaNodes.map((n) => n.textContent).join('').replace(/⇨/g, '').trim();
            if (ctaText) {
              const ctaSpan = document.createElement('span');
              ctaSpan.className = 'hg-cta';
              ctaSpan.textContent = ctaText;
              contentWrap.append(ctaSpan);
            }
          }
        }
      }
    }

    const headingText = titleEl?.textContent.trim() || `Slide ${index + 1}`;

    innerWrap.append(contentWrap);
    slide.append(mediaWrap, innerWrap);
    slidesContainer.append(slide);
    slides.push(slide);

    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'hg-dot';
    if (index === 0) dot.classList.add('is-active');
    dot.setAttribute('aria-label', `Go to slide ${index + 1}: ${headingText}`);
    dot.setAttribute('aria-selected', index === 0 ? 'true' : 'false');
    dots.push(dot);
    navRail.append(dot);

    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'hg-tab';
    if (index === 0) tab.classList.add('is-active');

    const track = document.createElement('span');
    track.className = 'hg-tab-track';
    const fill = document.createElement('span');
    fill.className = 'hg-tab-fill';
    track.append(fill);

    const idxSpan = document.createElement('span');
    idxSpan.className = 'hg-tab-index';
    idxSpan.textContent = `0${index + 1}`;

    const titleSpan = document.createElement('span');
    titleSpan.className = 'hg-tab-title';
    titleSpan.textContent = headingText;

    tab.append(track, idxSpan, titleSpan);
    tabs.push(tab);
    bottomTabs.append(tab);
  });
  const ds = section?.dataset || {};
  const rawTicker = (ds.tickerStyle || ds.tickers || 'arrows').trim().toLowerCase();

  const showArrows = rawTicker.includes('arrow') || rawTicker === 'all';
  const showRail = rawTicker.includes('rail')
    || rawTicker.includes('dot')
    || rawTicker === 'both'
    || rawTicker === 'all';
  const showLines = rawTicker.includes('line')
    || rawTicker.includes('tab')
    || rawTicker === 'both'
    || rawTicker === 'all';
  const arrowPos = (ds.arrowLocation || ds.arrowPosition || 'bottom-left')
    .trim()
    .toLowerCase();

  const arrowBar = document.createElement('div');
  arrowBar.className = 'hg-arrow-bar';
  const arrowInner = document.createElement('div');
  arrowInner.className = 'hg-arrow-inner';

  const prevBtn = document.createElement('button');
  prevBtn.type = 'button';
  prevBtn.className = 'hg-arrow-btn hg-prev';
  prevBtn.setAttribute('aria-label', 'Previous slide');
  prevBtn.textContent = '←';

  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'hg-arrow-btn hg-next';
  nextBtn.setAttribute('aria-label', 'Next slide');
  nextBtn.textContent = '→';

  arrowInner.append(prevBtn, nextBtn);
  arrowBar.append(arrowInner);

  block.dataset.tickerStyle = rawTicker;
  block.dataset.arrowPosition = arrowPos;
  block.replaceChildren();

  if (announcementEl) block.append(announcementEl);
  if (slides.length > 1 && showArrows && arrowPos === 'top-left') block.append(arrowBar);
  block.append(slidesContainer);
  if (slides.length > 1 && showArrows && arrowPos !== 'top-left') block.append(arrowBar);

  if (slides.length > 1) {
    if (showRail) block.append(navRail);
    if (showLines) block.append(bottomTabs);
  }

  applyHeroGalleryMetadata(block);

  let current = 0;
  let timer = null;

  const rawAuto = ds.autoplay?.trim().toLowerCase();
  let delay = 6000;
  if (rawAuto === 'off' || rawAuto === '0') {
    delay = 0;
  } else if (rawAuto && /^\d+$/.test(rawAuto)) {
    delay = Number(rawAuto);
  }

  if (delay > 0) {
    block.style.setProperty('--hg-autoplay-duration', `${delay}ms`);
  }

  const goToSlide = (idx) => {
    current = (idx + slides.length) % slides.length;
    slides.forEach((s, i) => {
      const active = i === current;
      s.classList.toggle('is-active', active);
      s.setAttribute('aria-hidden', active ? 'false' : 'true');
    });
    dots.forEach((d, i) => {
      const active = i === current;
      d.classList.toggle('is-active', active);
      d.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    tabs.forEach((t, i) => {
      const active = i === current;
      const fill = t.querySelector('.hg-tab-fill');
      t.classList.remove('is-active');
      if (fill) {
        fill.style.animation = 'none';
        fill.getBoundingClientRect();
        fill.style.animation = '';
      }
      if (active) {
        t.classList.add('is-active');
      }
    });
  };

  const resetAutoplay = () => {
    if (timer) clearInterval(timer);
    if (delay > 0 && slides.length > 1) {
      timer = setInterval(() => goToSlide(current + 1), delay);
    }
  };

  

  prevBtn.addEventListener('click', () => {
    goToSlide(current - 1);
    resetAutoplay();
  });

  nextBtn.addEventListener('click', () => {
    goToSlide(current + 1);
    resetAutoplay();
  });

  dots.forEach((dot, idx) => {
    dot.addEventListener('click', () => {
      goToSlide(idx);
      resetAutoplay();
    });
  });

  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => {
      goToSlide(idx);
      resetAutoplay();
    });
  });

  block.setAttribute('tabindex', '0');
  block.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      goToSlide(current + 1);
      resetAutoplay();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      goToSlide(current - 1);
      resetAutoplay();
    }
  });

  block.addEventListener('mouseenter', () => {
    if (timer) clearInterval(timer);
    block.classList.add('is-paused');
  });

  block.addEventListener('mouseleave', () => {
    block.classList.remove('is-paused');
    resetAutoplay();
  });

  resetAutoplay();
}

