export default function decorate(block) {
  const section = block.closest('.section');
  if (section) {
    section.classList.add('industries-section');
  }

  const rows = [...block.children];
  if (rows.length < 2) return;

  // Row 0 = Left Intro Content; Rows 1..N = Carousel Cards
  const introRow = rows[0];
  const cardRows = rows.slice(1);

  const layout = document.createElement('div');
  layout.className = 'industries-layout';

  // 1. Left Column: Intro Copy + Gradient Pill CTA
  const introCol = document.createElement('div');
  introCol.className = 'industries-intro';

  const introSource = introRow.children[0];
  if (introSource) {
    const firstP = introSource.querySelector('p:first-child');
    if (firstP && firstP.textContent.trim().length < 25) {
      firstP.classList.add('industries-eyebrow');
    }

    const ctaLink = introSource.querySelector('a');
    if (ctaLink) {
      ctaLink.className = 'industries-intro-cta';
    }

    introCol.append(...introSource.childNodes);
  }

  // 2. Right Column: Card Track + Bottom Controls
  const carouselCol = document.createElement('div');
  carouselCol.className = 'industries-carousel-col';

  const track = document.createElement('div');
  track.className = 'industries-track';

  let activeIndex = 0;
  let isPlaying = true;
  let autoplayTimer = null;

  const cards = cardRows.map((row, idx) => {
    const [mediaCell, textCell] = row.children;
    const link = textCell?.querySelector('a') || mediaCell?.querySelector('a');

    const card = document.createElement(link ? 'a' : 'article');
    card.className = 'industries-card';
    if (idx === 0) card.classList.add('is-active');
    if (link) card.href = link.href;

    // Background Photo
    const mediaWrap = document.createElement('div');
    mediaWrap.className = 'industries-card-media';
    const picture = mediaCell?.querySelector('picture') || mediaCell?.querySelector('img');
    if (picture) mediaWrap.append(picture);

    // Top-to-Bottom White Fade Overlay + Text Content
    const contentWrap = document.createElement('div');
    contentWrap.className = 'industries-card-content';

    const paragraphs = [...(textCell?.querySelectorAll('p') || [])].filter(
      (p) => !p.querySelector('a') || p.textContent.trim().toLowerCase() !== 'learn more',
    );

    const titleEl = document.createElement('h3');
    titleEl.className = 'industries-card-title';

    const subtitleEl = document.createElement('p');
    subtitleEl.className = 'industries-card-subtitle';

    const detailEl = document.createElement('p');
    detailEl.className = 'industries-card-detail';

    if (paragraphs.length >= 1) {
      titleEl.textContent = paragraphs[0].textContent.trim();
    }
    if (paragraphs.length >= 2) {
      subtitleEl.textContent = paragraphs[1].textContent.trim();
    }
    if (paragraphs.length >= 3) {
      detailEl.textContent = paragraphs[2].textContent.trim();
    }

    contentWrap.append(titleEl);
    if (subtitleEl.textContent) contentWrap.append(subtitleEl);
    if (detailEl.textContent) contentWrap.append(detailEl);

    // Bottom "Learn more ->" CTA inside the card
    const cardCta = document.createElement('span');
    cardCta.className = 'industries-card-cta';
    cardCta.innerHTML = 'Learn more <span class="industries-card-arrow" aria-hidden="true">&rarr;</span>';

    card.append(mediaWrap, contentWrap, cardCta);
    track.append(card);
    return card;
  });

  // Bottom Controls Bar: Pause/Play + Progress Line + Prev/Next Arrows
  const controlsBar = document.createElement('div');
  controlsBar.className = 'industries-controls';

  const pauseBtn = document.createElement('button');
  pauseBtn.type = 'button';
  pauseBtn.className = 'industries-pause-btn';
  pauseBtn.setAttribute('aria-label', 'Pause carousel');
  pauseBtn.textContent = '❚❚';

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
    activeIndex = (newIndex + cards.length) % cards.length;

    cards.forEach((c, i) => {
      c.classList.toggle('is-active', i === activeIndex);
    });

    const targetCard = cards[activeIndex];
    if (targetCard) {
      track.scrollTo({
        left: targetCard.offsetLeft - track.offsetLeft,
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
    }, 4500);
  }

  pauseBtn.addEventListener('click', () => {
    isPlaying = !isPlaying;
    pauseBtn.textContent = isPlaying ? '❚❚' : '▶';
    pauseBtn.setAttribute('aria-label', isPlaying ? 'Pause carousel' : 'Play carousel');
    if (isPlaying) startAutoplay();
    else clearInterval(autoplayTimer);
  });

  prevBtn.addEventListener('click', () => {
    setActiveSlide(activeIndex - 1);
    startAutoplay();
  });

  nextBtn.addEventListener('click', () => {
    setActiveSlide(activeIndex + 1);
    startAutoplay();
  });

  cards.forEach((card, idx) => {
    card.addEventListener('mouseenter', () => {
      setActiveSlide(idx);
    });
  });

  carouselCol.append(track, controlsBar);
  layout.append(introCol, carouselCol);
  block.replaceChildren(layout);

  setActiveSlide(0);
  startAutoplay();
}
