# 站点插图

这四张图使用 Codex 内置 imagegen 生成，原始 PNG 转为 WebP 后随站点发布。首页主图保留透明背景。首页配置见 [zh.yaml](../../../data/home/zh.yaml)，文章与插图的对应关系见 [blog/_index.md](../../content/blog/_index.md)。文章自身的 `images` 字段优先。无配图的卡片与画廊使用从原站保留下来的五种 [山景](../../../static/landscapes/)。

| 文件 | 用途 |
| --- | --- |
| [workbench.webp](./workbench.webp) | 首页的笔记本、服务端和游戏场景 |
| [flag.webp](./flag.webp) | CS224R 夺旗游戏 |
| [relay.webp](./relay.webp) | MIT 6.824 分布式任务 |
| [observatory.webp](./observatory.webp) | CS336 多模态与推理 |

## 生成提示词

首页使用 `transparent_background=true`。三张文章配图使用 `transparent_background=false`，将通用提示词和对应场景合并后分别生成。

### 首页

```text
Use case: illustration-story. Create the single signature illustration (artwork only) for the right side of a Chinese game-server engineer's personal technical blog. A wide 3:2 TRANSPARENT background cutout, no lettering, no outside frame. Draw a beautifully composed miniature isometric world occupying most of the canvas, fully inside it with a thin clear safety margin. An open ivory hardcover engineering notebook laid diagonally, thick stack of pages with a blue-gray cloth cover and a vermilion ribbon bookmark. A charming pop-up tabletop diorama springs out of the book. LEFT PAGE: two small stacked metal server units with subtle amber and teal status lights and a small old-school ivory desktop terminal displaying tiny light code strokes, with its own keyboard sitting neatly in front. RIGHT PAGE: a little pastoral game landscape with one finely drawn blue-roofed medieval fantasy watchtower, a red flag flying, a little winding ochre path, grass and slender fir trees. Connect the two worlds with one elegant fine copper circuit trace running across the pages. A little green two-armed saguaro cactus in a terra-cotta pot by the computer, and a handsome dark fountain pen with a gold nib laying on the ground in the foreground. Distinct, simple silhouettes; only a handful of objects. Hand-drawn Japanese technical editorial illustration, steady precise dark navy ink contours, warm light watercolor washes, minor hatching, soft tinted contact shadows, rich details with physical depth and consistency, delightful like a very well illustrated vintage field guide. Restrained coloring of parchment, dusty steel blue, warm copper, terracotta accents, pine and sage greens. Clean mathematical 3/4 isometric composition, single cohesive cluster. True transparent empty background outside the cluster, no desk, no room or backdrop, no text, no legible glyphs, no logos, no people. No cartoon faces.
```

### 文章配图通用提示词

```text
Use case: illustration-story. Single landscape 16:9 full-bleed magazine illustration for a thoughtful Chinese technical blog article. No typography, no logos, no labels, no interface, no border, no watermark. Looks like a beautifully printed Japanese illustrated field guide. Beautifully drawn with strong, precise, fine dark blue-black pen and ink linework, lively hand-painted luminous watercolor washes, minimal warm paper grain and tiny crosshatching. Soft, natural morning sunlight and long atmospheric perspective. Highly readable as a 340px-wide blog thumbnail. A single clear composition with a visually interesting foreground and quiet space behind. Delicate slate blues, sage, warm ivory and accents of burnt orange. Keep focal points away from edges as subject will be cropped to a 16:9 ratio.
```

### 夺旗游戏

```text
Topic: deep reinforcement learning in a capture the flag game. A sweeping bird's-eye three-quarter view of a charming strategy game taking place on a small grassy mountain plateau. A small but prominent playful russet orange fox with a white tail tip and a little blue neckerchief runs up a snaking peach-colored path from the left towards a red pennant on a wooden pole on a little hill to the right. The trail forks around a few low stone walls and crosses a tiny wooden bridge. Tiny gold tokens on one route. One red pennant, eye-catching silhouette against open air. Some pine trees, a river and misty blue layers of mountains far in the distance. A bright, breezy sense of speed, immersive, storybook quality.
```

### 分布式任务

```text
Topic: distributed systems, MapReduce and routing. Atmospheric wide landscape of a network of three small but distinct rustic red-roofed alpine telegraph stations, each on a different pine-covered rocky island, connected by thin hanging cables across a beautiful blue fjord. A prominent vintage orange cable car suspended from a cable in mid air above the water near center, ferrying wooden crates between stations. Soft ivory clouds, airy blue mountains mirrored in cool turquoise water. Clearly readable intricate engineering details of aerial tramway, one or two tiny birds in sky. Serene stillness, splashes of rich sienna and deep Prussian blue.
```

### 多模态与推理

```text
Topic: language models learning from images and text. A close-up scene inside a bright old-fashioned technical observatory. On a sunlit wooden writing desk, a large open cream book with hand-drawn diagrams faces the viewer. A prominent antique brass and navy scientific telescope on a little tripod angles up to the right by the tall arched window. Stacked blue books on left, a few little image prints, an unfurled roll of photographic film, a dark fountain pen. Through the window: distant hills, blue sky and dreamy floating cloud fragments. A wonderful sense of discovery and learning. Landscape, low view, photography, film and books as subjects. Lots of warm golden and copper shades contrasted with dusty blue.
```
