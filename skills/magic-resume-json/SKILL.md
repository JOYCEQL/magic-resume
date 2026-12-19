---
name: magic-resume-json
description: 生成、修改和校验可直接导入 Magic Resume（魔方简历）的 JSON 简历。用于用户要求根据经历创建简历 JSON、编辑现有 Magic Resume 导出文件、调整备份目录中的简历、转换经历为 Magic Resume 格式，或排查 JSON 导入与文件同步问题。Use when creating or editing Magic Resume JSON files, preserving resume IDs and menu sections, or validating exported resume data.
---

# Magic Resume JSON

## 工作流

1. 判断任务是**新建导入文件**还是**修改现有文件**，并读取现有 JSON 后再修改。
2. 读取 [references/schema.md](references/schema.md)，遵守实际字段、枚举、富文本和模块规则。
3. 新建时复制 [assets/resume-template.json](assets/resume-template.json) 的结构，仅填入用户提供的真实信息；不知道的内容留空，不编造经历、数字、链接或图片。
4. 修改时进行最小变更：保留 `id`、`createdAt`、未涉及的字段、记录 ID 和未知兼容字段。不要无条件重建整份简历。
5. 若修改备份目录中的文件，保留 `id`，更新 `updatedAt`，并保持 `<title>.json` 文件名映射；让网页重新读取原文件，而不是使用会创建副本的导入流程。
6. 确保要展示的内容同时存在于对应数据字段和启用的 `menuSections` 中。
7. 写出 UTF-8、无代码围栏的 `.json` 文件，然后运行：

```bash
python scripts/validate_resume_json.py <resume.json>
```

从其他目录调用时，将脚本路径解析到本 skill 的 `scripts/` 目录。可一次传入多个文件。

8. 只有校验通过后才交付；若无法运行脚本，明确说明未验证，不要声称已验证。

## 关键约束

- 生成完整 JSON object，不输出 JSON 数组、JSONL 或带 Markdown 围栏的内容。
- 保留历史字段名 `basic.employementStatus`。
- `experience[].details`、富文本 `description`、`skillContent` 和 `selfEvaluationContent` 是 HTML 字符串，不是字符串数组或 Markdown。
- 每段经历及自定义字段使用稳定且集合内唯一的字符串 ID。
- `menuSections` 控制显示与顺序；自定义模块必须在 `customData` 中有同 ID 数据。
- 图片不得使用本机文件路径；不要将 GitHub Token 等秘密写入 JSON。
- 导入创建副本与同步目录覆盖是两种操作，不要混淆其 ID 规则。

字段细节和合法枚举见 [references/schema.md](references/schema.md)。完整可修改骨架见 [assets/resume-template.json](assets/resume-template.json)。
