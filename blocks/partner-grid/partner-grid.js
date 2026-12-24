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

export default async function decorate(block) {
  const section = block.closest('.section');
  if (section) {
    section.classList.add('partners-section');
  }

  const layout = document.createElement('div');
  layout.className = 'partners-layout';

  const introCol = document.createElement('div');
  introCol.className = 'partners-intro';

  const logoGrid = document.createElement('ul');
  logoGrid.className = 'partners-logos';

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

      // Row 1 (index 1 = Row 2 in Sheet): Left Intro Content
      if (rows[1]) {
        const [
          eyebrowText = 'PARTNERS',
          headingText = 'Our Partnerships Accelerate Innovation',
          bodyCopy = '',
          ctaLabel = 'Meet our partners',
          ctaHref = '/partners',
        ] = rows[1];

        const eyebrow = document.createElement('p');
        eyebrow.className = 'partners-eyebrow';
        eyebrow.textContent = eyebrowText;

        const h2 = document.createElement('h2');
        const words = headingText.trim().split(/\s+/);
        if (words.length > 1) {
          const lastWord = words.pop();
          h2.innerHTML = `${words.join(' ')} <strong>${lastWord}</strong>`;
        } else {
          h2.textContent = headingText;
        }

        const desc = document.createElement('p');
        desc.className = 'partners-desc';
        desc.textContent = bodyCopy;

        const cta = document.createElement('a');
        cta.className = 'partners-cta';
        cta.href = ctaHref || '/partners';
        cta.textContent = ctaLabel;

        introCol.append(eyebrow, h2, desc, cta);
      }

      // Rows 2..N (index 2+ = Rows 3..17 in Sheet): Partner Logos
      rows.slice(2).forEach((cols) => {
        const [imgSrc, altText = 'Partner logo', href = ''] = cols;
        if (!imgSrc) return;

        const li = document.createElement('li');
        li.className = 'partners-logo-item';

        const img = document.createElement('img');
        img.src = imgSrc;
        img.alt = altText;
        img.loading = 'lazy';

        if (href) {
          const a = document.createElement('a');
          a.href = href;
          a.setAttribute('aria-label', altText);
          a.append(img);
          li.append(a);
        } else {
          li.append(img);
        }

        logoGrid.append(li);
      });

      layout.append(introCol, logoGrid);
      block.replaceChildren(layout);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Error loading partners-grid CSV:', err);
    }
  }
}
