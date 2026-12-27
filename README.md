# LUMINA 流光钢琴

在浏览器里演奏、识谱与制作视觉音乐视频的 MIDI 动效钢琴窗软件。接上 USB 电钢琴，或导入一个或多个 MIDI 文件，音符会化作落到琴键上的流光瀑布与烟雾粒子，并支持实时和声识别与 1080p60 MP4 离线整曲导出。

## 在线体验

- **GitHub Pages**：[https://tinxg.github.io/LUMINAPiano/](https://tinxg.github.io/LUMINAPiano/)

请使用最新版 Chrome 或 Edge 浏览器。电钢琴自带发声时，可在「电钢琴」栏关闭「电脑发声」。

## 核心功能

- **多方式演奏与模式切换**：支持 USB 电钢琴（Web MIDI）、电脑键盘与鼠标直接弹奏；支持自由演奏、自动演奏与带判定/准确率统计的音游模式。
- **多 MIDI 声部导入与独立视觉特效**：可同时导入或叠加多个 MIDI 文件作为多声部同步演奏，同一文件在主视图上颜色与特效一致；每个声部支持单独切换显隐（眼睛图标）、静音（`M` 键变红）以及自定义颜色、粒子浓度与 4 种视觉风格（流光 / 晶光 / 焰雾 / 轻纱）。
- **独立和声识别模块（类 Chordie）**：可一键开关，在钢琴窗上方显示矢量钢琴大谱表（高/低音谱表 + 全音符 + 自动加线与升降号防重叠）及上下标排版和弦名（如 `D7b5`、`F#m7b5`、`Cmaj9`、斜杠转位和弦等）；窗口支持在主画面直接拖动定位（双击回中），并可自由调节颜色、透明度与大小。
- **可折叠设置面板**：顶部品牌栏固定，设置项按曲目、声部与视觉、和声识别、模式、画面、视频、电钢琴、录音与键盘等分类折叠展开，状态自动持久化。
- **MIDI 录音与高清视频导出**：支持录制实时演奏导出 `.mid`、实时录制画面，以及基于 WebCodecs + OPFS 边写边存的 1080p 30/60fps 整曲 MP4 离线高速导出（自动包含多声部特效与已开启的和声识别大谱表）。

## 琴声

电脑发声用的是 Alexander Holm 录制的 Salamander Grand Piano（Yamaha C5 三角钢琴采样），授权为 [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)。原录音在 [archive.org](https://archive.org/details/SalamanderGrandPianoV3)。页面和免安装包里都保留了署名。

## 本地开发

需要已安装 [Node.js](https://nodejs.org)。在项目目录执行：

```bash
npm install
npm run dev
```

常用脚本：

```bash
npm test            # 运行单元测试
npm run build       # 构建生产包
npm run build:pages # 构建 GitHub Pages 静态包（base=/LUMINAPiano/）
```
