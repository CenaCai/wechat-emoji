/**
 * 微信表情包工厂 · 在线版
 * 纯前端：AI 出图走用户自己的 Token，图像处理用 Pyodide 跑 Python（Pillow）。
 */

/* ============================================================
 * 24 条预设场景（画面描述 + 文案 + 默认动效）
 * ============================================================ */
const PRESETS = [
  { id: 1,  text: "收到",     anim: "pulse",    scene: "眼睛瞪大认真，立正站姿，一只短爪举到耳边敬礼" },
  { id: 2,  text: "在忙",     anim: "sway",     scene: "眉毛皱起、嘴角下拉不耐烦，一只爪向前摆手拒绝，另一只抱着一叠文件，额头一滴汗" },
  { id: 3,  text: "喳",       anim: "pulse",    scene: "眼睛半闭、嘴角平直，双爪拿着一枚红色印章往一张空白纸上盖章" },
  { id: 4,  text: "纳尼",     anim: "float",    scene: "一条眉毛高抬、眼睛一大一小、嘴巴张成圆形，双爪摊开，头顶飘三个大小不一的问号" },
  { id: 5,  text: "哼",       anim: "pulse",    scene: "两只短爪交叉抱在胸前，下巴抬高，眼睛半眯略带不屑，头顶右上方有一个黑色怒气符号" },
  { id: 6,  text: "赚口粮",   anim: "sway",     scene: "眼睛睁大、嘴角上扬，一只爪提着小公文包，身体侧转，一脚抬起准备奔跑，旁边一个圆形挂钟" },
  { id: 7,  text: "已完成",   anim: "sink",     scene: "双眼半睁下垂、眼神空洞、眼下有阴影，肩膀塌拉，一只爪叼着一叠纸快要滑落" },
  { id: 8,  text: "加钱",     anim: "sway",     scene: "眉毛上扬、眼眯成线、嘴角撇开，一只爪向前摊开掌心向上，爪子上方飘两枚金色硬币" },
  { id: 9,  text: "no way",   anim: "pulse",    scene: "两只短爪交叉抱胸，眼睛眯成横线、嘴角拉平，头顶上方飘一个红色禁止符号" },
  { id: 10, text: "摸鱼",     anim: "float",    scene: "眼睛斜向一侧、嘴角坏笑，坐在办公桌前，一只爪搭在键盘上，显示器挡在身前" },
  { id: 11, text: "摆烂",     anim: "sink",     scene: "眼睛变成两条无神横线，嘴巴微张，瘫软倒在办公椅上，四肢摊开，脑袋歪向一边" },
  { id: 12, text: "不听不听", anim: "sway",     scene: "眼睛紧闭上、嘴角下弯，双爪捂住耳朵，周围飘几个音符被斜线划掉" },
  { id: 13, text: "告辞",     anim: "sway",     scene: "背对观众只能看到背面和小尾巴，一只爪抬起挥手作别，一只脚已向前迈出，斜挎小公文包" },
  { id: 14, text: "稳住",     anim: "sway",     scene: "眼睛眯成平静弯线、嘴角平直，双爪端着一杯热茶，杯口飘出热气，身旁两侧有爆炸状乱线" },
  { id: 15, text: "are u ok?",anim: "float",    scene: "眼睛睁大圆圆、眉毛上扬、嘴巴抿成小圆，双爪摊开担心的样子，头顶飘一个大问号" },
  { id: 16, text: "周一了",   anim: "sink",     scene: "眼睛闭成下垂横线，上半身扒倒在办公桌上脸贴桌面，双爪垂在桌沿，头顶飘一缕小灵魂" },
  { id: 17, text: "你棒棒哦", anim: "pulse",    scene: "眼睛向上翻成白眼、嘴角向下笑容僵硬，一只爪竖起大拇指比赞，身体微微侧转" },
  { id: 18, text: "生气气",   anim: "shake",    scene: "眼睛紧闭上成倒V形，眉头倒竖，嘴巴抿成一条线，双爪叉腰胸脯鼓起，头顶飘两团鼻息气流" },
  { id: 19, text: "吃饭饭",   anim: "float",    scene: "眼睛睁大发亮、嘴角上扬期待地抬头，双爪放在身前，头顶上方飘着一罐流动的蜂蜜" },
  { id: 20, text: "甩锅锅",   anim: "sway",     scene: "眼睛瞪大眉毛上扬，双爪用力把一个黑色的锅向侧方甩出去，身体后仰，锅在空中飞带速度线" },
  { id: 21, text: "又变",     anim: "shake",    scene: "眼睛瞪成两个大圆，嘴巴张成巨大椭圆形，双爪抱住脑袋身体后仰，头顶两侧各飘一张空白纸" },
  { id: 22, text: "我错啦",   anim: "pulse",    scene: "眉毛下垂成八字，嘴角拉平无奈苦笑，双爪摊开在身体两侧肩膀耸起，额头旁一滴汗珠" },
  { id: 23, text: "血槽已空", anim: "cloud",    scene: "眼睛半睁无神、深重黑眼圈，弯腰驼背向前走双爪无力垂着，头顶飘一朵灰暗小乌云" },
  { id: 24, text: "下班啦",   anim: "confetti", scene: "眼睛弯成两道月牙，嘴巴张成大笑容，双爪高举欢呼身体跳起，周围飘彩带碎片和小星星" },
];

