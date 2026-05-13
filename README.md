# 音频可视化播放器

一个功能完整的浏览器端音频可视化播放器，使用纯 HTML + CSS + JavaScript + Web Audio API 实现，无需任何外部库或后端。

## 功能特性

### 🎵 音频支持
- 支持本地音频文件拖拽上传
- 支持点击选择文件上传
- 支持 MP3、WAV、OGG 等常见音频格式
- 使用 FileReader + AudioContext 解码音频

### 🎮 播放控制
- 播放/暂停/停止按钮
- 可拖拽进度条，支持跳转到任意位置
- 音量控制滑块
- 实时显示当前播放时间和总时长

### 🎨 可视化模式
1. **频谱柱状图** - 使用 FFT 分析，展示 64 个频段的音量分布
2. **波形图** - 实时绘制音频时域波形
3. **圆形频谱** - 将频率数据映射为圆形排布的射线

所有可视化模式切换时带有平滑的淡入淡出过渡效果。

### 🎭 颜色主题
- **暗色主题** - 深色背景，蓝色渐变
- **亮色主题** - 浅色背景，清新配色
- **彩虹主题** - 七彩渐变效果
- **单色主题** - 青色渐变，科技感十足

## 技术实现

- **HTML5 Canvas** - 用于实时绘制可视化效果
- **Web Audio API** - 音频分析和处理
  - `AnalyserNode` - 获取频域和时域数据
  - `AudioBufferSourceNode` - 音频播放
  - `GainNode` - 音量控制
- **requestAnimationFrame** - 60fps 平滑动画
- **FileReader API** - 本地文件读取

## 使用方法

由于 Web Audio API 的安全限制，需要通过 HTTP 服务器访问，不能直接打开本地 HTML 文件。

### 方式一：使用 Python 启动服务器
```bash
# Python 3
python -m http.server 8080

# Python 2
python -m SimpleHTTPServer 8080
```

### 方式二：使用 Node.js 的 http-server
```bash
# 安装（如未安装）
npm install -g http-server

# 启动服务器
http-server -p 8080
```

### 方式三：使用 VS Code Live Server 插件
安装 Live Server 插件后，右键点击 `index.html` 选择 "Open with Live Server"。

启动服务器后，在浏览器中访问 `http://localhost:8080` 即可使用。

## 文件结构
```
.
├── index.html      # 主页面
├── style.css       # 样式文件
├── script.js       # 核心逻辑
└── README.md       # 说明文档
```

## 浏览器兼容性

- Chrome 60+
- Firefox 55+
- Safari 11+
- Edge 79+

## 使用说明

1. 打开网页后，可以拖拽音频文件到上传区域，或点击"选择文件"按钮上传
2. 上传成功后，点击播放按钮开始播放
3. 使用控制按钮可以暂停、停止播放
4. 拖拽进度条可以跳转到任意播放位置
5. 调节音量滑块控制音量大小
6. 在设置区域可以切换不同的可视化模式和颜色主题
7. 享受音乐和炫酷的可视化效果！

## 许可证

MIT License
