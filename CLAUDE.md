# 冬日行程手册

个人冬季旅行手册网站。2027-01-23 至 2027-01-29，泰安 → 威海 → 大连。不夜爬，每天少于两万步，人均预算 2500 元（计划支出 2442，机动金 58）。

线上地址：https://coffee02zhang-alt.github.io/travel_plan/  
仓库：`coffee02zhang-alt/travel_plan`，远程名 `origin` 使用 SSH 别名 `github-personal`。

## 技术栈

- Astro 7 + TypeScript 严格模式，纯静态输出，无后端、无数据库。
- Markdown/YAML 内容在 `content/`，Zod 校验；样式用全局 CSS 变量和组件局部 CSS，不引入 UI 框架。
- 测试：`astro check`、Vitest、Playwright（Chromium）、axe-core。
- 包管理：npm，锁文件为 `package-lock.json`。Node 版本见 `.nvmrc`。

## 常用命令

```bash
npm run dev             # 本地预览
npm run verify          # 格式、astro check、内容、单测、构建、产物链接检查
npm run test:e2e        # 浏览器、无障碍、响应式、打印测试；先有 dist
npm run check:content   # 只检查内容、来源引用和预算
npm run format          # Prettier 格式化代码（content/docs 不格式化）
```

首次做浏览器测试前运行 `npx playwright install chromium`。`npm run test:e2e` 会用 `python3 -m http.server` 服务 `dist/`。

## 目录和职责

- `content/`：唯一的内容来源。`trip.yaml`、`budget.yaml`、`sources.yaml`、`checklist.yaml`；`days/`、`cities/`、`attractions/`、`food/`、`guides/` 为 Markdown。
- `src/lib/`：读取 YAML、预算求和、日期格式化、路径、Zod 结构、交叉校验。
- `src/pages/`：路由和页面组合；不要在页面里写长段攻略或硬编码价格、晚数、预算上限。
- `src/components/`：重复展示结构；`src/styles/global.css` 设计变量和全局样式，打印规则也在其中。
- `docs/`：研究、需求、架构、设计、内容修改、部署、测试报告。`docs/research.md` 是查证底稿，`content/` 是上线内容。
- `tests/`：`unit/` 数据与规则，`e2e/` 浏览器、无障碍、响应式、打印。
- `.claude/agents/`、`.claude/hooks/`：项目专用审查/研究角色和操作保护。

## 开发规则

- 从 `main` 开功能分支，不直接改 `main`；提交前跑 `npm run verify`，改界面/交互时再跑 `npm run test:e2e`。
- 修改后同步相关文档。内容规则变了更新 `docs/content-guide.md`，架构/预算规则变了更新 `docs/architecture.md` 和 `docs/requirements.md`。
- 不提交 `project.md`、`dist/`、`.astro/`、`playwright-report/`、`test-results/` 或任何密钥。
- 合并到 `main` 和线上部署都必须先得到用户明确确认；部署不会随合并自动发生。
- 部署通过 GitHub Actions 手动在 `main` 上运行 `Deploy to GitHub Pages`。`v*` 标签部署需要先给 `github-pages` 环境加标签规则，默认只允许 `main`。
- 站点地址和子路径由部署工作流注入 `SITE_URL`、`BASE_PATH`，不要写死用户名或仓库名。当前个人手册 `indexable: false`，页面应输出 `noindex,nofollow`。

## 内容规则（重要）

- 价格、时刻、开放时间、预约规则必须有来源和核实日期。先在 `content/sources.yaml` 登记，再在其他内容中用 `sources: [id]` 引用。
- 状态：`confirmed` 已核实当前有效，`reference` 需复查（往年或一般规则），`unconfirmed` 只有线索。未核实内容页面必须明确写出。不得编造店铺、价格、时刻或官方入口。
- 预算是硬约束：`content/budget.yaml` 的计划支出不能超过 `content/trip.yaml` 的 `budgetPerPerson`，机动金不能超过余额。可选加项用 `kind: optional`，不计入计划支出。
- `src/lib/budget.ts` 的 `summarizeBudget` 是唯一计算口径。每日花费只含 `kind: cost`；`buffer` 是机动金不是支出。
- 改预算上限、住宿/餐饮标准时，记得同步 `trip.yaml` 的 `description`、指南和清单里手写的相关数字；模板中的合计会自动变化。
- 页面里不重复抄写票务时刻作为第二份真相；日程写“按官方公告”，细节放景点页并引用来源。
- 每个景点和美食都必须有图片，字段为 `src`、`alt`、`credit`、`license`，照片可带 `sourceUrl`。照片只用自己拍的或有明确许可的素材；没有合适照片的条目用本站原创 SVG，不能拿无关图片冒充现场。换图说明见 `docs/content-guide.md`。
- 内容风格直接、克制，不写“必去”“绝美”，不写“先记住两件事”“为什么这样安排”这类解释性标题。每日只写当天做什么、今日推荐和必要备选；估算写“约”。
- 视觉方向是冬日浪漫旅行：深夜渐变、月光、奶油纸面、拱门照片和有机圆形美食插画。不要退回统一方格卡片、方块按钮和硬边框。

## 测试和验收重点

- 一次改动的底线：`npm run verify` 通过。改页面结构、导航、样式、清单、打印或内容展示时，`npm run test:e2e` 也要通过。
- 新增页面或链接后，`check:dist` 会检查站内链接、标题、描述、唯一 `h1` 和 robots。
- 内容校验在 `src/lib/validate.ts`；新增关联字段时在这里补交叉检查，并加单元测试。
- 无障碍：正文对比度至少 4.5:1；辅助序号和标签不要用 `--line-strong` 当文字色；状态和完成不能只靠颜色；可点击区域至少 44 像素高；图标按钮要有文字或无障碍名称，且与可见文字一致。
- 关闭 JavaScript 后核心内容仍要可读；只有清单使用浏览器脚本和 localStorage。
- 打印时隐藏导航、按钮、侧栏；来源网址要打印出来；不要为了页数隐藏来源。
- 外链打不开不等于死链，政府网站和维基会限流；站内链接必须为 0 缺失。

## 协作分工

- 主会话负责架构决定、改共享文件、写内容、运行验证、Git 操作和向用户确认。不要为几行修改派子代理。
- `travel-researcher`：只读查证。更新时效信息时使用，返回带链接和核实日期的结论；主会话负责写进 `content/`。
- `site-reviewer`：合并前只读审查。查内容准确性、无障碍、响应式、SEO、内容与代码分离、潜在 Bug；只报告，不顺手改。
- 并行开发只在模块文件互不相交时使用 worktree，例如一批内容文件与一个独立页面模块；共享的 schema、导航、样式变量由主会话维护。研究任务不需要 worktree。

## 已知限制

- 只在 Chromium 自动化环境验证，真实 iPhone/Safari 仍需人工看一下。
- 2027 年泰山票价、圣亚官方票价和部分交通班次仍是待复查信息，页面已标注。
- 外部来源链接随时间失效；更新内容时顺便复查，不要静默删掉状态标记。
- `npm audit` 有 4 个中等提示，来自 Astro 构建链的 `svgo/css-what`；自动修复会强制降级 Astro，不要执行 `npm audit fix --force`。
