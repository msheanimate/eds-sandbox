import {
  loadHeader,
  loadFooter,
  decorateIcons,
  decorateSections,
  decorateBlocks,
  decorateTemplateAndTheme,
  waitForFirstImage,
  loadSection,
  loadSections,
  loadCSS,
  buildBlock,
} from './aem.js';

if (window.trustedTypes && window.trustedTypes.createPolicy) {
  const innerTT = window.trustedTypes.createPolicy('tt-inner', {
    createHTML: (s) => s,
  });

  window.trustedTypes.createPolicy('default', {
    createHTML: (input, type, sink) => {
      let processedInput = input;
      if (/srcdoc\s*=/i.test(processedInput)) {
        const doc = new DOMParser().parseFromString(innerTT.createHTML(processedInput), 'text/html');
        doc.querySelectorAll('iframe[srcdoc]').forEach((el) => el.removeAttribute('srcdoc'));
        processedInput = doc.body.innerHTML;
      }
      if (sink.includes('createContextualFragment') || sink.includes('Document write')) {
        const doc = new DOMParser().parseFromString(innerTT.createHTML(processedInput), 'text/html');
        doc.querySelectorAll('script').forEach((el) => el.remove());
        processedInput = doc.body.innerHTML;
      }
      return processedInput;
    },
    createScriptURL: (input) => input,
    createScript: (input) => input,
  });
}

async function loadFonts() {
  await loadCSS(`${window.hlx.codeBasePath}/styles/fonts.css`);
  try {
    if (!window.location.hostname.includes('localhost')) sessionStorage.setItem('fonts-loaded', 'true');
  } catch (e) {
    // do nothing
  }
}

function buildWidgetAutoBlocks(main) {
  const widgetLinks = [...main.querySelectorAll('a[href*="/widgets/"]')];
  widgetLinks.forEach((link) => {
    if (link.closest('.widget')) return;
    const newLink = link.cloneNode(true);
    const widgetBlock = buildBlock('widget', { elems: [newLink] });
    const p = link.closest('p');
    if (
      p
      && p.querySelectorAll('a').length === 1
      && p.querySelector('a') === link
      && p.textContent.trim() === link.textContent.trim()
    ) {
      p.replaceWith(widgetBlock);
    } else {
      link.replaceWith(widgetBlock);
    }
  });
}

function buildAutoBlocks(main) {
  try {
    const fragments = [...main.querySelectorAll('a[href*="/fragments/"]')].filter((f) => !f.closest('.fragment'));
    if (fragments.length > 0) {
      // eslint-disable-next-line import/no-cycle
      import('../blocks/fragment/fragment.js').then(({ loadFragment }) => {
        fragments.forEach(async (fragment) => {
          try {
            const { pathname } = new URL(fragment.href);
            const frag = await loadFragment(pathname);
            fragment.parentElement.replaceWith(...frag.children);
          } catch (error) {
            // eslint-disable-next-line no-console
            console.error('Fragment loading failed', error);
          }
        });
      });
    }
    buildWidgetAutoBlocks(main);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Auto Blocking failed', error);
  }
}

function decorateButtons(main) {
  main.querySelectorAll('p a[href]').forEach((a) => {
    a.title = a.title || a.textContent;
    const p = a.closest('p');
    const text = a.textContent.trim();

    if (a.querySelector('img') || p.textContent.trim() !== text) return;

    try {
      if (new URL(a.href).href === new URL(text, window.location).href) return;
    } catch { /* continue */ }

    const strong = a.closest('strong');
    const em = a.closest('em');
    if (!strong && !em) return;

    p.className = 'button-wrapper';
    a.className = 'button';
    if (strong && em) {
      a.classList.add('accent');
      const outer = strong.contains(em) ? strong : em;
      outer.replaceWith(a);
    } else if (strong) {
      a.classList.add('primary');
      strong.replaceWith(a);
    } else {
      a.classList.add('secondary');
      em.replaceWith(a);
    }
  });
}
function decorateSectionColors(main) {
  const clean = (val) => val?.trim().replace(/;+$/, '');
  main.querySelectorAll('.section[data-glow], .section[data-btn-bg], .section[data-btn-border]').forEach((sec) => {
    if (sec.dataset.glow) {
      const glow = clean(sec.dataset.glow);
      sec.style.setProperty('--cta-glow', glow);
      sec.style.setProperty('--cta-glow-mid', glow);
    }
    if (sec.dataset.btnBg) {
      const btnBg = clean(sec.dataset.btnBg);
      sec.style.setProperty('--cta-btn-bg', btnBg);
      sec.style.setProperty('--cta-btn-hover-bg', btnBg);
    }
    if (sec.dataset.btnBorder) {
      const btnBorder = clean(sec.dataset.btnBorder);
      sec.style.setProperty('--cta-btn-border', btnBorder);
      sec.style.setProperty('--cta-btn-hover-border', btnBorder);
    }
  });
}

