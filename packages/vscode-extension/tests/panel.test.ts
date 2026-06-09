import { buildPanelHtml } from '../src/panel';

test('panel HTML contains compressed text', () => {
  const html = buildPanelHtml({
    original: 'Can you please help me fix this',
    compressed: 'Help me fix this',
    originalTokens: 8,
    compressedTokens: 4,
    savedPercent: 50,
  });
  expect(html).toContain('Help me fix this');
  expect(html).toContain('50%');
  expect(html).toContain('8 →');
});

test('panel HTML contains apply button', () => {
  const html = buildPanelHtml({
    original: 'test',
    compressed: 'test',
    originalTokens: 1,
    compressedTokens: 1,
    savedPercent: 0,
  });
  expect(html).toContain('Apply to clipboard');
});

test('panel HTML escapes HTML special chars in the display div', () => {
  const html = buildPanelHtml({
    original: '<script>alert(1)</script>',
    compressed: '<b>bold</b>',
    originalTokens: 5,
    compressedTokens: 3,
    savedPercent: 40,
  });
  // The display div must show escaped content
  expect(html).toContain('<div class="compressed">&lt;b&gt;bold&lt;/b&gt;</div>');
  // The original pre must also be escaped
  expect(html).toContain('&lt;script&gt;');
});
