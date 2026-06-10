# Skill: 在开源中国 OpenTiny 社区发布文章（含人工审核 + 批量发布）

## 目标
指导 AI Agent 通过 webmcp-cli 控制浏览器，在开源中国 OpenTiny 社区完成文章撰写、保存草稿、人工审核、批量发布的完整流程。

## 核心原则
⚠️ **禁止直接发布** — 所有文章必须先保存为草稿，经过人工审核后才能发布。

## 前置条件
1. 已登录开源中国账号
2. 页面已注入 `page-agent-tool` 和 `oschina-opentiny-tool`

---

## 阶段一：撰写并保存草稿

### Step 1: 进入文章编辑页面
1. `webmcp-cli state` 检查当前页面
2. 导航到写文章页面（`oschina_navigate_to_write_page`）
3. 等待编辑器加载完成

### Step 2: 填充文章内容
1. **标题** → `oschina_fill_title`
2. **内容** → 根据编辑器类型选择 `oschina_fill_markdown_content` 或 `oschina_fill_rich_text_content`
3. **标签** → `oschina_add_tags`（推荐：OpenTiny、前端、AI、WebMCP）
4. **分类** → `oschina_select_category`

### Step 3: 保存草稿（⚠️ 禁止发布）
1. 调用 `oschina_save_draft`
2. 确认保存成功提示
3. 记录草稿 ID 或草稿列表 URL
4. **任务结束** — 等待人工审核

---

## 阶段二：人工审核

### 审核 checklist
- [ ] 标题是否准确反映内容
- [ ] 内容是否有事实错误或敏感信息
- [ ] 代码示例是否能正常运行
- [ ] 图片是否清晰、是否有版权问题
- [ ] 标签和分类是否恰当

### 审核结果处理
- **通过** → 进入阶段三批量发布
- **不通过** → 记录问题，返回阶段一修改

---

## 阶段三：批量发布已审核草稿

### Step 1: 获取草稿列表
1. 调用 `oschina_get_draft_list`
2. 解析返回的草稿数组，获取每篇草稿的：
   - `draftId`
   - `title`
   - `url`
   - `lastModified`

### Step 2: 逐个处理草稿
对每篇已审核通过的草稿执行以下流程：

```
FOR EACH draft IN approvedDrafts:
    1. 打开草稿 → oschina_open_draft {"draftId": "xxx"}
    2. 等待页面加载完成（编辑器、标题、内容渲染完毕）
    3. 检查必填项 → oschina_check_required_fields
    4. IF 存在缺失必填项:
         FOR EACH missingField IN missingFields:
              分析缺失项类型，调用对应填充工具:
              - "summary"  → oschina_extract_summary 自动提取摘要
                           → oschina_fill_required_field {"fieldName":"summary","fieldValue":"..."}
              - "cover"    → oschina_set_cover_image {"imageUrl":"..."} 或 {"imageBase64":"..."}
                           （优先使用正文第一张图，无图则使用默认封面）
              - "original" → oschina_fill_required_field {"fieldName":"original","fieldValue":"original"}
              - "permission" → oschina_fill_required_field {"fieldName":"permission","fieldValue":"public"}
              - "zone"     → oschina_fill_required_field {"fieldName":"zone","fieldValue":"OpenTiny"}
         END FOR
         重新检查 → oschina_check_required_fields （确认全部通过）
    5. 点击发布 → oschina_publish_with_confirm
    6. 处理发布弹窗 → oschina_handle_publish_dialog
    7. 确认发布成功:
       - 页面 URL 从 /edit/ 变为 /blog/ 或 /article/ 详情页
       - 或页面出现"发布成功"提示
    8. 记录发布结果: { draftId, title, publishedUrl, status: "success" }
    9. 等待 3-5 秒，继续下一篇（防止触发反爬）
END FOR
```

### Step 3: 汇总发布结果
1. 统计发布成功/失败数量
2. 对失败的草稿记录错误原因
3. 返回最终报告给用户

---

## 发布弹窗必填项处理策略

当点击发布后弹出必填项对话框时，按以下优先级自动处理：

| 必填项 | 检测方式 | 自动填充策略 |
|-------|---------|------------|
| **文章摘要** | `textarea[name="summary"]` 或 `.summary-input` | 调用 `oschina_extract_summary` 从正文前 200 字提取 |
| **封面图** | `.cover-image` 或 `.cover-upload` | 调用 `oschina_set_cover_image`，优先使用正文第一张图片 URL |
| **原创声明** | `input[name="original"]` 或 `.original-option` | 默认选择"原创"（original） |
| **阅读权限** | `select[name="permission"]` 或 `.permission-option` | 默认选择"公开"（public） |
| **投稿专区** | `select[name="zone"]` 或 `.zone-select` | 默认选择"OpenTiny"专区，无则跳过 |

---

## 工具清单

| 工具名 | 阶段 | 用途 |
|-------|------|------|
| `oschina_fill_title` | 一 | 填充标题 |
| `oschina_fill_markdown_content` | 一 | 填充 Markdown |
| `oschina_fill_rich_text_content` | 一 | 填充富文本 |
| `oschina_add_tags` | 一 | 添加标签 |
| `oschina_select_category` | 一 | 选择分类 |
| `oschina_save_draft` | 一 | **保存草稿（核心）** |
| `oschina_get_draft_list` | 三 | 获取草稿列表 |
| `oschina_open_draft` | 三 | 打开指定草稿 |
| `oschina_check_required_fields` | 三 | 检查发布前必填项 |
| `oschina_fill_required_field` | 三 | 填充指定必填项 |
| `oschina_set_cover_image` | 三 | 设置封面图 |
| `oschina_extract_summary` | 三 | 自动提取摘要 |
| `oschina_publish_with_confirm` | 三 | **审核后发布（待确认）** |
| `oschina_handle_publish_dialog` | 三 | 处理发布弹窗 |
| `oschina_get_editor_type` | 通用 | 检测编辑器类型 |
| `oschina_check_login_status` | 通用 | 检查登录状态 |
| `oschina_navigate_to_write_page` | 通用 | 导航到写文章页 |

---

## 错误处理与重试策略

1. **草稿保存失败**: 重试 1 次，仍失败则记录错误并中断
2. **草稿列表获取为空**: 检查是否已登录，或草稿确实为空
3. **打开草稿失败**: 检查 draftId 是否正确，URL 是否变更
4. **必填项填充失败**: 跳过该项，记录日志，继续尝试发布（让弹窗处理兜底）
5. **发布弹窗处理失败**: 截图记录，保存草稿，人工介入
6. **发布按钮点击无响应**: 等待 3 秒后重新检测页面状态

---

## 注意事项

1. **严禁绕过审核**: 任何情况下不得直接调用发布，必须先保存草稿
2. **批量发布间隔**: 每篇间隔 3-5 秒，防止触发反爬机制
3. **弹窗异步检测**: 发布弹窗可能在点击后 1-3 秒才出现，需轮询检测
4. **封面图策略**: 如正文无图，使用 OpenTiny 官方 Logo 或默认占位图
5. **内容合规**: 确保内容符合开源中国社区规范，避免敏感词
6. **失败隔离**: 单篇发布失败不影响其他草稿的继续发布