// eslint-disable-next-line import/prefer-default-export
export function decorateMain(main) {
  decorateIcons(main);
  buildAutoBlocks(main);
  decorateSections(main);
  decorateSectionColors(main);
  decorateBlocks(main);
  decorateButtons(main);
}

async function loadEager(doc) {
  document.documentElement.lang = 'en';
  decorateTemplateAndTheme();
  const main = doc.querySelector('main');
  if (main) {
    decorateMain(main);
    document.body.classList.add('appear');
    await loadSection(main.querySelector('.section'), waitForFirstImage);
  }

  try {
    if (window.innerWidth >= 900 || sessionStorage.getItem('fonts-loaded')) {
      loadFonts();
    }
  } catch (e) {
    // do nothing
  }
}

async function loadLazy(doc) {
  loadHeader(doc.querySelector('body > header'));

  const main = doc.querySelector('main');
  await loadSections(main);

  const { hash } = window.location;
  const element = hash ? doc.getElementById(hash.substring(1)) : false;
  if (hash && element) element.scrollIntoView();

  loadFooter(doc.querySelector('body > footer'));

  loadCSS(`${window.hlx.codeBasePath}/styles/lazy-styles.css`);
  loadFonts();
}

function loadDelayed() {
  import('./consent-check.js');
}

export async function fetchCachedCSV(url, timeoutMs = 3500) {
  const cacheKey = `eds_csv_${url}`;
  const cached = sessionStorage.getItem(cacheKey);
  if (cached) return cached;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const resp = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const text = await resp.text();
    sessionStorage.setItem(cacheKey, text);
    return text;
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

async function loadPage() {
  await loadEager(document);
  await loadLazy(document);
  loadDelayed();
}

loadPage();

export async function fetchSheetCSV(url, timeoutMs = 3000) {
  const cacheKey = `eds_csv_cache_${url}`;
  const cached = sessionStorage.getItem(cacheKey);

  const fetchFresh = async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const resp = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const text = await resp.text();
      sessionStorage.setItem(cacheKey, text);
      return text;
    } catch (err) {
      clearTimeout(timer);
      throw err;
    }
  };

  if (cached) {
    fetchFresh().catch(() => {});
    return cached;
  }

  return fetchFresh();
}

