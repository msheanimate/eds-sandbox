export default function decorate(block) {
  const logo = block.querySelector('picture, img');

  // Grab every non-empty text line in the block, regardless of tag (h1, h2, p, div)
  const textLines = [...block.querySelectorAll('h1, h2, h3, h4, p, div')]
    .filter((el) => el.children.length === 0 && el.textContent.trim().length > 0)
    .map((el) => el.textContent.trim());

  // Fallback if text was placed directly inside a cell without inner tags
  if (textLines.length === 0) {
    block.innerText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .forEach((line) => textLines.push(line));
  }

  block.textContent = '';

  // 1. Logo
  if (logo) {
    const logoWrap = document.createElement('div');
    logoWrap.className = 'hero-intro-logo';
    logoWrap.append(logo);
    block.append(logoWrap);
  }

  // 2. Heading (1st line of text) & Subheader (2nd line of text)
  const contentWrap = document.createElement('div');
  contentWrap.className = 'hero-intro-content';

  if (textLines[0]) {
    const h1 = document.createElement('h1');
    h1.className = 'hero-intro-title';
    h1.textContent = textLines[0];
    contentWrap.append(h1);
  }

  if (textLines[1]) {
    const p = document.createElement('p');
    p.className = 'hero-intro-subtitle';
    p.textContent = textLines[1];
    contentWrap.append(p);
  }

  block.append(contentWrap);

  // 3. Trigger animation
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      block.classList.add('is-visible');
    });
  });
}
