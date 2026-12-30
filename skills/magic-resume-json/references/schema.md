# Magic Resume JSON 规则

## 目录

- 导入与同步语义
- 顶层结构
- 基本信息
- 经历与富文本
- 模块显示
- 样式与资源

## 导入与同步语义

- 标准文件是单个 JSON object，不是数组、JSONL 或 Markdown 代码块。
- 仪表盘「导入 JSON」会保留字段，但生成新的 `id`、`createdAt`、`updatedAt`；生成文件仍应提供完整、合法的元数据。
- 修改备份目录中的原文件时，必须保留 `id` 和 `createdAt`，更新 `updatedAt` 为当前 ISO 时间。默认文件名是 `<title>.json`；不要改标题，除非同时处理文件名。
- 不要混淆 AI 的 PDF/Markdown 导入 schema 与本 JSON 导出 schema。本格式中的经历详情是 HTML 字符串。

## 顶层结构

规范文件包含：

```text
id, title, createdAt, updatedAt, templateId,
basic, education, experience, projects, publications, certificates,
skillContent, selfEvaluationContent, customData,
activeSection, draggingProjectId, menuSections, globalSettings
```

- `id`：非空字符串；编辑时保持稳定，新建时用 UUID。各条经历也必须有集合内唯一、稳定的字符串 `id`。
- `createdAt` / `updatedAt`：ISO 时间，例如 `2026-01-01T08:00:00.000Z`。
- `templateId`：`classic`、`modern`、`left-right`、`timeline`、`minimalist`、`elegant`、`creative`、`editorial`、`swiss`、`purple-line`。
- `activeSection`：必须是 `menuSections` 中已有的 ID，通常用 `basic`。
- `draggingProjectId`：通常为 `null`，这是编辑器临时状态。
- 数组为空时使用 `[]`，对象为空时使用 `{}`，不要用 `null` 替代。

## 基本信息 `basic`

必需字段：

| 字段 | 规则 |
|---|---|
| `name`, `title`, `email`, `phone`, `location`, `birthDate` | 字符串；未知或留空用 `""` |
| `employementStatus` | 字符串；必须保留这个历史拼写，不能改成 `employmentStatus` |
| `icons` | object，常用 `Mail`、`Phone`、`CalendarRange`、`Briefcase`、`MapPin` |
| `photo` | 图片 URL、Data URI 或 `""`；不要使用本机路径 |
| `photoConfig` | `width`、`height`、`customBorderRadius` 为数字 |
| `photoConfig.aspectRatio` | `1:1`、`4:3`、`3:4`、`16:9`、`custom` |
| `photoConfig.borderRadius` | `none`、`medium`、`full`、`custom` |
| `photoConfig.visible` | boolean |
| `fieldOrder` | 基本字段的显示顺序数组 |
| `customFields` | 自定义联系信息数组 |
| `githubKey`, `githubUseName` | 字符串；不要把令牌写进简历，通常 `githubKey: ""` |
| `githubContributionsVisible` | boolean |
| `layout` | 可选：`left`、`center`、`right` |

`fieldOrder[]` 包含 `id`、`key`、`label`、`type`、`visible`。`key` 只能是 `name`、`title`、`employementStatus`、`birthDate`、`email`、`phone`、`location`；`type` 通常为 `text`，生日为 `date`。

`customFields[]` 包含 `id`、`label`、`value`，可含 `icon`、`visible`、`custom`、`displayLabel`。

## 经历与富文本

### `education[]`

`id`, `school`, `major`, `degree`, `startDate`, `endDate`, `gpa`, `description`, `visible`, `logo`。

### `experience[]`

`id`, `company`, `position`, `date`, `details`, `visible`, `logo`。

注意：`details` 是一个 HTML 字符串，不是数组。

### `projects[]`

`id`, `name`, `role`, `date`, `description`, `visible`；可选 `link`, `linkLabel`。

### `publications[]`

`id`, `title`, `authors`, `highlightedAuthor`, `venue`, `date`, `status`, `link`, `description`, `visible`。

`status` 只能是 `""`、`published`、`accepted`、`preprint`、`submitted`。`highlightedAuthor` 是要高亮的作者姓名，不是 boolean。

注意：`publications[].description` 是**纯文本**（支持换行，在学术引用模式下短文本会自动行内展示，如 `[SCI 一区, IF: 26.8]` 或 `(Under review at *Cancer Cell*)`），**不要**写 HTML 标签。

### `certificates[]`

`id`, `url`, `width`。`url` 是图片地址或 Data URI；`width` 是数字。这是图片型「证书作品」模块。

### 富文本字段

`skillContent`、`selfEvaluationContent` 以及 `education[].description`、`experience[].details`、`projects[].description`、`customData[sectionId][].description` 使用 HTML 字符串：

```html
<ul><li><p>第一条成就，包含具体结果。</p></li><li><p>第二条成就。</p></li></ul>
```

可用简单 `<p>`、`<ul>`、`<ol>`、`<li>`、`<strong>`、`<em>`、`<a>`。纯文本也受支持，但统一生成简单 HTML 更可控。不要生成 `<script>`、`<style>`、iframe、事件属性或 `javascript:` URL。HTML 必须作为 JSON 字符串正确转义，不要放入 Markdown 标题或代码围栏。

## 模块显示 `menuSections` 与 `customData`

每个模块包含 `id`, `title`, `icon`, `enabled`, `order`：

- 内置 ID：`basic`、`skills`、`experience`、`projects`、`education`、`selfEvaluation`、`publications`、`certificates`。
- 数据存在但模块未加入 `menuSections`，或 `enabled: false`，预览不会显示该模块。
- `order` 使用连续整数；`basic` 通常为 0。
- 自定义模块使用唯一 ID，并在 `customData` 中创建同名 key。自定义模块不能复用内置 ID。
- `customData[sectionId][]` 字段：`id`, `title`, `subtitle`, `dateRange`, `description`, `visible`。

## 样式与资源 `globalSettings`

常用数字字段：`baseFontSize`, `pagePadding`, `paragraphSpacing`, `lineHeight`, `sectionSpacing`, `headerSize`, `subheaderSize`。

常用其他字段：

- `themeColor`：颜色字符串，例如 `#000000`。
- `fontFamily`：字体 CSS 字符串，可选。
- `useIconMode`, `centerSubtitle`, `flexibleHeaderLayout`, `autoOnePage`, `publicationGroupByStatus`：boolean。
- `dateFormat`：`YYYY/MM`、`YYYY.MM`、`YYYY-MM`、`MM/YYYY`、`short-month`。
- `publicationLayout`：`stacked`（分行样式）或 `compact`（学术引用紧凑排版）。

图片仅使用用户提供的 HTTP(S) URL、可访问的应用资源路径或 Data URI。不要虚构图片，不要使用 `file://`、Windows 路径或容器内路径。未知字段应原样保留；不要为了“整理”而删除兼容性字段。