// Bind section-metadata variables for cta-banner (default-content CTA sections)
function initCtaBannerSections() {
  const fmtColorOrGradient = (val) => {
    if (!val) return '';
    const trimmed = val.trim();
    if (/gradient\(/i.test(trimmed)) return trimmed;
    const clean = trimmed.replace(/^#+/, '');
    return /^[0-9a-fA-F]{3,8}$/.test(clean) ? `#${clean}` : trimmed;
  };

  const fmtSpace = (val) => val
    .trim()
    .split(/\s+/)
    .map((p) => (/^-?\d+(\.\d+)?$/.test(p) ? `${p}px` : p))
    .join(' ');

  const bannerMap = {
    background: ['--banner-bg', fmtColorOrGradient],
    headingColor: ['--banner-heading-color', fmtColorOrGradient],
    headingAccentColor: ['--banner-accent-color', fmtColorOrGradient],
    titleSize: ['--banner-title-size', fmtSpace],
    titleLineHeight: ['--banner-title-line-height', (v) => v.trim()],
    colWidth: ['--banner-width', fmtSpace],
    sectionPadding: ['--banner-padding', fmtSpace],
    sectionMargin: ['--banner-margin', fmtSpace],
    ctaBg: ['--banner-cta-bg', fmtColorOrGradient],
    ctaColor: ['--banner-cta-color', fmtColorOrGradient],
    ctaSize: ['--banner-cta-size', fmtSpace],
    ctaPadding: ['--banner-cta-padding', fmtSpace],
    ctaRadius: ['--banner-cta-radius', fmtSpace],
    ctaMargin: ['--banner-cta-margin', fmtSpace],
  };

  document.querySelectorAll('main .section.cta-banner').forEach((sec) => {
    Object.entries(bannerMap).forEach(([key, [cssVar, formatter]]) => {
      if (sec.dataset[key]) {
        sec.style.setProperty(cssVar, formatter(sec.dataset[key]));
      }
    });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCtaBannerSections);
} else {
  initCtaBannerSections();
}
// Scroll-reactive radial glow for .section.cta-banner when glow-color is set in section-metadata
function initCtaBannerGlow() {
  const banners = [...document.querySelectorAll('main .section.cta-banner[data-glow-color]')];
  if (!banners.length) return;

  banners.forEach((sec) => {
    const raw = sec.dataset.glowColor.trim();
    const clean = raw.replace(/^#+/, '');
    const colorVal = /^[0-9a-fA-F]{3,8}$/.test(clean) ? `#${clean}` : raw;
    sec.style.setProperty('--banner-glow-color', colorVal);
  });

  const updateGlow = () => {
    const vh = window.innerHeight || 1;
    banners.forEach((sec) => {
      const rect = sec.getBoundingClientRect();
      const center = rect.top + rect.height / 2;
      const offset = Math.max(-1, Math.min(1, (center - vh / 2) / (vh / 2)));
      const intensity = 1 - Math.abs(offset) * 0.65;
      const glowY = `${Math.round(50 + offset * 35)}%`;

      sec.style.setProperty('--banner-glow-opacity', Math.max(0.25, intensity).toFixed(3));
      sec.style.setProperty('--banner-glow-y', glowY);
    });
  };

  updateGlow();
  window.addEventListener('scroll', updateGlow, { passive: true });
  window.addEventListener('resize', updateGlow, { passive: true });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCtaBannerGlow);
} else {
  initCtaBannerGlow();
}
// Watch <main> so cta-banner metadata & glow initialize AFTER decorateSections() runs
function bindCtaBannerObserver() {
  const mainEl = document.querySelector('main');
  if (!mainEl) return;

  const runBannerSetup = () => {
    if (typeof initCtaBannerSections === 'function') initCtaBannerSections();
    if (typeof initCtaBannerGlow === 'function') initCtaBannerGlow();
  };

  runBannerSetup();
  const observer = new MutationObserver(() => runBannerSetup());
  observer.observe(mainEl, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'data-glow-color'] });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bindCtaBannerObserver);
} else {
  bindCtaBannerObserver();
}
// Bind glow-width and glow-height from section-metadata to --banner-glow-w and --banner-glow-h
function applyCtaBannerGlowSize() {
  const fmtDim = (val) => {
    const trimmed = val.trim();
    return /^\d+(\.\d+)?$/.test(trimmed) ? `${trimmed}px` : trimmed;
  };

  document.querySelectorAll('main .section.cta-banner').forEach((sec) => {
    if (sec.dataset.glowWidth) {
      sec.style.setProperty('--banner-glow-w', fmtDim(sec.dataset.glowWidth));
    }
    if (sec.dataset.glowHeight) {
      sec.style.setProperty('--banner-glow-h', fmtDim(sec.dataset.glowHeight));
    }
  });
}

