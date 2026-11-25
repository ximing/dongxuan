---
trigger: model_decision
description: "apps/web 前端约定。与 apps/web/AGENTS.md 相同；那份文件已在上下文中时不要再读这一份。"
---

<!-- progressive-disclosure: generated from apps/web/AGENTS.md -->

# apps/web 前端约定

## 这个目录负责什么

- 东玄 React 19 + Vite 前端应用，包括排盘、命盘与运限视图、笔记、提示词工作台、梅花草稿和账号设置。

## 目录分工

- `src/pages/<page>/`：页面组件、对应的 `@rabjs/react` `Service` 与页面级 `styles.css`。
- `src/services/`：跨页面全局服务（`auth.service.ts`、`dialog.service.ts`）。
- `src/api/`：接口请求封装，统一通过 `src/api/client.ts` 的 `api`、`apiPage`、`apiAll` 调用。
- `src/components/ui/`：基础交互控件与 `ui.css`（用法见同目录 `README.md`）；`src/components/<name>/` 放业务复合组件。
- `src/shell/`：鉴权守卫与顶部布局壳层。

## 约束

- 业务代码（`src/` 下除 `src/components/ui` 外的全部 `.tsx`）禁止直接使用原生 `<input>`、`<select>`、`<option>`、`<button>`、`<textarea>`、`<details>`、`<summary>`、`<dialog>`，必须使用 `components/ui` 中的组件；由 `pnpm --filter @dongxuan/web check:ui` 强制检查。
- `Button` 默认 `type="button"`，表单提交必须显式传 `type="submit"`；删除确认统一走 `useConfirm` / `DialogService`。
- `RichPromptEditor` 必须从专用文件（`@/components/ui/RichPromptEditor`）按需加载，不从 `components/ui/index.ts` 导出，避免把 Tiptap 带进默认提示词使用页。正文使用共享 `PromptDocument`，Service 只通过 `PromptEditorHandle` 交互；普通粘贴不自动解析旧变量语法。
- 控件基础样式留在 `components/ui/ui.css`，业务 CSS 只负责布局；不要把 `docs/design` 引入应用构建。
- 主列表分页使用 `PagedList` 配合「加载更多」；表单来源选择器使用 `apiAll` 逐页读完，不得静默截断。

## 验证命令

- UI 控件与类型检查：`pnpm --filter @dongxuan/web check:ui`、`pnpm --filter @dongxuan/web typecheck`（`typecheck` 会先运行 `check:ui`，再运行 `tsc -p tsconfig.app.json --noEmit` 和 `tsc -p tsconfig.node.json --noEmit`）。
- 前端服务与编辑器单测：在仓库根运行 `pnpm test:prompts`（`pnpm --filter @dongxuan/server exec tsx --tsconfig ../../apps/web/tsconfig.app.json --test ../../apps/web/tests/*.test.ts`）。
