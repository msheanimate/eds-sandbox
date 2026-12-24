
import { fetchSheetCSV } from '../../scripts/scripts.js';

/**
 * Parses raw CSV text from a published Google Sheet into an array of row objects.
 * Handles quoted cells, escaped double quotes, and CRLF/LF line endings.
 */
function parseCSV(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const next = text[i + 1];

    if (char === '"' && inQuotes && next === '"') {
      cell += '"';
      i += 1;
    } else if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      row.push(cell.trim());
      cell = '';
    } else if ((char === '\n' || (char === '\r' && next === '\n')) && !inQuotes) {
      if (char === '\r') i += 1;
      row.push(cell.trim());
      if (row.some((val) => val.length > 0)) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += char;
    }
  }

  // Push any trailing cell/row at the end of the file
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((val) => val.length > 0)) rows.push(row);
  }

  if (rows.length < 2) return [];

  // Normalize Row 1 headers (e.g. "CTA Text" -> "cta_text") as object keys
  const headers = rows[0].map((h) => h.toLowerCase().replace(/\s+/g, '_'));
  return rows.slice(1).map((r) => Object.fromEntries(headers.map((h, idx) => [h, r[idx] || ''])));
}

/**
 * Wraps the final two words of a headline in a <span> for two-tone gradient styling,
 * unless the author already provided custom <span> tags in the sheet.
 */
function formatTitle(rawTitle = '') {
  if (rawTitle.includes('<span>')) return rawTitle;
  const words = rawTitle.trim().split(/\s+/);
  if (words.length <= 2) return `<span>${rawTitle}</span>`;

  const lead = words.slice(0, -2).join(' ');
  const highlight = words.slice(-2).join(' ');
  return `${lead} <span>${highlight}</span>`;
}