const STYLE_PROMPT = {
  flat: "扁平贴纸画风：粗黑描边（4-6px）、大块平涂色、无渐变、无阴影、无毛发细节",
  hand: "柔和手绘卡通画风：线条略带不规则手绘感、浅色调低饱和、绘本插图质感、不要干净矢量感",
  "3d": "立体卡渲画风：圆润的 3D 材质、柔和光影、边缘干净、类似盲盒手办的质感",
};

const CHIBI_PROMPT = {
  flat: "扁平贴纸画风：粗黑描边（4-6px）、大块平涂色、无渐变、无阴影",
  hand: "柔和手绘卡通画风：线条略带手绘感、浅色调低饱和",
  "3d": "立体卡渲画风：圆润 3D 材质、柔和光影、盲盒手办质感",
};

/* 照片转大头的核心提示词：把「去写实化」写成硬约束，
 * 否则产物会保留真实五官，被平台判为「真人类表情」（需艺人资质）。 */
function photoToChibiPrompt(chibi, keep) {
  return [
    "把参考照片中的人物转换成 Q 版大头卡通形象。",
    "",
    "【必须严格遵守】",
    "- 头部放大到占全身高度的 55-60%，身体缩短变小",
    "- 五官极度简化：眼睛画成简单的圆点或弧线，嘴巴画成一条弧线或小圆弧",
    "- 只保留概括特征：发型轮廓与发色、服装配色与款式、眼镜等显著配饰",
    "- 绝对不要还原真实面部细节：鼻梁起伏、唇形、皱纹、毛孔、皮肤质感一律不得出现",
    "- 不要画成写实人像，不要保留照片的摄影质感",
    "",
    `【画风】${CHIBI_PROMPT[chibi] || CHIBI_PROMPT.flat}，角色干净可爱。`,
    keep ? `【需要保留的特征】${keep}。` : "",
    "",
    "【构图】正面全身，主体占画面 70-80%，四周留白。背景纯白 #FFFFFF。",
    "画面中绝对不允许出现任何文字、字母、数字、水印、签名。",
  ].filter(Boolean).join("\n");
}

/* ============================================================
 * 状态与存储
 * ============================================================ */
const LS_KEY = "wse.factory.v1";

const state = {
  theme: "",
  style: "flat",
  extra: "",
  anchorMode: "text",   // text | photo
  photoDataUrl: null,   // 用户上传的真人照片
  anchors: [],          // {dataUrl}
  selectedAnchor: null,
  stickers: [],         // {id, text, scene, anim, amp, dataUrl, status}
  albumName: "",
  albumIntro: "",
  mode: "static",
  frames: 6,
  outputs: [],          // 处理结果 {id, blobUrl, kb}
  zipBlob: null,
};

function loadConfig() {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) || "{}");
  } catch { return {}; }
}
function saveConfig(patch) {
  const c = { ...loadConfig(), ...patch };
  localStorage.setItem(LS_KEY, JSON.stringify(c));
  return c;
}

/* ============================================================
 * 工具
 * ============================================================ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

function toast(msg, type = "") {
  const el = $("#toast");
  el.textContent = msg;
  el.className = `toast show ${type}`;
  clearTimeout(el._t);
  el._t = setTimeout(() => (el.className = "toast"), 2600);
}

function dataUrlToBlob(dataUrl) {
  const [head, body] = dataUrl.split(",");
  const mime = head.match(/:(.*?);/)?.[1] || "image/png";
  const bin = atob(body);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

function blobToDataUrl(blob) {
  return new Promise((res) => {
    const fr = new FileReader();
    fr.onload = () => res(fr.result);
    fr.readAsDataURL(blob);
  });
}

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

/* ============================================================
 * 导航
 * ============================================================ */
