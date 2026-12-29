import { createOptimizedPicture } from '../../scripts/aem.js';

function fixColor(val) {
  if (!val) return '';
  const trimmed = val.trim().replace(/;+$/, '');
  if (trimmed.toLowerCase() === 'none') return 'transparent';
  if (/gradient\(/i.test(trimmed) || /^rgba?\(/i.test(trimmed)) return trimmed;
  const clean = trimmed.replace(/^#+/, '');
  return /^[0-9a-fA-F]{3,8}$/.test(clean) ? `#${clean}` : trimmed;
}

function fixUnit(val) {
  if (!val) return '';
  const trimmed = val.trim().replace(/;+$/, '');
  return /^-?\d+(\.\d+)?$/.test(trimmed) ? `${trimmed}px` : trimmed;
}

function fixBlurAmount(val) {
  if (!val) return '';
  const trimmed = val.trim().replace(/;+$/, '');
  return /^-?\d*\.?\d+$/.test(trimmed) ? `${trimmed}px` : trimmed;
}

function fixZoom(val) {
  if (!val) return '';
  const trimmed = val.trim().replace(/;+$/, '');
  if (trimmed.endsWith('%')) {
    const pct = parseFloat(trimmed);
    return Number.isNaN(pct) ? '1.04' : `${1 + pct / 100}`;
  }
  const num = parseFloat(trimmed);
  if (Number.isNaN(num)) return '1.04';
  return num >= 1 ? `${num}` : `${1 + num}`;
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

function hexToRgba(colorVal, opacityVal) {
  const raw = (colorVal || '#ffffff').trim().replace(/;+$/, '');
  const opStr = String(opacityVal ?? '75%').trim().replace(/;+$/, '');
  let pct = 75;
  if (opStr.endsWith('%')) {
    const parsed = parseFloat(opStr);
    if (!Number.isNaN(parsed)) pct = Math.min(100, Math.max(0, parsed));
  } else {
    const num = parseFloat(opStr);
    if (!Number.isNaN(num)) pct = num <= 1 ? Math.round(num * 100) : Math.min(100, Math.max(0, num));
  }
  const normalizedColor = fixColor(raw);
  return `color-mix(in srgb, ${normalizedColor} ${pct}%, transparent)`;
}

const STYLE_KEYS = {
  background: ['--ic-bg', fixColor],
  'bg-color': ['--ic-bg', fixColor],
  'eyebrow-color': ['--ic-eyebrow-color', fixColor],
  'eyebrow-size': ['--ic-eyebrow-size', fixUnit],
  'heading-color': ['--ic-heading-color', fixColor],
  'heading-accent-color': ['--ic-heading-accent', fixColor],
  'accent-color': ['--ic-heading-accent', fixColor],
  'heading-size': ['--ic-heading-size', fixUnit],
  'description-color': ['--ic-desc-color', fixColor],
  'description-size': ['--ic-desc-size', fixUnit],
  'cta-gradient': ['--ic-cta-bg', fixColor],
  'cta-background': ['--ic-cta-bg', fixColor],
  'cta-bg': ['--ic-cta-bg', fixColor],
  'cta-color': ['--ic-cta-color', fixColor],
  'cta-size': ['--ic-cta-size', fixUnit],
  'text-margin': ['--ic-text-margin', fixSpacing],
  'text-padding': ['--ic-text-padding', fixSpacing],
  'card-width': ['--ic-card-width', fixUnit],
  'card-height': ['--ic-card-height', fixUnit],
  'card-radius': ['--ic-card-radius', fixUnit],
  'card-gap': ['--ic-card-gap', fixUnit],
  'card-bg': ['--ic-card-bg', fixColor],
  'card-title-color': ['--ic-card-title-color', fixColor],
  'card-title-size': ['--ic-card-title-size', fixUnit],
  'card-subtitle-color': ['--ic-card-subtitle-color', fixColor],
  'card-subtitle-size': ['--ic-card-subtitle-size', fixUnit],
  'card-detail-color': ['--ic-card-detail-color', fixColor],
  'card-detail-size': ['--ic-card-detail-size', fixUnit],
  'card-text-color': ['--ic-card-detail-color', fixColor],
  'card-text-size': ['--ic-card-detail-size', fixUnit],
  'card-cta-color': ['--ic-card-cta-color', fixColor],
  'card-cta-size': ['--ic-card-cta-size', fixUnit],
  'hover-blur': ['--ic-hover-blur', fixBlurAmount],
  'card-hover-blur-amount': ['--ic-hover-blur', fixBlurAmount],
  'hover-overlay': ['--ic-hover-overlay', fixColor],
  'card-hover-zoom': ['--ic-card-hover-zoom', fixZoom],
  'card-gradient': ['--ic-card-gradient', fixColor],
  'card-gradient-stop': ['--ic-card-gradient-stop', (v) => {
    const t = v.trim().replace(/;+$/, '');
    return /^\d+(\.\d+)?$/.test(t) ? `${t}%` : t;
  }],
};

function parseBool(val) {
  const v = val.trim().toLowerCase();
  return !['false', '0', 'no', 'off', 'hide', 'hidden'].includes(v);
}

function applyMetaEntry(block, section, key, rawVal, valCell, meta) {
  const cleanKey = key.trim().toLowerCase().replace(/[:;]+$/, '');
  const val = rawVal?.trim().replace(/;+$/, '');
  if (!cleanKey || !val) return false;

  if (cleanKey === 'eyebrow') {
    meta.eyebrow = val;
    return true;
  }
  if (cleanKey === 'heading' || cleanKey === 'header') {
    meta.heading = val;
    return true;
  }
  if (cleanKey === 'heading-accent' || cleanKey === 'header-accent' || cleanKey === 'accent') {
    meta.headingAccent = val;
    return true;
  }
  if (cleanKey === 'description') {
    meta.description = val;
    return true;
  }
  if (cleanKey === 'cta') {
    const link = valCell?.querySelector('a[href]');
    meta.ctaText = (link ? link.textContent : val).trim();
    meta.ctaHref = link ? link.href : meta.ctaHref;
    return true;
  }
  if (cleanKey === 'cta-link' || cleanKey === 'cta-url') {
    meta.ctaHref = val;
    return true;
  }
  if (cleanKey === 'controls' || cleanKey === 'show-controls') {
    meta.showControls = parseBool(val);
    return true;
  }
  if (cleanKey === 'autoplay') {
    meta.autoplay = parseBool(val);
    return true;
  }
  if (cleanKey === 'slide-timer' || cleanKey === 'timer' || cleanKey === 'autoplay-speed' || cleanKey === 'speed') {
    const num = parseFloat(val);
    if (!Number.isNaN(num) && num > 0) {
      meta.autoplaySpeed = num < 100 ? Math.round(num * 1000) : Math.round(num);
    }
    return true;
  }
  if (cleanKey === 'card-hover-blur-color') {
    meta.hoverBlurColor = val;
    return true;
  }
  if (cleanKey === 'card-hover-blur-opacity') {
    meta.hoverBlurOpacity = val;
    return true;
  }

  const styleDef = STYLE_KEYS[cleanKey];
  if (styleDef) {
    const [cssVar, formatter] = styleDef;
    const formatted = formatter(val);
    block.style.setProperty(cssVar, formatted);
    if (section) section.style.setProperty(cssVar, formatted);
    return true;
  }

  return false;
}
export default function decorate(block) {
  const section = block.closest('.section');
  const meta = {
    eyebrow: 'INDUSTRIES',
    heading: 'Deep Industry Specialization',
    headingAccent: 'Specialization',
    description: '',
    ctaText: 'See the industries we serve',
    ctaHref: '#',
    showControls: true,
    autoplay: true,
    autoplaySpeed: 4500,
    hoverBlurColor: '',
    hoverBlurOpacity: '',
  };

    const candidateSections = [section].filter(Boolean);
  candidateSections.forEach((sec) => {
    Object.entries(sec.dataset).forEach(([camelKey, val]) => {
      const kebabKey = camelKey.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
      applyMetaEntry(block, section, kebabKey, val, null, meta);
    });
  });

  const rows = [...block.children];
  const cardRows = [];
  let inMergedMeta = false;

  rows.forEach((row) => {
    const cells = [...row.children];
    const key = cells[0]?.textContent.trim().toLowerCase().replace(/[:;]+$/, '') || '';
    const valCell = cells[1];

    if (key === 'section-metadata' || key === 'sections-metadata') {
      inMergedMeta = true;
      return;
    }

    if (inMergedMeta) {
      applyMetaEntry(block, section, key, valCell?.textContent, valCell, meta);
      return;
    }

    if (cells.length >= 2 && !row.querySelector('picture, img')) {
      const matched = applyMetaEntry(block, section, key, valCell?.textContent, valCell, meta);
      if (matched) return;
    }

    if (row.querySelector('picture, img')) {
      cardRows.push(row);
    }
  });

  if (section) {
    const hexClass = [...section.classList].find((cls) => /^(?:bg-)?[0-9a-fA-F]{3,8}$/.test(cls));
    if (hexClass) {
      applyMetaEntry(block, section, 'bg-color', hexClass.replace(/^bg-/, ''), null, meta);
    }
    const rawBg = (block.style.getPropertyValue('--ic-bg') || '').trim();
    const finalBg = !rawBg || rawBg === 'transparent' || rawBg === 'none' ? '#0a111d' : rawBg;
    section.style.setProperty('background', finalBg, 'important');
    section.style.setProperty('background-color', finalBg, 'important');
    section.scrollLeft = 0;
  }

  if (meta.hoverBlurColor || meta.hoverBlurOpacity) {
    const solidColor = fixColor(meta.hoverBlurColor || '#ffffff');
    const overlayRgba = hexToRgba(solidColor, meta.hoverBlurOpacity || '75%');
    block.style.setProperty('--ic-hover-solid', solidColor);
    block.style.setProperty('--ic-hover-overlay', overlayRgba);
    if (section) {
      section.style.setProperty('--ic-hover-solid', solidColor);
      section.style.setProperty('--ic-hover-overlay', overlayRgba);
    }
  }

  if (!meta.showControls) {
    meta.autoplay = true;
  }

  const leftCol = document.createElement('div');
  leftCol.className = 'ic-intro';

  if (meta.eyebrow) {
    const eyebrowEl = document.createElement('p');
    eyebrowEl.className = 'ic-eyebrow';
    eyebrowEl.textContent = meta.eyebrow;
    leftCol.append(eyebrowEl);
  }

  if (meta.heading) {
    const headingEl = document.createElement('h2');
    headingEl.className = 'ic-heading';
    if (meta.headingAccent && meta.heading.includes(meta.headingAccent)) {
      const [before, ...rest] = meta.heading.split(meta.headingAccent);
      if (before) headingEl.append(document.createTextNode(before));
      const strong = document.createElement('strong');
      strong.textContent = meta.headingAccent;
      headingEl.append(strong);
      if (rest.length) headingEl.append(document.createTextNode(rest.join(meta.headingAccent)));
    } else {
      headingEl.textContent = meta.heading;
    }
    leftCol.append(headingEl);
  }

  if (meta.description) {
    const descEl = document.createElement('p');
    descEl.className = 'ic-description';
    descEl.textContent = meta.description;
    leftCol.append(descEl);
  }

  if (meta.ctaText) {
    const ctaBtn = document.createElement('a');
    ctaBtn.className = 'ic-cta';
    ctaBtn.href = meta.ctaHref;
    ctaBtn.textContent = meta.ctaText;
    leftCol.append(ctaBtn);
  }

  const rightCol = document.createElement('div');
  rightCol.className = 'ic-carousel-col';

  const track = document.createElement('ul');
  track.className = 'ic-track';

  cardRows.forEach((row) => {
    const li = document.createElement('li');
    li.className = 'ic-card';
    const cols = [...row.children];
    const imgCol = cols.find((c) => c.querySelector('picture, img'));
    const textCol = cols.find((c) => c !== imgCol);

    if (imgCol) {
      const imgWrap = document.createElement('div');
      imgWrap.className = 'ic-card-image';
      const pic = imgCol.querySelector('picture');
      const img = imgCol.querySelector('img');
      if (pic) imgWrap.append(pic);
      else if (img) imgWrap.append(img);
      li.append(imgWrap);
    }

    if (textCol) {
      const cardLink = textCol.querySelector('a[href]');
      const body = document.createElement('div');
      body.className = 'ic-card-body';

      const lines = [];
      textCol.innerHTML
        .replace(/<\/(p|div|h[1-6]|li)>/gi, '\n')
        .replace(/<br\s*\/?>/gi, '\n')
        .split('\n')
        .map((chunk) => {
          const tmp = document.createElement('div');
          tmp.innerHTML = chunk;
          return tmp.textContent.replace(/\s+/g, ' ').trim();
        })
        .filter(Boolean)
        .forEach((txt) => {
          if (!/^learn\s*more/i.test(txt) && !lines.some((existing) => existing.toLowerCase() === txt.toLowerCase())) {
            lines.push(txt);
          }
        });

      if (lines[0]) {
        const title = document.createElement('h3');
        title.className = 'ic-card-title';
        title.textContent = lines[0];
        body.append(title);
      }
      if (lines[1]) {
        const sub = document.createElement('p');
        sub.className = 'ic-card-subtitle';
        sub.textContent = lines[1];
        body.append(sub);
      }

      const hoverReveal = document.createElement('div');
      hoverReveal.className = 'ic-card-hover-reveal';

      if (lines[2]) {
        const detail = document.createElement('p');
        detail.className = 'ic-card-detail';
        detail.textContent = lines.slice(2).join(' ');
        hoverReveal.append(detail);
      }

      const ctaEl = cardLink ? document.createElement('a') : document.createElement('span');
      if (cardLink) ctaEl.href = cardLink.href;
      ctaEl.className = 'ic-card-cta';
      ctaEl.textContent = 'Learn more';
      hoverReveal.append(ctaEl);

      body.append(hoverReveal);
      li.append(body);

      if (cardLink) {
        li.style.cursor = 'pointer';
        li.addEventListener('click', (e) => {
          if (!e.target.closest('a')) window.location.href = cardLink.href;
        });
      }
    }

    track.append(li);
  });

  track.querySelectorAll('picture > img').forEach((img) => {
    img.closest('picture').replaceWith(
      createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]),
    );
  });

  const controls = document.createElement('div');
  controls.className = 'ic-controls';
  if (!meta.showControls) controls.hidden = true;

  const pauseBtn = document.createElement('button');
  pauseBtn.type = 'button';
  pauseBtn.className = 'ic-pause';
  pauseBtn.setAttribute('aria-label', 'Pause autoplay');
  pauseBtn.textContent = meta.autoplay ? '❚❚' : '▶';

  const progressWrap = document.createElement('div');
  progressWrap.className = 'ic-progress';
  const progressBar = document.createElement('div');
  progressBar.className = 'ic-progress-bar';
  progressWrap.append(progressBar);

  const arrows = document.createElement('div');
  arrows.className = 'ic-arrows';

  const prevBtn = document.createElement('button');
  prevBtn.type = 'button';
  prevBtn.className = 'ic-prev';
  prevBtn.setAttribute('aria-label', 'Previous slide');
  prevBtn.textContent = '←';

  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'ic-next';
  nextBtn.setAttribute('aria-label', 'Next slide');
  nextBtn.textContent = '→';

  arrows.append(prevBtn, nextBtn);
  controls.append(pauseBtn, progressWrap, arrows);

  const updateProgress = () => {
    const maxScroll = track.scrollWidth - track.clientWidth;
    const pct = maxScroll > 0
      ? Math.min(100, Math.max(25, ((track.scrollLeft + track.clientWidth) / track.scrollWidth) * 100))
      : 100;
    progressBar.style.width = `${pct}%`;
  };

  const scrollStep = () => {
    const card = track.querySelector('.ic-card');
    const gap = parseFloat(getComputedStyle(track).gap) || 20;
    return card ? card.offsetWidth + gap : 320;
  };

  prevBtn.addEventListener('click', () => {
    track.scrollTo({ left: Math.max(0, track.scrollLeft - scrollStep()), behavior: 'smooth' });
  });

  nextBtn.addEventListener('click', () => {
    const maxScroll = track.scrollWidth - track.clientWidth;
    if (track.scrollLeft >= maxScroll - 10) {
      track.scrollTo({ left: 0, behavior: 'smooth' });
    } else {
      track.scrollTo({ left: track.scrollLeft + scrollStep(), behavior: 'smooth' });
    }
  });

  track.addEventListener('scroll', updateProgress, { passive: true });

  let paused = !meta.autoplay;
  setInterval(() => {
    if (!paused) nextBtn.click();
  }, meta.autoplaySpeed);

  pauseBtn.addEventListener('click', () => {
    paused = !paused;
    pauseBtn.textContent = paused ? '▶' : '❚❚';
    pauseBtn.setAttribute('aria-label', paused ? 'Play autoplay' : 'Pause autoplay');
  });

  rightCol.append(track, controls);
  block.replaceChildren(leftCol, rightCol);
  requestAnimationFrame(updateProgress);
}
