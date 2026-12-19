# 冬日行程手册

泰安、威海、大连七天冬季行程的个人旅行手册。2027 年 1 月 23 日到 29 日，不夜爬，每天少于两万步，人均预算 2500 元。

网站是静态站点，用 Astro 构建，计划发布到 GitHub Pages。没有后台、账号或数据库。

## 本地运行

需要 Node 24。

```bash
npm install
npm run dev
```

常用检查：

```bash
npm run verify          # 格式、类型、内容、单元测试、构建
npm run test:e2e        # 浏览器冒烟测试，先运行 npm run build
```

首次运行浏览器测试前安装 Chromium：

```bash
npx playwright install chromium
```

## 内容在哪里

- 行程、城市、景点、美食、指南：`content/`
- 预算：`content/budget.yaml`
- 来源：`content/sources.yaml`
- 页面与组件：`src/`
- 图片：`public/images/`

只改攻略请先看 [docs/content-guide.md](docs/content-guide.md)。

## 文档

- [资料研究](docs/research.md)
- [需求说明](docs/requirements.md)
- [网站架构](docs/architecture.md)
- [设计规范](docs/design-system.md)
- [内容修改指南](docs/content-guide.md)
- [部署与发布](docs/deployment.md)

## 部署配置

站点地址和子路径通过环境变量传入，代码里不写死仓库名。

```bash
SITE_URL=https://<用户名>.github.io BASE_PATH=/<仓库名>/ npm run build
```

个人手册默认输出 `noindex`，不主动让搜索引擎收录。需要公开收录时把 `content/trip.yaml` 的 `indexable` 改成 `true`，并在部署时提供 `SITE_URL`。
