const fs = require('node:fs');
const path = require('node:path');

const code = fs.readFileSync(path.join(__dirname, '..', 'client.js'), 'utf8');
let captured = null;
const windowStub = { __ModuleLoader__: { load: (entry) => { captured = entry; } } };
new Function('window', code)(windowStub);
if (captured === null) throw new Error('module did not register');

const React = {
  Fragment: 'Fragment',
  createElement: (type, props, ...children) => ({ type, props: props ?? {}, children: children.flat() }),
  useMemo: (fn) => fn(),
};
const moduleExports = captured.factory((name) => {
  if (name === 'react') return React;
  throw new Error(`unexpected require: ${name}`);
});

let registered = null;
moduleExports.apply({
  slots: {
    inject: (slotKey, callback) => { registered = { slotKey, callback }; return () => {}; },
    register: (options, component) => ({ options, component }),
  },
});
if (registered === null || registered.slotKey !== 'conversation.user.text.node') {
  throw new Error(`unexpected registration: ${JSON.stringify(registered && registered.slotKey)}`);
}
const render = registered.callback();
const entry = render.options;
if (entry.name !== 'conversation.user.text.node' || entry.key !== 'text') {
  throw new Error(`unexpected entry options: ${JSON.stringify(entry)}`);
}
const MarkdownUserText = render.component;

function outline(node, depth = 0) {
  if (typeof node === 'string') return `${'  '.repeat(depth)}text(${JSON.stringify(node)})`;
  if (node === null || node === undefined) return null;
  const label = typeof node.type === 'string' ? node.type : String(node.type);
  const head = `${'  '.repeat(depth)}${label}${node.props && node.props.className ? `.${node.props.className}` : ''}`;
  const children = (node.children ?? []).map((child) => outline(child, depth + 1)).filter(Boolean);
  return [head, ...children].join('\n');
}

const sample = [
  '# 标题一',
  '',
  '## 标题二',
  '',
  '正文段落，含 **粗体** 与 `行内代码`。',
  '',
  '- 无序项 A',
  '- 无序项 B',
  '  - 嵌套项 B1',
  '  - 嵌套项 B2',
  '',
  '1. 有序项 一',
  '2. 有序项 二',
  '',
  '```js',
  'const a = 1;',
  '```',
].join('\n');

const tree = MarkdownUserText({ node: { id: 'text', start: 0, end: sample.length, data: { text: sample } }, raw: sample, interactive: true });
const text = outline(tree);
console.log(text);

const flat = MarkdownUserText({ node: { id: 'text', start: 0, end: 5, data: { text: 'plain text' } }, raw: 'plain text' });
console.log('--- plain ---');
console.log(outline(flat));

const checks = [
  ['h1 present', /^\s*h1$/m.test(text)],
  ['h2 present', /h2/.test(text)],
  ['ul present', /ul/.test(text)],
  ['ol present', /ol/.test(text)],
  ['nested ul', (text.match(/ul/g) ?? []).length >= 2],
  ['li count >= 6', (text.match(/li/g) ?? []).length >= 6],
  ['pre/code fence', /pre/.test(text)],
  ['strong inline', /strong/.test(text)],
  ['plain stays inline span', /span\.ubm-inline/.test(outline(flat))],
  ['bullet marker rendered', /text\("•"\)/.test(text)],
  ['ordered marker rendered', /text\("1\."\)/.test(text)],
];

const crlfSample = ['测试：', '', '# 标题一', '', '- 无序项 A', '- 无序项 B', '  - 嵌套项 B1', '', '1. 有序项 一', '2. 有序项 二'].join('\r\n');
const crlfText = outline(MarkdownUserText({
  node: { id: 'text', start: 0, end: crlfSample.length, data: { text: crlfSample } }, raw: crlfSample, interactive: true,
}));
console.log('--- CRLF sample ---');
console.log(crlfText);
checks.push(['CRLF: bullet marker rendered', /text\("•"\)/.test(crlfText)]);
checks.push(['CRLF: ordered marker rendered', /text\("1\."\)/.test(crlfText)]);
checks.push(['CRLF: nested ul', (crlfText.match(/ul/g) ?? []).length >= 2]);
checks.push(['CRLF: heading rendered', /^\s*h1$/m.test(crlfText)]);

const markerNodes = [];
(function collect(node) {
  if (node === null || node === undefined || typeof node === 'string') return;
  if (node.type === 'span' && node.props && node.props['aria-hidden'] === true) markerNodes.push(node);
  (node.children ?? []).forEach(collect);
})(tree);
checks.push(['marker uses brand token', markerNodes.length > 0 && markerNodes.every((n) => n.props.style.color === 'var(--dsw-alias-brand-primary-new-colorprimary-new-color, var(--dsw-alias-brand-primary, currentColor))')]);

const codeNodes = [];
(function collectCode(node) {
  if (node === null || node === undefined || typeof node === 'string') return;
  if (node.type === 'code' && node.props && node.props.style && node.props.style.verticalAlign) codeNodes.push(node);
  (node.children ?? []).forEach(collectCode);
})(tree);
checks.push(['inline code background uses brand token', codeNodes.length > 0
  && codeNodes.every((n) => typeof n.props.style.background === 'string'
    && n.props.style.background.includes('color-mix(in srgb, var(--dsw-alias-brand-primary-new-colorprimary-new-color')
    && n.props.style.background.includes('14%, transparent)'))]);

checks.push(['inline code aligns to baseline', codeNodes.length > 0
  && codeNodes.every((n) => n.props.style.verticalAlign === 'baseline'
    && n.props.style.lineHeight === 'inherit'
    && n.props.style.fontFamily.startsWith('"Maple Mono CN", ')
    && n.props.style.fontFamily.endsWith('monospace')
    && n.props.style.fontSize === 'inherit')]);

let failed = 0;
for (const [name, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  if (!ok) failed += 1;
}
console.log(`${checks.length - failed}/${checks.length} checks passed`);
process.exit(failed === 0 ? 0 : 1);
