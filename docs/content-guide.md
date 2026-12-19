# 怎么改这份手册

只改旅行内容时，不需要动 `src/` 里的页面和样式。所有内容都在 `content/`，保存后运行一次检查即可。

```bash
npm run check:content   # 预算、日期、来源引用有没有写错
npm run dev             # 本地预览，浏览器打开终端显示的地址
```

## 最常见的三件事

### 改价格

只改 `content/budget.yaml` 里对应条目的 `amount`。

```yaml
- id: liugongdao
  label: 刘公岛门票含往返船票
  category: 门票
  amount: 122      # 只改这里
  day: 5
  kind: cost
  status: confirmed
  note: 成人票含往返船票。
  sources: [lg-ticket]
```

保存后，首页、路线页、每日页和预算页的合计都会一起变。如果计划支出超过 `capPerPerson`，检查会报错并说明超了多少。`kind: buffer` 是机动金，`kind: optional` 是加项，两者都不算计划支出。

页面上的合计、百分比和住宿、餐饮标准会跟着数据变，但正文和清单里手写的数字不会自动改。如果调整的是预算上限、住宿标准或餐饮标准，记得搜索 `content/` 和 `content/trip.yaml` 的 `description`，把相关说法一起更新。

### 改某一天的安排

每天一个文件，在 `content/days/`，文件名就是日期，例如 `2027-01-27.md`。

- 正文：为什么这样安排、现场提醒，用普通 Markdown 写。
- `schedule`：时间、标题、说明、交通、地点、是否需要票、关联景点。时间可以写“下午”或“08:30”。
- `planB`：天气、停运、延误时怎么办。
- `prepare`：前一晚要带什么。
- `sources`：这一天用到的来源 id；新来源先登记在 `content/sources.yaml`。

改完先跑 `npm run check:content`。日期、顺序和关联景点写错都会被报出来。

### 改一趟景点或餐厅

- 景点：`content/attractions/` 下一个文件一个景点。`decision` 只能写 `included`（这次去）、`optional`（可选）、`skipped`（这次不去）。正文写选择理由。
- 美食：`content/food/` 下一个文件一样。`budgetFit` 决定标签是“适合预算”“点一份尝味”还是“容易超预算”。
- 城市：`content/cities/`，只改这个城市的概述和取舍。

## 来源和核实状态

来源统一登记在 `content/sources.yaml`。每条有唯一的 `id`、标题、发布者、网址和访问日期。文章里只写 `sources: [id, id]`。

状态只有三种：

- `confirmed`：打开过官方页面，当前有效。
- `reference`：官方但属于往年或一般规则，出发前要复查。
- `unconfirmed`：只有线索，页面上必须明确说还没核实。

页面上的“资料核实于”取自所引用来源最近的访问日期。它不是实时数据，真实价格和时刻以官方当日公告为准。

## 换图或加图

每个景点和美食都必须有一张图。照片放在 `public/images/attractions/`，美食插画放在 `public/images/food/`。每个条目在 frontmatter 里写：

```yaml
image:
  src: /images/attractions/taishan.jpg
  alt: 泰山南天门附近的石阶和崖壁
  credit: 摄影：xiquinhosilva
  license: CC BY 2.0
  sourceUrl: https://commons.wikimedia.org/wiki/File:50304-Taishan_(49055660366).jpg
```

- 四字段 `src`、`alt`、`credit`、`license` 必填；照片建议保留 `sourceUrl`，原创插画可以不写。
- 照片用约 3:2 的横图，宽度 1600 左右；SVG 插画画布为 800×600。
- 换照片时保留原作者署名和许可，或者换成自己拥有权利的照片并更新字段。只放自己拍的或有明确授权的图，不要直接拿网页图片。
- 内容检查会确认图片文件存在、说明文字和授权不为空。图片在前端自动裁切为拱形、圆形或大圆角，不需要自己预先裁成特殊形状。
- 美食的 12 张 SVG 是本站原创插画，可以直接用文本编辑器改颜色和形状，不需要额外软件。

## 加来源

在 `content/sources.yaml` 的 `sources:` 列表末尾加一段，`id` 不能和已有的重复：

```yaml
  - id: wh-ferry-2027
    title: 2027 年 1 月威海—大连航班公告
    publisher: 山东威海港国际客运有限公司
    url: https://example.gov.cn/notice
    published: "2026-12-30"
    accessed: "2026-12-31"
    kind: official      # official / media / reference
    note: 一句话说明这条来源能证明什么。
```

然后在用到它的页面 `sources` 列表里加上这个 id。来源页会自动显示哪些页面用了它。

## 加一天行程

七天是当前固定安排。要改成八天或更久，需要同时改：

- `content/trip.yaml` 的起止日期和 `budgetPerPerson`。
- `content/days/` 新增对应日期的文件，并把后续文件的 `day` 顺序重新编号。
- `content/budget.yaml` 增加那一天的住宿、餐饮、交通和门票，给每条 `cost` 写 `day`。
- `src/lib/schemas.ts` 和 `src/lib/validate.ts` 里目前写死了七天，需要先把上限和循环改成数据驱动。

只改文案时不需要做这些。改天数前先看 `docs/architecture.md` 的数据模型。

## 修改后检查

```bash
npm run check:content
npm run check:astro
npm run test:unit
npm run build
```

四条都通过再提交。完全验证用 `npm run verify`，会额外运行格式检查。
