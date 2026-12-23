/**
 * Splits a single CSV line into an array of cell values, properly handling
 * commas inside double-quoted strings and escaped double quotes ("").
 */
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

/**
 * Builds the 2-column Arc Banner DOM structure:
 * - Left column (.arc-banner-media): Logo image
 * - Right column (.arc-banner-content): Description copy + pill CTA link
 */
function buildBannerDOM(logoUrl, rawContent = '', ctaHref = '/arc') {
  const row = document.createElement('div');

  // 1. Left Column: Logo Image
  const mediaCol = document.createElement('div');
  mediaCol.className = 'arc-banner-media';

  if (logoUrl && logoUrl.startsWith('http')) {
    const img = document.createElement('img');
    img.src = logoUrl;
    img.alt = 'Bounteous Arc';
    img.loading = 'lazy';
    mediaCol.append(img);
  }

  // 2. Right Column: Description + CTA Link
  const contentCol = document.createElement('div');
  contentCol.className = 'arc-banner-content';

  let descriptionText = rawContent.replace(/\bPlatform platform\b/i, 'Platform');
  let ctaText = 'Learn more';

  // Extract trailing "Learn more" phrase so it can render as a dedicated CTA link
  const ctaMatch = descriptionText.match(/^(.*?)(?:\s+(Learn more))\.?$/i);
  if (ctaMatch) {
    descriptionText = ctaMatch[1].trim();
    ctaText = ctaMatch[2].trim();
  }

  if (descriptionText) {
    const p = document.createElement('p');
    p.textContent = descriptionText;
    contentCol.append(p);
  }

  const ctaWrap = document.createElement('p');
  ctaWrap.className = 'arc-banner-cta-wrap';

  const cta = document.createElement('a');
  cta.href = ctaHref;
  cta.textContent = ctaText;
  cta.className = 'arc-banner-cta';

  ctaWrap.append(cta);
  contentCol.append(ctaWrap);

  row.append(mediaCol, contentCol);
  return row;
}

export default async function decorate(block) {
  // Extract a published Google Sheets CSV URL from either an <a> tag or plain text
  const link = block.querySelector('a');
  const rawText = block.textContent.trim();
  const urlMatch = (link ? link.href : rawText).match(/https?:\/\/[^\s"'<>]+/);
  const csvUrl = urlMatch && urlMatch[0].includes('output=csv') ? urlMatch[0] : '';

  // Mode A: Fetch and render from the published Google Sheet CSV
  if (csvUrl) {
    try {
      const resp = await fetch(csvUrl);
      if (!resp.ok) throw new Error(`Failed to fetch CSV: ${resp.status}`);

      const csvText = await resp.text();
      const lines = csvText.split(/\r?\n/).filter((line) => line.trim() !== '');

      // Row 0 is the "Arc Banner" header (A1); Row 1 holds [logoUrl, copyText, optionalLink]
      if (lines.length >= 2) {
        const [logoUrl, copyText, optionalLink] = parseCSVRow(lines[1]);
        const bannerRow = buildBannerDOM(logoUrl, copyText || '', optionalLink || '/arc');
        block.replaceChildren(bannerRow);
      }
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Error loading arc-banner CSV:', err);
    }
    return;
  }

  // Mode B: Fallback if authored directly as a 2-column table in da.live
  const row = block.querySelector(':scope > div');
  if (!row) return;

  const [mediaCol, contentCol] = row.children;
  if (mediaCol) mediaCol.classList.add('arc-banner-media');

  if (contentCol) {
    contentCol.classList.add('arc-banner-content');
    const ctaLink = contentCol.querySelector('a');
    if (ctaLink) {
      ctaLink.classList.add('arc-banner-cta');
      ctaLink.classList.remove('button', 'primary', 'secondary');
      const buttonContainer = ctaLink.closest('.button-container');
      if (buttonContainer) buttonContainer.classList.add('arc-banner-cta-wrap');
    }
  }
}
