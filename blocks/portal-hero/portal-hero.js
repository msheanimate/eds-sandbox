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
      if (row.some((v) => v.length > 0)) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += char;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((v) => v.length > 0)) rows.push(row);
  }
  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.toLowerCase().replace(/\s+/g, '_'));
  return rows.slice(1).map((r) => Object.fromEntries(headers.map((h, idx) => [h, r[idx] || ''])));
}

export default async function decorate(block) {
  const sheetLink = block.querySelector('a[href*="docs.google.com/spreadsheets"]');
  const csvUrl = sheetLink ? sheetLink.href : block.textContent.trim();
  let slideData = [];

  if (csvUrl && csvUrl.startsWith('http')) {
    const resp = await fetch(csvUrl);
    const csvText = await resp.text();
    slideData = parseCSV(csvText);
  }

  if (!slideData.length) return;

  let current = 0;
  let animating = false;

  const track = document.createElement('div');
  track.className = 'portal-hero-track';

  const slides = slideData.map((item, idx) => {
    const slide = document.createElement('article');
    slide.className = `portal-hero-slide${idx === 0 ? ' is-active' : ''}`;
    slide.setAttribute('aria-hidden', idx === 0 ? 'false' : 'true');

    const mediaCol = document.createElement('div');
    mediaCol.className = 'portal-hero-media';
    const imgUrl = item.image || item.img || item.background || '';
    if (imgUrl) {
      mediaCol.innerHTML = `<img src="${imgUrl}" alt="${item.title || ''}" loading="${idx === 0 ? 'eager' : 'lazy'}" />`;
    }
    slide.append(mediaCol);

    const inner = document.createElement('div');
    inner.className = 'portal-hero-inner';
    const contentCol = document.createElement('div');
    contentCol.className = 'portal-hero-content';
    contentCol.innerHTML = `
      ${item.eyebrow ? `<p><strong>${item.eyebrow}</strong></p>` : ''}
      ${item.title ? `<h1>${item.title}</h1>` : ''}
      ${item.description ? `<p>${item.description}</p>` : ''}
      ${item.cta_text ? `<p><a href="${item.cta_link || '#'}">${item.cta_text}</a></p>` : ''}
    `;
    inner.append(contentCol);
    slide.append(inner);
    track.append(slide);
    return slide;
  });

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

  const restartProgressAnimation = () => {
    if (!progressLine) return;
    progressLine.style.transition = 'none';
    progressLine.style.height = '0%';
    void progressLine.offsetHeight;
    progressLine.style.transition = `height ${AUTOPLAY_MS}ms linear`;
    progressLine.style.height = '100%';
  };

  const stopTimer = () => {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
    if (progressLine) {
      const computedHeight = getComputedStyle(progressLine).height;
      progressLine.style.transition = 'none';
      progressLine.style.height = computedHeight;
    }
  };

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

    setTimeout(() => {
      prevSlide.classList.remove('is-active', 'is-exiting', 'is-entering', 'is-expanded');
      prevSlide.setAttribute('aria-hidden', 'true');
      nextSlide.classList.remove('is-entering', 'is-expanded');
      nextSlide.classList.add('is-active');
      current = nextIdx;
      animating = false;
    }, 850);
  };

  const startTimer = () => {
    stopTimer();
    if (slides.length < 2) return;
    restartProgressAnimation();
    timerId = setInterval(() => {
      goToSlide((current + 1) % slides.length);
      restartProgressAnimation();
    }, AUTOPLAY_MS);
  };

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
