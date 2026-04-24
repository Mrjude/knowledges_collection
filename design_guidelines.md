# 知识收藏应用设计指南

## 品牌定位

**应用定位**：个人知识管理工具，帮助用户收藏和整理来自各平台的内容
**设计风格**：简洁现代，注重内容展示和快速记录
**目标用户**：需要整理碎片化知识的用户

## 配色方案

- **主色**：`#4F46E5` (Indigo 600) - 主要按钮、标题高亮
- **辅色**：`#10B981` (Emerald 500) - 成功状态、链接
- **背景色**：`#F9FAFB` (Gray 50) - 页面背景
- **卡片色**：`#FFFFFF` - 卡片背景
- **文字主色**：`#111827` (Gray 900)
- **文字辅色**：`#6B7280` (Gray 500)
- **危险色**：`#EF4444` (Red 500) - 删除、错误

## 字体规范

- **标题 H1**：`text-2xl font-bold`
- **标题 H2**：`text-xl font-semibold`
- **正文**：`text-base`
- **辅助文字**：`text-sm text-gray-500`

## 间距系统

- **页面边距**：`px-4 py-4`
- **卡片内边距**：`p-4`
- **卡片间距**：`gap-3`
- **组件间距**：`mb-4`

## 组件使用原则

- **按钮**：优先使用 `@/components/ui/button`
- **输入框**：优先使用 `@/components/ui/input` 或 `@/components/ui/textarea`
- **卡片**：优先使用 `@/components/ui/card`
- **标签**：优先使用 `@/components/ui/badge`
- **弹窗**：优先使用 `@/components/ui/dialog`
- **列表**：使用 `@/components/ui/skeleton` 做加载态

## 页面结构

### 1. 首页（知识列表）

- 顶部：标题 + 添加按钮
- 中部：知识记录卡片列表（支持按时间排序）
- 底部：TabBar（首页、我的）

### 2. 添加页面

- 顶部：返回按钮 + 标题
- 内容区域：
  - 内容类型切换（文本/图片/视频/链接）
  - 输入区域（根据类型不同展示不同输入控件）
  - 标签输入
  - 关联论文输入
- 底部：保存按钮

### 3. 详情页面

- 顶部：返回 + 标题
- 内容展示区（根据内容类型展示）
- 知识梗概区域
- 相关论文列表

## 内容类型

- **文本**：纯文本内容
- **图片**：上传图片或粘贴图片链接
- **视频**：上传视频或粘贴视频链接
- **链接**：粘贴网页链接，自动抓取内容

## 数据模型

```typescript
interface KnowledgeRecord {
  id: string
  title: string
  contentType: 'text' | 'image' | 'video' | 'link'
  content: string // 文本内容或 URL
  mediaUrls?: string[] // 图片/视频的 URL 列表
  summary?: string // 知识梗概
  tags?: string[] // 标签
  relatedPapers?: string[] // 关联论文
  source?: string // 来源平台
  sourceUrl?: string // 原文链接
  createdAt: Date
  updatedAt: Date
}
```

## 小程序约束

- 包体积限制：主包不超过 2MB
- 图片/视频必须上传到对象存储
- 使用 TabBar 图标（本地 PNG）