applyCtaBannerGlowSize();
window.addEventListener('load', applyCtaBannerGlowSize);
// Bind btn-bg and btn-border from section-metadata to --banner-cta-bg and --banner-btn-border
function applyCtaBannerButtonStyles() {
  const fmtColorOrGradient = (val) => {
    const trimmed = val.trim();
    if (/gradient\(/i.test(trimmed)) return trimmed;
    const clean = trimmed.replace(/^#+/, '');
    return /^[0-9a-fA-F]{3,8}$/.test(clean) ? `#${clean}` : trimmed;
  };

  document.querySelectorAll('main .section.cta-banner').forEach((sec) => {
    if (sec.dataset.btnBg) {
      sec.style.setProperty('--banner-cta-bg', fmtColorOrGradient(sec.dataset.btnBg));
    }

    if (sec.dataset.btnBorder) {
      const raw = sec.dataset.btnBorder.trim();
      // If user passes full border shorthand (e.g. "2px solid red"), keep it; if just a color, wrap in "1px solid <color>"
      const hasStyleKeyword = /\b(solid|dashed|dotted|double|groove|ridge|inset|outset|none)\b/i.test(raw);
      const borderVal = hasStyleKeyword ? raw : `1px solid ${fmtColorOrGradient(raw)}`;
      sec.style.setProperty('--banner-btn-border', borderVal);
    }
  });
}

applyCtaBannerButtonStyles();
window.addEventListener('load', applyCtaBannerButtonStyles);
// Complete unified binder for .cta-banner & .solution-cta-banner (reads both glow and glow-color + all font/btn vars)
function setupUnifiedCtaBanners() {
  const fmtColor = (val) => {
    if (!val) return '';
    const trimmed = val.trim();
    if (/gradient\(/i.test(trimmed) || /^rgba?\(/i.test(trimmed)) return trimmed;
    const clean = trimmed.replace(/^#+/, '');
    return /^[0-9a-fA-F]{3,8}$/.test(clean) ? `#${clean}` : trimmed;
  };

  const fmtSpace = (val) => val
    .trim()
    .split(/\s+/)
    .map((p) => (/^-?\d+(\.\d+)?$/.test(p) ? `${p}px` : p))
    .join(' ');

  const banners = [...document.querySelectorAll('main .section:is(.cta-banner, .solution-cta-banner)')];
  if (!banners.length) return;

  banners.forEach((sec) => {
    // 1. Glow color (supports both 'glow' and 'glow-color')
    const rawGlow = sec.dataset.glow || sec.dataset.glowColor;
    if (rawGlow) {
      sec.dataset.hasBannerGlow = 'true';
      sec.style.setProperty('--banner-glow-color', fmtColor(rawGlow));
    }

    // 2. Glow opacity, width, height
    if (sec.dataset.glowOpacity) {
      const rawOp = sec.dataset.glowOpacity.trim();
      const num = rawOp.endsWith('%') ? parseFloat(rawOp) / 100 : parseFloat(rawOp);
      if (!Number.isNaN(num)) {
        sec.style.setProperty('--banner-glow-max-opacity', String(Math.max(0, Math.min(1, num))));
      }
    }
    if (sec.dataset.glowWidth) {
      sec.style.setProperty('--banner-glow-w', fmtSpace(sec.dataset.glowWidth));
    }
    if (sec.dataset.glowHeight) {
      sec.style.setProperty('--banner-glow-h', fmtSpace(sec.dataset.glowHeight));
    }

    // 3. Button bg & border
    if (sec.dataset.btnBg) {
      sec.style.setProperty('--banner-cta-bg', fmtColor(sec.dataset.btnBg));
    }
    if (sec.dataset.btnBorder) {
      const rawB = sec.dataset.btnBorder.trim();
      const hasStyle = /\b(solid|dashed|dotted|double|groove|ridge|inset|outset|none)\b/i.test(rawB);
      sec.style.setProperty('--banner-btn-border', hasStyle ? rawB : `1px solid ${fmtColor(rawB)}`);
    }

    // 4. Font & color variables
    const fontMap = {
      background: ['--banner-bg', fmtColor],
      headingColor: ['--banner-heading-color', fmtColor],
      headingAccentColor: ['--banner-accent-color', fmtColor],
      titleSize: ['--banner-title-size', fmtSpace],
      titleLineHeight: ['--banner-title-line-height', (v) => v.trim()],
      textColor: ['--banner-text-color', fmtColor],
      textSize: ['--banner-text-size', fmtSpace],
      textLineHeight: ['--banner-text-line-height', (v) => v.trim()],
      ctaColor: ['--banner-cta-color', fmtColor],
      ctaSize: ['--banner-cta-size', fmtSpace],
      ctaPadding: ['--banner-cta-padding', fmtSpace],
      ctaRadius: ['--banner-cta-radius', fmtSpace],
    };

    Object.entries(fontMap).forEach(([key, [cssVar, formatter]]) => {
      if (sec.dataset[key]) {
        sec.style.setProperty(cssVar, formatter(sec.dataset[key]));
      }
    });
  });

  // 5. Scroll-reactive glow position & intensity
  const updateScrollGlow = () => {
    const vh = window.innerHeight || 1;
    banners.forEach((sec) => {
      if (sec.dataset.hasBannerGlow !== 'true') return;
      const rect = sec.getBoundingClientRect();
      const center = rect.top + rect.height / 2;
      const offset = Math.max(-1, Math.min(1, (center - vh / 2) / (vh / 2)));
      const intensity = 1 - Math.abs(offset) * 0.45;
      const glowY = `${Math.round(50 + offset * 35)}%`;

      sec.style.setProperty('--banner-glow-opacity', Math.max(0.45, intensity).toFixed(3));
      sec.style.setProperty('--banner-glow-y', glowY);
    });
  };

  updateScrollGlow();
  if (!window.__unifiedBannerGlowBound) {
    window.__unifiedBannerGlowBound = true;
    window.addEventListener('scroll', updateScrollGlow, { passive: true });
    window.addEventListener('resize', updateScrollGlow, { passive: true });
  }
}

const unifiedMainEl = document.querySelector('main');
if (unifiedMainEl) {
  setupUnifiedCtaBanners();
  new MutationObserver(() => setupUnifiedCtaBanners()).observe(unifiedMainEl, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class', 'data-glow', 'data-glow-color'],
  });
}
window.addEventListener('load', setupUnifiedCtaBanners);
// Support pasted images, image URLs, gradients, and colors in cta-banner 'background' metadata
function applyCtaBannerBackgroundImage() {
  document.querySelectorAll('main .section:is(.cta-banner, .solution-cta-banner)').forEach((sec) => {
    // 1. Check if da.live rendered a <picture> or <img> for a background image in section-metadata
    const metaPic = sec.querySelector(':scope > picture, :scope > p > picture, :scope > img');
    const picImg = metaPic?.tagName === 'IMG' ? metaPic : metaPic?.querySelector('img');
    if (picImg?.src) {
      sec.style.setProperty('--banner-bg-image', `url("${picImg.src}")`);
      metaPic.style.display = 'none';
      return;
    }

    // 2. Check data-background string for url(...) or image path/URL
    const rawBg = sec.dataset.background?.trim();
    if (!rawBg) return;

    if (/^url\(/i.test(rawBg)) {
      sec.style.setProperty('--banner-bg-image', rawBg);
    } else if (/^(https?:\/\/|\/|\.\/|\.\.\/).+\.(png|jpe?g|webp|gif|svg|avif)(\?.*)?$/i.test(rawBg) || rawBg.includes('/media_')) {
      sec.style.setProperty('--banner-bg-image', `url("${rawBg}")`);
    }
  });
}

applyCtaBannerBackgroundImage();
window.addEventListener('load', applyCtaBannerBackgroundImage);
// Reliably bind background images (pasted in da.live or URLs) after decorateSections() runs
function syncBannerBgImages() {
  document.querySelectorAll('main .section:is(.cta-banner, .solution-cta-banner)').forEach((sec) => {
    // 1. Check if a <picture> or <img> was left directly inside the section metadata wrapper
    const metaPic = sec.querySelector(':scope > picture, :scope > p > picture, :scope > img');
    const picImg = metaPic?.tagName === 'IMG' ? metaPic : metaPic?.querySelector('img');
    if (picImg?.src) {
      sec.style.setProperty('--banner-bg-image', `url("${picImg.src}")`);
      metaPic.style.display = 'none';
      return;
    }

    // 2. Check data-background (handles ./media_..., /media_..., https://..., url(...))
    const rawBg = sec.dataset.background?.trim();
    if (!rawBg) return;

    if (/^url\(/i.test(rawBg)) {
      sec.style.setProperty('--banner-bg-image', rawBg);
    } else if (/^(https?:\/\/|\.\/|\.\.\/|\/|data:image\/)/i.test(rawBg) || /media_/i.test(rawBg)) {
      const resolvedUrl = new URL(rawBg, window.location.href).href;
      sec.style.setProperty('--banner-bg-image', `url("${resolvedUrl}")`);
    }
  });
}

const bgObserverTarget = document.querySelector('main');
if (bgObserverTarget) {
  syncBannerBgImages();
  new MutationObserver(() => syncBannerBgImages()).observe(bgObserverTarget, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class', 'data-background'],
  });
}

window.addEventListener('load', syncBannerBgImages);

