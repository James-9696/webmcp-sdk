# 知乎专栏文章发布工具 (Zhihu Publisher)

基于 OpenTiny WebMCP SDK 的知乎文章自动化发布工具，支持 Markdown 格式输入，自动处理代码块 HTML 实体编码。

## 文件结构

```
packages/webmcp-cli/webmcp-tools/
└── zhihu-publisher/
    ├── zhihu-publisher.ts    # 核心工具脚本（TypeScript，注入到页面）
    ├── README.md             # AI Agent 操作手册

packages/webmcp-cli-skill/domains/
└── publish-article-in-zhihu.md
```

## 快速开始

### 1. 安装 webmcp-cli

```bash
npm install -g @opentiny/webmcp-cli
```

### 2. 打开知乎写文章页面

```bash
webmcp-cli tabs open https://zhuanlan.zhihu.com/write
```

### 3. 注入工具脚本

```bash
# 脚本会自动注入（如果配置了 auto-injection）
# 或手动注入：
webmcp-cli run page-agent-tool '{"action": "inject_script", "url": "path/to/zhihu-publisher.ts"}'
```

### 4. 发布文章

```bash
webmcp-cli run zhihu_publish_article '{
  "title": "我的文章标题",
  "content": "## 第一节\n\n这是正文内容...\n\n```typescript\nconst x = 1;\n```",
  "topics": ["前端开发", "Web技术"]
}'
```

## 核心功能

| 功能 | 说明 |
|------|------|
| 标题填写 | 自动定位 textarea 标题输入框并填入 |
| 正文输入 | 支持 Markdown 自动转 HTML，通过 ClipboardEvent 模拟粘贴到 Draft.js 编辑器 |
| **代码块安全处理** | 自动对代码内容进行 HTML 实体编码（`&`→`&amp;`, `<`→`&lt;`, `>`→`&gt;`），确保代码正确显示 |
| **行内代码安全处理** | 行内代码同样进行 HTML 实体编码，防止特殊字符被解析为 HTML 标签 |
| 话题添加 | 自动搜索并选择话题标签 |
| 发布控制 | 支持 dryRun 预览模式，确认无误后再发布 |
| 状态查询 | 实时获取编辑器状态，便于调试 |

## Markdown 支持

工具内置完整的 Markdown → HTML 转换器：

| Markdown | HTML 输出 | 特殊处理 |
|---------|----------|---------|
| `# 标题` | `<h1>` | 无 |
| `**粗体**` | `<b>` | 无 |
| `` `行内代码` `` | `<code>` | **HTML 实体编码** |
| ` ```js\n代码\n``` ` | `<pre><code class="language-js">` | **HTML 实体编码 + 去除末尾换行** |
| `[链接](url)` | `<a href="url">` | 无 |
| `![图片](url)` | `<img src="url">` | 需为 HTTPS URL |

## 技术细节

### Draft.js 编辑器处理

知乎使用 Draft.js 富文本编辑器，直接操作 DOM 不会触发 React 状态更新。本工具采用两种策略：

1. **ClipboardEvent 粘贴**（首选）：模拟用户粘贴 HTML，触发 Draft.js 的 paste 处理管道
2. **逐字键盘输入**（回退）：模拟真实键盘事件，逐字符输入内容

### 代码块安全机制

```typescript
function escapeHtml(text: string): string {
  const htmlEscapes: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  };
  return text.replace(/[&<>"']/g, (char) => htmlEscapes[char]);
}
```

在 `markdownToZhihuHtml()` 中：

- **代码块**（```）：先提取代码内容 → `escapeHtml()` 转义 → 包裹 `<pre><code class="language-xxx">`
- **行内代码**（`` ` ``）：同样先 `escapeHtml()` 转义 → 包裹 `<code>`
- **去除末尾换行**：代码块末尾的多余 `\n` 会被去除，避免底部出现空行

### 框架事件同步

通过 `Object.getOwnPropertyDescriptor` 获取原生 setter，绕过 React 的受控组件拦截，确保 `value` 赋值能正确同步到组件状态。

## 与掘金发布工具的对比

| 特性 | 掘金 (juejin) | 知乎 (zhihu) |
|------|---------------|--------------|
| 编辑器 | 自建富文本 | Draft.js |
| 标题输入 | input | textarea |
| 话题系统 | 标签输入 | 搜索选择 |
| 发布流程 | 直接发布 | 需等待 URL 跳转确认 |
| Markdown | 原生支持 | 需转换 HTML |
| **代码块安全** | 编辑器自带 | **本工具提供 HTML 实体编码** |

## 维护说明

知乎前端经常更新，DOM 选择器可能失效。如果工具无法正常工作：

1. 打开 `https://zhuanlan.zhihu.com/write`
2. 使用 DevTools 检查当前 DOM 结构
3. 更新 `CONFIG.SELECTORS` 中的选择器
4. 重新注入脚本

## 已知限制

1. **本地图片不支持**：图片必须是可访问的 HTTPS URL，本地路径会显示裂图
2. **知乎登录需手动**：自动化登录有风控，需提前在浏览器中登录
3. **发布频率限制**：新账号连续发布间隔建议 ≥ 3 分钟

## License

MIT
