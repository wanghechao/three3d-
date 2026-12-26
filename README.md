# MyWork

基于 Vite + Vue 3 + TypeScript 的前端工程，首页展示由 Three.js 程序化生成的 3D 模型。

## 环境要求

- Node.js：`^22.22.2 || ^24.15.0 || >=26.0.0`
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
│  ├─ components/             # 3D 模型组件（收银机、数鱼苗机）
│  ├─ composables/            # 组合式函数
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

- 首页可在「数鱼苗机」与「收银机」两个模型之间切换。
- 数鱼苗机模型定义在 `src/three/fishCounter.ts`，组件为 `src/components/FishCounter3D.vue`。
- 收银机模型定义在 `src/three/cashRegister.ts`，组件为 `src/components/CashRegister3D.vue`，数字按键支持点击与键盘输入。
- 两个场景均支持拖动旋转、滚轮缩放、自动旋转开关与重置视角。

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
- 请求封装位于 `src/utils/http.ts`，可在 `http` 实例上追加拦截器。
- 提交信息遵循 Conventional Commits（如 `feat: 新增首页`、`fix: 修复样式问题`）。
- 提交前自动执行 lint-staged，提交信息由 commitlint 校验。
- CI 依次执行 ESLint、Prettier、Stylelint、类型检查、单元测试和构建。