function switchView(name) {
  $$(".view").forEach((v) => v.classList.remove("active"));
  $(`#view-${name}`)?.classList.add("active");
  $$(".nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.view === name));
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function setStep(n) {
  $$("#steps li").forEach((li, i) => {
    const step = i + 1;
    li.classList.toggle("active", step === n);
    li.classList.toggle("done", step < n);
  });
  for (let i = 1; i <= 5; i++) {
    const p = $(`#panel-${i}`);
    if (p) p.hidden = i !== n;
  }
}

/* ============================================================
 * AI 调用
 * ============================================================ */
function getApi() {
  const c = loadConfig();
  return {
    baseUrl: (c.baseUrl || "").replace(/\/+$/, ""),
    key: c.apiKey || "",
    model: c.model || "",
    mode: c.genMode || "edits",
    timeout: (c.timeout || 120) * 1000,
  };
}

function apiReady() {
  const a = getApi();
  return !!(a.baseUrl && a.key && a.model);
}

function refreshApiChip() {
  const chip = $("#apiChip"), txt = $("#apiChipText");
  if (apiReady()) {
    const a = getApi();
    chip.classList.add("on");
    txt.textContent = a.model;
  } else {
    chip.classList.remove("on");
    txt.textContent = "未配置 API";
  }
}

async function withTimeout(promise, ms, label) {
  let timer;
  const t = new Promise((_, rej) => {
    timer = setTimeout(() => rej(new Error(`${label} 超时（${ms / 1000}s）`)), ms);
  });
  try { return await Promise.race([promise, t]); }
  finally { clearTimeout(timer); }
}

/**
 * 生成图片。返回 dataURL。
 * 图生图用 /images/edits（multipart），文生图用 /images/generations（JSON）。
 */
async function genImage(prompt, refDataUrl = null, forceEdits = false) {
  const api = getApi();
  if (!apiReady()) throw new Error("请先在「设置」里配置 API 地址、Key 和模型");

  const useEdits = (forceEdits || api.mode === "edits") && refDataUrl;
  const url = `${api.baseUrl}/images/${useEdits ? "edits" : "generations"}`;
  let resp;

  if (useEdits) {
    const form = new FormData();
    form.append("model", api.model);
    form.append("prompt", prompt);
    form.append("n", "1");
    form.append("size", "1024x1024");
    form.append("image", dataUrlToBlob(refDataUrl), "ref.png");
    resp = await withTimeout(
      fetch(url, { method: "POST", headers: { Authorization: `Bearer ${api.key}` }, body: form }),
      api.timeout, "图像生成"
    );
  } else {
    resp = await withTimeout(
      fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${api.key}` },
        body: JSON.stringify({ model: api.model, prompt, n: 1, size: "1024x1024", response_format: "b64_json" }),
      }),
      api.timeout, "图像生成"
    );
  }

  if (!resp.ok) {
    const t = await resp.text().catch(() => "");
    throw new Error(`API ${resp.status}：${t.slice(0, 220)}`);
  }

  const data = await resp.json();
  const item = data?.data?.[0];
  if (!item) throw new Error("API 返回格式异常，缺少 data[0]");

  if (item.b64_json) return `data:image/png;base64,${item.b64_json}`;
  if (item.url) {
    const r = await fetch(item.url);
    const b = await r.blob();
    return await blobToDataUrl(b);
  }
  throw new Error("API 未返回图片数据");
}

function buildPrompt(scene, opts = {}) {
  const { theme = state.theme, style = state.style, extra = state.extra, isAnchor = false } = opts;
  const styleDesc = STYLE_PROMPT[style] || STYLE_PROMPT.flat;
  const head = isAnchor
    ? `设计一个卡通角色，用于微信职场表情包。主题：${theme}。`
    : `保持参考图中的角色形象完全一致（体型、配色、服装、配饰都不变）。表现「${scene}」这个动作。`;
  const tail = [
    `画风：${styleDesc}。`,
    extra ? `补充设定：${extra}。` : "",
    "背景纯白 #FFFFFF，角色全身，主体占画面 70-80%，四周留白。",
    "画面中绝对不允许出现任何文字、字母、数字、水印、签名。",
  ].filter(Boolean).join("");

  return isAnchor
    ? `${head}角色需有辨识度、造型简洁可复现、配色 3 色以内、正面上身。${tail}`
    : `${head}${tail}`;
}

/* ============================================================
 * Step 1 · 生成设定图
 * ============================================================ */
async function genAnchors() {
  if (state.anchorMode === "photo") return genAnchorsFromPhoto();

  const theme = $("#themeInput").value.trim();
  if (!theme) return toast("请先填写角色主题", "err");
  if (!apiReady()) { switchView("settings"); return toast("请先配置 API", "err"); }

  state.theme = theme;
  state.style = $("#styleSelect").value;
  state.extra = $("#extraInput").value.trim();
  saveConfig({ lastTheme: theme, lastStyle: state.style, lastExtra: state.extra });

  const btn = $("#genAnchorBtn");
  btn.disabled = true;
  $("#anchorStatus").textContent = "生成中…";
  $("#anchorGrid").innerHTML = "";

  try {
    const count = 2;
    const results = [];
    for (let i = 0; i < count; i++) {
      $("#anchorStatus").textContent = `生成中… ${i + 1}/${count}`;
      const p = buildPrompt("", { isAnchor: true }) +
        (i === 1 ? "换一种体型与气质方案，与上一版明显不同。" : "");
      const url = await genImage(p);
      results.push(url);
      renderAnchors([...state.anchors, ...results]);
    }
    state.anchors = results;
    renderAnchors(results);
    $("#anchorStatus").textContent = `已生成 ${results.length} 张，点击选择`;
  } catch (e) {
    $("#anchorStatus").textContent = "";
    toast(e.message, "err");
    console.error(e);
  } finally {
    btn.disabled = false;
  }
}

/** 载入用户照片（内存保存，不上传任何服务器） */
async function loadPhoto(file) {
  if (!file || !file.type.startsWith("image/")) return toast("请选择图片文件", "err");
  if (file.size > 8 * 1024 * 1024) return toast("图片超过 8MB，请压缩后再传", "err");
  const url = await blobToDataUrl(file);
  state.photoDataUrl = url;
  const img = $("#photoPreview");
  img.src = url;
  img.hidden = false;
  $("#photoZoneInner").hidden = true;
  toast("照片已载入，可以生成卡通形象了", "ok");
}

/** 从上传照片生成 Q 版大头卡通形象（强制图生图，确保参考照片生效） */
async function genAnchorsFromPhoto() {
  if (!state.photoDataUrl) return toast("请先上传一张照片", "err");
  if (!apiReady()) { switchView("settings"); return toast("请先配置 API", "err"); }

  const chibi = $("#chibiStyle").value;
  const keep = $("#keepFeaturesInput").value.trim();
  state.style = chibi === "3d" ? "3d" : chibi;

  const btn = $("#genAnchorBtn");
  btn.disabled = true;
  $("#anchorGrid").innerHTML = "";
  $("#anchorWrap")?.setAttribute("hidden", "");

  try {
    const results = [];
    for (let i = 0; i < 2; i++) {
      $("#anchorStatus").textContent = `卡通化中… ${i + 1}/2`;
      const p = photoToChibiPrompt(chibi, keep) +
        (i === 1 ? "\n换一种头部比例与表情方案，与上一版明显不同。" : "");
      const url = await genImage(p, state.photoDataUrl, true);
      results.push(url);
      state.anchors = results;
      renderAnchors(results);
    }
    $("#anchorStatus").textContent = "已生成 2 张，点击选一张作为基准形象";
  } catch (e) {
    $("#anchorStatus").textContent = "";
    toast(e.message, "err");
    console.error(e);
  } finally {
    btn.disabled = false;
  }
}

function renderAnchors(list) {
  const grid = $("#anchorGrid");
  grid.innerHTML = "";
  list.forEach((url, i) => {
    const card = document.createElement("div");
    card.className = "anchor-card" + (state.selectedAnchor === url ? " selected" : "");
    card.innerHTML = `<span class="tag">方案 ${i + 1}</span><img src="${url}" alt="设定图 ${i + 1}">`;
    card.onclick = () => {
      state.selectedAnchor = url;
      renderAnchors(list);
      $("#anchorConfirmWrap").hidden = false;
    };
    grid.appendChild(card);
  });
}

function confirmAnchor() {
  if (!state.selectedAnchor) return toast("请先点选一张设定图", "err");
  saveConfig({ anchor: state.selectedAnchor });

  // 初始化 24 张待生成槽位
  const n = +$("#countSelect").value;
  const texts = loadConfig().texts || {};
  state.stickers = PRESETS.slice(0, n).map((p) => ({
    ...p,
    text: texts[p.id] || p.text,
    amp: 60,
    dataUrl: null,
    status: "pending",
  }));

  setStep(2);
  $("#batchText").textContent = `共 ${n} 张待生成`;
}

/* ============================================================
 * Step 2 · 批量生成
 * ============================================================ */
let batchAbort = false;

async function runBatch() {
  if (!state.selectedAnchor) return toast("请先选定设定图", "err");
  if (!state.stickers.length) return toast("没有待生成的槽位", "err");

  batchAbort = false;
  const conc = +$("#concurrencySelect").value;
  const btn = $("#startBatchBtn");
  const stopBtn = $("#batchStopBtn");
  btn.disabled = true;
  stopBtn.hidden = false;

  const todo = state.stickers.filter((s) => !s.dataUrl);
  let done = 0, failed = 0;
  const total = todo.length;

  const worker = async () => {
    while (todo.length) {
      if (batchAbort) return;
      const s = todo.shift();
      if (!s) return;
      s.status = "running";
      paintProgress(done, failed, total);
      try {
        const prompt = buildPrompt(s.scene);
        s.dataUrl = await genImage(prompt, state.selectedAnchor);
        s.status = "done";
        done++;
      } catch (e) {
        s.status = "error";
        s.error = e.message;
        failed++;
        console.error(`#${s.id}`, e);
      }
      paintProgress(done, failed, total);
    }
  };

  await Promise.all(Array.from({ length: conc }, worker));

  btn.disabled = false;
  stopBtn.hidden = true;
  paintProgress(done, failed, total);

  if (done > 0) {
    setTimeout(() => {
      setStep(3);
      renderStickerGrid();
    }, 400);
  }
  if (failed) toast(`${failed} 张失败，可在预览页逐张重试`, "err");
}

function paintProgress(done, failed, total) {
  const pct = total ? Math.round(((done + failed) / total) * 100) : 0;
  $("#batchBar").style.width = pct + "%";
  $("#batchText").textContent = `已完成 ${done} / ${total}` + (failed ? `，失败 ${failed}` : "");
}

/* ============================================================
 * 上传兜底
 * ============================================================ */
async function handleFiles(files) {
  const imgs = [...files].filter((f) => f.type.startsWith("image/"));
  if (!imgs.length) return;

  if (!state.stickers.length) {
    state.stickers = PRESETS.slice(0, 24).map((p) => ({
      ...p, text: p.text, amp: 60, dataUrl: null, status: "pending",
    }));
  }

  for (let i = 0; i < imgs.length && i < state.stickers.length; i++) {
    const url = await new Promise((res) => {
      const fr = new FileReader();
      fr.onload = () => res(fr.result);
      fr.readAsDataURL(imgs[i]);
    });
    const slot = state.stickers.find((s) => !s.dataUrl) || state.stickers[i];
    slot.dataUrl = url;
    slot.status = "done";
  }
  setStep(3);
  renderStickerGrid();
  toast(`已导入 ${imgs.length} 张`);
}

/* ============================================================
 * Step 3 · 预览网格
 * ============================================================ */
function renderStickerGrid() {
  const grid = $("#stickerGrid");
  grid.innerHTML = "";
  const showText = $("#textOverlayToggle").checked;

  state.stickers.forEach((s, i) => {
    const card = document.createElement("div");
    card.className = "sticker-card" + (s.dataUrl ? "" : " empty");
    card.innerHTML = `
      <span class="badge">${String(s.id).padStart(2, "0")}</span>
      <div class="thumb">${s.dataUrl ? `<img src="${s.dataUrl}" alt="${s.text}">` : "<span class='muted'>待生成</span>"}</div>
      <div class="cap">${showText ? s.text : "&nbsp;"}</div>
      <div class="edit-hint">点击编辑</div>`;
    card.onclick = () => openDrawer(i);
    grid.appendChild(card);
  });

  const ready = state.stickers.filter((s) => s.dataUrl).length;
  $("#gridStatus").textContent = `${ready} / ${state.stickers.length} 张已就绪`;
}

/* ============================================================
 * 单张编辑抽屉
 * ============================================================ */
let editingIndex = -1;

function openDrawer(i) {
  editingIndex = i;
  const s = state.stickers[i];
  if (!s) return;

  $("#drawerTitle").textContent = `编辑第 ${String(s.id).padStart(2, "0")} 张`;
  $("#drawerPreview").innerHTML = s.dataUrl
    ? `<img src="${s.dataUrl}" alt="${s.text}">`
    : `<span class="muted">尚未生成</span>`;
  $("#drawerTextInput").value = s.text;
  $("#drawerPromptInput").value = s.scene;
  $("#drawerAnimSelect").value = s.anim || "pulse";
  $("#drawerAmpInput").value = s.amp || 60;

  $("#editDrawer").hidden = false;
}

function closeDrawer() { $("#editDrawer").hidden = true; }

async function drawerRegen() {
  const s = state.stickers[editingIndex];
  if (!s) return;
  const scene = $("#drawerPromptInput").value.trim();
  if (!scene) return toast("画面描述不能为空", "err");

  const btn = $("#drawerRegenBtn");
  btn.disabled = true;
  btn.textContent = "生成中…";
  try {
    const prompt = buildPrompt(scene);
    s.dataUrl = await genImage(prompt, state.selectedAnchor);
    s.scene = scene;
    s.text = $("#drawerTextInput").value.trim() || s.text;
    s.anim = $("#drawerAnimSelect").value;
    s.amp = +$("#drawerAmpInput").value;
    s.status = "done";
    renderStickerGrid();
    closeDrawer();
    toast(`第 ${s.id} 张已更新`, "ok");
  } catch (e) {
    toast(e.message, "err");
  } finally {
    btn.disabled = false;
    btn.textContent = "重新生成画面";
  }
}

function drawerApply() {
  const s = state.stickers[editingIndex];
  if (!s) return;
  s.text = $("#drawerTextInput").value.trim() || s.text;
  s.anim = $("#drawerAnimSelect").value;
  s.amp = +$("#drawerAmpInput").value;
  renderStickerGrid();
  closeDrawer();
  toast("文案与动效已更新", "ok");
}

/* ============================================================
 * Step 4 · Pyodide 处理
 * ============================================================ */
let pyodide = null;
let pyReady = false;

async function ensurePyodide(onLog) {
  if (pyReady) return pyodide;
  onLog("加载 Pyodide 运行时…");
  const script = document.createElement("script");
  script.src = "https://cdn.jsdelivr.net/pyodide/v0.26.2/full/pyodide.js";
  document.head.appendChild(script);
  await new Promise((res, rej) => {
    script.onload = res;
    script.onerror = () => rej(new Error("Pyodide 加载失败，请检查网络"));
  });

  onLog("初始化 Python 环境…");
  pyodide = await loadPyodide({
    indexURL: "https://cdn.jsdelivr.net/pyodide/v0.26.2/full/",
  });

  onLog("安装 Pillow…");
  await pyodide.loadPackage(["pillow"]);

  onLog("载入处理引擎…");
  const code = await (await fetch("py/sticker_engine.py")).text();
  await pyodide.runPythonAsync(code);

  pyReady = true;
  onLog("引擎就绪");
  return pyodide;
}

/* ============================================================
 * 文字层渲染（Canvas）
 * Pyodide 环境没有中文字体，所以文字在这里用系统字体画好，
 * 再作为独立图层传给 Python 合成。
 * ============================================================ */
function renderTextLayer(text, size = 1024) {
  if (!text) return null;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");

  const family = `"PingFang SC","Microsoft YaHei","Hiragino Sans GB",sans-serif`;
  let fs = Math.floor(size * 0.15);
  const maxW = size * 0.72;
  const setFont = () => {
    ctx.font = `900 ${fs}px ${family}`;
  };
  setFont();
  while (ctx.measureText(text).width > maxW && fs > 24) {
    fs -= 2;
    setFont();
  }

  const w = ctx.measureText(text).width;
  const x = (size - w) / 2;
  const y = size * 0.95;

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.lineJoin = "round";
  ctx.miterLimit = 2;
  ctx.lineWidth = Math.max(6, fs * 0.26);
  ctx.strokeStyle = "#000000";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(text, x, y);

  return canvas.toDataURL("image/png");
}

async function processAll() {
  const ready = state.stickers.filter((s) => s.dataUrl);
  if (!ready.length) return toast("没有已生成的图片", "err");

  const log = $("#processLog");
  log.hidden = false;
  log.textContent = "";
  const onLog = (m) => { log.textContent += m + "\n"; log.scrollTop = log.scrollHeight; };

  const btn = $("#processBtn");
  btn.disabled = true;
  $("#processStatus").textContent = "处理中…";

  try {
    const py = await ensurePyodide(onLog);

    py.globals.set("sticker_json", JSON.stringify({
      mode: $("#modeSelect").value,
      frames: +$("#framesSelect").value,
      albumName: $("#albumNameInput").value.trim(),
      albumIntro: $("#albumIntroInput").value.trim(),
      items: ready.map((s) => ({
        id: s.id, text: s.text, anim: s.anim, amp: s.amp,
        dataUrl: s.dataUrl,
        textLayer: renderTextLayer(s.text),
        scene: s.scene,
      })),
    }));

    onLog(`开始处理 ${ready.length} 张…`);
    const resultJson = await py.runPythonAsync(`process_stickers(sticker_json)`);
    const result = JSON.parse(resultJson);

    onLog(`完成：成功 ${result.ok}，失败 ${result.fail}，打包 ${result.zipKB}KB`);

    // 把结果转成 blobUrl
    state.outputs = result.outputs.map((o) => ({
      id: o.id,
      kb: o.kb,
      frames: o.frames,
      blobUrl: URL.createObjectURL(dataUrlToBlob(o.dataUrl)),
      dataUrl: o.dataUrl,
    }));
    state.zipBlob = result.zipB64 ? dataUrlToBlob(`data:application/zip;base64,${result.zipB64}`) : null;

    renderResults(result);
    setStep(5);
    toast("处理完成，可下载", "ok");
  } catch (e) {
    onLog("✗ " + e.message);
    toast(e.message, "err");
    console.error(e);
  } finally {
    btn.disabled = false;
    $("#processStatus").textContent = "";
  }
}

/* ============================================================
 * Step 5 · 结果
 * ============================================================ */
function renderResults(result) {
  const sum = $("#resultSummary");
  const zipKB = result.zipKB || 0;
  sum.innerHTML = `
    <div class="sum-item good"><div class="k">成功</div><div class="v">${result.ok} 张</div></div>
    <div class="sum-item ${result.fail ? "bad" : ""}"><div class="k">失败</div><div class="v">${result.fail} 张</div></div>
    <div class="sum-item"><div class="k">素材包</div><div class="v">${zipKB} KB</div></div>
    <div class="sum-item"><div class="k">形式</div><div class="v">${result.mode === "dynamic" ? "动态" : "静态"}</div></div>
  `;

  const grid = $("#resultGrid");
  grid.innerHTML = "";
  state.outputs.forEach((o) => {
    const card = document.createElement("div");
    card.className = "sticker-card";
    card.innerHTML = `
      <span class="badge">${String(o.id).padStart(2, "0")}</span>
      <div class="thumb"><img src="${o.blobUrl}" alt=""></div>
      <div class="cap">${o.kb}KB · ${o.frames}帧</div>`;
    card.onclick = () => {
      const a = document.createElement("a");
      a.href = o.blobUrl;
      a.download = `${String(o.id).padStart(2, "0")}.gif`;
      a.click();
    };
    grid.appendChild(card);
  });
}

function downloadZip() {
  if (!state.zipBlob) return toast("请先执行处理", "err");
  const name = ($("#albumNameInput").value.trim() || "stickers") + "-素材包.zip";
  const a = document.createElement("a");
  a.href = URL.createObjectURL(state.zipBlob);
  a.download = name;
  a.click();
  toast("已开始下载", "ok");
}

async function downloadPreview() {
  if (!state.outputs.length) return toast("请先执行处理", "err");
  const canvas = document.createElement("canvas");
  const cols = 6, cell = 160;
  const rows = Math.ceil(state.outputs.length / cols);
  canvas.width = cols * cell;
  canvas.height = rows * cell;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f7f8fa";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < state.outputs.length; i++) {
    const img = new Image();
    img.src = state.outputs[i].dataUrl;
    await new Promise((r) => { img.onload = r; img.onerror = r; });
    const x = (i % cols) * cell, y = Math.floor(i / cols) * cell;
    const s = Math.min(cell - 16, Math.max(img.width, img.height));
    ctx.drawImage(img, x + (cell - s) / 2, y + (cell - s) / 2, s, s);
  }

  canvas.toBlob((b) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = "预览总览.png";
    a.click();
  }, "image/png");
}

