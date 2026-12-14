# FitKB

把照片压到报名表、简历或邮件附件规定的大小。**填入 KB 上限，下载符合要求的图片。** 整个工具只有一个 HTML 文件，断网也能运行。

[下载项目 ZIP](https://github.com/598460339-lang/fitkb/archive/refs/heads/main.zip)  |  [单文件入口](https://github.com/598460339-lang/fitkb/blob/main/index.html)  |  [English](#english)

解压后，双击 **index.html**。也可以到单文件页面点击右上角的 **Download raw file** 下载 HTML。使用新版 Chrome 或 Edge 打开，点击「试用示例图片」就能体验，无需提供照片。

![FitKB 中文版，左侧为图片拖入区，右侧可以设置每张图片的大小上限、格式和尺寸](preview.png)

## 从一张报名照开始

假设表单要求 JPG 格式、295 × 413 像素、文件不超过 50 KB。

1. 拖入图片、粘贴截图，或点击「选择图片」。
2. 选择 **50 KB** 和 **JPG**，在「输出尺寸」中选择「指定宽高」，填写 295 和 413。
3. 根据要求选择「居中裁剪」或「等比缩放，保留全图」。前者可能裁掉边缘，后者可能产生白边。
4. 点击「开始压缩」。用眼睛图标检查人脸、文字和边缘，再点击下载。多张成功的结果可以打包下载。

如果只限制文件大小，保留「自动调整」即可。示例图在一次 Chrome 离线测试中从 1.12 MB 变为 195.75 KB，尺寸保持 1800 × 1200。不同图片和浏览器的结果会有差异。

## 文件与隐私

- 输入支持静态 JPG、PNG、WebP。输出可选 JPG 或 WebP。JPG 把透明区域填成白色，WebP 保留透明度。
- 页面不需要账号、云服务、统计脚本或外部依赖。处理过程不发送网络请求，只有主动点击 GitHub 链接才会离开页面。关闭或刷新页面后列表清空。
- 输出是新文件。重编码可能改变颜色、细节和元数据。文件名保留原名称的一部分，分享前请自行检查文件名及画面内容。
- 每批最多 40 张、合计 200 MB。单张最多 30 MB、5000 万像素，单边最多 32768 像素。手机内存不足时请分批操作。

## 压缩规则

按 **1 KB = 1000 字节** 计算。每张图片独立检查编码结果的实际字节数，ZIP 容器本身也会占用空间。上限是可接受的最大值，输出可能更小。

| 模式 | 行为 |
| --- | --- |
| 自动调整 | 先调整画质，必要时按比例缩小。输出最多 1600 万像素，最长边最多 8192 像素。 |
| 最长边 | 在自动调整的基础上增加长边上限，保持比例，不放大。 |
| 保持原尺寸 | 只调画质。超过画布限制或压不进目标时会提示失败。 |
| 指定宽高 | 宽高分别支持 1 至 4000 像素，可裁剪或留边，会按需放大。无法达标时保留设置并提示失败。 |

压缩器在浏览器 Canvas 编码器上试算画质，用二分搜索保留已测量且符合上限的结果。小图转换格式后有可能变大。改动设置会清空旧结果，已下载的文件不受影响。

## English

**FitKB compresses photos to a byte limit, entirely in your browser.** [Download the ZIP](https://github.com/598460339-lang/fitkb/archive/refs/heads/main.zip), extract it and open **index.html** in Chrome or Edge. Switch languages in the top bar. No server, installation or network connection is needed.

1. Drop, paste or pick still JPEG, PNG or WebP images.
2. Set a per-image limit in decimal KB. Select JPG for a white background or WebP for transparency.
3. Keep automatic resizing, cap the longest side, preserve dimensions or enter an exact width and height with padding or a center crop.
4. Compress, drag the comparison slider, then download individual files or a ZIP. Fixed dimensions are respected even when that means reporting a failed conversion.

Up to 40 files per batch, 30 MB and 50 MP each, 200 MB total. Export re-encodes the image and can change metadata or increase file size. Check filenames and visible details before sharing.

## Browser tests

The application itself has no build step. For the optional offline browser tests, install Node.js 20+ and Playwright, then run the following from the project folder.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node test.cjs
```

The tests use synthetic images and check actual downloads, size limits, alpha, exact dimensions, rejected files, ZIP entries, paste and drop, responsive layouts and offline operation. Set `BROWSER_CHANNEL` to `chrome` or `msedge` to test an installed browser.
