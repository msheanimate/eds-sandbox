const SETTINGS = [
  'bgColor', 'textColor', 'textSize', 'textWeight', 'textPadding', 'textMargin',
  'headingColor', 'headingAccentColor', 'headingSize', 'headingWeight', 'headingPadding',
  'headingMargin', 'imagePadding', 'imageMargin',
];

export default function decorate(block) {
  const section = block.closest('.section');
  SETTINGS.forEach((key) => {
    let value = (section.dataset[key] || '').trim().replace(/;+$/, '');
    if (!value) return;
    if (/(Size|Padding|Margin)$/.test(key)) {
      value = value.split(/\s+/).map((v) => (/^-?[\d.]+$/.test(v) ? `${v}px` : v)).join(' ');
    }
    const name = key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
    section.style.setProperty(`--mt-${name}`, value);
  });
}
