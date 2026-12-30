# MyWork

基于 Vite + Vue 3 + TypeScript 的个人作品集。首页采用「纸质特刊」的编辑排版风格，收录曾经做过的项目：包含两个可交互的 Three.js 程序化 3D 场景、作品索引与制作说明。

## 环境要求

- Node.js：`^22.22.2 || ^24.15.0 || ^26.0.0`
- 包管理器：pnpm 10+

## 快速开始

```bash
pnpm install
pnpm dev
```

启动后访问 <http://localhost:5173>。

## 常用命令

| 命令                                      | 说明                          |
| ----------------------------------------- | ----------------------------- |
| `pnpm dev`                                | 启动开发服务器                |
| `pnpm build`                              | 类型检查并构建生产产物        |
| `pnpm preview`                            | 本地预览生产构建              |
| `pnpm lint` / `pnpm lint:check`           | ESLint 检查并修复 / 仅检查    |
| `pnpm format` / `pnpm format:check`       | Prettier 格式化 / 仅检查      |
| `pnpm stylelint` / `pnpm stylelint:check` | Stylelint 检查并修复 / 仅检查 |
| `pnpm type-check`                         | TypeScript 类型检查           |
| `pnpm test` / `pnpm test:coverage`        | 运行单元测试 / 生成覆盖率报告 |
| `pnpm check`                              | 依次执行全部质量检查          |

## 页面结构

首页 `src/views/HomeView.vue` 由五个部分组成：

1. **首屏**：大号衬线标题、本期目录与数据概览（项目数、可交互模型数等），顶部有滚动进度条。
2. **01 交互展台**：两个 3D 模型之间切换，展示模型介绍、参数与操作提示。
3. **02 作品索引**：数据驱动的项目卡片，封面由 CSS / SVG 程序化绘制；可交互项目可一键回到展台。
4. **03 制作说明**：介绍作品集本身使用到的技术栈与工程化配置。
5. **页脚**：品牌字标与回到顶部。

细节：纸张颗粒叠加层、跑马灯色带、`v-reveal` 滚动显现动画、响应式断点，以及对 `prefers-reduced-motion` 的适配。

### 章节翻页

- 从「交互展台」开始接管鼠标滚轮与 `PageUp` / `PageDown` / `↑` / `↓` / `空格`：一次手势只滚到下一个停靠点，落位前后会忽略同一段手势的惯性滚动。
- 停靠点由 `src/utils/scrollStops.ts` 按区块自动计算：每个受管区块只保留一个顶部对齐的停靠点（交互展台 → 作品索引 → 制作说明 → 页脚底部）。
- 「作品索引」内部恢复原生滚动：翻到索引顶部后可以自由浏览索引全部内容（滚轮与键盘都走浏览器原生滚动）；滚到索引底部对齐点后再下滑才翻到「制作说明」，从制作说明上滑则回到索引底部，再向上原生滚回索引顶部，继续上滑回到展台。
- 上滑逐节回退；回到「交互展台」后继续向上会交回原生滚动，回到首屏不受接管。
- 触屏保持原生惯性滚动；`Ctrl / ⌘ + 滚轮` 不触发翻页，留给 3D 画布缩放；系统开启「减少动态效果」时翻页器自动停用。

## 目录结构

```text
.
├─ .github/workflows/ci.yml   # GitHub Actions 质量检查
├─ .husky/                    # Git Hooks（pre-commit、commit-msg）
├─ .vscode/                   # 推荐扩展与编辑器设置
├─ public/                    # 原样拷贝的静态资源
├─ src/
│  ├─ api/                    # 接口模块
│  ├─ assets/                 # 需要构建处理的资源
│  ├─ components/             # 3D 模型组件（收银机、数鱼苗机）与程序化项目封面
│  ├─ composables/            # 组合式函数
│  ├─ data/                   # 作品集项目数据（projects.ts）
│  ├─ directives/             # 自定义指令（v-reveal 滚动显现）
│  ├─ router/                 # 路由配置
│  ├─ stores/                 # Pinia 状态管理
│  ├─ styles/                 # 全局样式与设计变量
│  ├─ three/                  # Three.js 程序化模型
│  ├─ types/                  # 全局类型声明
│  ├─ utils/                  # 工具函数（含 axios 封装）
│  ├─ views/                  # 页面组件
│  ├─ App.vue
│  └─ main.ts
└─ tests/unit/                # Vitest 单元测试
```

## 3D 模型展示

- 展台可在「数鱼苗机」与「收银机」两个模型之间切换，作品索引中的「进入 3D 展台」也会联动切换。
- 数鱼苗机模型定义在 `src/three/fishCounter.ts`，组件为 `src/components/FishCounter3D.vue`。
- 收银机模型定义在 `src/three/cashRegister.ts`，组件为 `src/components/CashRegister3D.vue`，数字按键支持点击与键盘输入。
- 两个场景均支持拖动旋转、自动旋转开关与重置视角，且不加载任何外部模型文件。
- 滚轮用于页面滚动 / 章节翻页，不会被困在 3D 展台里；按住 Ctrl / ⌘ 滚动（触屏双指捏合）才缩放模型，单指上下滑同样会滚动页面。

## 新增项目

作品数据集中在 `src/data/projects.ts`：

- 在 `projects` 数组中追加条目即可出现在首屏目录与作品索引中。
- 将 `interactive` 设为 `true` 并扩展 `InteractiveProjectKey`，项目会出现在展台切换器中。
- 封面在 `src/components/ProjectCover.vue` 中按 `cover` 字段选择样式，可继续追加新的程序化封面。

## 环境变量

- `.env`：所有环境共享的配置
- `.env.development`：开发环境配置，`VITE_API_PROXY_TARGET` 用于配置 `/api` 代理
- `.env.production`：生产环境配置
- `.env.test`：测试环境配置
- `.env*.local`：本地私有覆盖配置，不提交到 Git

仅 `VITE_` 前缀的变量会注入客户端代码，类型声明位于 `src/types/env.d.ts`。

## 工程约定

- 路径别名 `@` 指向 `src`。
- 路由在 `src/router/index.ts` 中集中配置，页面标题通过 `meta.title` 设置。
- 设计变量集中在 `src/styles/variables.css`：纸色 `--paper`、墨色 `--ink`、朱红 `--vermilion`，以及衬线 / 拉丁 / 等宽字体栈。
- 请求封装位于 `src/utils/http.ts`，可在 `http` 实例上追加拦截器。
- 提交信息遵循 Conventional Commits（如 `feat: 新增首页`、`fix: 修复样式问题`）。
- 提交前自动执行 lint-staged，提交信息由 commitlint 校验。
- CI 依次执行 ESLint、Prettier、Stylelint、类型检查、单元测试和构建。
