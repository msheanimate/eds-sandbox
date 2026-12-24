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

function buildInsightCard({ imgSrc, pictureEl, category, title, href }) {
  const card = document.createElement('a');
  card.className = 'insights-card';
  card.href = href || '#';

  const mediaWrap = document.createElement('div');
  mediaWrap.className = 'insights-card-media';

  if (pictureEl) {
    mediaWrap.append(pictureEl);
  } else if (imgSrc) {
    const img = document.createElement('img');
    img.src = imgSrc;
    img.alt = title || 'Insight article';
    img.loading = 'lazy';
    mediaWrap.append(img);
  }

  const bodyWrap = document.createElement('div');
  bodyWrap.className = 'insights-card-body';

  if (category) {
    const catEl = document.createElement('span');
    catEl.className = 'insights-card-category';
    catEl.textContent = category;
    bodyWrap.append(catEl);
  }

  const titleEl = document.createElement('h3');
  titleEl.className = 'insights-card-title';
  titleEl.textContent = title;
  bodyWrap.append(titleEl);

  const ctaEl = document.createElement('span');
  ctaEl.className = 'insights-card-cta';
  ctaEl.innerHTML = 'Read more <span class="insights-card-arrow" aria-hidden="true">&rarr;</span>';
  bodyWrap.append(ctaEl);

  card.append(mediaWrap, bodyWrap);
  return card;
}

export default async function decorate(block) {
  const section = block.closest('.section');
  if (section) {
    section.classList.add('insights-section');
  }

  const grid = document.createElement('div');
  grid.className = 'insights-cards-grid';

  // Mode A: Published Google Sheet CSV URL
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

      const elements = [];

      // Row 1 (index 1 = Row 2 in Sheet): Header (A2, B2) & Footer Button (C2, D2)
      let footerWrap = null;
      if (rows[1]) {
        const [
          eyebrowText = '',
          headingText = '',
          buttonLabel = '',
          buttonHref = '/insights',
        ] = rows[1];

        if (eyebrowText || headingText) {
          const headerWrap = document.createElement('div');
          headerWrap.className = 'insights-header';

          if (eyebrowText) {
            const eyebrow = document.createElement('p');
            eyebrow.className = 'insights-eyebrow';
            eyebrow.textContent = eyebrowText;
            headerWrap.append(eyebrow);
          }

          if (headingText) {
            const h2 = document.createElement('h2');
            h2.textContent = headingText;
            headerWrap.append(h2);
          }

          elements.push(headerWrap);
        }

        if (buttonLabel) {
          footerWrap = document.createElement('div');
          footerWrap.className = 'insights-footer';

          const moreBtn = document.createElement('a');
          moreBtn.className = 'insights-more-btn';
          moreBtn.href = buttonHref || '/insights';
          moreBtn.textContent = buttonLabel;
          footerWrap.append(moreBtn);
        }
      }

      // Rows 2..N (index 2+ = Rows 3..5 in Sheet): Cards
      rows.slice(2).forEach((cols) => {
        const [imgSrc, category = 'Press Release', title = '', href = '#'] = cols;
        if (!imgSrc && !title) return;
        grid.append(buildInsightCard({ imgSrc, category, title, href }));
      });

      elements.push(grid);
      if (footerWrap) elements.push(footerWrap);

      block.replaceChildren(...elements);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Error loading insights-cards CSV:', err);
    }
    return;
  }

  // Mode B: Direct da.live 2-column table fallback
  [...block.children].forEach((row) => {
    const [mediaCol, textCol] = row.children;
    if (!mediaCol || !textCol) return;

    const existingLink = textCol.querySelector('a') || mediaCol.querySelector('a');
    const pictureEl = mediaCol.querySelector('picture') || mediaCol.querySelector('img');
    const paragraphs = [...textCol.querySelectorAll('p')].filter(
      (p) => !p.querySelector('a') || p.textContent.trim().toLowerCase() !== 'read more',
    );

    const category = paragraphs.length >= 2 ? paragraphs[0].textContent.trim() : 'Press Release';
    const title = paragraphs.length >= 2
      ? paragraphs[1].textContent.trim()
      : (paragraphs[0]?.textContent.trim() || '');

    grid.append(buildInsightCard({
      pictureEl,
      category,
      title,
      href: existingLink ? existingLink.href : '#',
    }));
  });

  block.replaceChildren(grid);
}
