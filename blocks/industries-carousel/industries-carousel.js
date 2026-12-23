function parseCSVRow(line) {
  const cols = [];
  let val = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    const next = line[i + 1];

    if (char === '"' && inQuotes && next === '"') {
      val += '"';
      i += 1;
    } else if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      cols.push(val.trim());
      val = '';
    } else {
      val += char;
    }
  }
  cols.push(val.trim());
  return cols;
}

function buildCarouselCard({ imgSrc, pictureEl, title, subtitle, detail, href }, idx) {
  const card = document.createElement('a');
  card.className = 'industries-card';
  if (idx === 0) card.classList.add('is-active');
  card.href = href || '#';

  const mediaWrap = document.createElement('div');
  mediaWrap.className = 'industries-card-media';

  if (pictureEl) {
    mediaWrap.append(pictureEl);
  } else if (imgSrc) {
    const img = document.createElement('img');
    img.src = imgSrc;
    img.alt = title || 'Industry visual';
    img.loading = 'lazy';
    mediaWrap.append(img);
  }

  const contentWrap = document.createElement('div');
  contentWrap.className = 'industries-card-content';

  const titleEl = document.createElement('h3');
  titleEl.className = 'industries-card-title';
  titleEl.textContent = title;
  contentWrap.append(titleEl);

  if (subtitle) {
    const subtitleEl = document.createElement('p');
    subtitleEl.className = 'industries-card-subtitle';
    subtitleEl.textContent = subtitle;
    contentWrap.append(subtitleEl);
  }

  if (detail) {
    const detailEl = document.createElement('p');
    detailEl.className = 'industries-card-detail';
    detailEl.textContent = detail;
    contentWrap.append(detailEl);
  }

  const cardCta = document.createElement('span');
  cardCta.className = 'industries-card-cta';
  cardCta.innerHTML = 'Learn more <span class="industries-card-arrow" aria-hidden="true">&rarr;</span>';

  card.append(mediaWrap, contentWrap, cardCta);
  return card;
}

