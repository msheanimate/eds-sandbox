const FIELDS = [
  ['email', 'Business Email', 'email', 'email'],
  ['firstName', 'First Name', 'text', 'given-name'],
  ['lastName', 'Last Name', 'text', 'family-name'],
  ['company', 'Company Name', 'text', 'organization'],
];

// section-metadata keys (as they appear in section.dataset)
const SETTINGS = [
  'eyebrowColor', 'eyebrowSize', 'eyebrowWeight', 'headerColor', 'headerSize',
  'headerWeight', 'headerAccentColor', 'headerAccentWeight', 'buttonBg',
  'buttonFontSize', 'buttonFontColor',"background"
];

function applySettings(block) {
  const section = block.closest('.section');
  SETTINGS.forEach((key) => {
    let value = (section?.dataset[key] || '').trim().replace(/;+$/, '');
    if (!value) return;
    if (key.endsWith('Size') && /^[\d.]+$/.test(value)) value = `${value}px`;
    const name = key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
    block.style.setProperty(`--ct-${name}`, value);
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

  const button = document.createElement('button');
  button.type = 'submit';
  button.textContent = buttonLine?.textContent.trim() || 'Start a conversation';

  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  form.append(button, ...consent, status);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    status.textContent = 'Demo form: nothing was sent.';
  });

  const text = document.createElement('div');
  text.className = 'contact-text';
  text.append(...above);
  if (heading) text.append(heading);

  const inner = document.createElement('div');
  inner.className = 'contact-inner';
  inner.append(form, text);
  block.replaceChildren(...(picture ? [picture] : []), inner);
}

