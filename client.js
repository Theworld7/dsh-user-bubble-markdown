window.__ModuleLoader__.load({
  id: 'dsh-user-bubble-markdown',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const S = {
      root: { display: 'block', minWidth: 0, maxWidth: '100%' },
      heading: { margin: '12px 0 6px', fontWeight: 600, lineHeight: 1.35, overflowWrap: 'anywhere' },
      headingSize: { 1: '1.35em', 2: '1.22em', 3: '1.12em', 4: '1em', 5: '1em', 6: '1em' },
      paragraph: { margin: '0 0 8px', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' },
      list: { margin: '0 0 8px', padding: 0, listStyle: 'none' },
      item: { display: 'flex', alignItems: 'flex-start', margin: '2px 0' },
      marker: {
        flex: 'none', width: '1.6em', textAlign: 'right', paddingRight: '0.4em', boxSizing: 'border-box',
        color: 'var(--dsw-alias-brand-primary-new-colorprimary-new-color, var(--dsw-alias-brand-primary, currentColor))',
      },
      itemBody: { flex: '1 1 auto', minWidth: 0, overflowWrap: 'anywhere' },
      pre: {
        margin: '0 0 8px', padding: '8px 10px', overflowX: 'auto', whiteSpace: 'pre',
        borderRadius: 'var(--dsw-radius-sm, 6px)',
        background: 'var(--dsw-alias-markdown-code-block, rgba(127, 127, 127, 0.12))',
        font: 'var(--dsw-font-markdown-code-block-small, 12px/1.5 ui-monospace, monospace)',
      },
      code: {
        padding: '0 4px', borderRadius: 4,
        background: 'color-mix(in srgb, var(--dsw-alias-brand-primary-new-colorprimary-new-color, currentColor) 14%, transparent)',
        fontFamily: '"Maple Mono CN", ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace',
        fontSize: 'inherit', lineHeight: 'inherit', verticalAlign: 'baseline',
      },
      preCode: { padding: 0, background: 'none', fontFamily: 'inherit', fontSize: 'inherit', lineHeight: 'inherit' },
      hr: { margin: '8px 0', border: 'none', borderTop: '1px solid var(--dsw-alias-border-subtle, rgba(127, 127, 127, 0.3))' },
      link: { textDecoration: 'underline' },
      inline: { whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' },
    };

    const HEADING = /^ {0,3}(#{1,6})\s+([\s\S]*?)\s*#*\s*$/;
    const BULLET = /^(\s*)([-*+])\s+([\s\S]*)$/;
    const ORDERED = /^(\s*)(\d{1,9})[.)]\s+([\s\S]*)$/;
    const FENCE = /^ {0,3}(```|~~~)\s*(\S*)\s*$/;
    const HR = /^ {0,3}(?:-\s*){3,}$|^ {0,3}(?:\*\s*){3,}$|^ {0,3}(?:_\s*){3,}$/;
    const LINE_BREAK = /\r\n|\r|\n|\u2028|\u2029/;

    /** Inline tokens: code, bold, italic, strikethrough, link. */
    function parseInline(text, keyBase) {
      const nodes = [];
      const pattern = /(`+)([^`]+?)\1|\*\*([\s\S]+?)\*\*|__([\s\S]+?)__|~~([\s\S]+?)~~|\*([^*\n]+?)\*|_([^_\n]+?)_|\[([^\]\n]*)\]\(([^)\s]+)\)/g;
      let last = 0;
      let match;
      let index = 0;
      while ((match = pattern.exec(text)) !== null) {
        if (match.index > last) nodes.push(text.slice(last, match.index));
        const key = `${keyBase}:${index++}`;
        if (match[1] !== undefined) nodes.push(h('code', { key, style: S.code }, match[2]));
        else if (match[3] !== undefined || match[4] !== undefined) nodes.push(h('strong', { key }, parseInline(match[3] ?? match[4], key)));
        else if (match[5] !== undefined) nodes.push(h('del', { key }, parseInline(match[5], key)));
        else if (match[6] !== undefined || match[7] !== undefined) nodes.push(h('em', { key }, parseInline(match[6] ?? match[7], key)));
        else nodes.push(h('span', { key, style: S.link, title: match[9] }, match[8] || match[9]));
        last = pattern.lastIndex;
      }
      if (last < text.length) nodes.push(text.slice(last));
      return nodes;
    }

    /** Block structure over the exact source substring; indentation is preserved. */
    function parseBlocks(text) {
      const lines = text.split(LINE_BREAK);
      const blocks = [];
      let hasBlockSyntax = false;
      let paragraph = [];
      const flushParagraph = () => {
        if (paragraph.length === 0) return;
        blocks.push({ type: 'paragraph', lines: paragraph });
        paragraph = [];
      };

      for (let i = 0; i < lines.length; i += 1) {
        const line = lines[i];

        const fence = FENCE.exec(line);
        if (fence !== null) {
          flushParagraph();
          hasBlockSyntax = true;
          const marker = fence[1][0];
          const body = [];
          i += 1;
          while (i < lines.length && !new RegExp(`^ {0,3}${marker}{3,}\\s*$`).test(lines[i])) {
            body.push(lines[i]);
            i += 1;
          }
          blocks.push({ type: 'code', text: body.join('\n') });
          continue;
        }

        if (HR.test(line)) {
          flushParagraph();
          hasBlockSyntax = true;
          blocks.push({ type: 'hr' });
          continue;
        }

        const heading = HEADING.exec(line);
        if (heading !== null) {
          flushParagraph();
          hasBlockSyntax = true;
          blocks.push({ type: 'heading', level: heading[1].length, text: heading[2] });
          continue;
        }

        const bullet = BULLET.exec(line);
        const ordered = bullet === null ? ORDERED.exec(line) : null;
        if (bullet !== null || ordered !== null) {
          flushParagraph();
          hasBlockSyntax = true;
          const items = [];
          const kind = bullet !== null ? 'ul' : 'ol';
          while (i < lines.length) {
            const nextBullet = BULLET.exec(lines[i]);
            const nextOrdered = nextBullet === null ? ORDERED.exec(lines[i]) : null;
            if (nextBullet === null && nextOrdered === null) break;
            if ((nextBullet !== null ? 'ul' : 'ol') !== kind) break;
            const matched = nextBullet ?? nextOrdered;
            const indent = matched[1].replace(/\t/g, '    ').length;
            items.push({
              depth: Math.floor(indent / 2),
              start: nextOrdered === null ? undefined : Number(nextOrdered[2]),
              text: matched[3],
            });
            i += 1;
          }
          i -= 1;
          blocks.push({ type: 'list', kind, items });
          continue;
        }

        if (line.trim() === '') {
          flushParagraph();
          continue;
        }

        paragraph.push(line);
      }
      flushParagraph();
      return { blocks, hasBlockSyntax };
    }

    /** Nest list items by depth; deeper items become child lists of the previous item. */
    function nestItems(items) {
      const root = { item: undefined, items: [] };
      const stack = [{ depth: -1, node: root }];
      for (const item of items) {
        while (stack.length > 1 && stack[stack.length - 1].depth >= item.depth) stack.pop();
        const parent = stack[stack.length - 1].node;
        const entry = { item, items: [] };
        parent.items.push(entry);
        stack.push({ depth: item.depth, node: entry });
      }
      return root.items;
    }

    function renderEntries(entries, kind, keyBase) {
      const first = entries.length > 0 ? entries[0].item.start : undefined;
      return h(kind, { key: keyBase, style: S.list, 'data-ubm-list': kind },
        entries.map((entry, index) => {
          const number = kind === 'ol' ? (first ?? 1) + index : undefined;
          const marker = kind === 'ol' ? `${number}.` : '•';
          return h('li', { key: `${keyBase}:${index}`, style: S.item },
            h('span', { style: S.marker, 'aria-hidden': true }, marker),
            h('div', { style: S.itemBody },
              parseInline(entry.item.text, `${keyBase}:${index}`),
              entry.items.length > 0 ? renderEntries(entry.items, kind, `${keyBase}:${index}:c`) : null));
        }));
    }

    function renderBlocks(blocks) {
      return blocks.map((block, index) => {
        const key = `b${index}`;
        if (block.type === 'heading') {
          return h(`h${block.level}`, {
            key, style: { ...S.heading, fontSize: S.headingSize[block.level] }, 'data-ubm-heading': block.level,
          }, parseInline(block.text, key));
        }
        if (block.type === 'code') return h('pre', { key, style: S.pre }, h('code', { style: S.preCode }, block.text));
        if (block.type === 'hr') return h('hr', { key, style: S.hr });
        if (block.type === 'list') return renderEntries(nestItems(block.items), block.kind, key);
        return h('p', { key, style: S.paragraph }, block.lines.map((line, lineIndex) => h(React.Fragment, { key: `${key}:${lineIndex}` },
          lineIndex > 0 ? h('br') : null,
          parseInline(line, `${key}:${lineIndex}`))));
      });
    }

    function MarkdownUserText({ node, raw }) {
      const source = node !== undefined && node !== null && node.data !== undefined && node.data !== null
        && typeof node.data.text === 'string'
        ? node.data.text
        : (typeof raw === 'string' ? raw : '');
      const parsed = React.useMemo(() => parseBlocks(source), [source]);
      if (!parsed.hasBlockSyntax) {
        return h('span', { className: 'ubm-inline', style: S.inline, 'data-ubm': 'inline' }, parseInline(source, 'i'));
      }
      return h('div', { className: 'ubm-md', style: S.root, 'data-ubm': 'block' }, renderBlocks(parsed.blocks));
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        ctx.slots.inject('conversation.user.text.node', () => ctx.slots.register({
          name: 'conversation.user.text.node', key: 'text',
        }, MarkdownUserText));
      },
    };
  },
});
