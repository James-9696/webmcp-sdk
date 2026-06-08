/**
 * @file zhihu-publisher.ts
 * @description 知乎专栏文章发布工具 - WebMCP Tools for Zhihu (TypeScript)
 * @author OpenTiny WebMCP SDK
 * @license MIT
 *
 * 注入到知乎创作中心 (zhuanlan.zhihu.com/write)，
 * 向 AI Agent 暴露标准化的文章发布工具。
 */

// ============================================================
// 1. 类型定义
// ============================================================

/** 发布文章参数 */
interface PublishArticleParams {
    /** 文章标题，必填，建议 1-50 字 */
    title: string;
    /** 文章内容。默认支持 Markdown 语法，可设置 useHtml: true 直接传入 HTML */
    content: string;
    /** 话题标签列表（可选），如 ["前端开发", "人工智能"] */
    topics?: string[];
    /** 是否仅预览不发布（默认 false） */
    dryRun?: boolean;
    /** content 是否为 HTML 格式（默认 false，即 Markdown） */
    useHtml?: boolean;
  }
  
  /** 发布步骤记录 */
  interface PublishStep {
    step: string;
    status: 'running' | 'done' | 'done (fallback)' | 'error';
    detail?: string;
  }
  
  /** 话题添加结果 */
  interface TopicResult {
    success: boolean;
    topic: string;
    reason?: string;
  }
  
  /** 发布结果 */
  interface PublishResult {
    title: string;
    steps: PublishStep[];
    warnings: string[];
    topics?: TopicResult[];
    dryRun?: boolean;
    published?: boolean;
    articleUrl?: string;
    message?: string;
    error?: string;
  }
  
  /** 编辑器状态 */
  interface EditorState {
    currentUrl: string;
    isWritePage: boolean;
    title: {
      filled: boolean;
      value: string;
      elementFound: boolean;
    };
    content: {
      hasContent: boolean;
      textLength: number;
      elementFound: boolean;
    };
    publishButton: {
      found: boolean;
      disabled: boolean;
      text: string;
    };
  }
  
  /** DOM 选择器配置 */
  interface SelectorConfig {
    titleInput: string;
    editorContent: string;
    publishBtn: string;
    addTopicBtn: string;
    topicSearchInput: string;
    topicResultItem: string;
    editorPlaceholder: string;
  }
  
  /** 超时配置 */
  interface TimeoutConfig {
    elementWait: number;
    topicSearch: number;
    publish: number;
  }
  
  /** 重试配置 */
  interface RetryConfig {
    maxAttempts: number;
    interval: number;
  }
  
  /** 全局配置 */
  interface Config {
    WRITE_URL: string;
    SELECTORS: SelectorConfig;
    TIMEOUT: TimeoutConfig;
    RETRY: RetryConfig;
  }
  
  /** MCP Tool 输入 Schema */
  interface ToolInputSchema {
    type: string;
    properties: Record<string, {
      type: string;
      description: string;
      items?: { type: string };
      default?: unknown;
    }>;
    required?: string[];
  }
  
  /** MCP Tool 定义 */
  interface McpTool {
    name: string;
    description: string;
    inputSchema: ToolInputSchema;
    execute: (args: Record<string, unknown>) => Promise<{
      content: Array<{ type: string; text: string }>;
      isError?: boolean;
    }>;
  }
  
  /** 扩展 Navigator 接口以支持 modelContext */
  declare global {
    interface Navigator {
      modelContext?: {
        registerTool: (tool: McpTool) => void;
      };
    }
  
    interface Window {
      __ZhihuPublisher?: {
        publishArticle: (params: PublishArticleParams) => Promise<PublishResult>;
        getEditorState: () => EditorState;
        CONFIG: Config;
      };
    }
  }
  
  // ============================================================
  // 2. 常量与配置
  // ============================================================
  
  const CONFIG: Config = {
    WRITE_URL: 'https://zhuanlan.zhihu.com/write',
    SELECTORS: {
      titleInput: 'textarea[placeholder*="标题"]',
      editorContent: '.public-DraftEditor-content',
      publishBtn: 'button:has-text("发布")',
      addTopicBtn: 'button:has-text("添加话题")',
      topicSearchInput: 'input[placeholder*="搜索话题"]',
      topicResultItem: '.TopicSelector-item',
      editorPlaceholder: '.public-DraftEditorPlaceholder-root',
    },
    TIMEOUT: {
      elementWait: 15000,
      topicSearch: 2000,
      publish: 20000,
    },
    RETRY: {
      maxAttempts: 3,
      interval: 1000,
    },
  };
  
  // ============================================================
  // 3. 工具函数
  // ============================================================
  
  /**
   * 等待指定元素出现
   * @param selector - CSS 选择器
   * @param timeout - 超时时间 (ms)
   * @returns 匹配的元素
   */
  function waitForElement(selector: string, timeout: number = CONFIG.TIMEOUT.elementWait): Promise<Element> {
    return new Promise((resolve, reject) => {
      const el = document.querySelector(selector);
      if (el) return resolve(el);
  
      const observer = new MutationObserver(() => {
        const el = document.querySelector(selector);
        if (el) {
          observer.disconnect();
          resolve(el);
        }
      });
  
      observer.observe(document.body, { childList: true, subtree: true });
  
      setTimeout(() => {
        observer.disconnect();
        reject(new Error(`等待元素超时: ${selector}`));
      }, timeout);
    });
  }
  
  /**
   * 等待多个元素同时出现
   * @param selectors - CSS 选择器数组
   * @param timeout - 超时时间 (ms)
   * @returns 匹配的元素数组
   */
  function waitForElements(selectors: string[], timeout: number = CONFIG.TIMEOUT.elementWait): Promise<Element[]> {
    return Promise.all(selectors.map((s) => waitForElement(s, timeout)));
  }
  
  /**
   * 触发 React/Vue 等框架的合成事件
   * @param element - 目标元素
   * @param eventType - 事件类型
   * @param value - 事件值
   */
  function dispatchInputEvent(element: HTMLTextAreaElement | HTMLInputElement, eventType: string = 'input', value?: string): void {
    const event = new Event(eventType, { bubbles: true, cancelable: true });
    if (value !== undefined) {
      const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
        window.HTMLTextAreaElement.prototype,
        'value'
      )?.set;
      if (nativeInputValueSetter) {
        nativeInputValueSetter.call(element, value);
      }
    }
    element.dispatchEvent(event);
    element.dispatchEvent(new Event('change', { bubbles: true }));
  }
  
  /**
   * 在 Draft.js contenteditable 编辑器中输入 HTML 内容
   * @param editor - contenteditable 编辑器元素
   * @param html - 要输入的 HTML 内容
   */
  async function fillDraftEditor(editor: HTMLElement, html: string): Promise<void> {
    editor.focus();
  
    const existingContent = editor.querySelector('[data-contents]');
    if (existingContent) {
      const range = document.createRange();
      range.selectNodeContents(editor);
      const selection = window.getSelection();
      if (selection) {
        selection.removeAllRanges();
        selection.addRange(range);
      }
      document.execCommand('delete', false, null);
    }
  
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/html', html);
    clipboardData.setData('text/plain', html.replace(/<[^>]+>/g, ''));
  
    const pasteEvent = new ClipboardEvent('paste', {
      bubbles: true,
      cancelable: true,
      clipboardData: clipboardData,
    });
  
    editor.dispatchEvent(pasteEvent);
  
    editor.dispatchEvent(new InputEvent('input', {
      bubbles: true,
      cancelable: true,
      inputType: 'insertFromPaste',
      dataTransfer: clipboardData,
    }));
  
    await sleep(500);
  }
  
  /**
   * 在 Draft.js 编辑器中逐段输入纯文本（备用方案）
   * @param editor - contenteditable 编辑器元素
   * @param text - 纯文本内容
   */
  async function typeIntoDraftEditor(editor: HTMLElement, text: string): Promise<void> {
    editor.focus();
  
    const paragraphs = text.split(/\n{2,}/);
    for (let i = 0; i < paragraphs.length; i++) {
      const para = paragraphs[i].trim();
      if (!para) continue;
  
      for (const char of para) {
        const keydown = new KeyboardEvent('keydown', {
          key: char,
          code: `Key${char.toUpperCase()}`,
          bubbles: true,
          cancelable: true,
        });
        const keypress = new KeyboardEvent('keypress', {
          key: char,
          charCode: char.charCodeAt(0),
          bubbles: true,
          cancelable: true,
        });
        const input = new InputEvent('input', {
          bubbles: true,
          cancelable: true,
          inputType: 'insertText',
          data: char,
        });
        const keyup = new KeyboardEvent('keyup', {
          key: char,
          bubbles: true,
          cancelable: true,
        });
  
        editor.dispatchEvent(keydown);
        editor.dispatchEvent(keypress);
        editor.dispatchEvent(input);
        editor.dispatchEvent(keyup);
      }
  
      if (i < paragraphs.length - 1) {
        editor.dispatchEvent(new KeyboardEvent('keydown', {
          key: 'Enter',
          code: 'Enter',
          bubbles: true,
        }));
        editor.dispatchEvent(new KeyboardEvent('keyup', {
          key: 'Enter',
          code: 'Enter',
          bubbles: true,
        }));
        await sleep(50);
      }
    }
  
    editor.blur();
    editor.dispatchEvent(new Event('blur', { bubbles: true }));
  }
  
  /**
   * 添加话题
   * @param topicName - 话题名称
   * @returns 话题添加结果
   */
  async function addTopic(topicName: string): Promise<TopicResult> {
    try {
      const addTopicBtn = await waitForElement(CONFIG.SELECTORS.addTopicBtn, 5000);
      addTopicBtn.click();
      await sleep(300);
  
      const topicInput = await waitForElement(CONFIG.SELECTORS.topicSearchInput, 5000) as HTMLInputElement;
      topicInput.focus();
      topicInput.value = topicName;
      dispatchInputEvent(topicInput, 'input', topicName);
      await sleep(CONFIG.TIMEOUT.topicSearch);
  
      const firstResult = document.querySelector(CONFIG.SELECTORS.topicResultItem);
      if (firstResult) {
        firstResult.click();
        await sleep(300);
        return { success: true, topic: topicName };
      }
  
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      return { success: false, topic: topicName, reason: '未找到匹配话题' };
    } catch (err) {
      return { success: false, topic: topicName, reason: (err as Error).message };
    }
  }
  
  /**
   * 延迟
   * @param ms - 毫秒
   */
  function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
  
  /**
   * HTML 实体编码转义
   * 防止代码块中的 < > & " ' 等字符被浏览器解析为 HTML 标签
   * @param text - 原始文本
   * @returns 转义后的安全 HTML 文本
   */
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
  
  
  
  /**
   * 将 Markdown 转换为知乎兼容的 HTML
   * @param markdown - Markdown 文本
   * @returns HTML 字符串
   */
  function markdownToZhihuHtml(markdown: string): string {
    let html = markdown
      .replace(/```([\w]*)\n([\s\S]*?)```/g, (_match: string, lang: string, code: string) => {
        // 对代码内容进行 HTML 实体编码，确保 < > & 等字符正确显示
        const escapedCode = escapeHtml(code);
        // 去除末尾多余的换行符，避免代码块底部出现空行
        const trimmedCode = escapedCode.replace(/\n+$/, '');
        return `<pre><code class="language-${lang}">${trimmedCode}</code></pre>`;
      })
      .replace(/`([^`]+)`/g, (_match: string, code: string) => {
        return `<code>${escapeHtml(code)}</code>`;
      })
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/\*(.+?)\*/g, '<i>$1</i>')
      .replace(/^### (.+)$/gm, '<h3>$1</h3>')
      .replace(/^## (.+)$/gm, '<h2>$1</h2>')
      .replace(/^# (.+)$/gm, '<h1>$1</h1>')
      .replace(/^- (.+)$/gm, '<li>$1</li>')
      .replace(/^\d+\. (.+)$/gm, '<li>$1</li>')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
      .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" />')
      .replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>')
      .split('\n\n')
      .map((p) => p.trim())
      .filter((p) => p)
      .map((p) => {
        if (p.startsWith('<')) return p;
        return `<p>${p}</p>`;
      })
      .join('\n');
  
    return html;
  }
  
  // ============================================================
  // 4. 核心发布逻辑
  // ============================================================
  
  /**
   * 发布文章到知乎专栏
   * @param params - 发布参数
   * @returns 发布结果
   */
  async function publishArticle(params: PublishArticleParams): Promise<PublishResult> {
    const { title, content, topics = [], dryRun = false, useHtml = false } = params;
  
    if (!title || typeof title !== 'string') {
      throw new Error('标题(title)为必填项，且必须为字符串');
    }
    if (!content || typeof content !== 'string') {
      throw new Error('内容(content)为必填项，且必须为字符串');
    }
  
    if (!window.location.href.includes('zhuanlan.zhihu.com/write')) {
      throw new Error(`当前不在知乎写文章页面，请先导航到 ${CONFIG.WRITE_URL}`);
    }
  
    const results: PublishResult = {
      title,
      steps: [],
      warnings: [],
    };
  
    try {
      results.steps.push({ step: '等待编辑器加载', status: 'running' });
      await waitForElements([
        CONFIG.SELECTORS.titleInput,
        CONFIG.SELECTORS.editorContent,
      ]);
      results.steps[results.steps.length - 1].status = 'done';
  
      results.steps.push({ step: '填写标题', status: 'running' });
      const titleInput = document.querySelector(CONFIG.SELECTORS.titleInput) as HTMLTextAreaElement;
      titleInput.focus();
      titleInput.value = title;
      dispatchInputEvent(titleInput, 'input', title);
      titleInput.blur();
      results.steps[results.steps.length - 1].status = 'done';
      await sleep(300);
  
      results.steps.push({ step: '填写正文', status: 'running' });
      const editor = document.querySelector(CONFIG.SELECTORS.editorContent) as HTMLElement;
      const htmlContent = useHtml ? content : markdownToZhihuHtml(content);
  
      try {
        await fillDraftEditor(editor, htmlContent);
        results.steps[results.steps.length - 1].status = 'done';
      } catch (pasteErr) {
        results.warnings.push(`粘贴方案失败(${(pasteErr as Error).message})，回退到逐字输入`);
        await typeIntoDraftEditor(editor, content);
        results.steps[results.steps.length - 1].status = 'done (fallback)';
      }
      await sleep(500);
  
      if (topics && topics.length > 0) {
        results.steps.push({ step: '添加话题', status: 'running' });
        const topicResults: TopicResult[] = [];
        for (const topic of topics) {
          const res = await addTopic(topic);
          topicResults.push(res);
          if (!res.success) {
            results.warnings.push(`话题「${topic}」添加失败: ${res.reason}`);
          }
        }
        results.topics = topicResults;
        results.steps[results.steps.length - 1].status = 'done';
      }
  
      if (dryRun) {
        results.steps.push({ step: '预览模式', status: 'done' });
        results.dryRun = true;
        results.message = '文章已填写完成，处于预览模式（未点击发布）';
        return results;
      }
  
      results.steps.push({ step: '点击发布', status: 'running' });
      const publishBtn = document.querySelector(CONFIG.SELECTORS.publishBtn) as HTMLButtonElement | null;
      if (!publishBtn) {
        throw new Error('未找到发布按钮，请检查页面状态');
      }
  
      if (publishBtn.disabled) {
        throw new Error('发布按钮处于禁用状态，请检查标题和内容是否已填写');
      }
  
      publishBtn.click();
      results.steps[results.steps.length - 1].status = 'done';
  
      results.steps.push({ step: '等待发布完成', status: 'running' });
      const articleUrl = await new Promise<string>((resolve, reject) => {
        const startTime = Date.now();
        const checkInterval = setInterval(() => {
          if (window.location.href.includes('/p/')) {
            clearInterval(checkInterval);
            resolve(window.location.href);
          }
          if (Date.now() - startTime > CONFIG.TIMEOUT.publish) {
            clearInterval(checkInterval);
            reject(new Error('等待发布超时，请手动检查是否发布成功'));
          }
        }, 500);
      });
  
      results.steps[results.steps.length - 1].status = 'done';
      results.published = true;
      results.articleUrl = articleUrl;
      results.message = '文章发布成功！';
  
      return results;
    } catch (err) {
      results.error = (err as Error).message;
      results.steps.push({ step: '异常终止', status: 'error', detail: (err as Error).message });
      throw err;
    }
  }
  
  // ============================================================
  // 5. 状态查询
  // ============================================================
  
  /**
   * 获取当前编辑器状态
   * @returns 编辑器状态对象
   */
  function getEditorState(): EditorState {
    const titleInput = document.querySelector(CONFIG.SELECTORS.titleInput) as HTMLTextAreaElement | null;
    const editor = document.querySelector(CONFIG.SELECTORS.editorContent) as HTMLElement | null;
    const publishBtn = document.querySelector(CONFIG.SELECTORS.publishBtn) as HTMLButtonElement | null;
  
    return {
      currentUrl: window.location.href,
      isWritePage: window.location.href.includes('zhuanlan.zhihu.com/write'),
      title: {
        filled: !!titleInput?.value,
        value: titleInput?.value || '',
        elementFound: !!titleInput,
      },
      content: {
        hasContent: editor ? editor.textContent?.trim().length > 0 : false,
        textLength: editor ? editor.textContent?.trim().length || 0 : 0,
        elementFound: !!editor,
      },
      publishButton: {
        found: !!publishBtn,
        disabled: publishBtn ? publishBtn.disabled : true,
        text: publishBtn ? publishBtn.textContent?.trim() || '' : '',
      },
    };
  }
  
  // ============================================================
  // 6. 注册 WebMCP Tools
  // ============================================================
  
  /**
   * 初始化并注册工具到 navigator.modelContext
   */
  function initZhihuPublisher(): void {
    if (!window.navigator.modelContext) {
      console.warn('[zhihu-publisher] navigator.modelContext 未找到，等待 polyfill...');
      const checkInterval = setInterval(() => {
        if (window.navigator.modelContext) {
          clearInterval(checkInterval);
          doRegister();
        }
      }, 500);
      setTimeout(() => clearInterval(checkInterval), 30000);
      return;
    }
  
    doRegister();
  }
  
  function doRegister(): void {
    const mc = window.navigator.modelContext!;
  
    // Tool 1: 发布文章
    mc.registerTool({
      name: 'zhihu_publish_article',
      description: `在知乎专栏发布一篇文章。支持 Markdown 或 HTML 格式内容，可添加话题标签。
  
  使用流程：
  1. 先通过 webmcp-cli 打开页面: webmcp-cli tabs open https://zhuanlan.zhihu.com/write
  2. 确保已登录知乎账号
  3. 调用此工具传入 title 和 content
  4. 如需预览不发布，设置 dryRun: true
  
  注意事项：
  - 首次使用需手动在浏览器登录知乎
  - 内容过长时建议使用 useHtml: true 直接传入 HTML
  - 话题最多可添加 3 个`,
      inputSchema: {
        type: 'object',
        properties: {
          title: {
            type: 'string',
            description: '文章标题，必填，建议 1-50 字',
          },
          content: {
            type: 'string',
            description: '文章内容。默认支持 Markdown 语法，可设置 useHtml: true 直接传入 HTML',
          },
          topics: {
            type: 'array',
            items: { type: 'string' },
            description: '话题标签列表（可选），如 ["前端开发", "人工智能"]',
          },
          dryRun: {
            type: 'boolean',
            description: '是否仅预览不发布（默认 false）',
            default: false,
          },
          useHtml: {
            type: 'boolean',
            description: 'content 是否为 HTML 格式（默认 false，即 Markdown）',
            default: false,
          },
        },
        required: ['title', 'content'],
      },
      execute: async (args: Record<string, unknown>) => {
        try {
          const result = await publishArticle(args as PublishArticleParams);
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(result, null, 2),
              },
            ],
          };
        } catch (err) {
          return {
            content: [
              {
                type: 'text',
                text: `发布失败: ${(err as Error).message}\n\n当前状态: ${JSON.stringify(getEditorState(), null, 2)}`,
              },
            ],
            isError: true,
          };
        }
      },
    });
  
    // Tool 2: 获取编辑器状态
    mc.registerTool({
      name: 'zhihu_get_editor_state',
      description: '获取知乎文章编辑器当前状态，包括标题是否已填、内容字数、发布按钮状态等',
      inputSchema: {
        type: 'object',
        properties: {},
      },
      execute: async () => {
        const state = getEditorState();
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(state, null, 2),
            },
          ],
        };
      },
    });
  
    // Tool 3: 导航到写文章页面
    mc.registerTool({
      name: 'zhihu_navigate_to_write',
      description: '导航到知乎写文章页面（如果当前不在该页面）',
      inputSchema: {
        type: 'object',
        properties: {},
      },
      execute: async () => {
        if (window.location.href.includes('zhuanlan.zhihu.com/write')) {
          return {
            content: [{ type: 'text', text: '当前已在知乎写文章页面' }],
          };
        }
        window.location.href = CONFIG.WRITE_URL;
        return {
          content: [{ type: 'text', text: `正在导航到 ${CONFIG.WRITE_URL}，请等待页面加载完成` }],
        };
      },
    });
  
    console.log('[zhihu-publisher] 知乎文章发布工具已注册，可用工具:', [
      'zhihu_publish_article',
      'zhihu_get_editor_state',
      'zhihu_navigate_to_write',
    ]);
  }
  
  // ============================================================
  // 7. 自动初始化
  // ============================================================
  
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initZhihuPublisher);
  } else {
    initZhihuPublisher();
  }
  
  window.__ZhihuPublisher = {
    publishArticle,
    getEditorState,
    CONFIG,
  };