export default async function decorate(block) {
  // 1. Extract the Google Sheets CSV URL from the authored block link or plain text
  const sheetLink = block.querySelector('a[href*="spreadsheets"]');
  const rawText = block.textContent.trim();
  const csvUrl = sheetLink
    ? sheetLink.href
    : (rawText.includes('spreadsheets') ? rawText : '');

  let slideData = [];
  if (csvUrl && csvUrl.startsWith('http')) {
    const resp = await fetch(csvUrl);
    if (resp.ok) {
      const csvText = await resp.text();
      slideData = parseCSV(csvText);
    }
  }

  if (!slideData.length) return;

  let current = 0;
  let animating = false;

  // 2. Build the slide track and populate each slide from the parsed CSV rows
  const track = document.createElement('div');
  track.className = 'portal-hero-track';

  const slides = slideData.map((item, idx) => {
    const slide = document.createElement('article');
    slide.className = `portal-hero-slide${idx === 0 ? ' is-active' : ''}`;
    slide.setAttribute('aria-hidden', idx === 0 ? 'false' : 'true');

    // Background media layer
    const mediaCol = document.createElement('div');
    mediaCol.className = 'portal-hero-media';
    const imgUrl = item.image || item.img || item.background || '';
    if (imgUrl) {
      mediaCol.innerHTML = `<img src="${imgUrl}" alt="${item.title || ''}" loading="${idx === 0 ? 'eager' : 'lazy'}" />`;
    }
    slide.append(mediaCol);

    // Foreground copy + CTA layer
    const inner = document.createElement('div');
    inner.className = 'portal-hero-inner';
    const contentCol = document.createElement('div');
    contentCol.className = 'portal-hero-content';

    const headline = item.title || item.headline || item.heading || '';
    contentCol.innerHTML = `
      ${item.eyebrow ? `<p><strong>${item.eyebrow}</strong></p>` : ''}
      ${headline ? `<h1>${formatTitle(headline)}</h1>` : ''}
      ${item.description ? `<p>${item.description}</p>` : ''}
      ${item.cta_text ? `<p><a href="${item.cta_link || '#'}">${item.cta_text}</a></p>` : ''}
    `;

    inner.append(contentCol);
    slide.append(inner);
    track.append(slide);
    return slide;
  });
  // 3. Build connected dot navigation with an animated timer connector bar
  const AUTOPLAY_MS = 6000;
  let timerId = null;

  const controls = document.createElement('div');
  controls.className = 'portal-hero-controls';
  controls.innerHTML = `
    <div class="portal-hero-dots" role="tablist" aria-label="Slide navigation">
      <span class="portal-connector-line" aria-hidden="true">
        <span class="portal-connector-progress"></span>
      </span>
      ${slides
        .map(
          (_, i) =>
            `<button type="button" class="portal-dot${i === 0 ? ' is-active' : ''}" data-index="${i}" aria-label="Slide ${i + 1}" aria-selected="${i === 0 ? 'true' : 'false'}"></button>`,
        )
        .join('')}
    </div>
  `;

  block.textContent = '';
  block.append(track, controls);

  const dots = [...controls.querySelectorAll('.portal-dot')];
  const progressLine = controls.querySelector('.portal-connector-progress');

  // Animates the turquoise progress bar along the connector line (horizontal on mobile, vertical on desktop)
  const restartProgressAnimation = () => {
    if (!progressLine) return;
    const isMobile = window.innerWidth <= 768;
    progressLine.style.transition = 'none';
    progressLine.style.width = isMobile ? '0%' : '100%';
    progressLine.style.height = isMobile ? '100%' : '0%';
    void progressLine.offsetHeight; // Force reflow so CSS transition restarts cleanly

    if (isMobile) {
      progressLine.style.transition = `width ${AUTOPLAY_MS}ms linear`;
      progressLine.style.width = '100%';
    } else {
      progressLine.style.transition = `height ${AUTOPLAY_MS}ms linear`;
      progressLine.style.height = '100%';
    }
  };

  // Freezes the auto-play interval and locks the progress bar at its current position
  const stopTimer = () => {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
    if (progressLine) {
      const styles = getComputedStyle(progressLine);
      progressLine.style.transition = 'none';
      progressLine.style.height = styles.height;
      progressLine.style.width = styles.width;
    }
  };

  // Triggers the zoom-out/blur exit on the current slide and circular portal reveal on the next slide
  const goToSlide = (nextIdx) => {
    if (animating || nextIdx === current) return;
    animating = true;

    const prevSlide = slides[current];
    const nextSlide = slides[nextIdx];

    dots[current].classList.remove('is-active');
    dots[current].setAttribute('aria-selected', 'false');
    dots[nextIdx].classList.add('is-active');
    dots[nextIdx].setAttribute('aria-selected', 'true');

    prevSlide.classList.add('is-exiting');
    nextSlide.classList.add('is-entering');
    nextSlide.setAttribute('aria-hidden', 'false');

    requestAnimationFrame(() => {
      nextSlide.classList.add('is-expanded');
    });

    // Clean up transition classes once the 850ms CSS portal expansion completes
    setTimeout(() => {
      prevSlide.classList.remove('is-active', 'is-exiting', 'is-entering', 'is-expanded');
      prevSlide.setAttribute('aria-hidden', 'true');
      nextSlide.classList.remove('is-entering', 'is-expanded');
      nextSlide.classList.add('is-active');
      current = nextIdx;
      animating = false;
    }, 850);
  };

  // Starts or resets the 6-second auto-advance loop
  const startTimer = () => {
    stopTimer();
    if (slides.length < 2) return;
    restartProgressAnimation();
    timerId = setInterval(() => {
      goToSlide((current + 1) % slides.length);
      restartProgressAnimation();
    }, AUTOPLAY_MS);
  };

  // Wire up dot clicks and pause-on-hover behavior
  dots.forEach((dot) => {
    dot.addEventListener('click', (e) => {
      e.stopPropagation();
      goToSlide(Number(dot.dataset.index));
      startTimer();
    });
  });

  block.addEventListener('mouseenter', stopTimer);
  block.addEventListener('mouseleave', startTimer);

  startTimer();
}
