# Oto Space — static rebuild

A 1:1 static rebuild of the Cargo site [otospace.net](https://otospace.net), made as a test of moving a Cargo site to GitHub Pages. Plain HTML, CSS and JavaScript, no framework.

- `src/pages/` holds each Cargo page's content, `src/media.tsv` the image list
- `src/build.py` builds every route into its own folder (`python3 src/build.py`)
- `assets/site.js` replaces Cargo's runtime: sizing, columns, justified galleries, slideshows, image zoom, menu overlay
- Images still load from Cargo's image server (freight.cargo.site)
- Cargo's licensed fonts (Repro, Diatype) are replaced with Inter
- `noindex` is set so search engines don't treat this copy as a duplicate of otospace.net

---

# Oto Space — 静态复刻版

把 Cargo 网站 [otospace.net](https://otospace.net) 1:1 复刻成纯 HTML、CSS、JavaScript 的静态网站，用来测试从 Cargo 搬到 GitHub Pages。没有用框架。

- `src/pages/` 是每个 Cargo 页面的内容，`src/media.tsv` 是图片列表
- `src/build.py` 把每个页面生成到各自的文件夹（运行 `python3 src/build.py`）
- `assets/site.js` 代替 Cargo 的运行代码：尺寸缩放、分栏、对齐图库、幻灯片、点击放大、菜单弹层
- 图片仍然从 Cargo 的图片服务器（freight.cargo.site）加载
- Cargo 自带的授权字体（Repro、Diatype）换成了 Inter
- 设了 `noindex`，避免搜索引擎把这个副本当成 otospace.net 的重复网站
