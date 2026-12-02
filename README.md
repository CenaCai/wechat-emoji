# 微信表情包工厂 · 在线版

在浏览器里完成微信表情包的制作、编辑与导出。无需服务器，无需后端 —— 图片处理用 [Pyodide](https://pyodide.org/) 跑真实 Python（Pillow），AI 出图走你自己配置的 Token。

> 配套 Skill：[wechat-sticker-factory](https://github.com/CenaCai/wechat-emoji/releases)（可在站内「关于」页下载）

## 功能

| 能力 | 说明 |
|---|---|
| 配置 AI Token | 保存在浏览器 localStorage，不上传任何服务器 |
| 角色设定图 | 输入主题生成 1–3 张候选，选定后作为全套锚点 |
| **上传照片生成** | 上传真人照片，转成 Q 版大头卡通形象（重度卡通化，不还原真实五官）|
| 批量生成 | 按 24 个职场场景逐张生成，支持并发与中断 |
| 单独修改 | 点任意一张可改画面描述重新生成，或只改文案 |
| 批量修改 | 一键套用文案模板、整体重生成 |
| 实时预览 | 网格预览，可切换是否显示文案 |
| 规范处理 | 去背、加字分层、2px 白描边、尺寸与体积压缩 |
| 静态/动态 | 单帧 GIF 或 6 帧动态 GIF（8 种物理动效）|
| 导出 | 整包 zip、预览总览图、单张 GIF |

## 技术架构

```
纯静态站点（GitHub Pages 可直接托管）
├── index.html              单页应用
├── assets/style.css        样式
├── assets/app.js           状态机 / AI 调用 / Pyodide 调度
├── py/sticker_engine.py    浏览器内运行的 Python 图像引擎
└── skill/*.zip             Skill 分发包
```

三个关键决策：

**1. 图像处理用 Pyodide，不用后端**

Pillow 在 Pyodide 下有官方 wheel。去背、描边、量化、GIF 合成都与本地 Python 脚本行为一致，规格校验结果可信。

**2. 文字层由前端 Canvas 渲染**

Pyodide 环境**不带中文字体**，Python 端画字会渲染成空白。因此文字层在浏览器用系统字体（苹方 / 微软雅黑）画好，作为独立图层传给 Python 合成。副作用是文字渲染质量比 PIL 更好。

**3. 角色层与文字层分离**

加字阶段就拆成两个图层，动效只作用于角色层。这样角色位移不会越界裁切，文字也不会跟着缩放。

## 本地运行

```bash
# 任意静态服务器即可（不能直接双击打开，ES module 需要 http 协议）
python -m http.server 8080
# 或 npx serve .
```

打开 http://localhost:8080

## 部署

推送到 GitHub 后，在仓库 Settings → Pages 里把 Source 设为 `main` 分支根目录即可。

已包含 `.nojekyll`，避免 GitHub Pages 的 Jekyll 处理干扰。

## 配置 AI

进入「设置」页填写：

| 项 | 说明 |
|---|---|
| API 地址 | 兼容 OpenAI 格式的 base url，如 `https://api.openai.com/v1` |
| API Key | 你的密钥 |
| 图像模型 | 如 `gpt-image-1`、`dall-e-3`，或你所用服务的模型名 |
| 生成方式 | `图生图` 保角色一致（需服务支持 `/images/edits`）；`文生图` 走 `/images/generations` |

**关于 CORS**：浏览器直连第三方 API 需要对方允许跨域。若测试失败提示 CORS，说明该服务未开放浏览器调用，需要自建代理或换用支持 CORS 的服务。

## 照片转卡通：合规约束

平台把「真人类表情」列为**艺人专属类目**，要求微博/facebook 粉丝 500 万以上，并提交肖像权授权书与身份证件。普通人上传真人照片做写实表情会被驳回。

因此本站的照片功能只做**特征参考**：

| 保留 | 不保留 |
|---|---|
| 发型轮廓与发色 | 真实面部骨骼结构 |
| 服装配色与款式 | 皮肤质感、皱纹、毛孔 |
| 眼镜等显著配饰 | 写实五官比例 |

产物归入「卡通表情」类目，与真人类表情无关。提示词里把「不还原真实面部细节」写成了硬约束，但**AI 仍可能带回部分写实特征**，导出前请自行检查，必要时在「第三步」逐张重生成。

## 能力边界

| 项 | 支持 | 说明 |
|---|---|---|
| 静态专辑 | ✓ | 主图仍为 GIF（单帧），平台硬性要求 |
| 动态·整体动效 | ✓ | 呼吸、摆动、浮动、塌陷、震颤、硬币、乌云、彩带 |
| 动态·肢体动作 | ✗ | 挥手、咀嚼、打字需逐帧生成，当前模型帧间一致性不足（实测头宽波动 22%）|
| 规范校验 | 部分 | 尺寸/体积/描边/帧数在引擎内保证；完整自查请下载 Skill 本地跑 `check.py` |

## 与本地 Skill 的关系

站点是本 Skill 的浏览器封装。功能上等价于：

```bash
python scripts/textify_layered.py ./raw/orig ./raw/main
python scripts/animate.py --raw ./raw/main --out ./raw/dyn --frames 6
python scripts/process.py --raw ./raw --out ./out --mode dynamic
python scripts/check.py --out ./out --meanings ./meanings.json
```

差异：站点的 AI 出图由你的 Token 直连完成；本地 Skill 由客户端内置的图像生成能力完成。规范校验以本地 `check.py` 为准（站点只做基础校验）。

## License

MIT
