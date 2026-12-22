function parseCSV(text) {
  const [headerLine, ...lines] = text.trim().split('\n');
  const headers = headerLine.split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
  return lines.map((line) => {
    const values = line.split(',').map((v) => v.trim().replace(/^"|"$/g, ''));
    return Object.fromEntries(headers.map((h, i) => [h, values[i]]));
  });
}

export default async function decorate(block) {
  const rows = [...block.children];
  const logoPicture = rows[0]?.querySelector('picture, img');
  const link = block.querySelector('a[href*="output=csv"]');

  if (!link) return;

  const resp = await fetch(link.href);
  if (!resp.ok) return;

  const dataRows = parseCSV(await resp.text());
  const row = dataRows[0];
  if (!row) return;

  block.textContent = '';

  // 1. Use the Bounteous logo authored directly in Row 2 of da.live
  if (logoPicture) {
    const logoWrap = document.createElement('div');
    logoWrap.className = 'hero-intro-logo';
    logoWrap.append(logoPicture);
    block.append(logoWrap);
  }

  // 2. Build Heading & Subheader from the Google Sheet
  const contentWrap = document.createElement('div');
  contentWrap.className = 'hero-intro-content';

  if (row.heading) {
    const h1 = document.createElement('h1');
    h1.className = 'hero-intro-title';
    h1.textContent = row.heading;
    contentWrap.append(h1);
  }

  if (row.subheader) {
    const p = document.createElement('p');
    p.className = 'hero-intro-subtitle';
    p.textContent = row.subheader;
    contentWrap.append(p);
  }

  block.append(contentWrap);

  // 3. Trigger animation when visible
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        block.classList.add('is-visible');
        observer.unobserve(block);
      }
    });
  }, { threshold: 0.2 });

  observer.observe(block);
}
