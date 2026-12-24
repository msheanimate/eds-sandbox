
/**
 * Decorates the parallax block by separating the background media (<picture> or <img>)
 * from foreground content, then applying GPU-accelerated vertical parallax scrolling
 * while respecting the user's reduced-motion preference.
 */
export default function decorate(block) {
  // 1. Locate the authored background media (<picture> or standalone <img>)
  const picture = block.querySelector('picture, img');
  if (!picture) return;

  // 2. Move media into its own dedicated background layer and clean up any empty <p> wrapper
  const media = document.createElement('div');
  media.className = 'parallax-media';
  const wrapper = picture.parentElement;
  media.append(picture);
  if (wrapper?.tagName === 'P' && !wrapper.textContent.trim()) {
    wrapper.remove();
  }

  // 3. Collect remaining cell nodes into a foreground content container
  const content = document.createElement('div');
  content.className = 'parallax-content';
  block.querySelectorAll(':scope > div > div').forEach((cell) => {
    content.append(...cell.childNodes);
  });

  // Replace raw table markup with the clean media + content structure
  if (content.hasChildNodes()) {
    block.replaceChildren(media, content);
  } else {
    block.replaceChildren(media);
  }

  // 4. Set up scroll-driven parallax state and reduced-motion accessibility check
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  let queued = false;

  // Calculates normalized viewport progress (-1 to 1) and shifts the media layer on the GPU
  const update = () => {
    queued = false;
    if (reduceMotion.matches) {
      media.style.transform = '';
      return;
    }

    const { top, height } = block.getBoundingClientRect();
    const range = (window.innerHeight + height) / 2;
    if (range <= 0) return;

    const progress = (top + height / 2 - window.innerHeight / 2) / range;
    const clamped = Math.max(-1, Math.min(1, progress));
    const offsetY = (clamped * height * -0.2).toFixed(2);
    media.style.transform = `translate3d(0, ${offsetY}px, 0)`;
  };

  // Throttles scroll/resize updates to one calculation per animation frame while visible
  const onScroll = () => {
    if (visible && !queued) {
      queued = true;
      window.requestAnimationFrame(update);
    }
  };

  // 5. Only compute parallax transforms when the block is inside or entering the viewport
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) onScroll();
  });
  observer.observe(block);

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  reduceMotion.addEventListener('change', update);
}
