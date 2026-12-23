export default function decorate(block) {
  const pictures = [...block.querySelectorAll('picture, img')].filter(
    (el) => el.tagName === 'PICTURE' || !el.closest('picture'),
  );
  if (!pictures.length) return;

  // Check if the author included an optional heading/eyebrow text before the logos
  const headingEl = block.querySelector('h1, h2, h3, h4, p');
  const headingText = headingEl && !headingEl.querySelector('img, picture')
    ? headingEl.textContent.trim()
    : '';

  const track = document.createElement('div');
  track.className = 'logo-scroller-track';

  const buildGroup = (isClone = false) => {
    const group = document.createElement('div');
    group.className = 'logo-scroller-group';
    if (isClone) group.setAttribute('aria-hidden', 'true');

    pictures.forEach((pic) => {
      const item = document.createElement('div');
      item.className = 'logo-scroller-item';
      item.append(pic.cloneNode(true));
      group.append(item);
    });
    return group;
  };

  track.append(buildGroup(false), buildGroup(true));

  const viewport = document.createElement('div');
  viewport.className = 'logo-scroller-viewport';
  viewport.append(track);

  block.textContent = '';
  if (headingText) {
    const label = document.createElement('p');
    label.className = 'logo-scroller-label';
    label.textContent = headingText;
    block.append(label);
  }
  block.append(viewport);
}
