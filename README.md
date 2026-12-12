# Niwde Blog

Niwde 的中文技术笔记，记录游戏后端、AI 开发、项目实验与学习过程。站点由 [Hugo](https://gohugo.io/) 和 [OINK](https://github.com/pgsty/oink) 生成。主题通过 Hugo Modules 引入，版本和校验值见 [go.mod](go.mod) 与 [go.sum](go.sum)。

## 本地使用

使用 Node.js 22.12 或以上版本，CI 使用 Node.js 24。

```bash
npm ci
npm run dev
```

访问 [本地首页](http://127.0.0.1:1313/)。保存文章后，Hugo 会重新构建并刷新页面。首次运行需要联网。Apple Silicon Mac 和 Linux x64 可以通过 [构建脚本](scripts/hugo.mjs) 自动获取并校验官方 Hugo 0.172.1 和 Go 1.27.5。工具保存在项目的 `.cache/` 下。其他平台请先安装这两个工具。

```bash
npm run build
npm run preview
```

- `npm run build` 生成 `dist/`，检查链接、锚点、资源、元数据、RSS 和中文全文搜索索引。可单独运行 `npm run verify` 复查已有产物。
- `npm run preview` 按生产配置在内存中重新渲染，默认也使用 1313 端口。若开发服务还在运行，可以使用 `npm run preview -- --port 1314`。
- 已经安装工具时也可直接使用 `hugo server` 或 `hugo`。npm 脚本还负责读取可选的环境变量和执行发布前检查。

## 写文章

继续在 `src/content/blog/` 下按分类新建 Markdown。文件名是文章网址的一部分，各目录之间不能重名。例如 `retrospectives/example.md` 对应 `/blog/example/`。每个目录的 `_index.md` 为文章设置分类，分类页保留 `/categories/<目录名>/`。

| 目录 | 栏目 |
| --- | --- |
| `game-backend` | 游戏后端 |
| `ai-development` | AI 开发 |
| `project-lab` | 项目实验 |
| `retrospectives` | 随笔复盘 |

```yaml
---
title: "文章标题"
description: "文章摘要"
pubDate: 2026-12-12
tags: ["C++", "Lua"]
draft: false
---
```

- 可选字段包括修订时间 `updatedDate`、目录短标题 `linkTitle` 和封面 `images: [illustrations/cover.webp]`。图片放在 `src/assets/illustrations/`。已有课程笔记的短标题和插图由 [文章栏目配置](src/content/blog/_index.md) 统一设置。
- 使用标准 Markdown 和 Hugo 短代码。日期按上海时区处理，草稿和未来日期的文章默认不发布。运行 `npm run dev -- --buildDrafts --buildFuture` 可以提前预览。
- 首页展示最近三篇文章。归档支持卡片、表格、画廊和列表四种视图。按 `/` 或 `Ctrl/⌘ + K` 搜索，按 `Esc` 关闭。原有的 `/blog/?tag=CS336` 和 `/search/?q=KV%20Cache` 链接仍然可用。

## 页面与主题

- [hugo.yaml](hugo.yaml) 配置站点、导航、内容目录、网址、搜索、主题和六种外观预设。默认采用 Paper。
- [data/home/zh.yaml](data/home/zh.yaml) 配置首页。[项目](src/content/projects.md)和[资料](src/content/resources.md)各自维护一份数据，首页复用相同内容。
- [AI 编程课程](src/content/ai-course.md) 使用独立的[课程数据](data/course.yaml)、[课程模板](layouts/_shortcodes/ai-course.html)和[样式](assets/css/course.css)，保留投屏、章节跳转和打印时展开参考资料的功能。
- 文章布局、导航、目录、标签和本地搜索由 OINK 提供。站点扩展集中在 `layouts/_partials/` 和 `assets/css/`。使用 `npm run hugo -- mod graph` 查看主题版本，升级后重新构建并检查首页、归档、长文、搜索和课程页。

## 发布与版权

部署继续使用单一的 `dist/` 静态产物。所有页面都配置了 `noindex`，持有链接的访客仍可访问。发布步骤见[部署说明](deploy/README.md)。

如需启用 Giscus 评论和 Cloudflare Web Analytics，复制 `.env.example` 为 `.env`，或在 CI 设置同名变量。仅生产构建读取这些公开标识，评论配置齐全时才会启用。不要在这里填写私钥或访问凭证。

本站程序代码采用 MIT License，OINK 采用 Apache-2.0，第三方许可见 [static/licenses](static/licenses/)。文章与原创图片保留所有权利，详见 [CONTENT_LICENSE.md](CONTENT_LICENSE.md)。
