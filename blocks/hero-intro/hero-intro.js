
/**
 * Decorates the hero-intro block by extracting an optional logo and up to two
 * lines of text (headline + subheader), rebuilding clean semantic markup, and
 * triggering the sequenced CSS entrance animation.
 */
export default function decorate(block) {
  // 1. Capture the first authored logo (<picture> or standalone <img>)
  const logo = block.querySelector('picture, img');

  // 2. Collect unique, non-empty leaf text lines regardless of authored tag
  const leafNodes = [...block.querySelectorAll('h1, h2, h3, h4, p, div')].filter(
    (el) => el.children.length === 0 && el.textContent.trim().length > 0,
  );

  let textLines = [...new Set(leafNodes.map((el) => el.textContent.trim()))];

  // Fallback: split raw text lines if authored directly inside a table cell without inner tags
  if (!textLines.length) {
    textLines = block.textContent
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
  }

  // Clear raw table markup before mounting structured elements
  block.textContent = '';

  // 3. Mount the logo wrapper if an image was provided
  if (logo) {
    const logoWrap = document.createElement('div');
    logoWrap.className = 'hero-intro-logo';
    logoWrap.append(logo);
    block.append(logoWrap);
  }

  // 4. Mount the primary headline (line 1) and subheader (line 2)
  const [titleText, subtitleText] = textLines;
  if (titleText || subtitleText) {
    const contentWrap = document.createElement('div');
    contentWrap.className = 'hero-intro-content';

    if (titleText) {
      const h1 = document.createElement('h1');
      h1.className = 'hero-intro-title';
      h1.textContent = titleText;
      contentWrap.append(h1);
    }

    if (subtitleText) {
      const p = document.createElement('p');
      p.className = 'hero-intro-subtitle';
      p.textContent = subtitleText;
      contentWrap.append(p);
    }

    block.append(contentWrap);
  }

  // 5. Wait two animation frames so initial CSS states paint before triggering transitions
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      block.classList.add('is-visible');
    });
  });
}