/* ============================================================
 * 设置页
 * ============================================================ */
function initSettings() {
  const c = loadConfig();
  $("#baseUrlInput").value = c.baseUrl || "";
  $("#apiKeyInput").value = c.apiKey || "";
  $("#modelInput").value = c.model || "";
  $("#genModeSelect").value = c.genMode || "edits";
  $("#timeoutInput").value = c.timeout || 120;
  $("#themeInput").value = c.lastTheme || "";
  $("#styleSelect").value = c.lastStyle || "flat";
  $("#extraInput").value = c.lastExtra || "";

  renderTextTemplates(c.texts || {});
}

function saveApi() {
  saveConfig({
    baseUrl: $("#baseUrlInput").value.trim(),
    apiKey: $("#apiKeyInput").value.trim(),
    model: $("#modelInput").value.trim(),
    genMode: $("#genModeSelect").value,
    timeout: +$("#timeoutInput").value || 120,
  });
  refreshApiChip();
  toast("配置已保存到本机", "ok");
}

async function testApi() {
  const st = $("#apiTestStatus");
  st.textContent = "测试中…";
  try {
    const url = await genImage("a simple red circle on white background, flat icon");
    st.textContent = "连通正常 ✓";
    toast("API 可用", "ok");
    console.log("test image", url.slice(0, 60));
  } catch (e) {
    st.textContent = "失败：" + e.message.slice(0, 80);
    toast("测试失败，见下方提示", "err");
  }
}

