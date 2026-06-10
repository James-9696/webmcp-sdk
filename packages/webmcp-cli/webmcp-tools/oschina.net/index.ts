/**
 * OpenTiny 开源中国社区文章发布工具（支持人工审核 + 批量发布）
 * 核心原则：
 * 1. 所有文章先保存草稿，禁止直接发布
 * 2. 支持草稿列表获取、草稿打开、必填项检查/填充
 * 3. 发布时自动处理弹窗必填项
 */

interface ToolResponse {
    success: boolean;
    message: string;
    data?: any;
  }
  
  // ============================================
  // 工具注册
  // ============================================
  
  if (typeof navigator !== 'undefined' && (navigator as any).modelContext) {
    const mc = (navigator as any).modelContext;
  
    // === 阶段一：撰写草稿工具 ===
    mc.registerTool({
      name: 'oschina_fill_title',
      description: '填充文章标题',
      inputSchema: {
        type: 'object',
        properties: { title: { type: 'string' } },
        required: ['title']
      },
      execute: async (args: { title: string }) => fillTitle(args.title)
    });
  
    mc.registerTool({
      name: 'oschina_fill_markdown_content',
      description: '填充 Markdown 内容',
      inputSchema: {
        type: 'object',
        properties: { content: { type: 'string' } },
        required: ['content']
      },
      execute: async (args: { content: string }) => fillMarkdownContent(args.content)
    });
  
    mc.registerTool({
      name: 'oschina_fill_rich_text_content',
      description: '填充富文本内容',
      inputSchema: {
        type: 'object',
        properties: { html: { type: 'string' } },
        required: ['html']
      },
      execute: async (args: { html: string }) => fillRichTextContent(args.html)
    });
  
    mc.registerTool({
      name: 'oschina_add_tags',
      description: '添加标签',
      inputSchema: {
        type: 'object',
        properties: {
          tags: { type: 'array', items: { type: 'string' } }
        },
        required: ['tags']
      },
      execute: async (args: { tags: string[] }) => addTags(args.tags)
    });
  
    mc.registerTool({
      name: 'oschina_select_category',
      description: '选择文章分类',
      inputSchema: {
        type: 'object',
        properties: { categoryName: { type: 'string' } },
        required: ['categoryName']
      },
      execute: async (args: { categoryName: string }) => selectCategory(args.categoryName)
    });
  
    mc.registerTool({
      name: 'oschina_save_draft',
      description: '【核心】保存文章为草稿（禁止直接发布）',
      inputSchema: {
        type: 'object',
        properties: {},
        required: []
      },
      execute: async () => saveDraft()
    });
  
    // === 阶段二：批量发布工具 ===
    mc.registerTool({
      name: 'oschina_get_draft_list',
      description: '获取当前用户的所有草稿列表',
      inputSchema: {
        type: 'object',
        properties: {},
        required: []
      },
      execute: async () => getDraftList()
    });
  
    mc.registerTool({
      name: 'oschina_open_draft',
      description: '打开指定草稿进入编辑模式',
      inputSchema: {
        type: 'object',
        properties: { draftId: { type: 'string' } },
        required: ['draftId']
      },
      execute: async (args: { draftId: string }) => openDraft(args.draftId)
    });
  
    mc.registerTool({
      name: 'oschina_check_required_fields',
      description: '检查发布前必填项是否完整',
      inputSchema: {
        type: 'object',
        properties: {},
        required: []
      },
      execute: async () => checkRequiredFields()
    });
  
    mc.registerTool({
      name: 'oschina_fill_required_field',
      description: '填充指定的必填项',
      inputSchema: {
        type: 'object',
        properties: {
          fieldName: { type: 'string', description: '字段名：summary/cover/permission/original/zone' },
          fieldValue: { type: 'string' }
        },
        required: ['fieldName', 'fieldValue']
      },
      execute: async (args: { fieldName: string; fieldValue: string }) =>
        fillRequiredField(args.fieldName, args.fieldValue)
    });
  
    mc.registerTool({
      name: 'oschina_set_cover_image',
      description: '设置文章封面图（支持 URL 或 Base64）',
      inputSchema: {
        type: 'object',
        properties: {
          imageUrl: { type: 'string', description: '图片 URL（优先）' },
          imageBase64: { type: 'string', description: '图片 Base64（备选）' }
        },
        required: []
      },
      execute: async (args: { imageUrl?: string; imageBase64?: string }) =>
        setCoverImage(args.imageUrl, args.imageBase64)
    });
  
    mc.registerTool({
      name: 'oschina_publish_with_confirm',
      description: '【审核后】发布文章（自动处理弹窗必填项）',
      inputSchema: {
        type: 'object',
        properties: {},
        required: []
      },
      execute: async () => publishWithConfirm()
    });
  
    mc.registerTool({
      name: 'oschina_handle_publish_dialog',
      description: '处理发布时的弹窗对话框',
      inputSchema: {
        type: 'object',
        properties: {},
        required: []
      },
      execute: async () => handlePublishDialog()
    });
  
    // === 辅助工具 ===
    mc.registerTool({
      name: 'oschina_get_editor_type',
      description: '检测编辑器类型',
      inputSchema: { type: 'object', properties: {}, required: [] },
      execute: async () => getEditorType()
    });
  
    mc.registerTool({
      name: 'oschina_check_login_status',
      description: '检查登录状态',
      inputSchema: { type: 'object', properties: {}, required: [] },
      execute: async () => checkLoginStatus()
    });
  
    mc.registerTool({
      name: 'oschina_navigate_to_write_page',
      description: '导航到写文章页面',
      inputSchema: { type: 'object', properties: {}, required: [] },
      execute: async () => navigateToWritePage()
    });
  
    mc.registerTool({
      name: 'oschina_extract_summary',
      description: '从正文自动提取摘要',
      inputSchema: {
        type: 'object',
        properties: { maxLength: { type: 'number', default: 200 } },
        required: []
      },
      execute: async (args: { maxLength?: number }) => extractSummary(args.maxLength || 200)
    });
  }
  
  // ============================================
  // 核心实现
  // ============================================
  
  function waitForElement(selector: string, timeout = 5000): Promise<Element | null> {
    return new Promise((resolve) => {
      const el = document.querySelector(selector);
      if (el) return resolve(el);
      const observer = new MutationObserver(() => {
        const el = document.querySelector(selector);
        if (el) { observer.disconnect(); resolve(el); }
      });
      observer.observe(document.body, { childList: true, subtree: true });
      setTimeout(() => { observer.disconnect(); resolve(null); }, timeout);
    });
  }
  
  function dispatchInputEvent(element: HTMLElement): void {
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
  }
  
  // === 阶段一：撰写草稿 ===
  
  function fillTitle(title: string): ToolResponse {
    try {
      const selectors = [
        'input[placeholder*="标题"]', 'input[name="title"]', 'input[id*="title"]',
        '.article-title input', 'textarea[placeholder*="标题"]'
      ];
      let input: HTMLInputElement | HTMLTextAreaElement | null = null;
      for (const s of selectors) { input = document.querySelector(s); if (input) break; }
      if (!input) return { success: false, message: '未找到标题输入框' };
      input.value = title;
      dispatchInputEvent(input);
      input.focus();
      return { success: true, message: '标题已填充', data: { title } };
    } catch (e: any) {
      return { success: false, message: `填充标题失败: ${e.message}` };
    }
  }
  
  function fillMarkdownContent(content: string): ToolResponse {
    try {
      const selectors = [
        'textarea.markdown-editor', 'textarea[class*="markdown"]', '.CodeMirror textarea',
        '.editor textarea', 'textarea[placeholder*="内容"]'
      ];
      let editor: HTMLTextAreaElement | null = null;
      for (const s of selectors) { editor = document.querySelector(s); if (editor) break; }
  
      if (!editor) {
        const cm = (window as any).CodeMirror;
        if (cm?.instances) {
          const instances = Object.values(cm.instances);
          if (instances.length > 0) {
            (instances[0] as any).setValue(content);
            return { success: true, message: '已通过 CodeMirror 填充内容' };
          }
        }
      }
  
      if (!editor) return { success: false, message: '未找到 Markdown 编辑器' };
      editor.value = content;
      dispatchInputEvent(editor);
      editor.focus();
      return { success: true, message: 'Markdown 内容已填充', data: { length: content.length } };
    } catch (e: any) {
      return { success: false, message: `填充失败: ${e.message}` };
    }
  }
  
  function fillRichTextContent(html: string): ToolResponse {
    try {
      const editable = document.querySelector('[contenteditable="true"]');
      if (editable) { editable.innerHTML = html; dispatchInputEvent(editable as HTMLElement); return { success: true, message: 'contenteditable 填充成功' }; }
  
      const tiny = (window as any).tinymce;
      if (tiny?.editors?.length > 0) { tiny.editors[0].setContent(html); return { success: true, message: 'TinyMCE 填充成功' }; }
  
      const ue = (window as any).UE;
      if (ue) { const ed = ue.getEditor('editor') || Object.values(ue.instances)[0]; if (ed) { ed.setContent(html); return { success: true, message: 'UEditor 填充成功' }; } }
  
      const ck = (window as any).CKEDITOR;
      if (ck) { for (const k in ck.instances) { ck.instances[k].setData(html); return { success: true, message: 'CKEditor 填充成功' }; } }
  
      return { success: false, message: '未找到富文本编辑器' };
    } catch (e: any) {
      return { success: false, message: `填充失败: ${e.message}` };
    }
  }
  
  function addTags(tags: string[]): ToolResponse {
    try {
      const added: string[] = [];
      for (const tag of tags) {
        const input = document.querySelector('input[placeholder*="标签"], .tag-input input, input[name*="tag"]') as HTMLInputElement;
        if (input) {
          input.value = tag;
          dispatchInputEvent(input);
          input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, bubbles: true }));
          added.push(tag);
        }
      }
      return { success: added.length > 0, message: `已添加 ${added.length}/${tags.length} 个标签`, data: { added } };
    } catch (e: any) {
      return { success: false, message: `添加标签失败: ${e.message}` };
    }
  }
  
  function selectCategory(categoryName: string): ToolResponse {
    try {
      const select = document.querySelector('select[name*="category"], .category-select') as HTMLSelectElement;
      if (select) {
        const opt = Array.from(select.options).find(o => o.text.includes(categoryName) || o.value.includes(categoryName));
        if (opt) { select.value = opt.value; dispatchInputEvent(select); return { success: true, message: `已选择: ${opt.text}` }; }
      }
      return { success: false, message: `未找到分类"${categoryName}"` };
    } catch (e: any) {
      return { success: false, message: `选择分类失败: ${e.message}` };
    }
  }
  
  function saveDraft(): ToolResponse {
    try {
      const editor = document.querySelector('textarea, [contenteditable="true"]');
      if (editor) dispatchInputEvent(editor as HTMLElement);
  
      const draftBtnSelectors = [
        'button:contains("存草稿")', 'button:contains("保存草稿")', 'button:contains("草稿")',
        '.save-draft', '.draft-btn', 'a:contains("草稿")'
      ];
  
      let btn: HTMLElement | null = null;
      for (const sel of draftBtnSelectors) {
        if (sel.includes(':contains')) {
          const textMatch = sel.match(/:contains\("(.+)"\)/);
          const text = textMatch ? textMatch[1] : '';
          document.querySelectorAll('button, a, input').forEach((el) => {
            if ((el.textContent?.includes(text) || (el as HTMLInputElement).value?.includes(text)) && !btn) btn = el as HTMLElement;
          });
        } else {
          btn = document.querySelector(sel) as HTMLElement;
        }
        if (btn) break;
      }
  
      if (btn) {
        btn.click();
        return { success: true, message: '✅ 草稿已保存，等待人工审核', data: { action: 'save_draft' } };
      }
  
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 's', ctrlKey: true, bubbles: true }));
      return { success: true, message: '✅ 已触发保存（快捷键），等待人工审核', data: { action: 'shortcut_save' } };
    } catch (e: any) {
      return { success: false, message: `保存草稿失败: ${e.message}` };
    }
  }
  
  // === 阶段二：批量发布 ===
  
  function getDraftList(): ToolResponse {
    try {
      const draftItems = document.querySelectorAll('.draft-item, .article-item, [class*="draft"]');
      const drafts: any[] = [];
  
      draftItems.forEach((item) => {
        const titleEl = item.querySelector('.title, h3, h4, a');
        const linkEl = item.querySelector('a[href*="/blog/"], a[href*="/draft/"], a[href*="/write/"]');
        const timeEl = item.querySelector('.time, .date, [class*="time"]');
  
        if (titleEl && linkEl) {
          drafts.push({
            title: titleEl.textContent?.trim(),
            url: (linkEl as HTMLAnchorElement).href,
            draftId: extractDraftId((linkEl as HTMLAnchorElement).href),
            lastModified: timeEl?.textContent?.trim()
          });
        }
      });
  
      if (drafts.length > 0) {
        return { success: true, message: `找到 ${drafts.length} 篇草稿`, data: { drafts } };
      }
  
      window.location.href = 'https://my.oschina.net/u/6769809/blog/draft';
      return { success: true, message: '正在导航到草稿列表页，请稍后重新调用', data: { drafts: [] } };
    } catch (e: any) {
      return { success: false, message: `获取草稿列表失败: ${e.message}` };
    }
  }
  
  function extractDraftId(url: string): string {
    const match = url.match(/\/(?:draft|blog)\/(\d+)/);
    return match?.[1] || url;
  }
  
  function openDraft(draftId: string): ToolResponse {
    try {
      const url = `https://my.oschina.net/u/6769809/blog/edit/${draftId}`;
      window.location.href = url;
      return { success: true, message: `正在打开草稿 ${draftId}`, data: { draftId, url } };
    } catch (e: any) {
      return { success: false, message: `打开草稿失败: ${e.message}` };
    }
  }
  
  function checkRequiredFields(): ToolResponse {
    try {
      const missing: string[] = [];
      const fields: Record<string, any> = {};
  
      const summary = document.querySelector('textarea[name="summary"], input[name="summary"], .summary-input') as HTMLInputElement;
      fields.summary = summary?.value || '';
      if (!fields.summary) missing.push('summary');
  
      const cover = document.querySelector('input[name="cover"], .cover-image img, .cover-preview img') as HTMLImageElement;
      fields.hasCover = !!cover?.src && !cover.src.includes('default');
      if (!fields.hasCover) missing.push('cover');
  
      const original = document.querySelector('input[name="original"]:checked, .original-option.selected') as HTMLInputElement;
      fields.original = !!original;
      if (!fields.original) missing.push('original');
  
      const permission = document.querySelector('select[name="permission"] option:checked, .permission-option.selected') as HTMLOptionElement;
      fields.permission = permission?.value || '';
      if (!fields.permission) missing.push('permission');
  
      const zone = document.querySelector('select[name="zone"] option:checked, .zone-option.selected') as HTMLOptionElement;
      fields.zone = zone?.value || '';
  
      return {
        success: missing.length === 0,
        message: missing.length === 0 ? '所有必填项已填写' : `缺少必填项: ${missing.join(', ')}`,
        data: { fields, missing }
      };
    } catch (e: any) {
      return { success: false, message: `检查必填项失败: ${e.message}` };
    }
  }
  
  function fillRequiredField(fieldName: string, fieldValue: string): ToolResponse {
    try {
      switch (fieldName) {
        case 'summary': {
          const el = document.querySelector('textarea[name="summary"], input[name="summary"], .summary-input') as HTMLInputElement;
          if (el) { el.value = fieldValue; dispatchInputEvent(el); return { success: true, message: '摘要已填充' }; }
          break;
        }
        case 'original': {
          const radios = document.querySelectorAll('input[name="original"], .original-option');
          for (const radio of radios) {
            if (radio.getAttribute('value') === fieldValue || radio.textContent?.includes(fieldValue)) {
              (radio as HTMLElement).click();
              return { success: true, message: `原创声明已选择: ${fieldValue}` };
            }
          }
          break;
        }
        case 'permission': {
          const select = document.querySelector('select[name="permission"]') as HTMLSelectElement;
          if (select) {
            const opt = Array.from(select.options).find(o => o.text.includes(fieldValue) || o.value === fieldValue);
            if (opt) { select.value = opt.value; dispatchInputEvent(select); return { success: true, message: `权限已设置: ${opt.text}` }; }
          }
          break;
        }
        case 'zone': {
          const select = document.querySelector('select[name="zone"], select[name="column"]') as HTMLSelectElement;
          if (select) {
            const opt = Array.from(select.options).find(o => o.text.includes(fieldValue) || o.value === fieldValue);
            if (opt) { select.value = opt.value; dispatchInputEvent(select); return { success: true, message: `专区已选择: ${opt.text}` }; }
          }
          break;
        }
        default:
          return { success: false, message: `未知必填项: ${fieldName}` };
      }
      return { success: false, message: `未找到${fieldName}的输入元素` };
    } catch (e: any) {
      return { success: false, message: `填充必填项失败: ${e.message}` };
    }
  }
  
  function setCoverImage(imageUrl?: string, imageBase64?: string): ToolResponse {
    try {
      const uploadBtn = document.querySelector('.upload-cover, .cover-upload, button:contains("封面")');
      if (uploadBtn) (uploadBtn as HTMLElement).click();
  
      if (imageUrl) {
        const urlInput = document.querySelector('input[placeholder*="URL"], input[name="coverUrl"]') as HTMLInputElement;
        if (urlInput) {
          urlInput.value = imageUrl;
          dispatchInputEvent(urlInput);
          return { success: true, message: '封面 URL 已设置', data: { imageUrl } };
        }
      }
  
      if (imageBase64) {
        const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
        if (fileInput) {
          const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');
          const byteChars = atob(base64Data);
          const byteNums = new Array(byteChars.length);
          for (let i = 0; i < byteChars.length; i++) byteNums[i] = byteChars.charCodeAt(i);
          const blob = new Blob([new Uint8Array(byteNums)], { type: 'image/png' });
          const file = new File([blob], 'cover.png', { type: 'image/png' });
          const dt = new DataTransfer();
          dt.items.add(file);
          fileInput.files = dt.files;
          fileInput.dispatchEvent(new Event('change', { bubbles: true }));
          return { success: true, message: '封面图片已上传' };
        }
      }
  
      return { success: false, message: '未找到封面上传入口' };
    } catch (e: any) {
      return { success: false, message: `设置封面失败: ${e.message}` };
    }
  }
  
  async function publishWithConfirm(): Promise<ToolResponse> {
    try {
      const checkResult = checkRequiredFields();
      if (!checkResult.success) {
        const missing = checkResult.data?.missing || [];
        for (const field of missing) {
          if (field === 'summary') {
            const summary = extractSummaryFromContent(200);
            fillRequiredField('summary', summary);
          } else if (field === 'cover') {
            const firstImg = extractFirstImageFromContent();
            if (firstImg) setCoverImage(firstImg);
          } else if (field === 'original') {
            fillRequiredField('original', 'original');
          } else if (field === 'permission') {
            fillRequiredField('permission', 'public');
          }
        }
      }
  
      const publishSelectors = [
        'button:contains("发布")', 'button:contains("提交")', 'button[type="submit"]',
        '.publish-btn', '.submit-btn', 'input[value*="发布"]'
      ];
  
      let btn: HTMLElement | null = null;
      for (const sel of publishSelectors) {
        if (sel.includes(':contains')) {
          const textMatch = sel.match(/:contains\("(.+)"\)/);
          const text = textMatch ? textMatch[1] : '';
          document.querySelectorAll('button, input[type="submit"], a').forEach((el) => {
            if (!btn && (el.textContent?.includes(text) || (el as HTMLInputElement).value?.includes(text))) {
              btn = el as HTMLElement;
            }
          });
        } else {
          btn = document.querySelector(sel) as HTMLElement;
        }
        if (btn) break;
      }
  
      if (!btn) return { success: false, message: '未找到发布按钮' };
  
      btn.click();
  
      await new Promise(r => setTimeout(r, 1000));
      const dialogResult = await handlePublishDialog();
  
      return {
        success: true,
        message: `发布已触发，弹窗处理结果: ${dialogResult.message}`,
        data: { dialogHandled: dialogResult.success }
      };
    } catch (e: any) {
      return { success: false, message: `发布失败: ${e.message}` };
    }
  }
  
  async function handlePublishDialog(): Promise<ToolResponse> {
    try {
      const dialog = await waitForElement('.modal, .dialog, .popup, [class*="dialog"], [class*="modal"]', 5000);
  
      if (!dialog) {
        return { success: true, message: '未检测到弹窗，可能直接发布成功' };
      }
  
      const handled: string[] = [];
  
      const summaryInput = dialog.querySelector('textarea[placeholder*="摘要"], input[placeholder*="摘要"], .summary-input') as HTMLInputElement;
      if (summaryInput && !summaryInput.value) {
        summaryInput.value = extractSummaryFromContent(200);
        dispatchInputEvent(summaryInput);
        handled.push('summary');
      }
  
      const coverSection = dialog.querySelector('.cover-section, .cover-select');
      if (coverSection) {
        const firstImg = extractFirstImageFromContent();
        if (firstImg) {
          const coverInput = coverSection.querySelector('input[type="file"]') as HTMLInputElement;
          if (coverInput) {
            const urlInput = coverSection.querySelector('input[type="text"]') as HTMLInputElement;
            if (urlInput) { urlInput.value = firstImg; dispatchInputEvent(urlInput); }
          }
        }
        handled.push('cover');
      }
  
      const originalRadio = dialog.querySelector('input[value="original"], .original-yes') as HTMLInputElement;
      if (originalRadio && !originalRadio.checked) {
        originalRadio.click();
        handled.push('original');
      }
  
      const publicRadio = dialog.querySelector('input[value="public"], .permission-public') as HTMLInputElement;
      if (publicRadio && !publicRadio.checked) {
        publicRadio.click();
        handled.push('permission');
      }
  
      const confirmBtn = dialog.querySelector('button:contains("确认"), button:contains("发布"), button:contains("确定"), .confirm-btn, .submit-btn') as HTMLElement;
      if (confirmBtn) {
        confirmBtn.click();
        return { success: true, message: `弹窗已处理: ${handled.join(', ') || '无'}，已点击确认`, data: { handled } };
      }
  
      return { success: true, message: '弹窗已处理但未找到确认按钮', data: { handled } };
    } catch (e: any) {
      return { success: false, message: `处理弹窗失败: ${e.message}` };
    }
  }
  
  function extractSummaryFromContent(maxLength: number = 200): string {
    try {
      let content = '';
      const mdEditor = document.querySelector('textarea.markdown-editor, .CodeMirror') as HTMLTextAreaElement;
      if (mdEditor) content = mdEditor.value;
  
      if (!content) {
        const richEditor = document.querySelector('[contenteditable="true"]');
        if (richEditor) content = richEditor.textContent || '';
      }
  
      const plainText = content
        .replace(/#{1,6}\s/g, '')
        .replace(/!\[.*?\]\(.*?\)/g, '')
        .replace(/\[.*?\]\(.*?\)/g, '$1')
        .replace(/[`*_~]/g, '')
        .replace(/<[^>]+>/g, '')
        .replace(/\n+/g, ' ')
        .trim();
  
      return plainText.substring(0, maxLength) + (plainText.length > maxLength ? '...' : '');
    } catch (e) {
      return '本文介绍了 OpenTiny 相关技术内容，欢迎阅读交流。';
    }
  }
  
  function extractFirstImageFromContent(): string | null {
    try {
      const mdEditor = document.querySelector('textarea.markdown-editor') as HTMLTextAreaElement;
      if (mdEditor) {
        const match = mdEditor.value.match(/!\[.*?\]\((.*?)\)/);
        if (match) return match[1];
      }
  
      const richEditor = document.querySelector('[contenteditable="true"]');
      if (richEditor) {
        const img = richEditor.querySelector('img');
        if (img) return img.src;
      }
  
      return null;
    } catch (e) {
      return null;
    }
  }
  
  function extractSummary(maxLength: number = 200): ToolResponse {
    const summary = extractSummaryFromContent(maxLength);
    return { success: true, message: '摘要已提取', data: { summary, length: summary.length } };
  }
  
  function getEditorType(): ToolResponse {
    const mdIndicators = ['.markdown-editor', '.CodeMirror', (window as any).CodeMirror];
    for (const ind of mdIndicators) {
      if (typeof ind === 'string') { if (document.querySelector(ind)) return { success: true, message: 'markdown', data: { type: 'markdown' } }; }
      else if (ind) return { success: true, message: 'markdown', data: { type: 'markdown' } };
    }
  
    const rtIndicators = ['[contenteditable="true"]', (window as any).tinymce, (window as any).UE, (window as any).CKEDITOR];
    for (const ind of rtIndicators) {
      if (typeof ind === 'string') { if (document.querySelector(ind)) return { success: true, message: 'rich-text', data: { type: 'rich-text' } }; }
      else if (ind) return { success: true, message: 'rich-text', data: { type: 'rich-text' } };
    }
  
    return { success: false, message: 'unknown', data: { type: 'unknown' } };
  }
  
  function checkLoginStatus(): ToolResponse {
    const loggedIn = !!document.querySelector('.user-avatar, .username, a[href*="logout"]');
    return { success: loggedIn, message: loggedIn ? '已登录' : '未登录' };
  }
  
  function navigateToWritePage(): ToolResponse {
    window.location.href = 'https://my.oschina.net/u/6769809/blog/add';
    return { success: true, message: '导航到写文章页面' };
  }
  
  console.log('[oschina-opentiny-tool v2] 已加载 | 模式: 草稿审核+批量发布');
  