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

function createCard({ imgSrc, pictureEl, title, description, href }) {
  const card = document.createElement(href ? 'a' : 'article');
  card.className = 'solutions-card';
  if (href) card.href = href;

  const mediaWrap = document.createElement('div');
  mediaWrap.className = 'solutions-card-media';

  if (pictureEl) {
    mediaWrap.append(pictureEl);
  } else if (imgSrc) {
    const img = document.createElement('img');
    img.src = imgSrc;
    img.alt = title || 'Solution visual';
    img.loading = 'lazy';
    mediaWrap.append(img);
  }

  const contentWrap = document.createElement('div');
  contentWrap.className = 'solutions-card-content';

  const titleEl = document.createElement('h3');
  titleEl.className = 'solutions-card-title';
  titleEl.textContent = title;
  contentWrap.append(titleEl);

  if (description) {
    const descEl = document.createElement('p');
    descEl.className = 'solutions-card-desc';
    descEl.textContent = description;
    contentWrap.append(descEl);
  }

  card.append(mediaWrap, contentWrap);
  return card;
}

export default async function decorate(block) {
  const section = block.closest('.section');
  if (section) {
    section.classList.add('solutions-section');
    const defaultContent = section.querySelector('.default-content-wrapper');
    if (defaultContent) {
      const eyebrow = defaultContent.querySelector('p:first-child');
      if (eyebrow && eyebrow.textContent.trim().length < 30) {
        eyebrow.classList.add('solutions-eyebrow');
      }
      const heading = defaultContent.querySelector('h1, h2, h3');
      if (heading) {
        heading.classList.add('solutions-heading');
      }
    }
  }

  const grid = document.createElement('div');
  grid.className = 'solutions-cards-grid';

  // Fetch from published Google Sheet CSV URL
  const link = block.querySelector('a');
  const rawText = block.textContent.replace(/\s+/g, '').trim();
  let csvUrl = '';

  if (link && link.href.includes('https://google.com')) {
    csvUrl = link.href;
  } else if (rawText.includes('https://google.com')) {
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

      // Skip row 0 ("Solutions Cards") and build cards from rows 1..4
      rows.slice(1).forEach((cols) => {
        const [imgSrc, colB = '', colC = '', colD = ''] = cols;
        if (!imgSrc && !colB) return;

        let title = colB;
        let description = colC;
        const href = colD;

        if (!description && (colB.includes('|') || colB.includes('\n'))) {
          const parts = colB.split(/\||\r?\n/).map((s) => s.trim()).filter(Boolean);
          [title, ...parts] = parts;
          description = parts.join(' ');
        }

        grid.append(createCard({ imgSrc, title, description, href }));
      });

      block.replaceChildren(grid);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Error loading solutions-cards CSV:', err);
    }
    return;
  }

  // Fallback for inline da.live table rows
  [...block.children].forEach((row) => {
    const [mediaCol, textCol] = row.children;
    if (!mediaCol || !textCol) return;

    const existingLink = textCol.querySelector('a') || mediaCol.querySelector('a');
    const pictureEl = mediaCol.querySelector('picture') || mediaCol.querySelector('img');
    const strongOrHeading = textCol.querySelector('strong, h1, h2, h3, h4');
    const paragraphs = [...textCol.querySelectorAll('p')];

    let title = '';
    let description = '';

    if (paragraphs.length >= 2) {
      title = paragraphs[0].textContent.trim();
      description = paragraphs.slice(1).map((p) => p.textContent.trim()).join(' ');
    } else if (strongOrHeading) {
      title = strongOrHeading.textContent.trim();
      const clone = textCol.cloneNode(true);
      const toRemove = clone.querySelector('strong, h1, h2, h3, h4');
      if (toRemove) toRemove.remove();
      description = clone.textContent.trim();
    } else {
      const lines = textCol.innerText.split('\n').map((l) => l.trim()).filter(Boolean);
      title = lines[0] || '';
      description = lines.slice(1).join(' ');
    }

    grid.append(createCard({
      pictureEl,
      title,
      description,
      href: existingLink ? existingLink.href : '',
    }));
  });

  block.replaceChildren(grid);
}
