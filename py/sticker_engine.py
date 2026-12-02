"""微信表情包工厂 · 浏览器端处理引擎（在 Pyodide 中运行）。

职责：接收前端传来的角色图与文字层，在浏览器内完成
  1. 白底去背
  2. 角色缩放与动效逐帧
  3. 合成文字层（文字层由前端 Canvas 渲染，避开 Pyodide 无中文字体的问题）
  4. 主图加 2px 白描边（缩略图不加）
  5. 静态单帧 / 动态多帧 GIF（≤100KB）
  6. 缩略图 / 图标 / 封面 / 横幅
  7. 打包 zip 并回传

所有周期项一律走 wave()（相位偏移），避免相邻帧同值被 GIF 优化合并。
"""

import base64
import io
import json
import math
import zipfile

import numpy as np
from PIL import Image, ImageDraw

CANVAS = 1024
SIZE_MAIN = 240
SIZE_THUMB = 120
SIZE_ICON = 50
SIZE_COVER = 240
BANNER = (750, 400)
MAIN_LIMIT = 100 * 1024

SHRINK = 0.76
TOP_PAD = 0.015


# ---------------------------------------------------------------- 编解码
def _b64_to_img(s: str) -> Image.Image:
    if not s:
        return None
    if "," in s:
        s = s.split(",", 1)[1]
    return Image.open(io.BytesIO(base64.b64decode(s))).convert("RGBA")


def _img_to_b64(im: Image.Image, fmt="PNG") -> str:
    buf = io.BytesIO()
    im.save(buf, fmt, optimize=True)
    b64 = base64.b64encode(buf.getvalue()).decode()
    return f"data:{'image/png' if fmt == 'PNG' else 'image/gif'};base64,{b64}"


# ---------------------------------------------------------------- 波形
def wave(t: float) -> float:
    phi = 0.35
    return (math.sin(2 * math.pi * t + phi) - math.sin(phi)) / (1 + math.sin(phi))


def wave2(t: float) -> float:
    phi = 0.42
    return (math.sin(4 * math.pi * t + phi) - math.sin(phi)) / (1 + math.sin(phi))


def alpha_binarize(im: Image.Image, th=110) -> Image.Image:
    a = np.array(im)
    a[:, :, 3] = np.where(a[:, :, 3] < th, 0, 255)
    return Image.fromarray(a)


# ---------------------------------------------------------------- 去背
def matte_white(im: Image.Image, th: int = 244) -> Image.Image:
    """移除与画布边缘连通的近白背景，保留内部白色（白肚皮、工牌、眼白）。"""
    a = np.array(im.convert("RGBA"))
    r, g, b = a[:, :, 0].astype(int), a[:, :, 1].astype(int), a[:, :, 2].astype(int)
    near_white = (r > th) & (g > th) & (b > th)
    if near_white.mean() < 0.02:
        return im

    H, W = near_white.shape
    seen = np.zeros_like(near_white, dtype=bool)
    stack = []
    for x in range(W):
        for y in (0, H - 1):
            if near_white[y, x] and not seen[y, x]:
                seen[y, x] = True
                stack.append((y, x))
    for y in range(H):
        for x in (0, W - 1):
            if near_white[y, x] and not seen[y, x]:
                seen[y, x] = True
                stack.append((y, x))
    while stack:
        cy, cx = stack.pop()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < H and 0 <= nx < W and near_white[ny, nx] and not seen[ny, nx]:
                seen[ny, nx] = True
                stack.append((ny, nx))
    a[:, :, 3] = np.where(seen, 0, a[:, :, 3])
    return Image.fromarray(a)


