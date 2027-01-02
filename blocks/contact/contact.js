const FIELDS = [
  ['email', 'Business Email', 'email', 'email'],
  ['firstName', 'First Name', 'text', 'given-name'],
  ['lastName', 'Last Name', 'text', 'family-name'],
  ['company', 'Company Name', 'text', 'organization'],
];

// section-metadata keys (as they appear in section.dataset)
const SETTINGS = [
  'eyebrowColor', 'eyebrowSize', 'eyebrowWeight', 'headerColor', 'headingColor', 'headerSize',
  'headerWeight', 'headerAccentColor', 'headerAccentWeight', 'buttonBg',
  'buttonFontSize', 'buttonFontColor', 'textColor', 'background',
];

// Google reCAPTCHA v2 checkbox
function addCaptcha(container, sitekey) {
  if (sitekey.startsWith('6LeIxAcT')) { // test-key box: looks only
    container.innerHTML = '<label style="display:flex;align-items:center;gap:14px;width:300px;max-width:100%;height:76px;padding:0 14px;box-sizing:border-box;background:#f9f9f9;color:#222;border:1px solid #d3d3d3;border-radius:3px"><input type="checkbox" style="width:28px;height:28px;margin:0">I am not a robot</label>';
    return;
  }
  const render = () => window.grecaptcha.ready(() => {
    container.dataset.widgetId = window.grecaptcha.render(container, { sitekey, theme: 'light' });
  });
  if (window.grecaptcha) {
    render();
    return;
  }
  let script = document.querySelector('script[src^="https://google.com"]');
  if (!script) {
    script = document.createElement('script');
    script.src = 'https://google.com';
    script.async = true;
    document.head.append(script);
  }
  script.addEventListener('load', render);
}

function applySettings(block) {
  const section = block.closest('.section');
  SETTINGS.forEach((key) => {
    let value = (section?.dataset[key] || '').trim().replace(/;+$/, '');
    if (!value) return;
    if (key.endsWith('Size') && /^[\d.]+$/.test(value)) value = `${value}px`;
    if (/(Color|Bg|background)$/.test(key)) {
      const hex = value.replace(/^#+/, '');
      if (/^[0-9a-fA-F]{3,8}$/.test(hex)) value = `#${hex}`;
    }
    const mappedKey = key === 'headingColor' ? 'headerColor' : key;
    const name = mappedKey.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
    block.style.setProperty(`--ct-${name}`, value);
    if (section) section.style.setProperty(`--ct-${name}`, value);
  });
}

// every line of text in the table, in order
function readLines(block) {
  return [...block.querySelectorAll(':scope > div > div')].flatMap((cell) => {
    const blocks = [...cell.children].filter((el) => /^(H[1-6]|P)$/.test(el.tagName));
    if (blocks.length) return blocks;
    const p = document.createElement('p');
    p.append(...cell.childNodes);
    return [p];
  }).filter((el) => {
    const text = el.textContent.trim().toLowerCase();
    return text && !['contact', 'background-image'].includes(text);
  });
}

export default function decorate(block) {
  applySettings(block);
  const picture = block.querySelector('picture');
  // optional "description" row: text shown under the heading
  const row = [...block.children]
    .find((el) => el.firstElementChild?.textContent.trim().toLowerCase() === 'description');
  const intro = document.createElement('div');
  intro.className = 'contact-intro';
  if (row) {
    const cell = row.children[1];
    if (cell?.querySelector('p')) intro.append(...cell.children);
    else if (cell?.textContent.trim()) {
      const p = document.createElement('p');
      p.append(...cell.childNodes);
      intro.append(p);
    }
    row.remove();
  }
  // optional "captcha" row: the reCAPTCHA site key
  const captchaRow = [...block.children]
    .find((el) => el.firstElementChild?.textContent.trim().toLowerCase() === 'captcha');
  const sitekey = captchaRow?.children[1]?.textContent.trim();
  captchaRow?.remove();
  const lines = readLines(block);
  const at = lines.findIndex((el) => /^H[1-6]$/.test(el.tagName));

  // above the heading: eyebrow. below it: button text, then consent text
  const above = at > -1 ? lines.slice(0, at) : [];
  const heading = at > -1 ? lines[at] : null;
  const [buttonLine, ...consent] = at > -1 ? lines.slice(at + 1) : lines;

  const form = document.createElement('form');
  FIELDS.forEach(([name, label, type, autocomplete]) => {
    const input = document.createElement('input');
    Object.assign(input, {
      name, type, autocomplete, placeholder: label, required: true,
    });
    input.setAttribute('aria-label', label);
    form.append(input);
  });

  const captcha = document.createElement('div');
  captcha.className = 'contact-captcha';
  if (sitekey) form.append(captcha);

  const button = document.createElement('button');
  button.type = 'submit';
  button.textContent = buttonLine?.textContent.trim() || 'Start a conversation';

  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  form.append(button, ...consent, status);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = captcha.dataset.widgetId;
    if (sitekey && !sitekey.startsWith('6LeIxAcT') && (id === undefined || !window.grecaptcha.getResponse(Number(id)))) {
      status.textContent = 'Please check the "I\'m not a robot" box.';
      return;
    }
    status.textContent = 'Demo form: nothing was sent.';
  });

  const text = document.createElement('div');
  text.className = 'contact-text';
  text.append(...above);
  if (heading) text.append(heading);
  text.append(intro);

  const inner = document.createElement('div');
  inner.className = 'contact-inner';
  inner.append(form, text);
  block.replaceChildren(...(picture ? [picture] : []), inner);
  if (sitekey) addCaptcha(captcha, sitekey);
}
