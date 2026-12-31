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

/* =========================================================
   1. Trusted Types Policy & Fonts
   ========================================================= */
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

/* =========================================================
   2. Auto-Blocking & Button Decoration
   ========================================================= */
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

/* =========================================================
   3. Section Metadata & Unified CTA Banner Setup (Stationary Glow)
   ========================================================= */
function setupUnifiedCtaBanners(root = document) {
  const clean = (val) => val?.trim().replace(/;+$/, '');

  const fmtColor = (val) => {
    const trimmed = clean(val);
    if (!trimmed) return '';
    if (/gradient\(/i.test(trimmed) || /^rgba?\(/i.test(trimmed)) return trimmed;
    const hex = trimmed.replace(/^#+/, '');
    return /^[0-9a-fA-F]{3,8}$/.test(hex) ? `#${hex}` : trimmed;
  };

  const fmtSpace = (val) => clean(val)
    .split(/\s+/)
    .map((p) => (/^-?\d+(\.\d+)?$/.test(p) ? `${p}px` : p))
    .join(' ');

  const bannerPropMap = {
    background: ['--banner-bg', fmtColor],
    headingColor: ['--banner-heading-color', fmtColor],
    headingAccentColor: ['--banner-accent-color', fmtColor],
    titleSize: ['--banner-title-size', fmtSpace],
    titleLineHeight: ['--banner-title-line-height', clean],
    colWidth: ['--banner-width', fmtSpace],
    sectionPadding: ['--banner-padding', fmtSpace],
    sectionMargin: ['--banner-margin', fmtSpace],
    textColor: ['--banner-text-color', fmtColor],
    textSize: ['--banner-text-size', fmtSpace],
    textLineHeight: ['--banner-text-line-height', clean],
    ctaBg: ['--banner-cta-bg', fmtColor],
    ctaColor: ['--banner-cta-color', fmtColor],
    ctaSize: ['--banner-cta-size', fmtSpace],
    ctaPadding: ['--banner-cta-padding', fmtSpace],
    ctaRadius: ['--banner-cta-radius', fmtSpace],
    ctaMargin: ['--banner-cta-margin', fmtSpace],
  };

  root.querySelectorAll('.section:is(.cta-banner, .solution-cta-banner)').forEach((sec) => {
    // 1. Bind all raw --cb-* properties for backwards compatibility
    Object.entries(sec.dataset).forEach(([key, raw]) => {
      const value = clean(raw);
      const kebab = key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
      if (value) sec.style.setProperty(`--cb-${kebab}`, value);
    });

    // 2. Stationary glow color, opacity & dimensions (supports both 'glow' and 'glow-color')
    const rawGlow = sec.dataset.glow || sec.dataset.glowColor;
    if (rawGlow) {
      const glow = fmtColor(rawGlow);
      sec.dataset.hasBannerGlow = 'true';
      sec.style.setProperty('--banner-glow-color', glow);
      sec.style.setProperty('--cta-glow', glow);
      sec.style.setProperty('--cta-glow-mid', glow);
    }

    if (sec.dataset.glowOpacity) {
      const rawOp = clean(sec.dataset.glowOpacity);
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

    // 3. Button background & border
    if (sec.dataset.btnBg) {
      const btnBg = fmtColor(sec.dataset.btnBg);
      sec.style.setProperty('--banner-cta-bg', btnBg);
      sec.style.setProperty('--cta-btn-bg', btnBg);
    }

    if (sec.dataset.btnBorder) {
      const rawB = clean(sec.dataset.btnBorder);
      const hasStyle = /\b(solid|dashed|dotted|double|groove|ridge|inset|outset|none)\b/i.test(rawB);
      const borderVal = hasStyle ? rawB : `1px solid ${fmtColor(rawB)}`;
      sec.style.setProperty('--banner-btn-border', borderVal);
      sec.style.setProperty('--cta-btn-border', borderVal);
    }

    // 4. Typography & spacing tokens
    Object.entries(bannerPropMap).forEach(([key, [cssVar, formatter]]) => {
      if (sec.dataset[key]) {
        sec.style.setProperty(cssVar, formatter(sec.dataset[key]));
      }
    });

    // 5. Background image from pasted <picture>/<img> or data-background URL
    const metaPic = sec.querySelector(':scope > picture, :scope > p > picture, :scope > img');
    const picImg = metaPic?.tagName === 'IMG' ? metaPic : metaPic?.querySelector('img');
    if (picImg?.src) {
      sec.style.setProperty('--banner-bg-image', `url("${picImg.src}")`);
      metaPic.style.display = 'none';
      return;
    }

    const rawBg = clean(sec.dataset.background);
    if (rawBg) {
      if (/^url\(/i.test(rawBg)) {
        sec.style.setProperty('--banner-bg-image', rawBg);
      } else if (/^(https?:\/\/|\.\/|\.\.\/|\/|data:image\/)/i.test(rawBg) || /media_/i.test(rawBg)) {
        const resolvedUrl = new URL(rawBg, window.location.href).href;
        sec.style.setProperty('--banner-bg-image', `url("${resolvedUrl}")`);
      }
    }
  });
}

/* =========================================================
   4. Main Decoration & Page Lifecycle
   ========================================================= */
// eslint-disable-next-line import/prefer-default-export
export function decorateMain(main) {
  decorateIcons(main);
  buildAutoBlocks(main);
  decorateSections(main);
  setupUnifiedCtaBanners(main);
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
  setupUnifiedCtaBanners(main);
  const { hash } = window.location;
  const element = hash ? doc.getElementById(hash.substring(1)) : false;
  if (hash && element) element.scrollIntoView();
  loadFooter(doc.querySelector('body > footer'));
  loadCSS(window.hlx.codeBasePath + '/styles/lazy-styles.css');
  loadFonts();
}
function loadDelayed() {
  import('./consent-check.js');
}
async function loadPage() {
  await loadEager(document);
  await loadLazy(document);
  loadDelayed();
}
loadPage();
/* =========================================================
5. Shared CSV Fetch Helpers
========================================================= */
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
    fetchFresh().catch(() => { });
    return cached;
  }

  return fetchFresh();
}
