# dsh-user-bubble-markdown

Render Markdown inside **your own message bubbles** in DeepSeek Harness Desktop.

By default the host renders user text as plain inline text. This bundle replaces the plain-text
renderer of the `conversation.user.text.node` slot (key `text`) with a small Markdown renderer, so
headings, ordered and unordered lists, fenced code, and inline emphasis show up in the bubble.

[中文说明](#中文说明)

## What it renders

- Headings (`#` … `######`)
- Unordered lists (`-`, `*`, `+`) and ordered lists (`1.`, `1)`), nested by two-space indentation
- Fenced code blocks and inline code
- Bold, italic, strikethrough, and horizontal rules
- Link text is underlined and shows its URL as a tooltip; links are not clickable

Text without block syntax stays a single inline run, so existing bubbles keep their layout.

List markers and the inline-code background use the host brand color token
(`--dsw-alias-brand-primary-new-colorprimary-new-color`, mixed to 14% for the code background), so
they follow the light and dark theme.

## Install

Install into the **desktop** profile:

```sh
dsh plugin --profile desktop add Theworld7/dsh-user-bubble-markdown
```

Or in the app: **Plugins → Add plugin**, then paste the same spec
`Theworld7/dsh-user-bubble-markdown` (a GitHub spec; nothing is published to npm).

After installing or updating the bundle, refresh the app page — or restart Desktop — before the
browser runs the new module.

## Usage

Send a message that contains Markdown, for example:

```markdown
# Heading

- item A
- item B
  - nested item

1. first
2. second
```

## Verified

Checked in DeepSeek Harness Desktop with a user message containing two heading levels, a paragraph
with bold and inline code, a two-level unordered list, and a two-item ordered list: headings,
emphasis, code, bullets, numbering, and nesting all render inside the right-aligned bubble, and the
markers change color with the theme.

`test/render.test.cjs` renders the plugin's own module in Node with a React stub and asserts the
element tree (18 checks). Run it with any Node 18+:

```sh
node test/render.test.cjs
```

## Known limits

- The host splits user text into segments around its own reference chips (session, file, folder,
  skill, secret, command, quote). A list or code fence that spans such a chip is parsed per segment
  and can break.
- Single-line previews that reuse the same renderer (queue preview, goal command input) also render
  Markdown; the node entry is not told when it is inside a single-line preview.
- No host Markdown component is imported; the parser is self-contained in `client.js`.

## How it works

| File | Role |
|---|---|
| `index.js` | Host half: an empty `apply` |
| `client.js` | Browser half: registers the Markdown renderer into `conversation.user.text.node` |
| `cordis.patch.yml` | Bundle patch that inserts the plugin row |
| `locale/en.json`, `locale/zh.json` | Display metadata for the plugin list and details |
| `icon.svg` | Plugin icon |

## License

MIT — see [LICENSE](LICENSE).

---

## 中文说明

在 DeepSeek Harness Desktop 的**用户消息气泡**中渲染 Markdown。宿主默认把用户文本渲染成纯内联文本，
本插件替换 `conversation.user.text.node` slot（key `text`）的纯文本渲染器，让标题、有序/无序列表、
围栏代码块和行内强调在气泡里生效。

- 支持：标题、`-`/`*`/`+` 无序列表、`1.` 有序列表（两空格缩进嵌套）、围栏代码块、行内代码、粗体、斜体、删除线、分隔线。
- 链接只显示为下划线文本并在 tooltip 里给出 URL，不可点击。
- 没有块级语法的文本仍是单个内联 run，原有气泡排版不变。
- 列表符号与行内代码底色使用宿主品牌色变量（`--dsw-alias-brand-primary-new-colorprimary-new-color`，代码底色为其 14% 混合），跟随明暗主题。

安装（**desktop** profile）：

```sh
dsh plugin --profile desktop add Theworld7/dsh-user-bubble-markdown
```

也可以在应用内 **Plugins → Add plugin** 粘贴同一 spec（GitHub spec，未发布到 npm）。安装或更新后需刷新页面或重启 Desktop 才会加载新模块。

已知限制：

- 宿主会围绕自身引用 chip（session/file/folder/skill/secret/command/quote）切分用户文本，跨 chip 的列表或代码块可能断开。
- 复用同一渲染器的单行预览（队列预览、goal 命令输入）也会渲染 Markdown。
- 未引入任何宿主 Markdown 组件，解析器全部在 `client.js` 内。

许可证：MIT。