export default async function decorate(block) {
  const section = block.closest('.section');
  if (section) {
    section.classList.add('industries-section');
  }

  const layout = document.createElement('div');
  layout.className = 'industries-layout';

  const introCol = document.createElement('div');
  introCol.className = 'industries-intro';

  const carouselCol = document.createElement('div');
  carouselCol.className = 'industries-carousel-col';

  const track = document.createElement('div');
  track.className = 'industries-track';

  let cards = [];

  // Mode A: Check for Published Google Sheet CSV URL
  const link = block.querySelector('a');
  const rawText = block.textContent.replace(/\s+/g, '').trim();
  let csvUrl = '';

  if (link && link.href.includes('output=csv')) {
    csvUrl = link.href;
  } else if (rawText.includes('output=csv')) {
    csvUrl = rawText;
  }

  if (csvUrl) {
    try {
      const resp = await fetch(csvUrl);
      if (!resp.ok) throw new Error(`Failed to fetch CSV: ${resp.status}`);

      const csvText = await resp.text();
      const rows = [];
      let current = '';
      let inQuotes = false;

      for (let i = 0; i < csvText.length; i += 1) {
        const ch = csvText[i];
        if (ch === '"') inQuotes = !inQuotes;
        if ((ch === '\n' || ch === '\r') && !inQuotes) {
          if (current.trim()) rows.push(parseCSVRow(current));
          current = '';
        } else {
          current += ch;
        }
      }
      if (current.trim()) rows.push(parseCSVRow(current));

      // Row 1 (index 1 in 0-based array) = Intro columns A2..E2
      if (rows[1]) {
        const [
          eyebrowText = 'INDUSTRIES',
          headingText = 'Deep Industry Specialization',
          bodyCopy = '',
          ctaLabel = 'See the industries we serve',
          ctaHref = '/industries',
        ] = rows[1];

        const eyebrow = document.createElement('p');
        eyebrow.className = 'industries-eyebrow';
        eyebrow.textContent = eyebrowText;

        const h2 = document.createElement('h2');
        const words = headingText.trim().split(/\s+/);
        if (words.length > 1) {
          const lastWord = words.pop();
          h2.innerHTML = `${words.join(' ')} <strong>${lastWord}</strong>`;
        } else {
          h2.textContent = headingText;
        }

        const descP = document.createElement('p');
        descP.textContent = bodyCopy;

        const cta = document.createElement('a');
        cta.className = 'industries-intro-cta';
        cta.href = ctaHref || '/industries';
        cta.textContent = ctaLabel;

        introCol.append(eyebrow, h2, descP, cta);
      }

      // Rows 2..N (index 2+) = Cards
      cards = rows.slice(2).filter((cols) => cols[0] || cols[1]).map((cols, idx) => {
        const [imgSrc, title = '', subtitle = '', detail = '', href = '#'] = cols;
        const card = buildCarouselCard({ imgSrc, title, subtitle, detail, href }, idx);
        track.append(card);
        return card;
      });
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Error loading industries-carousel CSV:', err);
      return;
    }
  } else {
    // Mode B: Direct da.live 2-column table fallback
    const rows = [...block.children];
    if (rows.length < 2) return;

    const introSource = rows[0].children[0];
    if (introSource) {
      const firstP = introSource.querySelector('p:first-child');
      if (firstP && firstP.textContent.trim().length < 25) {
        firstP.classList.add('industries-eyebrow');
      }
      const ctaLink = introSource.querySelector('a');
      if (ctaLink) ctaLink.className = 'industries-intro-cta';
      introCol.append(...introSource.childNodes);
    }

    cards = rows.slice(1).map((row, idx) => {
      const [mediaCell, textCell] = row.children;
      const cardLink = textCell?.querySelector('a') || mediaCell?.querySelector('a');
      const pictureEl = mediaCell?.querySelector('picture') || mediaCell?.querySelector('img');
      const paragraphs = [...(textCell?.querySelectorAll('p') || [])].filter(
        (p) => !p.querySelector('a') || p.textContent.trim().toLowerCase() !== 'learn more',
      );

      const card = buildCarouselCard({
        pictureEl,
        title: paragraphs[0]?.textContent.trim() || '',
        subtitle: paragraphs[1]?.textContent.trim() || '',
        detail: paragraphs[2]?.textContent.trim() || '',
        href: cardLink ? cardLink.href : '#',
      }, idx);
      track.append(card);
      return card;
    });
  }

  if (!cards.length) return;

    // Bottom Controls Bar (Starts paused; user clicks Play to start autoplay)
  let activeIndex = 0;
  let isPlaying = false;
  let autoplayTimer = null;

  const controlsBar = document.createElement('div');
  controlsBar.className = 'industries-controls';

  const pauseBtn = document.createElement('button');
  pauseBtn.type = 'button';
  pauseBtn.className = 'industries-pause-btn';
  pauseBtn.setAttribute('aria-label', 'Play carousel');
  pauseBtn.textContent = '▶';

  const progressTrack = document.createElement('div');
  progressTrack.className = 'industries-progress-track';
  const progressFill = document.createElement('div');
  progressFill.className = 'industries-progress-fill';
  progressTrack.append(progressFill);

  const navArrows = document.createElement('div');
  navArrows.className = 'industries-arrows';

  const prevBtn = document.createElement('button');
  prevBtn.type = 'button';
  prevBtn.className = 'industries-arrow-btn';
  prevBtn.setAttribute('aria-label', 'Previous industry');
  prevBtn.innerHTML = '&larr;';

  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'industries-arrow-btn';
  nextBtn.setAttribute('aria-label', 'Next industry');
  nextBtn.innerHTML = '&rarr;';

  navArrows.append(prevBtn, nextBtn);
  controlsBar.append(pauseBtn, progressTrack, navArrows);

  function setActiveSlide(newIndex) {
    const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 16;

    if (newIndex > activeIndex && atEnd) {
      activeIndex = 0;
    } else {
      activeIndex = (newIndex + cards.length) % cards.length;
    }

    cards.forEach((c, i) => c.classList.toggle('is-active', i === activeIndex));

    const targetCard = cards[activeIndex];
    if (targetCard) {
      track.scrollTo({
        left: targetCard.offsetLeft,
        behavior: 'smooth',
      });
    }

    const pct = ((activeIndex + 1) / cards.length) * 100;
    progressFill.style.width = `${pct}%`;
  }

  function startAutoplay() {
    clearInterval(autoplayTimer);
    if (!isPlaying) return;
    autoplayTimer = setInterval(() => {
      setActiveSlide(activeIndex + 1);
    }, 3500);
  }

  pauseBtn.addEventListener('click', () => {
    isPlaying = !isPlaying;
    pauseBtn.textContent = isPlaying ? '❚❚' : '▶';
    pauseBtn.setAttribute('aria-label', isPlaying ? 'Pause carousel' : 'Play carousel');
    if (isPlaying) {
      setActiveSlide(activeIndex + 1);
      startAutoplay();
    } else {
      clearInterval(autoplayTimer);
    }
  });

  prevBtn.addEventListener('click', () => {
    setActiveSlide(activeIndex - 1);
    if (isPlaying) startAutoplay();
  });

  nextBtn.addEventListener('click', () => {
    setActiveSlide(activeIndex + 1);
    if (isPlaying) startAutoplay();
  });

  carouselCol.append(track, controlsBar);
  layout.append(introCol, carouselCol);
  block.replaceChildren(layout);

  setActiveSlide(0);
}
