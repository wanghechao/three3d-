export type CoverVariant = 'fish' | 'cash' | 'folio'

export type InteractiveProjectKey = 'fish' | 'cash'

export interface ProjectHighlight {
  label: string
  value: string
}

interface ProjectBase {
  index: string
  meta: string
  title: string
  titleEn: string
  category: string
  /** 作品索引卡片上的简介 */
  summary: string
  /** 交互展台上的详细介绍 */
  lead: string
  highlights: readonly ProjectHighlight[]
  tip: string
  stack: readonly string[]
  cover: CoverVariant
}

export interface InteractiveProject extends ProjectBase {
  key: InteractiveProjectKey
  interactive: true
}

export interface StaticProject extends ProjectBase {
  key: 'folio'
  interactive: false
}

export type Project = InteractiveProject | StaticProject

export function isInteractive(project: Project): project is InteractiveProject {
  return project.interactive
}

export const projects: readonly Project[] = [
  {
    key: 'fish',
    interactive: true,
    index: '01',
    meta: 'MODEL / YD–FC01',
    title: '数鱼苗机',
    titleEn: 'Fry Counter',
    category: '3D 交互模型',
    summary:
      '用 Three.js 程序化搭建的智能鱼苗计数器。点击「倒鱼苗」，看鱼苗落水、旋涡计数，再从侧口流出。',
    lead: '一台完全由代码搭建的智能鱼苗计数器：白色机身、居中大屏、开放式暂养池与鹅颈龙头。倒入鱼苗、旋涡计数、侧口流出，整段动效一气呵成。',
    highlights: [
      { label: '建模方式', value: '程序化几何体' },
      { label: '渲染引擎', value: 'Three.js' },
      { label: '交互方式', value: '倒鱼苗动画 · 拖拽旋转' },
    ],
    tip: '点击「倒鱼苗」，鱼苗从水盆上方落入，旋入盆底孔洞完成计数，最后从侧面黑口流出消失。',
    stack: ['Three.js', 'WebGL', 'CanvasTexture', 'OrbitControls'],
    cover: 'fish',
  },
  {
    key: 'cash',
    interactive: true,
    index: '02',
    meta: 'MODEL / CR–01',
    title: '收银机',
    titleEn: 'Cash Register',
    category: '3D 交互模型',
    summary:
      '复古造型的 3D 收银机：点击斜面键盘输入金额，主屏与客显实时联动，还能按下「扫货」看扫码枪扫描易拉罐。',
    lead: '一台用代码搭建的复古收银机：点击斜面键盘输入金额，主屏与客显实时联动；按下「扫货」，屏幕前的扫码枪会飞起扫描凭空出现的易拉罐。',
    highlights: [
      { label: '建模方式', value: '程序化几何体' },
      { label: '渲染引擎', value: 'Three.js' },
      { label: '交互方式', value: '按键收银 · 扫货动画' },
    ],
    tip: '点击数字键输入金额；点击「扫货」，扫码枪会从收银屏幕前飞起扫描凭空出现的易拉罐。',
    stack: ['Three.js', 'Raycaster', 'OrbitControls', '键盘输入'],
    cover: 'cash',
  },
  {
    key: 'folio',
    interactive: false,
    index: '03',
    meta: 'SITE / MW–00',
    title: '作品集站点',
    titleEn: 'The Folio',
    category: '前端工程',
    summary:
      '你正在翻阅的这一页：用 Vue 3、TypeScript 与 Vite 搭建的作品集，内嵌两个实时渲染的 Three.js 场景。',
    lead: '你正在翻阅的这一页。用 Vue 3、TypeScript 与 Vite 搭建，从版式设计到工程化配置都由自己完成；ESLint、Prettier、Stylelint、Vitest 与 GitHub Actions 一路把关。',
    highlights: [
      { label: '页面框架', value: 'Vue 3 + TypeScript' },
      { label: '构建工具', value: 'Vite' },
      { label: '质量保障', value: 'Vitest · CI' },
    ],
    tip: '往下翻，可以看到它用了哪些技术，以及它是怎么被检查、测试和构建的。',
    stack: ['Vue 3', 'TypeScript', 'Vite', 'Vitest'],
    cover: 'folio',
  },
]
