# 知乎专栏文章发布技能 (Zhihu Publisher Skill)

## 概述

本技能指导使用 `zhihu-publisher` 工具在知乎专栏发布文章。

## 适用场景

- 将 AI 生成的技术文章、教程、总结发布到知乎专栏
- 批量发布内容到多个平台（知乎是其中之一）
- 自动化内容分发工作流

## 前置条件

1. **浏览器已登录知乎账号**：首次使用必须手动在 Chrome 中登录知乎，否则发布时会弹出验证码
2. **页面已打开**：必须先导航到 `https://zhuanlan.zhihu.com/write`
3. **WebMCP Polyfill 已注入**：确保 `navigator.modelContext` 可用

## 可用工具

### 1. `zhihu_publish_article`

**功能**：发布文章到知乎专栏

**参数**：
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `title` | string | ✅ | 文章标题，建议 1-50 字 |
| `content` | string | ✅ | 文章内容。默认支持 Markdown 语法 |
| `topics` | string[] | ❌ | 话题标签列表，如 `["前端开发", "人工智能"]` |
| `dryRun` | boolean | ❌ | 仅预览不发布（默认 false） |
| `useHtml` | boolean | ❌ | content 是否为 HTML 格式（默认 false） |

**返回值**：
```json
{
  "title": "文章标题",
  "steps": [
    { "step": "等待编辑器加载", "status": "done" },
    { "step": "填写标题", "status": "done" },
    { "step": "填写正文", "status": "done" },
    { "step": "添加话题", "status": "done" },
    { "step": "点击发布", "status": "done" },
    { "step": "等待发布完成", "status": "done" }
  ],
  "published": true,
  "articleUrl": "https://zhuanlan.zhihu.com/p/xxxxxx",
  "message": "文章发布成功！",
  "warnings": []
}
```

### 2. `zhihu_get_editor_state`

**功能**：获取当前编辑器状态

**返回值**：
```json
{
  "currentUrl": "https://zhuanlan.zhihu.com/write",
  "isWritePage": true,
  "title": { "filled": true, "value": "当前标题", "elementFound": true },
  "content": { "hasContent": true, "textLength": 1200, "elementFound": true },
  "publishButton": { "found": true, "disabled": false, "text": "发布" }
}
```

### 3. `zhihu_navigate_to_write`

**功能**：导航到知乎写文章页面

## 标准操作流程

```
Step 1: 检查当前页面状态
  → 调用 zhihu_get_editor_state
  → 如果 isWritePage 为 false，调用 zhihu_navigate_to_write

Step 2: 准备文章内容
  → 将内容整理为 Markdown 格式
  → 确定 1-3 个相关话题标签

Step 3: 发布文章
  → 调用 zhihu_publish_article
  → 参数: { title, content, topics, dryRun: false }

Step 4: 验证结果
  → 检查返回值中的 published 和 articleUrl
  → 如果失败，查看 steps 和 warnings 定位问题
```

## 注意事项

### 1. 登录状态
- **必须提前手动登录**：知乎对自动化登录有严格的风控，AI Agent 无法自动完成登录
- 建议保存浏览器 Cookie，避免每次重新登录

### 2. 内容格式
- **Markdown 支持**：工具内置了 Markdown → HTML 转换器，支持：
  - `#` `##` `###` 标题
  - `**粗体**`、`*斜体*`
  - `` `行内代码` ``、```代码块```
  - `- 列表项`、有序列表
  - `[链接文本](url)`、`![图片描述](url)`
  - `> 引用`
- **HTML 直接输入**：如果内容已经是 HTML，设置 `useHtml: true`

### 3. 发布频率限制
- 知乎对新账号有发布频率限制
- 建议连续发布间隔 ≥ 3 分钟
- 如果触发风控，可能需要手动完成验证码

### 4. 图片处理
- 目前工具支持通过 Markdown 图片语法插入图片 URL
- 本地图片需先上传到图床，获取 URL 后再填入
- 知乎编辑器会自动处理图片的 CDN 加速

### 5. 错误处理

| 错误信息 | 原因 | 解决方案 |
|----------|------|----------|
| `当前不在知乎写文章页面` | 页面未正确导航 | 先调用 `zhihu_navigate_to_write` |
| `等待元素超时` | 页面加载慢或 DOM 结构变化 | 刷新页面重试，或检查选择器是否过期 |
| `发布按钮处于禁用状态` | 标题或内容未填写 | 检查 `zhihu_get_editor_state` 确认 |
| `等待发布超时` | 发布流程卡住 | 手动检查页面，可能需要验证码 |

## 示例对话

**用户**：帮我把这篇文章发到知乎

**Agent**：
1. 先检查当前页面状态 → `zhihu_get_editor_state`
2. 确认在写文章页面后，调用 `zhihu_publish_article`：
   ```json
   {
     "title": "WebMCP 协议详解：让网页成为 AI 的"工具箱"",
     "content": "## 什么是 WebMCP\n\nWebMCP 是...",
     "topics": ["前端开发", "人工智能", "Web技术"],
     "dryRun": false
   }
   ```
3. 返回发布结果和文章链接

## 相关文件

- `zhihu-publisher.js` — 工具实现源码
- `SKILL.md` — 本文件（Agent 操作手册）