# ---------------------------------------------------------------- 角色层
def build_body(im: Image.Image) -> Image.Image:
    """把角色缩放到画布 76%，水平居中贴顶，为底部文字留出空间。"""
    W, H = im.size
    canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    bb = im.getbbox()
    if not bb:
        return canvas
    body = im.crop(bb)
    s = (W * SHRINK) / max(body.width, body.height)
    nw, nh = max(1, int(body.width * s)), max(1, int(body.height * s))
    body = body.resize((nw, nh), Image.LANCZOS)
    canvas.paste(body, ((W - nw) // 2, int(H * TOP_PAD)), body)
    return canvas


# ---------------------------------------------------------------- 动效
def _pivot(im: Image.Image):
    bb = im.getbbox() or (0, 0, im.width, im.height)
    return (bb[0] + bb[2]) / 2, bb[3]


def _transform(im, sx=1.0, sy=1.0, dx=0.0, dy=0.0, rot=0.0):
    W, H = im.size
    px, py = _pivot(im)
    c, s = math.cos(math.radians(rot)), math.sin(math.radians(rot))
    a, b = sx * c, sx * s
    cc, d = -sy * s, sy * c
    e = px - a * px - cc * py + dx
    f = py - b * px - d * py + dy
    return im.transform((W, H), Image.AFFINE, (a, b, e, cc, d, f), resample=Image.BICUBIC)


def _islands(im: Image.Image, min_area: int = 300):
    a = np.array(im)
    solid = a[:, :, 3] > 40
    H, W = solid.shape
    seen = np.zeros_like(solid, dtype=bool)
    out = []
    ys, xs = np.where(solid)
    for y, x in zip(ys.tolist(), xs.tolist()):
        if seen[y, x]:
            continue
        stack = [(y, x)]
        seen[y, x] = True
        pts = []
        while stack:
            cy, cx = stack.pop()
            pts.append((cy, cx))
            for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                if 0 <= ny < H and 0 <= nx < W and solid[ny, nx] and not seen[ny, nx]:
                    seen[ny, nx] = True
                    stack.append((ny, nx))
        if len(pts) >= min_area:
            out.append(np.array(pts))
    return out


def _split_elements(im: Image.Image, count: int):
    isl = _islands(im)
    if len(isl) < 2:
        return im, [], []
    isl.sort(key=len, reverse=True)
    H, W = im.height, im.width
    cand = []
    for p in isl[1:]:
        ys, xs = p[:, 0], p[:, 1]
        w_, h_ = int(xs.max() - xs.min() + 1), int(ys.max() - ys.min() + 1)
        if 300 <= len(p) <= W * H * 0.06 and w_ < W * 0.45 and h_ < H * 0.45:
            cand.append((len(p), p, (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)))
    if len(cand) < count:
        return im, [], []
    cand.sort(key=lambda v: -v[0])
    arr = np.array(im)
    base = arr.copy()
    layers, boxes = [], []
    for _, pts, box in cand[:count]:
        for y, x in pts:
            base[y, x, 3] = 0
        layer = np.zeros_like(arr)
        for y, x in pts:
            layer[y, x] = arr[y, x]
        layers.append(Image.fromarray(layer))
        boxes.append(box)
    return Image.fromarray(base), layers, boxes


def anim_frame(im: Image.Image, kind: str, amp: float, t: float) -> Image.Image:
    if kind == "pulse":
        return _transform(im, sy=1.0 + (amp / 800) * wave(t))
    if kind == "sway":
        return _transform(im, dx=amp * 0.45 * wave(t), rot=1.8 * wave(t))
    if kind == "float":
        return _transform(im, dy=-amp * abs(wave(t)))
    if kind == "sink":
        return _transform(im, sy=1.0 - 0.10 * abs(wave(t)))
    if kind == "shake":
        return _transform(im, dx=amp * 0.5 * wave2(t))
    if kind in ("coins", "cloud", "confetti"):
        need = {"coins": 2, "cloud": 1, "confetti": 3}[kind]
        base, layers, boxes = _split_elements(im, need)
        if not layers:
            return _transform(im, sy=1.0 + 0.05 * wave(t))
        out = base.copy()
        for i, (layer, box) in enumerate(zip(layers, boxes)):
            ph = (t + i * 0.25) % 1.0
            if kind == "coins":
                k = abs(wave(ph / 2)) ** 2
                out.alpha_composite(layer, (0, int(-amp * k)))
            elif kind == "cloud":
                out.alpha_composite(layer, (int(amp * 0.6 * wave(t)), 0))
            else:
                fall = (ph ** 1.6) * amp * 2.0
                sway = 12 * wave((ph * 1.5 + i * 0.3) % 1.0)
                out.alpha_composite(layer, (int(sway), int(fall)))
        return out
    return _transform(im, sy=1.0 + 0.06 * wave(t))


# ---------------------------------------------------------------- 描边 / 缩放
def add_outline(im: Image.Image, width: int = 2, color=(255, 255, 255, 255)) -> Image.Image:
    a = np.array(im)
    alpha = a[:, :, 3] > 40
    dil = alpha.copy()
    for _ in range(width):
        grow = dil.copy()
        grow[1:, :] |= dil[:-1, :]
        grow[:-1, :] |= dil[1:, :]
        grow[:, 1:] |= dil[:, :-1]
        grow[:, :-1] |= dil[:, 1:]
        dil = grow
    ring = dil & ~alpha
    a[ring] = color
    return Image.fromarray(a)


def fit_square(im: Image.Image, size: int) -> Image.Image:
    bb = im.getbbox()
    if bb:
        im = im.crop(bb)
    s = min(size / im.width, size / im.height) * 0.94
    nw, nh = max(1, int(im.width * s)), max(1, int(im.height * s))
    im = im.resize((nw, nh), Image.LANCZOS)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    canvas.paste(im, ((size - nw) // 2, (size - nh) // 2), im)
    return canvas


# ---------------------------------------------------------------- GIF
COLOR_LADDER = (256, 160, 128, 96, 64, 48, 32, 16)


def make_gif(frames, limit: int, size=240, duration=110):
    base = [fit_square(f, size) for f in frames]
    best = b""
    for colors in COLOR_LADDER:
        seq = []
        for f in base:
            rgb = Image.new("RGB", (size, size), (255, 255, 255))
            rgb.paste(f, (0, 0), f)
            q = rgb.quantize(colors=colors, method=Image.FASTOCTREE)
            mask = f.split()[3].point(lambda v: 255 if v < 110 else 0)
            q.paste(0, mask=mask)
            seq.append(q)
        buf = io.BytesIO()
        seq[0].save(buf, format="GIF", save_all=True, append_images=seq[1:],
                    duration=duration, loop=0, disposal=2, transparency=0, optimize=True)
        best = buf.getvalue()
        if len(best) <= limit:
            break
    return best, len(base)


# ---------------------------------------------------------------- 横幅
def make_banner(im: Image.Image) -> bytes:
    W, H = BANNER
    bg = Image.new("RGB", (W, H), (250, 240, 226))
    d = ImageDraw.Draw(bg)
    for y in range(H):
        k = y / H
        d.line([(0, y), (W, y)],
               fill=(int(252 - 16 * k), int(240 - 18 * k), int(222 - 22 * k)))
    bb = im.getbbox()
    if bb:
        body = im.crop(bb)
        s = (H * 0.70) / body.height
        nw, nh = max(1, int(body.width * s)), max(1, int(body.height * s))
        body = body.resize((nw, nh), Image.LANCZOS)
        bg.paste(body, ((W - nw) // 2, H - nh - 26), body)
    buf = io.BytesIO()
    bg.save(buf, format="JPEG", quality=82, optimize=True)
    return buf.getvalue()


def _first_frame_png(gif_bytes: bytes) -> Image.Image:
    im = Image.open(io.BytesIO(gif_bytes))
    im.seek(0)
    return im.convert("RGBA")


# ---------------------------------------------------------------- 主入口
def process_stickers(payload_json: str) -> str:
    payload = json.loads(payload_json)
    mode = payload.get("mode", "static")
    nframes = max(2, int(payload.get("frames", 6)))
    items = payload.get("items", [])

    outputs = []
    fails = 0
    overview_frames = []

    zip_buf = io.BytesIO()
    with zipfile.ZipFile(zip_buf, "w", zipfile.ZIP_DEFLATED) as z:
        for it in items:
            idx = int(it.get("id", 0))
            name = f"{idx:02d}"
            try:
                src = _b64_to_img(it["dataUrl"])
                if src is None:
                    raise ValueError("图片为空")

                body = build_body(matte_white(src))
                text_layer = _b64_to_img(it.get("textLayer"))

                kind = it.get("anim", "pulse")
                amp = float(it.get("amp", 60))

                if mode == "dynamic":
                    raw_frames = []
                    for i in range(nframes):
                        t = i / nframes
                        f = anim_frame(body, kind, amp, t)
                        if text_layer is not None:
                            canvas = Image.new("RGBA", f.size, (0, 0, 0, 0))
                            canvas.alpha_composite(f)
                            canvas.alpha_composite(text_layer)
                            f = canvas
                        raw_frames.append(alpha_binarize(f))
                else:
                    f = body
                    if text_layer is not None:
                        canvas = Image.new("RGBA", f.size, (0, 0, 0, 0))
                        canvas.alpha_composite(f)
                        canvas.alpha_composite(text_layer)
                        f = canvas
                    raw_frames = [alpha_binarize(f)]

                # 主图：加描边
                main_frames = [add_outline(f) for f in raw_frames]
                gif_bytes, n_out = make_gif(main_frames, MAIN_LIMIT)

                # 缩略图：不加描边（规范：不需要）
                mid = raw_frames[len(raw_frames) // 2]
                thumb = fit_square(mid, SIZE_THUMB)
                tb = io.BytesIO()
                thumb.save(tb, format="PNG", optimize=True)

                z.writestr(f"main/{name}.gif", gif_bytes)
                z.writestr(f"thumb/{name}.png", tb.getvalue())

                if len(overview_frames) < 3:
                    overview_frames.append(main_frames[0])

                outputs.append({
                    "id": idx,
                    "kb": len(gif_bytes) // 1024,
                    "frames": n_out,
                    "dataUrl": _img_to_b64(_first_frame_png(gif_bytes)),
                })
            except Exception as e:
                fails += 1
                outputs.append({"id": idx, "kb": 0, "frames": 0,
                                "dataUrl": "", "error": str(e)})

        # 图标 / 封面 / 横幅（用第一张）
        if overview_frames:
            head = overview_frames[0]
            icon = fit_square(head, SIZE_ICON)
            ib = io.BytesIO(); icon.save(ib, format="PNG", optimize=True)
            z.writestr("icon.png", ib.getvalue())

            cover = fit_square(head, SIZE_COVER)
            cb = io.BytesIO(); cover.save(cb, format="PNG", optimize=True)
            z.writestr("cover.png", cb.getvalue())

            z.writestr("banner.jpg", make_banner(head))

    zip_bytes = zip_buf.getvalue()
    return json.dumps({
        "ok": len(outputs) - fails,
        "fail": fails,
        "mode": mode,
        "zipKB": len(zip_bytes) // 1024,
        "zipB64": base64.b64encode(zip_bytes).decode(),
        "outputs": outputs,
    })
