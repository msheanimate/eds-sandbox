import { fetchSheetCSV } from '../../scripts/scripts.js';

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

function buildContactForm(ctaLabel, disclaimerText) {
  const formCard = document.createElement('div');
  formCard.className = 'contact-cta-card';

  const form = document.createElement('form');
  form.className = 'contact-cta-form';
  form.noValidate = true;

  const fields = [
    { name: 'email', type: 'email', placeholder: 'Business Email', required: true },
    { name: 'firstName', type: 'text', placeholder: 'First Name', required: true },
    { name: 'lastName', type: 'text', placeholder: 'Last Name', required: true },
    { name: 'company', type: 'text', placeholder: 'Company Name', required: false },
  ];

  fields.forEach(({ name, type, placeholder, required }) => {
    const input = document.createElement('input');
    input.type = type;
    input.name = name;
    input.placeholder = placeholder;
    input.setAttribute('aria-label', placeholder);
    if (required) input.required = true;
    form.append(input);
  });

  // Visual reCAPTCHA widget box
  const captchaBox = document.createElement('div');
  captchaBox.className = 'contact-cta-captcha';
  captchaBox.innerHTML = `
    <label class="contact-cta-captcha-check">
      <input type="checkbox" name="captcha" required />
      <span>I'm not a robot</span>
    </label>
    <div class="contact-cta-captcha-badge" aria-hidden="true">
      <span class="captcha-icon">&#x21BB;</span>
      <span class="captcha-label">reCAPTCHA</span>
      <span class="captcha-terms">Privacy - Terms</span>
    </div>
  `;
  form.append(captchaBox);

  const submitBtn = document.createElement('button');
  submitBtn.type = 'submit';
  submitBtn.className = 'contact-cta-submit';
  submitBtn.textContent = ctaLabel || 'Start a conversation';
  form.append(submitBtn);

  const disclaimer = document.createElement('p');
  disclaimer.className = 'contact-cta-disclaimer';
  disclaimer.innerHTML = disclaimerText
    .replace(
      /privacy policy\.?/i,
      '<a href="/privacy-policy">privacy policy.</a>',
    );
  form.append(disclaimer);

  const statusMsg = document.createElement('p');
  statusMsg.className = 'contact-cta-status';
  statusMsg.setAttribute('role', 'status');
  form.append(statusMsg);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const emailVal = form.elements.email.value.trim();
    const firstVal = form.elements.firstName.value.trim();
    const checked = form.elements.captcha.checked;

    if (!emailVal || !firstVal) {
      statusMsg.textContent = 'Please enter your business email and first name.';
      statusMsg.classList.add('is-error');
      return;
    }

    if (!checked) {
      statusMsg.textContent = 'Please verify that you are not a robot.';
      statusMsg.classList.add('is-error');
      return;
    }

    statusMsg.classList.remove('is-error');
    statusMsg.textContent = `Thanks, ${firstVal}! Our team will reach out shortly.`;
    form.reset();
  });

  formCard.append(form);
  return formCard;
}

export default async function decorate(block) {
  const section = block.closest('.section');
  if (section) {
    section.classList.add('contact-cta-section');
  }

  let bgSrc = '/images/hero/contact-bg-footer.png';
  let eyebrowText = 'GET IN TOUCH';
  let headingHtml = "Let's discuss how Bounteous can help your organization turn <strong>AI into business outcomes</strong>";
  let ctaLabel = 'Start a conversation';
  let disclaimerText = 'By submitting this information, you consent to receiving the communications requested above in accordance with our privacy policy.';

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
      const csvText = await fetchSheetCSV(csvUrl);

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

      if (rows[1]) {
        const [colA, colB, colC, colD, colE] = rows[1];
        if (colA) bgSrc = colA;
        if (colB) eyebrowText = colB;
        if (colC) {
          headingHtml = colC.replace(
            /(AI into business outcomes)/i,
            '<strong>$1</strong>',
          );
        }
        if (colD) ctaLabel = colD;
        if (colE) disclaimerText = colE;
      }
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Error loading contact-cta CSV:', err);
    }
  } else {
    // Mode B: Direct da.live table fallback (supports 5-column or 2-column table)
    const firstRow = block.children[0];
    if (firstRow) {
      const cells = [...firstRow.children];

      if (cells.length >= 5) {
        const [col1, col2, col3, col4, col5] = cells;
        const img = col1?.querySelector('img');
        if (img?.src) bgSrc = img.src;
        else if (col1?.textContent.trim().startsWith('/')) bgSrc = col1.textContent.trim();

        if (col2?.textContent.trim()) eyebrowText = col2.textContent.trim();
        if (col3?.textContent.trim()) {
          headingHtml = col3.textContent.trim().replace(
            /(AI into business outcomes)/i,
            '<strong>$1</strong>',
          );
        }
        if (col4?.textContent.trim()) ctaLabel = col4.textContent.trim();
        if (col5?.textContent.trim()) disclaimerText = col5.textContent.trim();
      } else {
        const [col1, col2] = cells;
        const img = col1?.querySelector('img');
        if (img?.src) bgSrc = img.src;
        else if (col1?.textContent.trim().startsWith('/')) bgSrc = col1.textContent.trim();

        if (col2) {
          const paragraphs = [...col2.querySelectorAll('p')];
          const h2 = col2.querySelector('h1, h2, h3');
          if (paragraphs[0]) eyebrowText = paragraphs[0].textContent.trim();
          if (h2) headingHtml = h2.innerHTML;
          if (paragraphs[1]) ctaLabel = paragraphs[1].textContent.trim();
          if (paragraphs[2]) disclaimerText = paragraphs[2].textContent.trim();
        }
      }
    }
  }

  if (bgSrc) {
    block.style.backgroundImage = `url('${bgSrc}')`;
  }

  const layout = document.createElement('div');
  layout.className = 'contact-cta-layout';

  // Left: Frosted Glass Form Card
  const formCard = buildContactForm(ctaLabel, disclaimerText);

  // Right: Eyebrow + Gradient Heading
  const copyCol = document.createElement('div');
  copyCol.className = 'contact-cta-copy';

  const eyebrow = document.createElement('p');
  eyebrow.className = 'contact-cta-eyebrow';
  eyebrow.textContent = eyebrowText;

  const heading = document.createElement('h2');
  heading.className = 'contact-cta-heading';
  heading.innerHTML = headingHtml;

  copyCol.append(eyebrow, heading);
  layout.append(formCard, copyCol);
  block.replaceChildren(layout);
}