function renderTextTemplates(saved) {
  const grid = $("#textTemplateGrid");
  grid.innerHTML = "";
  PRESETS.forEach((p) => {
    const item = document.createElement("div");
    item.className = "text-item";
    item.innerHTML = `
      <label>第 ${String(p.id).padStart(2, "0")} 张</label>
      <input type="text" data-id="${p.id}" value="${saved[p.id] || p.text}" maxlength="6">`;
    grid.appendChild(item);
  });
}

function saveTexts() {
  const texts = {};
  $$("#textTemplateGrid input").forEach((inp) => {
    texts[inp.dataset.id] = inp.value.trim();
  });
  saveConfig({ texts });
  toast("文案已保存", "ok");
}

/* ============================================================
 * 绑定
 * ============================================================ */
function bind() {
  $$(".nav-btn").forEach((b) => b.onclick = () => switchView(b.dataset.view));

  // 来源切换（文字 / 照片）
  $$("#anchorModeTabs .mode-tab").forEach((tab) => {
    tab.onclick = () => {
      $$("#anchorModeTabs .mode-tab").forEach((x) => x.classList.toggle("active", x === tab));
      state.anchorMode = tab.dataset.anchorMode;
      $("#anchorModeText").hidden = state.anchorMode !== "text";
      $("#anchorModePhoto").hidden = state.anchorMode !== "photo";
      $("#anchorCostHint").textContent =
        state.anchorMode === "photo" ? "约 1–2 次（图生图）" : "约 1–3 次";
    };
  });

  // 照片上传（点击 + 拖拽）
  const pz = $("#photoZone");
  $("#photoInput").onchange = (e) => loadPhoto(e.target.files[0]);
  pz.onclick = () => $("#photoInput").click();
  ["dragover", "dragenter"].forEach((ev) =>
    pz.addEventListener(ev, (e) => { e.preventDefault(); pz.classList.add("drag"); }));
  ["dragleave", "drop"].forEach((ev) =>
    pz.addEventListener(ev, (e) => { e.preventDefault(); pz.classList.remove("drag"); }));
  pz.addEventListener("drop", (e) => loadPhoto(e.dataTransfer.files[0]));

  $("#genAnchorBtn").onclick = genAnchors;
  $("#confirmAnchorBtn").onclick = confirmAnchor;
  $("#startBatchBtn").onclick = runBatch;
  $("#batchStopBtn").onclick = () => { batchAbort = true; toast("已请求停止"); };
  $("#skipBatchBtn").onclick = () => $("#fileInput").click();

  $("#fileInput").onchange = (e) => handleFiles(e.target.files);
  const zone = $("#uploadZone");
  zone.onclick = () => $("#fileInput").click();
  ["dragover", "dragenter"].forEach((ev) =>
    zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.add("drag"); }));
  ["dragleave", "drop"].forEach((ev) =>
    zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.remove("drag"); }));
  zone.addEventListener("drop", (e) => handleFiles(e.dataTransfer.files));

  $("#textOverlayToggle").onchange = renderStickerGrid;
  $("#applyTextBtn").onclick = () => {
    const texts = loadConfig().texts || {};
    state.stickers.forEach((s) => { if (texts[s.id]) s.text = texts[s.id]; });
    renderStickerGrid();
    toast("已应用文案模板");
  };
  $("#regenAllBtn").onclick = async () => {
    if (!confirm("将重新生成全部已生成的图，耗时较长。继续？")) return;
    state.stickers.forEach((s) => { s.dataUrl = null; s.status = "pending"; });
    renderStickerGrid();
    setStep(2);
    await runBatch();
  };

  $("#processBtn").onclick = processAll;
  $("#downloadZipBtn").onclick = downloadZip;
  $("#downloadPreviewBtn").onclick = downloadPreview;

  $("#saveApiBtn").onclick = saveApi;
  $("#testApiBtn").onclick = testApi;
  $("#saveTextBtn").onclick = saveTexts;
  $("#resetTextBtn").onclick = () => { renderTextTemplates({}); toast("已恢复默认"); };

  $$("#editDrawer [data-close]").forEach((el) => el.onclick = closeDrawer);
  $("#drawerRegenBtn").onclick = drawerRegen;
  $("#drawerApplyBtn").onclick = drawerApply;
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeDrawer(); });

  $("#albumNameInput").oninput = (e) => { state.albumName = e.target.value; };
  $("#albumIntroInput").oninput = (e) => { state.albumIntro = e.target.value; };
  $("#modeSelect").onchange = (e) => { state.mode = e.target.value; };
  $("#framesSelect").onchange = (e) => { state.frames = +e.target.value; };
}

/* ============================================================
 * 启动
 * ============================================================ */
function boot() {
  bind();
  initSettings();
  refreshApiChip();
  setStep(1);

  const c = loadConfig();
  if (c.anchor) {
    state.selectedAnchor = c.anchor;
    state.anchors = [c.anchor];
    renderAnchors([c.anchor]);
    $("#anchorConfirmWrap").hidden = false;
  }
  if (!apiReady()) {
    setTimeout(() => {
      if (!apiReady()) toast("先到「设置」填入 API 地址与 Key 才能出图", "");
    }, 900);
  }
}

boot();
