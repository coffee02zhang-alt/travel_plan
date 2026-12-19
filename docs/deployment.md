# 部署与发布

网站用 GitHub Pages 发布，测试和构建由 GitHub Actions 完成。不需要服务器、域名或任何密钥。

## 第一次发布

### 1. 创建仓库

在 GitHub 上新建一个**空的公开仓库**，建议叫 `travel_plan`。不要勾选添加 README、`.gitignore` 或许可证，否则第一次推送会冲突。

公开仓库的 Pages 免费；私有仓库使用 Pages 通常需要付费套餐。这个个人手册默认 `noindex`，但仓库和网站仍然是公开可访问的，不要把订单号或证件信息写进内容。

### 2. 推送分支

仓库创建后在本机执行（把 `<仓库名>` 换成实际名字）：

```bash
git remote add origin git@github.com:coffee-zzh/<仓库名>.git
git push -u origin main
git push -u origin feat/site-foundation
```

只需 SSH，不需要 `gh`。本机已经用 `git@github.com` 验证过身份。

### 3. 创建 Pull Request

在 GitHub 仓库页面选择 `feat/site-foundation` → `main`，创建 PR。CI 会自动运行格式、内容、类型、单元测试、构建和浏览器测试。等检查全绿、审查意见处理完，由你确认后点击合并。

合并前建议在仓库 Settings → Branches 给 `main` 加规则：

- Require a pull request before merging。
- Require status checks to pass，选择 `Verify site`。
- 不要求批准数：个人仓库里自己的 PR 不能自己批准，审查以评论记录。

### 4. 开启 Pages

仓库 Settings → Pages → Build and deployment：

- Source 选择 **GitHub Actions**，不要选 Deploy from a branch。
- 如果使用自定义域名，在这里填写并配置 DNS；不填就用 `https://<用户名>.github.io/<仓库名>/`。

工作流会自动判断仓库是不是 `<用户名>.github.io`，并据此设置子路径，不需要手改代码或加 secret。

### 5. 确认后部署

合并到 `main` **不会自动上线**。部署要单独触发，避免合代码和上线混成一次确认：

- 推荐：在 GitHub 的 **Actions → Deploy to GitHub Pages → Run workflow**，分支选择 `main`，再点运行。当前仓库的 `github-pages` 环境默认只允许 `main`，这条路径不需要额外设置。
- 如果想用版本标签触发，先在 **Settings → Environments → github-pages → Deployment branches and tags** 添加一条 `v*` 的 Tag 规则。否则部署任务会在环境规则处失败，即使构建已经成功。加好规则后再：

  ```bash
  git switch main
  git pull --ff-only
  git tag v1.0.1
  git push origin v1.0.1
  ```

`Deploy to GitHub Pages` 会重新跑完整检查、浏览器测试和构建，然后把 `dist/` 上传到 Pages。不要从功能分支或 PR 手动触发部署。

## 日常更新

只改攻略时：

1. 编辑 `content/` 里的文件；说明见 [content-guide.md](content-guide.md)。
2. 本地运行 `npm run verify`，必要时 `npm run test:e2e`。
3. 在功能分支提交、推送，创建 PR。
4. CI 通过并由你确认合并后，从 `main` 手动触发部署；如果已配置 `v*` 环境规则，也可以推送新的版本标签（例如 `v1.0.1`）。

## 部署工作流做了什么

- 根据仓库名计算 `SITE_URL=https://<用户>.github.io` 和 `BASE_PATH=/<仓库名>/`。
- 运行 `npm run verify`：格式、Astro 类型、内容校验、单元测试、构建和产物链接检查。
- 运行 Playwright 浏览器测试。
- 只有标签或 `main` 上的手动触发会进入构建和部署；PR 永远不部署。

## 回滚

- 代码问题：`git revert` 有问题的提交，走 PR 合并，再从 `main` 手动部署。
- 内容问题：改回 `content/` 里的文件，同样走 PR。
- 紧急下线：仓库 Settings → Pages 暂时取消发布，或把 `content/trip.yaml` 的 `indexable` 保持为 `false` 并删除 Pages 部署。

## 已知限制

- 外部来源可能限流或改版，自动测试只检查站内链接。
- GitHub Pages 不能设置服务器响应头，`noindex` 通过页面 meta 标签实现。
- 站点使用系统字体，不依赖外部字体服务。
