import { lib, game, ui, _status } from "../../../noname.js";

// 角色特效在各客户端本地绘制。联机广播通过 lib.skill 调用本地入口，避免传递依赖模块作用域的函数。

// #region 通用绘制与头像定位
const tau = Math.PI * 2;
const clamp = t => Math.max(0, Math.min(1, t));
const smooth = t => {
	t = clamp(t);
	return t * t * (3 - 2 * t);
};

function portrait(player, name) {
	const avatar = name && player.name2 === name ? player.node?.avatar2 : player.node?.avatar;
	let box = avatar?.getBoundingClientRect();
	if (!box?.width || !box.height) box = player.getBoundingClientRect();
	const { width: w, height: h } = box;
	return { x: box.left + w / 2, y: box.top + h / 2, w, h, size: Math.min(w, h) };
}

function gradient(ctx, x, y, x2, y2, colors) {
	const g = ctx.createLinearGradient(x, y, x2, y2);
	colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
	return g;
}

function paint(c, path, fill, stroke, width = 1) {
	const p = typeof path === "string" ? new Path2D(path) : path;
	if (fill) {
		c.fillStyle = fill;
		c.fill(p);
	}
	if (stroke) {
		c.strokeStyle = stroke;
		c.lineWidth = width;
		c.stroke(p);
	}
	return p;
}

function oval(c, x, y, rx, ry, fill, stroke, width) {
	const path = new Path2D();
	path.ellipse(x, y, rx, ry, 0, 0, tau);
	paint(c, path, fill, stroke, width);
}

function glow(c, x, y, r, color) {
	const g = c.createRadialGradient(x, y, 0, x, y, r);
	g.addColorStop(0, color);
	g.addColorStop(1, color.slice(0, 7) + "00");
	c.fillStyle = g;
	c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
// #endregion

// #region 校园众人【金蟒】【消食】
function goldenFace(c, t) {
	c.save();
	c.scale(.14, .14);
	c.translate(-400, -400);
	const outline = new Path2D("M316 60 C272 3 313 -7 389 29 C484 72 552 168 522 238 C593 253 636 302 612 362 C687 381 721 457 685 526 C779 549 807 654 752 710 C674 783 356 724 282 724 C202 724 177 766 87 740 C-10 712 -3 565 119 526 C88 467 119 389 199 363 C151 306 201 227 284 196 C258 168 288 103 316 60Z");
	paint(c, outline, "#ffda64", "#fff1a1", 28);
	c.save();
	c.clip(outline);
	const metal = ["#fff6ac", "#ffdc35", "#ee9705", "#ac4c00", "#ffb812"];
	paint(c, outline, gradient(c, 342, 36, 500, 310, metal));
	// 每层都有弯曲的明暗交界，共用一道掠过整个轮廓的反光。
	paint(c, "M70 388 Q114 230 284 196 Q336 222 388 184 Q453 159 522 238 L687 290 L658 760 H70Z", gradient(c, 292, 201, 370, 412, metal));
	paint(c, "M51 410 C231 336 411 370 522 238 Q626 252 674 367 L773 780 H51Z", gradient(c, 311, 323, 376, 561, metal));
	paint(c, "M0 529 C288 544 583 438 612 362 L815 398 V800 H0Z", gradient(c, 334, 492, 392, 747, metal));
	paint(c, "M271 727 C491 702 639 609 685 526 L810 544 V800 H271Z", gradient(c, 623, 539, 731, 747, metal));
	paint(c, "M284 196 Q329 223 380 187 M197 363 Q432 344 522 238 M119 526 Q488 524 612 362 M283 725 Q576 683 685 526", null, "#9d4906", 9);
	paint(c, "M307 168 Q308 126 350 80 M213 321 Q227 260 300 234 M151 466 Q169 405 220 397 M55 647 Q65 569 162 553", null, "#fffcc4", 16);
	const x = 1450 * t - 290;
	c.fillStyle = gradient(c, x, 400, x + 188, 474, ["#fffdeb00", "#fffdeb96", "#fffdeb00"]);
	c.fillRect(0, 0, 800, 800);
	c.restore();
	paint(c, outline, null, "#914304", 13);
	const white = band(c, -107, 107, ["#c0aba1", "#fff", "#fffefa"]);
	for (const x of [276, 526]) {
		c.save();
		c.translate(x, 431);
		c.scale(1, 1 - .92 * Math.exp(-(((t - .61) * 34) ** 2)));
		oval(c, 0, 0, 82, 107, white, "#9d4603", 6);
		oval(c, 0, 0, 39, 64, "#211914");
		oval(c, -11, -26, 11, 16, "#fff");
		c.restore();
	}
	paint(c, "M269 593 Q246 563 282 563 Q399 580 523 565 Q563 562 535 603 C473 686 323 667 269 593Z", band(c, 563, 656, ["#bdaaa0", "#fffcf1", "#fff"]), "#924405", 7);
	c.restore();
}

export function playGoldenCoil(player) {
	lib.skill.MasterSpark_yzs?.playSpellEffect?.(player, [], 1980, ({ ctx: c }, t) => {
		const lift = 1 - (1 - clamp(t / .26)) ** 3;
		const scale = .3 + .7 * lift + .12 * Math.sin(17 * t) * (1 - smooth(t * 3));
		c.translate(0, 29 * (1 - lift) - 6 - 4 * Math.sin(10 * t));
		glow(c, 0, 0, 119, "#ffbc00bc");
		c.save();
		c.scale(scale, scale);
		for (let i = 0; i < 16; i++) {
			c.rotate(tau / 16);
			const r = 92 + 20 * Math.sin(12 * t + i * 7);
			paint(c, "M-10 -32 L0 -" + r + " L10 -32Z", band(c, -32, -r, ["#fff19799", "#ffad0000"]));
		}
		goldenFace(c, t);
		c.restore();
		for (let i = 0; i < 65; i++) {
			const u = (i * 23 / 65 + t * (1.1 + i % 3 * .34)) % 1;
			const a = 2.4 * i + .45 * u, r = (41 + u * (40 + i % 21)) * scale;
			const x = r * Math.cos(a), y = r * Math.sin(a) - u * u * 34;
			const size = Math.sin(u * Math.PI) * (1.3 + (i % 4) * .45);
			if (i % 4 === 0) {
				glow(c, x, y, size * 6, "#ffac00ec");
				glint(c, x, y, size * 3.7, "#fffde1");
			} else oval(c, x, y, size, size, i % 2 ? "#ffcd29" : "#fff8b1");
		}
		glint(c, 39 * scale, -21 * scale, 16 * Math.sin(Math.PI * clamp((t - .36) * 4)), "#fff");
	});
}

let digestCircleImage;
// 按金线的亮度保留透明度，避免浅色武将卡图淹没中心纹样。
async function loadDigestCircle() {
	const image = new Image();
	image.src = lib.assetURL + "extension/一中杀/image/yzs_xiaoshi_circle.png";
	await image.decode();
	const canvas = document.createElement("canvas");
	canvas.width = canvas.height = 402;
	const ctx = canvas.getContext("2d");
	if (!ctx) return image;
	// 原图圆心 (237, 237)，只取半径 201 的法阵区域。
	ctx.drawImage(image, -36, -36);
	let pixels;
	try {
		pixels = ctx.getImageData(0, 0, 402, 402);
	} catch {
		// 跨域资源不能逐像素读取时，改用滤色叠加原图。
		return image;
	}
	const data = pixels.data;
	for (let i = 0; i < data.length; i += 4) {
		const light = data[i];
		data[i + 3] = (light - 12) * 1.55;
		data[i] = 255;
		data[i + 1] = 155 + light * .26;
		data[i + 2] = 48 + light * .43;
	}
	ctx.putImageData(pixels, 0, 0);
	return canvas;
}

export async function playDigestCircle(player, target) {
	if (!player?.isConnected || !target?.isConnected || typeof Image === "undefined") return;
	digestCircleImage ??= loadDigestCircle().catch(() => {
		digestCircleImage = null;
	});
	const image = await digestCircleImage;
	if (!image || !player.isConnected || !target.isConnected) return;
	const center = image instanceof Image ? 237 : 201;

	// 沿原图的纹样间隙切出中心花纹、星芒、金环和外圈符文，分别旋转。
	const layers = [[0, 84, 5.6], [84, 125, -3.2], [125, 152, 4.2], [152, 201, -1.65]].map(([inner, outer, speed]) => {
		const mask = new Path2D();
		mask.arc(0, 0, outer, 0, tau);
		if (inner) {
			mask.moveTo(inner, 0);
			mask.arc(0, 0, inner, 0, tau);
		}
		return { mask, speed };
	});
	const unit = current => Math.max(.45, Math.min(1.8, portrait(current).size / 116));
	const targetScale = unit(target) / unit(player);
	lib.skill.MasterSpark_yzs?.playSpellEffect?.(player, [target], 2460, ({ ctx: c, ends }, t) => {
		// 两端共用一条时间轴，旋向相反。
		if (image instanceof Image) c.canvas.style.mixBlendMode = "screen";
		c.imageSmoothingQuality = "high";
		const spin = t + .13 * smooth(t / .32);
		const expand = .08 * smooth((t - .8) / .2);
		const draw = (x, y, scale, dir) => {
			c.save();
			c.translate(x, y);
			c.scale(scale, scale);
			glow(c, 0, 0, 127 * smooth(t / .24), "#240e02ae");
			layers.forEach(({ mask, speed }, i) => {
				const reveal = smooth((t - i * .045) / .19);
				if (!reveal) return;
				const zoom = (82 / 197) * (.48 + .52 * reveal + expand);
				c.save();
				c.globalAlpha *= reveal;
				c.rotate(dir * speed * spin);
				c.scale(zoom, zoom);
				c.clip(mask, "evenodd");
				c.drawImage(image, -center, -center);
				c.restore();
			});
			c.globalCompositeOperation = "lighter";
			c.globalAlpha *= smooth((t - .2) / .14);
			for (let i = 0; i < 6; i++) {
				const a = dir * (i * tau / 6 - spin * 1.65);
				const r = (i % 2 ? 59 : 80) * (1 + expand);
				const px = Math.cos(a) * r, py = Math.sin(a) * r;
				const size = 6 + 4 * Math.sin(i * 4 + t * 18);
				glow(c, px, py, size * 1.8, "#ff9f32bf");
				glint(c, px, py, size, "#fff6ce");
			}
			c.restore();
		};
		draw(0, 0, 1, 1);
		if (ends.length) draw(ends[0].x, ends[0].y, targetScale, -1);
	});
}

export function playBrownSpray(player, side) {
	if (!player?.isConnected) return;
	const box = portrait(player);
	const unit = Math.max(.45, Math.min(1.8, box.size / 116));
	const x = side * box.w * .37 / unit, y = box.h * .39 / unit;
	const bottom = clamp(((innerHeight - box.y) / unit - y) / 134);
	const left = clamp((box.x / unit + x) / 130), right = clamp(((innerWidth - box.x) / unit - x) / 130);
	// 方向由主机给出。贴近屏幕边缘时抬高喷射弧线，让飞滴仍留在牌桌上。
	const drops = Array.from({ length: 132 }, (_, i) => {
		const jet = i < 12, k = jet ? i / 11 : (i * 53 % 131) / 130;
		const direction = side || (k < .5 ? -1 : 1);
		const room = direction > 0 ? right : left;
		const lateral = side ? 1 : .04 + 2.24 * Math.abs(k - .5);
		const speed = (jet ? 164 : 68 + (i * 71 % 151)) * (.92 + .18 * Math.cos(i * 8));
		return {
			start: jet ? (i % 3) * .026 : .014 + (i * 19 % 101) * .0026,
			life: .49 + (i * 17 % 27) * .009,
			dx: speed * direction * lateral * (room * 1.4 - .4),
			dy: speed * ((side ? 1.46 * k - 1.05 : .67 - lateral) - .92 * (1 - bottom) - .42 * (1 - room)),
			r: jet ? 4 + i % 5 : 1.1 + (i * 13 % 23) * .21,
			jet,
		};
	});
	lib.skill.MasterSpark_yzs?.playSpellEffect?.(player, [], 1140, ({ ctx: c }, t) => {
		c.translate(x, y);
		for (const d of drops) {
			const u = (t - d.start) / d.life;
			if (u < 0 || u >= 1) continue;
			const px = d.dx * u, py = (d.dy + 142 * u) * u, r = d.r * (1 - .66 * u);
			c.save();
			c.globalAlpha *= smooth((1 - u) * 4);
			if (d.jet && u < .65) {
				const v = Math.max(0, u - .36 * (1 - u / .65));
				c.beginPath();
				c.moveTo(d.dx * v, (d.dy + 142 * v) * v);
				c.quadraticCurveTo(d.dx * (u + v) / 2, d.dy * (u + v) / 2 + 142 * v * u, px, py);
				c.lineWidth = r * 1.8;
				c.strokeStyle = "#4c210e";
				c.stroke();
				c.lineWidth = r * 1.25;
				c.strokeStyle = "#9d5222";
				c.stroke();
			}
			c.translate(px, py);
			c.rotate(Math.atan2(d.dy + 284 * u, d.dx));
			const w = r * (1.08 + .52 * (1 - u));
			oval(c, 0, 0, w, r, d.jet ? "#a85c29" : d.r > 3 ? "#713514" : "#bb7030", "#451c0b", .32 * r);
			if (d.r > 3) oval(c, .32 * w, -.44 * r, w * .37, r * .17, "#ffce82c4");
			c.restore();
		}
	});
}
// #endregion

// #region 阿乌拉【天平】、芙莉莲【贪宝】、赛丽艾【结界】【瞰破】
// 每次发动独立计时。联机只广播事件编号、角色和公开的结算阶段，坐标在各端自行取得。
const activeScenes = new Map();
const balanceDrop = 350, balanceHold = 1550;

function createScene(id, player, target, draw) {
	if (!player?.isConnected || !ui.arena?.isConnected || _status.over) return;
	const arena = ui.arena, canvas = document.createElement("canvas");
	const ctx = canvas.getContext("2d");
	if (!ctx) return;
	canvas.className = target ? "yzs-balance" : "yzs-chest";
	// 与飞牌同层，位于角色前、之后出现的拼点牌和展示对话框后。
	canvas.style.cssText = "position:absolute;pointer-events:none;z-index:3;background:transparent";
	canvas.setAttribute("aria-hidden", "true");
	arena.appendChild(canvas);
	const fx = {
		player, target, ctx, start: performance.now(), flight: Infinity, reveal: Infinity,
		fadeAt: Infinity, fadeMs: target ? 650 : 530, cancel: Infinity,
	};
	activeScenes.set(id, fx);
	let frame;
	function close() {
		cancelAnimationFrame(frame);
		clearTimeout(timer);
		canvas.remove();
		activeScenes.delete(id);
	}
	// 选牌可以长时间等待；正常结束依赖结算消息，断线或事件中断另作清理。
	const timer = setTimeout(close, 180000);
	function tick(now) {
		// closeDialog 会先从 ui.dialogs 注销，再播放退场动画。等本端展示框真正移除后才淡出。
		if (fx.dialog && !fx.dialog.isConnected) {
			fx.dialog = null;
			fx.fadeAt = Math.max(fx.fadeAt, now);
		}
		if (_status.over || !arena.isConnected || !player.isConnected || !canvas.isConnected ||
			now >= fx.cancel + 300 || (!fx.dialog && now >= fx.fadeAt + fx.fadeMs)) return close();
		const area = arena.getBoundingClientRect();
		if (!area.width || !area.height) {
			frame = requestAnimationFrame(tick);
			return;
		}
		const anchor = target ? null : portrait(player, "Frieren_yzs");
		const size = anchor && Math.min(innerWidth, innerHeight, Math.max(210, anchor.size * 2.7));
		const width = size || innerWidth, height = size || innerHeight;
		const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3000000 / (width * height)));
		const w = Math.round(width * ratio), h = Math.round(height * ratio);
		if (w !== canvas.width || h !== canvas.height) {
			canvas.width = w;
			canvas.height = h;
		}
		// 用视口坐标绘制，以牌桌百分比定位，兼容各端不同的界面缩放。
		const left = anchor ? Math.max(size * .34, Math.min(innerWidth - size * .34, anchor.x)) - size / 2 : 0;
		const top = anchor ? Math.max(size * .39, Math.min(innerHeight - size * .4, anchor.y)) - size / 2 : 0;
		canvas.style.width = 100 * width / area.width + "%";
		canvas.style.height = 100 * height / area.height + "%";
		canvas.style.left = 100 * (left - area.left) / area.width + "%";
		canvas.style.top = 100 * (top - area.top) / area.height + "%";
		ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
		ctx.clearRect(0, 0, width, height);
		ctx.save();
		ctx.lineJoin = ctx.lineCap = "round";
		// 合成后整体淡出，避免半透明时露出金属和火焰的底层轮廓。
		const fade = fx.dialog ? 1 : 1 - smooth((now - fx.fadeAt) / fx.fadeMs);
		canvas.style.opacity = smooth((now - fx.start) / 230) * (1 - smooth((now - fx.cancel) / 300)) * fade;
		draw(fx, now, width, height, area, fade);
		ctx.restore();
		frame = requestAnimationFrame(tick);
	}
	frame = requestAnimationFrame(tick);
}

function band(c, y1, y2, colors, x = 0) {
	return gradient(c, 0, y1, x, y2, colors);
}

function glint(c, x, y, r, color) {
	if (r <= 0) return;
	c.save();
	c.translate(x, y);
	c.scale(r, r);
	paint(c, "M0 -1 Q.06 -.08 .7 0 Q.06 .08 0 1 Q-.06 .08 -.7 0 Q-.06 -.08 0 -1", color);
	c.restore();
}
const brass = ["#754226", "#fff3b4", "#be8742", "#80512c", "#ffdc84"];
const bronze = ["#865c3f", "#fff8d4", "#cdb681", "#846849", "#422b32", "#d5ae74"];
const ink = "#23181f";

// 【天平】横梁绕轴转，托盘依重力保持水平。
function pivot(c, x, y, r) {
	oval(c, x, y, r, r, band(c, y - r, y + r, bronze), ink, 2);
	oval(c, x, y, r * .71, r * .71, "#392432", "#ffe4a0", 1);
	oval(c, x, y, r * .49, r * .49, band(c, y - r / 2, y + r / 2, bronze), ink);
}
function beam(c, angle, s) {
	c.save();
	c.translate(0, -4);
	const loop = "M0 0 C-3 -21 -43 -35 -27 -56 Q-15 -68 0 -54 Q15 -68 27 -56 C43 -35 3 -21 0 0Z";
	for (let i = 0; i < 2; i++) {
		paint(c, loop, null, ink, 10);
		paint(c, loop, null, band(c, -65, 0, bronze, 12), 6);
		pivot(c, 0, -56, 8);
		c.translate(0, -53);
		c.scale(.8, .8);
	}
	c.restore();
	c.save();
	c.rotate(angle);
	for (const dir of [-1, 1]) {
		c.save();
		c.scale(dir, 1);
		paint(c, "M9 -14 Q102 -10 217 -6 L217 6 Q98 10 9 14Z", band(c, -14, 14, bronze), ink, 2.3);
		paint(c, "M21 -9 L207 -4 L207 1 L21 1Z", "#f9ecc4a8");
		paint(c, "M58 -8 L76 -8 L62 10 L44 11Z M171 -5 L181 -5 L173 6 L163 7Z", "#ffffea68");
		paint(c, "M20 1 L197 1", null, "#69503e", 1);
		paint(c, "M213 0 L216 -20 L219 0Z", "#e2bd7a", ink, 1.6);
		pivot(c, 216, 0, 10);
		c.restore();
	}
	c.restore();
	paint(c, "M-31 -8 Q-35 27 0 35 Q35 27 31 -8 L22 -14 L-22 -14Z", band(c, -15, 35, bronze), ink, 2.4);
	pivot(c, 0, 0, 23);
	oval(c, 0, 0, 10, 10, band(c, -10, 10, ["#ffdcff", "#b67399", "#462848", "#91688a"]), "#301926", 1.5);
	glint(c, -4, -5, 5 + 3 * Math.sin(s * 4), "#fffbea");
}

// 多层焰舌各自摆动，暗焰中心为深紫色旋涡，白焰中心偏暖。
function flame(c, dark, time, factor) {
	c.save();
	c.scale(factor, factor);
	const aura = dark ? "#8852ee" : "#98fff7";
	glow(c, 0, -44, 86, aura + "a8");
	const palettes = dark ? [
		["#24153e", "#130e22", "#0d0815"], ["#060311", "#020107", "#080314"],
	] : [
		["#84ebe8", "#bcf8f4", "#e6ffff"], ["#ffffff", "#fffbd6", "#ffdfeb"],
	];
	for (let i = 0; i < 2; i++) {
		c.save();
		const t = time * 5 + 1.1 * i;
		const a = 9 * Math.sin(t), b = 8 * Math.cos(t * 1.37), d = 6 * Math.sin(t * .81);
		if (i) c.scale(.68, .7);
		const p = new Path2D();
		p.moveTo(-36, 1);
		p.bezierCurveTo(-58, -19, -43 + b, -44, -35, -49);
		p.quadraticCurveTo(-43 + a, -45, -45 + a, -52);
		p.bezierCurveTo(-51 + a, -68, -21 + d, -76, -27 + b, -95);
		p.quadraticCurveTo(-17 + a, -91, -19 + a, -83);
		p.bezierCurveTo(-9 + a, -93, -20 + a, -119 + d, 17 + a, -126 - b);
		p.bezierCurveTo(-1 + b, -105, 39 + a, -103, 33 + a, -80);
		p.quadraticCurveTo(37 + a, -84, 40 + a, -90);
		p.bezierCurveTo(54 + d, -64, 26 + b, -66, 35 + b, -48);
		p.bezierCurveTo(53 + b, -31, 49, -12, 37, 1);
		p.quadraticCurveTo(0, 9, -36, 1);
		c.shadowColor = aura;
		c.shadowBlur = i ? 8 : 15;
		paint(c, p, band(c, -126, 4, palettes[i]), i ? null : dark ? "#7e67b9" : "#d9ffff", 1.4);
		c.restore();
	}
	if (dark) {
		c.save();
		c.translate(0, -28);
		c.rotate(time * 2.9);
		for (let j = 0; j < 3; j++) {
			c.rotate(tau / 3);
			paint(c, "M-26 3 Q-14 -34 16 -16 Q-8 -24 -17 -2 Q-18 8 -8 11 Q-28 13 -26 3", "#392868aa");
		}
		c.restore();
	}
	for (let i = 0; i < 10; i++) {
		const t = (time * .86 + i * .371 + 1) % 1;
		const x = Math.sin(i * 9 + t * 4) * (33 + 16 * t);
		oval(c, x, -8 - 145 * t, 2 * (1 - t), 5 * (1 - t), dark ? "#a78bff" : "#f4ffff");
	}
	c.restore();
}
function pan(c, x, y, front) {
	c.save();
	c.translate(x, y);
	if (!front) {
		for (const side of [-1, 1]) {
			const cable = "M0 -153 L" + side * 65 + " 0";
			paint(c, cable, null, ink, 4);
			paint(c, cable, null, "#d1b78a", 1.6);
		}
		oval(c, 0, 0, 67, 10, "#3d2a31", "#f4d795", 3);
	} else {
		paint(c, "M0 -153 L0 8", null, "#34232cbb", 3.6);
		paint(c, "M-1 -153 L-1 8", null, "#e7ce95aa", 1.1);
		paint(c, "M-68 -1 Q0 10 68 -1 Q60 39 0 39 Q-60 39 -68 -1Z", band(c, 0, 40, bronze), ink, 2);
		paint(c, "M-59 6 Q0 14 59 6 Q45 34 0 34 Q-45 34 -59 6", band(c, 5, 35, ["#382933","#161720","#343445","#777483"]), ink, 1.6);
		paint(c, "M-52 11 Q-3 17 51 11", null, "#e4bc7688", 1.5);
		pivot(c, 0, 6, 5);
	}
	c.restore();
}
function drawBalance(fx, now, width, height, area, fade) {
	const { ctx: c, player, target } = fx;
	const s = (now - fx.start) / 1000, verdict = now - fx.reveal;
	const hit = smooth(verdict / balanceDrop);
	const bounce = Math.max(0, verdict - balanceDrop) / 1000;
	const weight = hit * (1 + .25 * Math.sin(bounce * 22) * Math.exp(-bounce * 5));
	const unit = Math.min(width / 760, height / 525, 2.2);
	const cx = area.left + area.width / 2;
	const cy = Math.max(124 * unit, area.top + area.height / 2 - 72 * unit);
	const angle = .014 * Math.sin(3 * s) * (1 - hit) + (fx.winner || 0) * .29 * weight;
	c.translate(cx, cy);
	c.scale(unit, unit);
	c.translate(0, -15 * (1 - smooth(s / .34)) - 12 * (1 - fade));
	beam(c, angle, s);
	for (const side of [-1, 1]) {
		const x = side * 216 * Math.cos(angle), y = side * 216 * Math.sin(angle) + 153;
		pan(c, x, y, false);
		const elapsed = now - fx.flight - (side === 1 ? 200 : 0);
		if (elapsed >= 0) {
			const source = portrait(side < 0 ? player : target, side < 0 ? "Aura_yzs" : null);
			const t = smooth(elapsed / 510);
			const sx = (source.x - cx) / unit, sy = (source.y - cy) / unit + 18;
			const won = fx.winner === side;
			c.save();
			c.translate(sx + (x - sx) * t, sy + (y - sy) * t - Math.sin(Math.PI * t) * 52);
			c.globalAlpha *= smooth(elapsed / 95);
			const growth = !fx.winner ? 0 : won ? .57 * weight : -.42 * hit;
			flame(c, side < 0, s + side, .33 + .57 * t + growth);
			if (won) {
				for (let i = 0; i < 18; i++) {
					const p = (verdict - i % 4 * 35) / 630;
					if (p < 0 || p > 1) continue;
					const a = Math.PI * i / 17;
					glint(c, Math.cos(a) * (52 + p * 74), -8 - Math.sin(a) * (53 + p * 110), (1 - p) * 10, side < 0 ? "#dfc8ff" : "#feffcf");
				}
			}
			c.restore();
		}
		pan(c, x, y, true);
	}
}

export function balance(id, action, player, target) {
	if (action === "start") return createScene(id, player, target, drawBalance);
	const fx = activeScenes.get(id);
	if (!fx || isFinite(fx.reveal)) return;
	const now = performance.now();
	if (action === "fly") fx.flight = now;
	else if (action === "cancel") fx.cancel = now;
	else {
		fx.winner = action; // 左 -1，右 1，平局 0。
		if (!isFinite(fx.flight)) fx.flight = now;
		fx.reveal = Math.max(fx.flight + 710, now);
		fx.fadeAt = fx.reveal + (fx.winner ? balanceDrop + balanceHold : 810);
		if (fx.winner) fx.fadeMs = 800;
	}
}

// 【贪宝】箱盖绕后沿翻起。内壁、内容物、箱身、伸出箱外的舌头依次绘制。
const wood = ["#da7f34", "#98421c", "#6c281d", "#371821"];
function rivet(c, x, y) {
	oval(c, x, y, 2, 2, "#46252a");
	oval(c, x - .3, y - .6, 1.4, 1.2, "#ffe199");
}
function chestBase(c) {
	const gold = band(c, -3, 61, brass);
	paint(c, "M-77 -4 L77 -4 L70 56 L-70 56Z", band(c, -3, 57, wood), ink, 3);
	for (const y of [16, 35]) {
		paint(c, "M-73 " + y + "h146", null, "#441621", 2.6);
		paint(c, "M-70 " + (y + 1) + "h140", null, "#dd8444", 1);
	}
	for (const dir of [-1, 1]) {
		c.save();
		c.scale(dir, 1);
		paint(c, "M41 -4 H56 L51 54 H37Z M66 -3 H77 L71 58 H59Z", gold, ink, 1.8);
		paint(c, "M49 40 L69 23 L66 55 L42 55Z", gold, ink, 1.8);
		rivet(c, 47, 12);
		rivet(c, 45, 32);
		rivet(c, 60, 45);
		c.restore();
	}
	paint(c, "M-80 -6 H80 V4 H-80Z", band(c, -6, 4, brass), ink, 2);
	paint(c, "M-72 50 H72 V58 H-72Z", band(c, 50, 58, brass), ink, 2);
	paint(c, "M-18 -3 H18 V18 L0 33 L-18 18Z", band(c, -3, 33, brass), ink, 2);
	paint(c, "M0 1 L10 12 L0 24 L-10 12Z", band(c, 1, 24, ["#dffff9","#00bebe","#004256"]), "#542431", 2);
	paint(c, "M0 4 L4 11 L-6 11Z", "#c2fff6");
}
function lid(c, lift) {
	const roof = -58 - 49 * lift, edge = -5 - 78 * lift;
	const gold = band(c, roof, edge, brass);
	const panel = "M-77 " + edge + " Q-79 " + roof + " -52 " + roof + " H52 Q79 " + roof + " 77 " + edge + "Z";
	paint(c, panel, band(c, roof, edge, wood), ink, 3);
	c.save();
	c.clip(new Path2D(panel));
	for (let j = 1; j < 4; j++) {
		const y = roof + (edge - roof) * j / 4;
		paint(c, "M-80 " + y + "h160", null, "#542020", 2);
		paint(c, "M-80 " + (y + 1) + "h160", null, "#e99147", 1);
	}
	for (const side of [-1, 1]) {
		c.save();
		c.scale(side, 1);
		paint(c, "M37 " + roof + " Q43 " + (roof + 4) + " 42 " + edge + "h15 Q57 " + roof + " 49 " + roof + "Z", gold, ink, 2);
		paint(c, panel, null, gold, 11);
		rivet(c, 46, roof + 9);
		rivet(c, 49, edge - 9);
		c.restore();
	}
	c.restore();
	if (lift > 0) {
		paint(c, "M-76 " + edge + " H76 L68 -3 H-68Z", band(c, edge, 0, ["#752437","#310e22","#120917"]), gold, 4);
		paint(c, "M-67 " + (edge + 5) + " H67 L60 -9 H-60Z", "#170d18", "#3a1a29", 2);
	}
	paint(c, "M-80 " + (edge - 6) + "h160v9h-160Z", band(c, edge - 6, edge + 3, brass), ink, 2);
	paint(c, "M-12 " + (edge - 15) + "h24v16h-24Z", gold, ink, 1.5);
	rivet(c, -7, edge - 7);
	rivet(c, 7, edge - 7);
	return edge + 4;
}
function coin(c, x, y, tilt) {
	c.save();
	c.translate(x, y);
	c.rotate(tilt);
	oval(c, 0, 1.5, 9, 5, "#a1420b", "#733018");
	oval(c, 0, 0, 9, 4.6, band(c, -5, 5, ["#fffac4", "#f9aa11","#ffe25c"]), "#ffe995");
	oval(c, 0, 0, 5.4, 2.5, null, "#cf6e10");
	c.restore();
}
function treasure(c, lift, time) {
	c.save();
	c.beginPath();
	c.rect(-68, -78 * lift, 136, 78 * lift);
	c.clip();
	glow(c, 0, -13, 95, "#ffb300");
	for (let row = 0; row < 6; row++) {
		for (let col = -5; col <= 5; col++) {
			const x = col * 12 + (row % 2) * 5;
			const y = -5 - 6 * row + .006 * x * x + 3 * Math.cos(row + col * 8);
			coin(c, x, y, Math.sin(row * col + col) * .46);
		}
	}
	for (const [x, y, color] of [[-33, -21, "#ed2651"], [10, -34, "#05edcb"], [39, -12, "#4aaeff"]]) {
		c.save();
		c.translate(x, y);
		paint(c, "M-11 -4 L-6 -11 H6 L11 -4 L0 8Z", color, "#fff4d0", 1.5);
		paint(c, "M-6 -11 L3 -5 L-10 -4Z", "#ffffffad");
		paint(c, "M-10 -4 L0 8 L-3 -4Z", "#31003377");
		c.restore();
	}
	c.restore();
	c.save();
	c.globalAlpha *= lift;
	glow(c, 0, -32, 74, "#ffec7680");
	for (let i = 0; i < 12; i++) {
		const t = (time * .0013 + i * .29) % 1;
		glint(c, 60 * Math.sin(i * 44), -9 - t * 74, 9 * Math.sin(Math.PI * t), "#ffffbf");
	}
	c.restore();
}
function mouth(c, edge, lift) {
	c.save();
	c.translate(0, -5);
	c.scale(1, lift);
	oval(c, 0, -16, 61, 20, "#820f32");
	oval(c, 0, -14, 46, 16, "#310a22");
	for (const d of [-1, 1]) {
		c.save();
		c.scale(d, 1);
		glow(c, 21, -43, 15, "#f84c18a0");
		paint(c, "M9 -37 Q21 -47 34 -46 Q29 -32 9 -37", "#ffb02b", "#8c1517");
		oval(c, 21, -41, 1.6, 5, "#260d20");
		c.restore();
	}
	c.restore();
	for (let row = 0; row < 2; row++) {
		c.save();
		c.translate(0, row ? -4 : edge);
		c.scale(1, (row ? -1 : 1) * lift);
		paint(c, "M-70 0 H70 L65 8 Q0 3 -65 8Z", "#ac1937", ink);
		for (let i = -4; i <= 4; i++) {
			c.save();
			c.translate(i * 15, 1);
			const h = 18 + (Math.abs(i) === 3 ? 15 : i % 2 ? 6 : 0);
			paint(c, "M-7 0 Q-7 14 " + (-i * 1.6) + " " + h + " Q7 10 7 0Z", band(c, 0, h, ["#bf927b", "#fff7d9", "#fff"]), "#311621", 1.4);
			c.restore();
		}
		c.restore();
	}
}
function tongue(c, t) {
	const k = smooth((t - 145) / 280);
	if (!k) return;
	c.save();
	c.translate(0, -20);
	c.scale(k, k);
	const wave = Math.sin(t / 115) * 12;
	const p = new Path2D();
	p.moveTo(-17, 0);
	p.bezierCurveTo(-47, 36, -25 + wave, 112, 25 + wave, 95);
	p.bezierCurveTo(50 + wave, 87, 42, 59, 63 + wave, 58);
	p.bezierCurveTo(33 + wave, 42, 29 + wave, 91, 9, 69);
	p.bezierCurveTo(-9, 46, 30, 18, 16, 0);
	p.quadraticCurveTo(0, -10, -17, 0);
	paint(c, p, band(c, 0, 92, ["#9f143d","#ff4860","#e5295a","#ff7d89"]), "#55072d", 2.4);
	paint(c, "M1 2 Q-15 28 -8 55", null, "#a42046", 2);
	paint(c, "M-16 8 Q-26 31 -21 42", null, "#ffb6bd", 3);
	c.restore();
}
function drawChest(fx, now, width, height) {
	const { ctx: c, mimic } = fx;
	const age = now - fx.start, time = now - fx.reveal;
	const opened = time >= 0;
	const jump = smooth(age / 320);
	const pop = opened ? Math.sin(Math.PI * clamp(time / 430)) : 0;
	let lift = smooth(time / 320);
	if (opened && mimic) lift -= .4 * (smooth((time - 565) / 120) - smooth((time - 685) / 180));
	const scale = width / 295 * (.68 + .32 * jump + .085 * pop);
	c.translate(width / 2, height / 2 + 15 * (1 - jump) - pop * 6);
	c.scale(scale, scale);
	c.rotate(!opened ? Math.sin(age / 62) * .03 : mimic ? .05 * Math.sin(time / 86) : 0);
	const light = opened && mimic ? "#fc2050" : "#ffcb43";
	glow(c, 0, 0, 127, light + (opened ? "98" : "4d"));
	if (opened && !mimic) {
		c.save();
		c.globalAlpha *= lift;
		for (let i = -4; i <= 4; i++) {
			c.save();
			c.rotate(i * .31 + Math.sin(time / 330) * .06);
			paint(c, "M-4 0 L-14 -135 L10 -135 L4 0Z", band(c, -135, 0, ["#ffda4300", "#ffe46986", "#ffffd8"]));
			c.restore();
		}
		c.restore();
	}
	const edge = lid(c, lift);
	if (opened && lift) {
		if (mimic) mouth(c, edge, lift);
		else treasure(c, lift, time);
	}
	chestBase(c);
	if (opened && mimic) tongue(c, time);
	else glint(c, -4, 8, 6 + 4 * Math.sin(age / 225), "#ffffff");
	if (opened && !mimic) {
		for (let i = 0; i < 9; i++) {
			const t = (time - 180 - (i % 4) * 65) / 890;
			if (t < 0 || t >= 1) continue;
			c.save();
			c.globalAlpha *= 1 - smooth((t - .6) / .4);
			coin(c, (i - 4) * (6 + 24 * t), -24 - (315 + 40 * (i % 3)) * t * (1 - t) + 62 * t, i + t * 11);
			c.restore();
		}
	}
}

export function chest(id, action, node) {
	if (action === "start") return createScene(id, node, null, drawChest);
	const fx = activeScenes.get(id);
	if (!fx || isFinite(fx.reveal)) return;
	if (action === "cancel") fx.cancel = performance.now();
	else {
		fx.mimic = action === "mimic";
		fx.reveal = Math.max(fx.start + 370, performance.now());
		fx.dialog = node;
		fx.fadeAt = fx.reveal + 1510; // 极速展示时也保留完整的开箱动作。
	}
}

// 【结界】用不同波长的干涉色模拟薄膜，缓存高分辨率纹理，动画中只移动反光。
let filmTexture;
function makeFilm() {
	const tile = document.createElement("canvas");
	const side = tile.width = tile.height = 384;
	const c = tile.getContext("2d"), pixels = c.createImageData(side, side);
	for (let y = 0; y < side; y++) {
		for (let x = 0; x < side; x++) {
			const u = (x + .5) * 2 / side - 1, v = (y + .5) * 2 / side - 1;
			const r2 = u * u + v * v;
			if (r2 >= 1) continue;
			const thickness = 2.56 + .32 * v + .18 * Math.sin(4 * u + 2 * v + Math.sin(3 * v)) + .14 * Math.cos(5 * v - 2 * u);
			const phase = tau * thickness * Math.sqrt(1 - .55 * r2);
			const i = (y * side + x) * 4;
			pixels.data[i] = 163 + 92 * Math.cos(phase / .65);
			pixels.data[i + 1] = 174 + 81 * Math.cos(phase / .55);
			pixels.data[i + 2] = 186 + 69 * Math.cos(phase / .47);
			pixels.data[i + 3] = 42 + 66 * r2 + 74 * r2 ** 5;
		}
	}
	c.putImageData(pixels, 0, 0);
	return tile;
}

function drawFilm(c, ms) {
	c.save();
	const drift = ms / 1300;
	c.rotate(.72 * Math.sin(drift * 2.25) - .42);
	c.drawImage(filmTexture, -100, -100, 200, 200);
	const rim = c.createConicGradient(drift * 1.8, 0, 0);
	const colors = ["#9beaff", "#fde4a7", "#ff98cc", "#aaa1ff", "#80fff4", "#fff9ac", "#ffb7db", "#9beaff"];
	colors.forEach((color, i) => rim.addColorStop(i / (colors.length - 1), color));
	c.save();
	c.globalAlpha *= .15;
	oval(c, 0, 0, 98, 98, null, rim, 6);
	c.restore();
	oval(c, 0, 0, 99.15, 99.15, null, rim, 1.9);
	c.restore();

	// 略偏向上方的弧面亮斑和掠过球面的第二道反射。
	c.save();
	c.rotate(-.22 + .17 * Math.sin(ms / 330));
	const sheen = c.createRadialGradient(-18, -29, 17, -6, -10, 100);
	sheen.addColorStop(0, "#ffffff00");
	sheen.addColorStop(.68, "#e2ffff07");
	sheen.addColorStop(.92, "#efffff6c");
	sheen.addColorStop(1, "#b7e9ff09");
	oval(c, 0, 0, 99, 99, sheen);
	paint(c, "M-89 -26 C-72 -85 -17 -109 38 -85 Q-16 -94 -58 -42 Q-77 -20 -89 -26",
		band(c, -92, -28, ["#ffffffb0", "#ddfaff23", "#f8fcff00"]));
	paint(c, "M-86 -45 A97 97 0 0 1 7 -97 Q-53 -90 -86 -45 M44 85 Q81 62 95 14 Q92 61 44 85", "#ffffffd5");
	paint(c, "M-81 46 Q-37 102 33 83 Q-32 117 -81 46", "#ffedf66b");
	c.restore();
	for (let i = 0; i < 3; i++) {
		const a = -2.29 + i * 2.15 + .32 * Math.sin(ms / 370 + i);
		const x = 98 * Math.cos(a), y = 98 * Math.sin(a);
		const r = 5 + 10 * (.5 + .5 * Math.cos(ms / 130 + 2 * i)) ** 3;
		glow(c, x, y, r * 1.7, "#eaffffcb");
		glint(c, x, y, r, "#ffffff");
	}
}

// 裂缝和飞出的玻璃片共用顶点。相邻辐条之间随机保留四边形或沿对角线断开。
function makeSplinters() {
	const pieces = [], count = 18;
	const noise = n => Math.abs((Math.sin(n * 78.233) * 43758.5453) % 1);
	const palette = ["#7dedff", "#b2a9ff", "#ffacd9", "#ffdfa1", "#90f4cc", "#82b4ff"];
	function piece(points) {
		const i = pieces.length + 1;
		const x = points.reduce((s, p) => s + p.x, 0) / points.length;
		const y = points.reduce((s, p) => s + p.y, 0) / points.length;
		const shape = new Path2D();
		for (const p of points) shape.lineTo(p.x - x, p.y - y);
		shape.closePath();
		const facet = new Path2D();
		facet.moveTo(0, 0);
		for (const p of points.slice(0, 2)) facet.lineTo(p.x - x, p.y - y);
		facet.closePath();
		const a = Math.atan2(y + 16, x + 21) + (noise(3 * i) - .5) * .87;
		const speed = 55 + 210 * noise(i * 11);
		pieces.push({
			shape, facet, x, y, vx: speed * Math.cos(a), vy: speed * Math.sin(a) - 65,
			turn: (noise(i * 7) - .5) * 10, roll: 3 + 9 * noise(4 * i), tilt: noise(9 * i) * tau,
			depth: .57 + 1.12 * noise(i * 17), color: palette[Math.floor(noise(i * 13) * palette.length)],
		});
	}
	let ring = [{ x: -21, y: -16 }];
	for (let layer = 1; layer <= 5; layer++) {
		const next = Array.from({ length: count }, (_, i) => {
			const n = layer * count + i;
			const a = tau * (i + .48 * (noise(n) - .5)) / count;
			const r = layer === 5 ? 1 : layer * .2 + (noise(n + 125) - .5) * .15;
			return { x: 100 * r * Math.cos(a) - 21 * (1 - r), y: 100 * r * Math.sin(a) - 16 * (1 - r) };
		});
		for (let i = 0; i < count; i++) {
			const j = (i + 1) % count;
			if (layer === 1) piece([ring[0], next[i], next[j]]);
			else if (noise(layer * 31 + i) > .47) {
				piece([ring[i], next[i], next[j]]);
				piece([ring[i], next[j], ring[j]]);
			} else piece([ring[i], next[i], next[j], ring[j]]);
		}
		ring = next;
	}
	return pieces;
}

function scatter(c, pieces, elapsed) {
	const t = Math.max(0, elapsed / 1000), flight = 1 - Math.exp(-2.45 * t);
	const flash = 1 - smooth(t / .21);
	if (elapsed >= 0 && flash) glow(c, -21, -16, 140 * flash, "#edffffdc");
	for (const p of pieces) {
		const crack = smooth((elapsed + 140 - Math.hypot(p.x + 21, p.y + 16) * .85) / 42);
		if (!crack) continue;
		c.save();
		c.globalAlpha *= crack;
		const x = p.x + p.vx * flight, y = p.y + p.vy * flight + 216 * t * t;
		c.translate(x, y);
		// 绕各自的倾斜轴翻面，掠过光源的一瞬间只剩一条亮边。
		const tilt = Math.cos(t * p.roll);
		c.rotate(p.tilt + t * p.turn);
		const scale = 1 + (p.depth - 1) * smooth(t / .24);
		c.scale(scale, scale * tilt);
		c.rotate(-p.tilt);
		p.tint ??= band(c, -13, 13, ["#f7ffffc9", p.color + "b5", p.color + "6b", "#c6cdff54"], 9);
		c.fillStyle = elapsed < 0 ? p.color + "29" : p.tint;
		c.fill(p.shape);
		c.fillStyle = "rgba(248,255,255," + (.14 + .62 * (1 - Math.abs(tilt))) + ")";
		c.fill(p.facet);
		c.strokeStyle = elapsed < 0 ? "#edffff96" : "#e4ffff74";
		c.lineWidth = .7;
		c.stroke(p.shape);
		c.restore();
		if (elapsed > 0 && p.depth < 1.32) {
			const k = .92 + .73 * Math.sin(p.tilt);
			oval(c, p.x + p.vx * flight * k, p.y + p.vy * flight * k + t * t * 150, .8, 1.2, "#faffffb5");
		}
		if (elapsed > 0 && Math.abs(tilt) < .12) {
			glint(c, x, y, 6 * (1 - Math.abs(tilt) / .12), "#efffff");
		}
	}
}

export function barrier(targets, shatter) {
	const [first, ...others] = targets.filter(target => target?.isConnected);
	if (!first || _status.over) return;
	filmTexture ??= makeFilm();
	const pieces = shatter ? makeSplinters() : null;
	const duration = shatter ? 1940 : 1190;
	let burstAt = 680, soundStarted = false, audio;
	lib.skill.MasterSpark_yzs.playSpellEffect(first, others, duration, ({ ctx, ends }, t) => {
		if (_status.over) return;
		const ms = t * duration;
		// 原音频前约 102ms 为静音。按本机播放进度对齐第一声，加载过慢时照常破碎。
		if (shatter && !soundStarted && ms >= burstAt - 102) {
			soundStarted = true;
			if (lib.config.background_audio) audio = game.yzs_playAudio("ext:一中杀/audio/skill/huizhen_yzs_shatter.mp3");
		}
		if (audio && !audio.error && Number.isFinite(audio.currentTime)) {
			burstAt = Math.min(1030, ms + 102 - audio.currentTime * 1000);
			if (ms >= burstAt) audio = null;
		}
		const elapsed = ms - burstAt;
		const grow = smooth(ms / 255);
		const scale = .68 + .32 * grow + .055 * Math.sin(grow * Math.PI);
		for (const { x, y } of [{ x: 0, y: 0 }, ...ends]) {
			ctx.save();
			ctx.translate(x, y);
			ctx.scale(scale, scale);
			if (!shatter || elapsed < 0) drawFilm(ctx, ms);
			if (shatter && elapsed >= -140) scatter(ctx, pieces, elapsed);
			ctx.restore();
		}
	});
}
// #endregion

// #region 羂索【狱门疆】
// 毫秒。开门和封合分别对准 yzs_yumenjiang.mp3 中的金属声和重响。
const openAt = 1550, closeAt = 4200, returnAt = closeAt + 1000;
const shutAt = closeAt - 280;
export const sealDuration = returnAt + 440;
const mix = (a, b, t) => a + (b - a) * t;
function ease(t, from, to) {
	const u = Math.max(0, Math.min(1, (t - from) / (to - from)));
	return u * u * (3 - 2 * u);
}

function shade(c, top, bottom, ...colors) {
	return gradient(c, 0, top, 0, bottom, colors);
}

// 先画出带眼睛的方块表皮与张开后露出的内面，飞行、分裂与收回时共用。
function makeFace(eyes) {
	const tile = document.createElement("canvas");
	tile.width = tile.height = 400;
	const c = tile.getContext("2d");
	c.setTransform(2, 0, 0, 2, 200, 200);
	c.lineJoin = "round";
	c.fillStyle = shade(c, -100, 100, "#ca6556", "#9f392f", "#822923", "#631f23", "#320e19");
	c.fillRect(-100, -100, 200, 200);
	for (let i = 1; i <= 70; i++) {
		const x = 92 * Math.sin(i * 8.3), y = 94 * Math.cos(i * 2.9);
		glow(c, x, y, 6 + i % 25, i % 3 ? "#e8724d25" : "#280c2238");
	}
	paint(c, "M-99 86 L-98 -91 Q-97 -99 -83 -99 L94 -98 L65 -94 L-68 -93 Q-91 -95 -92 -77Z", "#ffa18a80");
	paint(c, "M-99 88 Q-33 101 78 89 L96 41 L99 99 L-99 99Z M76 -99 L99 -99 L99 -52Z M-99 -90 L-85 -72 L-99 -48Z", "#250d19ac");
	paint(c, "M-88 -12 Q-91 22 -74 39 Q-98 16 -88 -12 M69 78 Q82 73 89 49 Q95 68 69 78", "#390f1a99");
	for (const [x, y, size, tilt] of eyes) {
		c.save();
		c.translate(x, y);
		c.rotate(tilt);
		c.scale(size, size);
		paint(c, "M-46 1 Q-10 -30 37 -8 Q0 -43 -46 1 M-43 4 Q3 46 44 0 Q8 23 -43 4", "#370e19");
		paint(c, "M-43 0 Q-2 -28 43 0 Q4 29 -43 0Z", shade(c, -14, 13, "#8e8580", "#fff9e4", "#c5bcae"), "#270e17", 2.4);
		oval(c, x * -0.065, 0, 5.8, 5.6, "#410c18");
		oval(c, x * -0.065, 1, 3.9, 3.8, "#df3929");
		oval(c, x * -0.065, 0, 2.3, 2.5, "#180711");
		oval(c, x * -0.065 - 1, -2, 1.45, 1.25, "#fff6c5");
		paint(c, "M-29 13 Q-2 28 27 14 Q0 33 -29 13", "#dc6859");
		c.restore();
	}
	return tile;
}

// 三个旋转后的基向量同时给出面朝向和投影。剔除背向屏幕的三个面。
function cube(c, faces, x, y, size, yaw, pitch, roll, variant = 0) {
	const ca = Math.cos(yaw), sa = Math.sin(yaw), cb = Math.cos(pitch), sb = Math.sin(pitch);
	const axes = [[ca, sa * sb, -sa * cb], [0, cb, sb], [sa, -ca * sb, ca * cb]];
	c.save();
	c.translate(x, y);
	c.rotate(roll);
	c.scale(size, size);
	for (let i = 0; i < 3; i++) {
		const [x, y, z] = axes[i], side = Math.sign(z);
		if (Math.abs(z) < 0.001) continue;
		const u = axes[i === 0 ? 2 : 0], v = axes[i === 1 ? 2 : 1];
		c.save();
		c.transform(u[0], u[1], v[0], v[1], x * side, y * side);
		c.drawImage(variant === 3 ? faces[3] : faces[(i + variant) % 3], -1, -1, 2, 2);
		c.fillStyle = "rgba(18, 3, 16, " + Math.max(0, 0.32 + y * side * 0.45 - Math.abs(z) * 0.25) + ")";
		c.fillRect(-1, -1, 2, 2);
		c.strokeStyle = "#260e18";
		c.lineWidth = 0.029;
		c.strokeRect(-1, -1, 2, 2);
		c.restore();
	}
	c.restore();
}

// 从四角绷开的膜，纹理沿受力方向汇入眼窝。
function membrane(c, t, opening, lookX, lookY) {
	c.save();
	c.scale(1, 0.97 + 0.03 * Math.sin(t / 120));
	const skin = shade(c, -153, 157, "#df8270", "#aa453c", "#73262a", "#501420", "#240b19");
	paint(c, "M-174 -145 Q0 -58 174 -145 C87 -44 103 55 174 145 Q0 69 -174 145 C-105 55 -87 -44 -174 -145Z", skin, "#260b17", 4);
	for (const sign of [-1, 1]) {
		c.save();
		c.scale(sign, 1);
		paint(c, "M-3 -99 Q70 -95 160 -134 Q84 -83 -3 -99 M57 -83 Q109 -93 145 -119 Q97 -80 57 -83", "#fca28c88");
		paint(c, "M18 -61 Q66 -63 143 -120 Q86 -85 72 -38 L57 -54 Q45 -59 18 -61 M49 33 Q103 51 153 132 Q89 78 47 59Z", "#44162eac");
		paint(c, "M141 -107 Q78 -20 136 92 Q60 -12 141 -107 M164 -127 Q83 3 163 129 Q93 63 108 -43Z", "#42122298");
		paint(c, "M128 -98 Q92 -45 95 -8 Q86 -49 128 -98 M67 -44 Q99 -78 105 -90 Q69 -68 67 -44 M87 22 Q93 58 133 98 Q97 71 87 22", "#f4816b8c");
		paint(c, "M46 -41 Q91 -42 67 31 Q69 -16 46 -41 M60 22 Q63 65 109 98 Q65 83 60 22 M12 71 Q57 60 135 125 Q58 79 12 71", "#200c20b8");
		paint(c, "M120 106 Q96 86 64 81 M120 -105 Q106 -95 86 -83 M85 -67 L71 -48", null, "#ffc1a359", 1.7);
		paint(c, "M6 57 Q34 67 67 54 Q53 73 6 57 M55 59 Q77 85 105 96 Q76 88 55 59 M138 120 Q89 95 41 90 Q93 89 138 120", "#8c33319c");
		paint(c, "M34 69 Q65 69 84 88 M7 91 Q54 92 94 102", null, "#220a1d8a", 3.1);
		c.restore();
	}
	oval(c, 0, 1, 67, 59, shade(c, -56, 64, "#913428", "#2e101e", "#1a0813", "#57141d"));
	for (let i = 0; i < 4; i++) {
		const y = 43 + i * 5;
		paint(c, `M-22 ${-y} Q1 ${-y - 7} 22 ${-y} Q0 ${-y - 2} -22 ${-y}`, "#ff9581a0");
		paint(c, `M-19 ${y + 6} Q0 ${y + 9} 21 ${y + 5}`, null, "#c34b42a0", 1.8);
	}
	// 四枚斜钉与湿润的眼缘。
	for (let i = 0; i < 4; i++) {
		c.save();
		c.rotate((i + 0.5) * tau / 4);
		paint(c, "M39 -2 L83 0 L39 2Z", "#989ba9", "#231624", 1.6);
		paint(c, "M48 -0.7 L69 0", null, "#edf6ff", 0.9);
		c.restore();
	}
	c.scale(1, 0.09 + 0.91 * opening);
	const iris = "M-51 0 C-44 -27 -26 -41 0 -41 Q36 -41 51 -1 Q42 38 -2 40 Q-42 37 -51 0Z";
	paint(c, iris, "#f23a1e", "#9d1b19", 8);
	const white = c.createRadialGradient(-4, -5, 10, 0, 0, 51);
	white.addColorStop(0, "#fffef4");
	white.addColorStop(0.62, "#f9f9e8");
	white.addColorStop(0.88, "#bbbab0");
	white.addColorStop(1, "#5f5960");
	c.save();
	c.clip(paint(c, iris, white, "#41171b", 1.4));
	for (let i = 0; i < 25; i++) {
		const a = i * 2.4;
		c.save();
		c.scale(1.22, 1);
		c.rotate(a);
		c.translate(41, 0);
		c.scale(0.55 + Math.cos(i * 2.7) * 0.38, 0.77);
		paint(c, "M1 2 L-6 -1 L-10 1 L-17 -2 M-6 -1 L-10 -6 L-13 -6", null, "#782023bf", 0.94);
		c.restore();
	}
	paint(c, "M-42 -36 L-28 -29 Q-33 -24 -32 -12 Q-34 -8 -35 -13 L-35 -21 L-41 -19 L-41 3 Q-44 9 -44 0Z", "#a62119");
	c.translate(lookX, lookY);
	const pulse = Math.sin(t / 89);
	oval(c, 0, 0, 13.8, 13.8, "#35151c");
	oval(c, 0, 0, 12.3, 12.3, shade(c, -11, 11, "#240918", "#641421", "#ed4220", "#ffdc68"));
	glow(c, 0, 5, 16, "#ff612779");
	oval(c, 0, 0, 2.3 + pulse * 0.4, 3.2, "#210918");
	oval(c, -8, 3, 2.6, 1.3, "#fffde4");
	oval(c, 7, 5, 1.5, 1.25, "#ffec9c");
	c.restore();
	paint(c, "M-23 38 Q-14 42 -18 53 Q-22 60 -18 64 Q-13 70 -17 54 Q-16 45 -8 43 L9 43 Q18 44 17 54 Q23 61 20 50 L25 37 Q1 47 -23 38", "#a51b17");
	for (const [x, y, w] of [[-17, 43, 2.3], [0, 45, 4], [19, 40, 2], [42, -19, 1.8], [-17, 63, 1.45]]) {
		glow(c, x, y, w * 4.1, "#ff311ec9");
		oval(c, x, y, w, 1.3, "#ffd1a0");
	}
	c.restore();
}

// 缠带从眼窝伸向四个角块，再绕过角色两侧，交叉勒紧。
function bind(c, x, y, w, h, sx, sy, pull, t) {
	c.save();
	c.translate(x, y);
	c.scale(sx * w / 100, sy * h / 100);
	const bend = 28 * Math.sin(t / 146 + sx) * (1 - pull) + sy * pull * (sx * 11 - 7);
	const a = mix(0, -89, pull), b = mix(0, -36 + sy * 18, pull);
	const strand = `M${a} ${b - 8} C${a + 47} ${b + bend} 59 ${16 - bend} 89 88 L99 105 C40 86 ${a + 54} ${b + 36} ${a} ${b + 9}Z`;
	paint(c, strand, shade(c, b - 10, 102, "#50131d", "#170817", "#3d0f1c", "#160710"), "#180914", 2.4);
	paint(c, `M${a + 2} ${b - 5} C${a + 46} ${b + 4 + bend} 54 ${18 - bend} 85 85`, null, "#b4493baa", 2.5);
	paint(c, `M${a + 8} ${b + 9} Q13 ${52 + bend} 96 99`, null, "#2f101e", 4);
	c.restore();
}

function render(c, faces, source, target, firstPerson, t, width, height) {
	const cx = width / 2, cy = height / 2;
	const size = Math.min(width, height);
	const fly = ease(t, 380, 1390), open = ease(t, openAt - 40, openAt + 180);
	const shut = firstPerson ? 0 : ease(t, shutAt, closeAt);
	const back = ease(t, closeAt + 140, returnAt - 90);
	const dim = ease(t, 320, 1410) * (1 - ease(t, closeAt + 290, returnAt + 200));
	if (t < 300) return;
	c.fillStyle = "rgba(12, 2, 12," + dim * 0.31 + ")";
	c.fillRect(0, 0, width, height);
	if (firstPerson && t >= closeAt) {
		c.fillStyle = "rgba(0,0,0," + (1 - ease(t, returnAt, sealDuration)) + ")";
		c.fillRect(0, 0, width, height);
		return;
	}
	const body = Math.min(size * 0.104, 112);
	if (open < 1) {
		const arc = Math.sin(Math.PI * fly);
		const x = mix(source.x, cx, fly), y = mix(source.y, cy, fly) - arc * Math.min(source.y * 0.55, size * 0.16);
		c.save();
		c.globalAlpha = ease(t, 300, 620) * (1 - open);
		glow(c, x, y, body * 2.7, "#da12164f");
		cube(c, faces, x, y, body * (0.24 + fly * 0.76 + 0.08 * arc), 0.46 + (1 - fly) * 4.8, 0.52 - arc, -0.12 + 0.56 * arc, 2);
		c.restore();
	}

	if (open && shut < 1) {
		// 受术者正面直视巨眼，其他人能看见四角分离并扑向各自屏幕上的目标位置。
		const leap = firstPerson ? 0 : ease(t, 2180, 2910);
		const pull = firstPerson ? 0 : ease(t, 2670, 3390);
		const lunge = firstPerson ? ease(t, closeAt - 690, closeAt) : 0;
		const x = mix(cx, target.x, leap), y = mix(cy, target.y, leap) - 38 * Math.sin(Math.PI * leap);
		const recoil = Math.sin(Math.PI * ease(t, openAt + 30, openAt + 390));
		const fit = Math.min(width / 440, height / 395) * (firstPerson ? 1 : 0.71);
		const scale = fit * (0.32 + 0.68 * open + 0.08 * recoil) * (1 + 0.055 * Math.sin((t - 1710) / 630) + 0.82 * lunge);
		const tension = Math.sin(t / 33) * 0.024 * pull;
		const w = mix(scale * 163, target.w * 0.56, leap) * (1 - 0.84 * shut + tension);
		const h = mix(scale * 139, target.h * 0.52, leap) * (1 - 0.84 * shut - tension);
		c.save();
		c.globalAlpha = open * (1 - ease(shut, 0.77, 1));
		glow(c, x, y, Math.max(w, h) * 1.25, "#9e09183d");
		if (leap < 1) {
			c.save();
			c.translate(x, y);
			c.scale(scale * (1 - 0.82 * leap), scale * (1 - 0.86 * leap));
			c.globalAlpha *= 1 - ease(leap, 0.25, 0.93);
			const scan = 1 - ease(t, 1820, 2100);
			const gaze = ease(t, 1960, 2230);
			membrane(c, t, ease(t, openAt + 80, openAt + 290),
				-8 * scan + (firstPerson ? 0 : Math.sign(target.x - cx) * 13 * gaze),
				-4 * scan + (firstPerson ? 0 : Math.sign(target.y - cy) * 7 * gaze));
			c.restore();
		}
		if (leap) {
			c.save();
			c.globalAlpha *= ease(leap, 0, 0.23);
			for (const sx of [-1, 1]) {
				for (const sy of [-1, 1]) bind(c, x, y, w, h, sx, sy, pull, t);
			}
			c.restore();
		}
		for (const sx of [-1, 1]) {
			for (const sy of [-1, 1]) {
				const r = mix(28 * scale, Math.min(target.w, target.h) * 0.192, leap);
				cube(c, faces, x + sx * w, y + sy * h, r, sx * (0.31 + leap * 1.1 + shut),
					sy * (0.33 + 0.55 * leap), sx * sy * (0.43 - 0.67 * pull) + 0.13 * sy * pull, firstPerson ? 3 : sx > 0 ? 1 : 0);
			}
		}
		c.restore();
	}

	if (firstPerson) {
		c.fillStyle = "rgba(0,0,0," + ease(t, shutAt, closeAt) + ")";
		c.fillRect(0, 0, width, height);
	} else if (shut > 0.6) {
		const x = mix(target.x, source.x, back);
		const y = mix(target.y, source.y, back) - Math.sin(back * Math.PI) * Math.min(size * 0.18, source.y * 0.6, target.y * 0.6);
		const flash = ease(shut, 0.6, 1) * (1 - ease(t, closeAt, closeAt + 245));
		const radius = Math.min(body, target.w * 0.48);
		c.save();
		c.globalAlpha = ease(shut, 0.6, 1) * (1 - ease(t, returnAt - 210, returnAt));
		glow(c, x, y, radius * 2.8, "#be111884");
		cube(c, faces, x, y, radius * (1 + 0.1 * flash - 0.75 * back), 0.53 + back * 4.7, 0.43 - back * 1.5, -0.08 - back * 0.64, 2);
		c.globalAlpha *= flash;
		c.scale(1, 0.075);
		glow(c, x, y / 0.075, radius * 3.5, "#ffb194fb");
		c.restore();
	}
}

export function playPrisonRealm(player, target, sentAt) {
	if (typeof document === "undefined" || _status.over || !player?.isConnected || !target?.isConnected) return;
	// 旁观者的 game.me 也可能正好是受术者，联机以本机实际控制的座位判断。
	const firstPerson = !game.observe && (game.online && game.onlineID != null
		? game.onlineID === target.playerid : game.me === target);
	const canvas = document.createElement("canvas");
	canvas.className = "yzs-prison-realm";
	canvas.setAttribute("aria-hidden", "true");
	canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:2147483646;pointer-events:none;background:transparent";
	const c = canvas.getContext("2d");
	if (!c) return;
	// 仅校正正常范围的传输时间，设备时钟差异较大时按本地收包时间开始。
	const lag = Date.now() - sentAt;
	const start = performance.now() - (lag > 0 && lag < 500 ? lag : 0);
	const faces = [
		makeFace([[-42, -45, 0.83, -0.07], [43, -40, 0.86, 0.17], [0, 1, 0.91, -0.09], [-47, 46, 0.72, 0.1], [44, 43, 0.81, -0.17]]),
		makeFace([[-49, 0, 0.7, -0.12], [27, -25, 1.13, 0.18], [-38, 54, 0.85, -0.04]]),
		makeFace([[2, -39, 1.19, 0.08], [-11, 33, 1.06, -0.14]]),
		makeFace([]),
	];
	// 与缩放的 body 并列，使用各客户端自己的视口坐标，黑屏也覆盖菜单和手牌。
	document.documentElement.appendChild(canvas);
	let frame, hide;
	function finish() {
		cancelAnimationFrame(frame);
		clearTimeout(timer);
		hide?.cancel();
		canvas.remove();
	}
	const timer = setTimeout(finish, sealDuration + 350);
	function tick(now) {
		const t = now - start;
		if (t >= sealDuration || _status.over || !canvas.isConnected || !player.isConnected || !target.isConnected) return finish();
		try {
			const width = canvas.clientWidth, height = canvas.clientHeight;
			if (width && height) {
				const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3200000 / (width * height)));
				const w = Math.round(width * ratio), h = Math.round(height * ratio);
				if (canvas.width !== w || canvas.height !== h) {
					canvas.width = w;
					canvas.height = h;
				}
				c.setTransform(w / width, 0, 0, h / height, 0, 0);
				c.clearRect(0, 0, width, height);
				c.lineJoin = c.lineCap = "round";
				const caster = portrait(player, "yzs_Kenjaku");
				const victim = portrait(target);
				// 临时裁切武将牌，不改写头像、横置变换或调离透明度。使用同一帧时间驱动。
				if (!firstPerson && !hide && t >= shutAt) {
					const duration = sealDuration - shutAt;
					const visible = { clipPath: "inset(-50%)", opacity: getComputedStyle(target).opacity };
					const hidden = { clipPath: "inset(50%)", opacity: 0 };
					hide = target.animate([
						visible, { ...hidden, offset: (closeAt - shutAt) / duration },
						{ ...hidden, offset: (returnAt - shutAt) / duration }, visible,
					], { duration, fill: "both" });
					hide.pause();
				}
				if (hide) hide.currentTime = t - shutAt;
				render(c, faces, caster, victim, firstPerson, t, width, height);
			}
			frame = requestAnimationFrame(tick);
		} catch (error) {
			finish();
			console.warn("狱门疆特效已中止", error);
		}
	}
	frame = requestAnimationFrame(tick);
}
// #endregion

// #region 魂魄妖梦【斩妄】【半灵】
// 坐标以武将头像宽 116 为基准，定位、缩放和回收由通用特效画布负责。
// 半灵的尾巴朝运动的反方向拖曳，白色内焰随尾尖起伏。
function wisp(fx, x, y, radius, angle, t, color) {
	const { ctx, glow, star } = fx;
	ctx.save();
	ctx.translate(x, y);
	ctx.rotate(angle);
	glow(0, 0, radius * 2.65, color + "bb");
	ctx.scale(radius / 20, radius / 20);
	const wave = Math.sin(t * 12) * 10;
	const shape = "M 19 0 C 19 -17 3 -24 -14 -15 Q -41 3 -58 " + (-8 + wave)
		+ " Q -71 " + (-19 + wave) + " -94 " + (wave - 4)
		+ " C -62 " + (-16 + wave) + " -56 24 -23 16 C 0 11 -2 22 12 12 Q 19 8 19 0Z";
	paint(ctx, shape, gradient(ctx, -65, 20, -55, -15, [color + "99", "#faffff", "#fffce7"]), "#fcffffdd", 1.3);
	paint(ctx, "M 12 -8 Q 20 0 7 11 Q -1 14 -18 10 Q 1 8 12 -8", color + "71");
	star(-3, -9, 5, .25, "#ffffff", 4, .19);
	ctx.restore();
}

function petals(fx, t, count, color) {
	const { ctx, tau, star } = fx;
	ctx.save();
	ctx.globalAlpha *= fx.ease((1 - t) * 3);
	for (let i = 0; i < count; i++) {
		const a = i * 2.4 + .23, d = 10 + (1 - (1 - t) ** 2) * (48 + i * 47 % 86);
		const x = Math.cos(a) * d + 16 * Math.sin(t * 5 + i) * t;
		const y = Math.sin(a) * d + 50 * t * t;
		if (i % 3 === 1) {
			star(x, y, 2 + 4 * Math.abs(Math.cos(i + t * 6)), a + t, "#fffced", 4, .2);
			continue;
		}
		ctx.save();
		ctx.translate(x, y);
		ctx.rotate(a + t * tau * (i % 2 ? 1 : -1));
		ctx.scale(.4 + .7 * Math.abs(Math.sin(a + t * 8)), .6 + (i % 5) * .15);
		paint(ctx, "M0 6 Q-6 0 -2 -6 L0 -4 L2 -6 Q6 1 0 6", i % 2 ? color : "#fff5f4", "#ffffffab", .6);
		ctx.restore();
	}
	ctx.restore();
}

// 刀尖朝局部 +X。短刀用白鞘色缠柄，长刀用墨绿菱纹与朱绳。
function sword(ctx, length, long, t) {
	const grip = long ? 44 : 30;
	const steel = gradient(ctx, 0, 0, length, 0, long ?
		["#294854", "#8aeedd", "#f7ffff", "#599eb0", "#ddfffd"] :
		["#636594", "#ccc6ff", "#ffffff", "#a7b9df", "#ffffff"]);
	const gold = gradient(ctx, 0, -10, 0, 10, ["#a06537", "#fff4b2", "#c78537", "#fff4be"]);
	ctx.save();
	ctx.scale(length / 120, long ? 1.12 : .94);
	paint(ctx, "M0 -4 Q70 -1 120 -13 Q114 -3 99 0 Q55 8 0 5Z", steel, "#253345", 1.8);
	paint(ctx, "M0 1 Q65 4 120 -13 Q114 -3 99 0 Q55 8 0 5Z", "#faffff");
	paint(ctx, "M0 -4 Q70 -1 120 -13 Q75 -2 0 -2Z", "#baffff");
	ctx.restore();
	ctx.fillStyle = long ? "#143634" : "#fff9e8";
	ctx.strokeStyle = "#202030";
	ctx.lineWidth = 2;
	ctx.fillRect(-grip, -4, grip, 8);
	ctx.strokeRect(-grip, -4, grip, 8);
	ctx.fillStyle = long ? "#a1f4c9" : "#825881";
	for (let x = -grip + 6; x < -5; x += 7) {
		ctx.beginPath();
		ctx.moveTo(x - 3, 0);
		ctx.lineTo(x, -3);
		ctx.lineTo(x + 3, 0);
		ctx.lineTo(x, 3);
		ctx.fill();
	}
	ctx.fillStyle = gold;
	ctx.fillRect(-grip - 1, -4.5, 4, 9);
	ctx.fillRect(0, -5, 9, 10);
	paint(ctx, "M0 -14 C7 -11 1 -4 3 0 C1 7 7 11 0 14 C-9 16 -9 -15 0 -14Z", "#222535", gold, 2);
	ctx.save();
	ctx.translate(-grip, 0);
	ctx.rotate((long ? -.85 : .78) + .45 * Math.sin(t * 12));
	paint(ctx, "M0 1 Q-9 -7 -21 2 L-32 5 Q-25 1 -23 -2 Q-33 2 -37 -3 Q-28 -1 -21 -3 Q-12 -9 0 -2Z",
		long ? "#bd1832" : "#f999bb", "#fff5ba", .7);
	ctx.restore();
}

// 取真实刀尖扫过的轨迹，在内外刃之间铺出逐渐变细的刀光。
function swing(fx, t, long) {
	const { ctx, ease, glow, star } = fx;
	const length = long ? 138 : 93, color = long ? "#38ffd1" : "#c7bcff";
	const start = long ? .29 : .15, span = long ? .36 : .32;
	const pose = time => {
		const u = ease((time - start) / span), pull = ease(time / start);
		return long ?
			{ x: -69 + 32 * u, y: -5 + 30 * u, a: -.12 - .84 * pull + 1.96 * u } :
			{ x: -52 + 29 * u, y: 33 - 60 * u, a: .87 + .44 * pull - 2.55 * u };
	};
	const now = pose(t);
	const tip = (p, r) => [p.x + length * r * Math.cos(p.a - .10), p.y + length * r * Math.sin(p.a - .10)];
	const head = Math.min(t, start + span), tail = Math.max(start, t - .28);
	const points = Array.from({ length: 21 }, (_, i) => pose(tail + (head - tail) * i / 20));
	function ribbon(radius, width, fill) {
		ctx.beginPath();
		for (const p of points) ctx.lineTo(...tip(p, radius));
		for (let i = 20; i >= 0; i--) ctx.lineTo(...tip(points[i], radius - width * i / 20));
		ctx.closePath();
		ctx.fillStyle = fill;
		ctx.fill();
	}
	ctx.save();
	ctx.globalAlpha *= ease((start + span + .26 - t) / .25);
	if (t > start) {
		const trail = gradient(ctx, 0, long ? -110 : 104, 0, long ? 105 : -104, [color + "21", color + "a0", "#ffffffe0"]);
		ribbon(1, long ? .55 : .31, trail);
		ribbon(1.045, .11, color + "cc");
		ctx.shadowColor = color;
		ctx.shadowBlur = 9;
		ribbon(1, long ? .064 : .038, "#ffffff");
		ctx.shadowBlur = 0;
		ribbon(.82, .014, "#ffffffdf");
		ribbon(1.11, .011, long ? "#fff4a5" : "#ffe9fa");
		if (!long) ribbon(.67, .026, "#ffdcf6");
	}
	const [tx, ty] = tip(now, 1);
	glow(tx, ty, 32, color + "bc");
	ctx.translate(now.x, now.y);
	ctx.rotate(now.a);
	sword(ctx, length, long, t);
	star(length, -length * .1, 9 + 5 * Math.sin(t * 17), -now.a, "#ffffff", 4, .15);
	ctx.restore();

	// 刀锋掠过头像的一瞬，留下与斩击方向相同的光痕。
	const hit = (t - start - span * .52) / (1 - start - span * .52);
	if (hit < 0) return;
	ctx.save();
	ctx.globalAlpha *= ease(hit * 14) * ease((.87 - hit) * 2);
	ctx.rotate(long ? .84 : -.98);
	ctx.scale(.26 + .86 * ease(hit * 5), 1);
	glow(0, 0, 76, color + "cc");
	const w = long ? 154 : 113;
	ctx.shadowBlur = 12;
	ctx.shadowColor = color;
	paint(ctx, "M-" + w + " 0 Q-8 -10 " + w + " 0 Q22 10 -" + w + " 0", color);
	paint(ctx, "M-" + w + " 0 L0 -2.8 L" + w + " 0 L0 2.8Z", "#ffffff");
	ctx.shadowBlur = 0;
	star(0, 0, 28 * (1 - hit), .32, "#ffffff", 4, .15);
	ctx.restore();
	petals(fx, hit, long ? 26 : 18, long ? "#8bffcd" : "#ffb4d4");
}

export function playBlade(player, targets, long) {
	lib.skill.MasterSpark_yzs?.playSpellEffect?.(player, targets, long ? 1420 : 1120, (fx, t) => {
		const { ctx, ends, ease } = fx;
		// 白楼剑在身前反手上挑；楼观剑由半灵携往再用的目标，抵达时顺势下劈。
		for (const end of ends.length ? ends : [{ x: 0, y: 0 }]) {
			const fly = ease((t - .06) / .34);
			const lift = Math.min(32, Math.abs(end.x) * .12);
			const x = fly * end.x, y = fly * end.y - Math.sin(Math.PI * fly) * lift;
			ctx.save();
			ctx.translate(x, y);
			if (long && t < .54) {
				ctx.save();
				ctx.globalAlpha *= ease((.54 - t) / .16);
				const heading = Math.atan2(end.y - Math.cos(Math.PI * fly) * Math.PI * lift, end.x);
				wisp(fx, 0, 0, 19, heading, t, "#5fffc5");
				ctx.restore();
			}
			if (end.x < 0) ctx.scale(-1, 1);
			swing(fx, t, long);
			ctx.restore();
		}
	});
}

// 只画象征性的牌背，张数、花色和牌名均不取自玩家手牌。
function cardBack(fx, x, y, tilt, size, color) {
	const { ctx, glow, star } = fx;
	ctx.save();
	ctx.translate(x, y);
	ctx.rotate(tilt);
	ctx.scale(size, size);
	glow(0, 0, 43, color + "89");
	paint(ctx, "M-13 -23 H13 Q16 -23 16 -20 V20 Q16 23 13 23 H-13 Q-16 23 -16 20 V-20 Q-16 -23 -13 -23Z",
		gradient(ctx, -16, -23, 16, 23, ["#152435", "#335461", "#192235"]), color, 2);
	ctx.strokeStyle = "#fff4c8";
	ctx.lineWidth = .7;
	ctx.strokeRect(-13, -20, 26, 40);
	paint(ctx, "M0 -18 L11 0 L0 18 L-11 0Z", color + "2f", color, .9);
	for (let i = 0; i < 5; i++) {
		paint(ctx, "M0 0 Q-5 -6 0 -9 Q5 -6 0 0", color);
		ctx.rotate(fx.tau / 5);
	}
	star(0, 0, 3, 0, "#fffbd9");
	ctx.restore();
}

function exchange(fx, t) {
	const { ctx, ease, ring, glow } = fx;
	const turn = ease((t - .12) / .72), spread = ease(t / .24) * ease((1 - t) / .25);
	const a = Math.PI * turn, mint = "#7bffd8", amber = "#ffd47b";
	const orbit = angle => [Math.cos(angle) * 77 * spread, Math.sin(angle) * 37 * spread];
	ctx.save();
	ctx.rotate(-.29);
	glow(0, 0, 95, "#62f6d551");
	ring(0, 0, 77 * spread, "#fff6c578", 1, 37 * spread);
	for (const side of [0, 1]) {
		const angle = a + side * Math.PI, color = side ? amber : mint;
		const [x, y] = orbit(angle);
		const size = spread * (1 + Math.sin(angle) * .21);
		ctx.save();
		ctx.globalAlpha *= spread;
		for (let i = 0; i < 13; i++) {
			const [px, py] = orbit(angle - i * .105);
			glow(px, py, 12 - i * .75, color + "bd");
		}
		for (const dir of [-1, 1]) {
			cardBack(fx, x + 6 * dir * size, y, .27 + dir * .22 + .28 * Math.cos(angle), size, color);
		}
		ctx.restore();
	}
	// 半灵绕过两叠牌的上沿，再回到武将牌。
	const b = a * 2 - Math.PI * .6;
	wisp(fx, 81 * Math.cos(b) * spread, 65 * Math.sin(b) * spread, 16, b + Math.PI / 2, t, mint);
	ctx.restore();
}

function convert(fx, t, spirit) {
	const { ctx, ease, glow, ring, star, tau } = fx;
	const color = spirit ? "#ffb439" : "#47ffd0";
	const rise = ease(t / .37), settle = ease((t - .7) / .3);
	const phase = tau * (.86 * ease(t / .92) + .13 * t) - Math.PI / 2;
	glow(0, 0, 105 * rise, color + "93");
	ctx.save();
	ctx.scale(rise, rise);
	if (spirit) {
		// 灵：金色刻盘拨快一圈，半灵沿刻度逸出，指示额外出牌阶段。
		ring(0, 0, 62, "#fff1bc", 1.8);
		ring(0, 0, 56, "#ffc454bf", 1);
		ctx.save();
		ctx.rotate(phase);
		for (let i = 0; i < 24; i++) {
			if (i % 3) {
				ctx.fillStyle = "#ffe6a8";
				ctx.fillRect(-.8, 50, 1.6, 4);
			} else star(0, 50, 6, 0, "#fffad7", 4, .34);
			ctx.rotate(tau / 24);
		}
		paint(ctx, "M0 -2 L55 0 L0 2Z", "#fff4bd");
		ctx.restore();
	} else {
		// 人：两张青色牌背从半灵中分出，收进手牌方向。
		for (const side of [-1, 1]) {
			ctx.save();
			ctx.scale(side, 1);
			ctx.rotate(-.45 * rise);
			paint(ctx, "M0 16 Q18 -43 79 -49 Q58 -8 0 16", "#62ffd43d", "#afffe4c9");
			paint(ctx, "M0 10 Q52 -16 78 4 Q34 20 0 10", "#56ffbe7a", "#e9ffc8b0");
			ctx.restore();
			cardBack(fx, side * (38 - 12 * settle), -33 + 110 * settle, side * .41, 1.15 - .56 * settle, "#91ffdf");
		}
	}
	glow(0, 0, 40, color);
	ring(0, 0, 24, "#fff0bd", 1.4);
	ctx.fillStyle = "#14252bf0";
	ctx.fill();
	ctx.fillStyle = "#fffde5";
	ctx.font = 'bold 31px "STKaiti","KaiTi",serif';
	ctx.textAlign = "center";
	ctx.textBaseline = "middle";
	ctx.shadowBlur = 9;
	ctx.shadowColor = color;
	ctx.fillText(spirit ? "灵" : "人", 0, 1);
	ctx.restore();
	const r = rise * (spirit ? 66 + 30 * settle : 62 * (1 - settle));
	const a = spirit ? phase : Math.PI * (.5 + 2 * rise) + .31 * Math.sin(t * 8);
	wisp(fx, r * Math.cos(a), r * Math.sin(a), spirit ? 22 : 17, a + Math.PI / 2, t, color);
	if (t > .21) petals(fx, (t - .21) / .79, 16, spirit ? "#ffce62" : "#95ffdb");
}

// “灵”插入的回合可能立即换牌。只错开同一角色的画面，不阻塞出牌和摸牌事件。
const spiritUntil = new WeakMap();

export function playHalfGhost(player, kind) {
	const now = performance.now(), isExchange = kind === "exchange";
	const delay = isExchange ? Math.max(0, (spiritUntil.get(player) || 0) - now) : 0;
	if (kind === "spirit") spiritUntil.set(player, now + 940);
	const duration = isExchange ? 1080 : 1300;
	lib.skill.MasterSpark_yzs?.playSpellEffect?.(player, [], duration + delay, (fx, t) => {
		const u = (t * (duration + delay) - delay) / duration;
		if (u <= 0) return;
		if (delay) fx.ctx.globalAlpha *= fx.ease(u / .09);
		if (isExchange) exchange(fx, u);
		else convert(fx, u, kind === "spirit");
	});
}
// #endregion

// #region 漏瑚【熔火】与芙兰朵露【莱瓦汀】的手牌燃烧
// 喷流和熔滴共用抛物线轨迹。按头像到屏幕边缘的余量调整喷口方向，顶排改为向两侧铺开。
function eruptionLayout(player, fire) {
	const rect = player.node?.avatar?.getBoundingClientRect();
	const box = rect?.width && rect.height ? rect : player.getBoundingClientRect();
	const unit = Math.max(.45, Math.min(1.8, Math.min(box.width, box.height) / 116));
	const height = fire ? 164 : 92, spread = fire ? 144 : 84;
	// 当前漏瑚卡图的火山口在宽度的 17%、高度的 29% 附近。
	const x = -Math.min(39, .33 * box.width / unit), y = -.21 * box.height / unit;
	const headroom = (box.top + box.height / 2) / unit + y;
	const left = (box.left + box.width / 2) / unit + x;
	const right = window.innerWidth / unit - left;
	const h = Math.max(36, Math.min(height, headroom - 12));
	const w = spread * (1 + .45 * (1 - h / height));
	const bias = left < w * .8 ? .43 : right < w * .8 ? -.5 : -.19;
	return { x, y, h, w, bias };
}

function makeLava(layout, fire) {
	const { h, w, bias } = layout;
	const streams = [], spray = [];
	const count = fire ? 13 : 7;
	for (let i = 0; i < count; i++) {
		const side = 2 * i / (count - 1) - 1;
		streams.push({
			start: .03 + (i % 3) * .024 + (fire && i % 2 ? .14 : 0),
			life: .61 + .085 * Math.cos(4 * i),
			dx: w * (side + bias + .1 * Math.sin(4 * i)) * 1.37,
			height: h * (1 - .51 * Math.abs(side)) * (.94 + .13 * Math.sin(5 * i)),
			size: (fire ? 13 : 9) * (1.3 - .81 * Math.abs(side)),
		});
	}
	// 各客户端只需收到伤害分支，粒子的相对轨迹由序号决定。
	for (let i = 0; i < (fire ? 108 : 49); i++) {
		const side = Math.sin(2.4 * i) * (.63 + .4 * Math.cos(i));
		spray.push({
			start: .05 + (i * 37 % 97) / 97 * (fire ? .33 : .24),
			life: .38 + (i * 23 % 43) * .008,
			dx: (side + bias) * w * (.46 + (i * 7 % 17) / 11),
			height: h * (.23 + (i * 31 % 53) / 55) * (1 - .24 * Math.abs(side)),
			size: (1 + i % 5) * (i % 4 ? .4 : 1.15) * (fire ? 1.23 : 1),
			rock: i % 8 === 0,
		});
	}
	return { streams, spray };
}

function altitude(m, p) {
	return -4 * m.height * p * (1 - p) + 54 * p * p;
}

// 一股喷流由暗红外壳、橙红熔岩和灼白内芯组成，离开喷口后收成断续的熔滴。
function drawStream(fx, m, t) {
	const { ctx, ease, glow } = fx;
	const p = (t - m.start) / m.life;
	if (p <= 0 || p >= 1) return;
	const tail = Math.max(0, p - .46 + .35 * ease((p - .36) / .58));
	const r = m.size * ease(p * 9) * (1 - .74 * p);
	const x = m.dx * p, y = altitude(m, p);
	ctx.save();
	ctx.globalAlpha *= ease((1 - p) * 4);
	glow(x, y, r * 4, "#ff52009c");
	for (const [width, color] of [[1.13, "#641019"], [.99, "#fa3707"], [.7, "#ff9206"], [.3, "#ffe96f"]]) {
		ctx.fillStyle = color;
		ctx.beginPath();
		for (const dir of [-1, 1]) {
			for (let j = 0; j <= 16; j++) {
				const f = dir < 0 ? j / 16 : 1 - j / 16;
				const u = tail + (p - tail) * f;
				const tangent = Math.atan2(4 * m.height * (2 * u - 1) + 108 * u, m.dx);
				const ripple = Math.sin(33 * u - t * 26 + m.dx) + .55 * Math.cos(96 * u - 53 * t);
				const size = r * width * (1.03 - .51 * f + .33 * ripple) * (tail > 0 ? ease(f * 3) : 1);
				const d = dir * size + ripple * r * .37;
				ctx.lineTo(m.dx * u - Math.sin(tangent) * d, altitude(m, u) + Math.cos(tangent) * d);
			}
		}
		ctx.fill();
		ctx.beginPath();
		ctx.arc(x, y, width * r * .56, 0, fx.tau);
		ctx.fill();
	}
	ctx.restore();
}

function drawDrop(fx, m, t) {
	const p = (t - m.start) / m.life;
	if (p <= 0 || p >= 1) return;
	const { ctx, glow, ease } = fx;
	const x = p * m.dx, y = altitude(m, p);
	const r = m.size * (1 - .35 * p);
	ctx.save();
	ctx.translate(x, y);
	ctx.globalAlpha *= ease((1 - p) * 5);
	if (r > 1.5) glow(0, 0, r * 3.9, "#ff6100bc");
	if (m.rock) {
		ctx.rotate(11 * p + m.dx);
		ctx.scale(r, r);
		ctx.beginPath();
		ctx.moveTo(-1.15, .1);
		ctx.lineTo(-.5, -1.1);
		ctx.lineTo(.83, -.62);
		ctx.lineTo(1, .49);
		ctx.lineTo(-.25, .92);
		ctx.closePath();
		ctx.fillStyle = p < .32 ? "#b9330e" : "#351720";
		ctx.fill();
		ctx.lineWidth = .18;
		ctx.strokeStyle = "#ff5909";
		ctx.stroke();
		ctx.beginPath();
		ctx.moveTo(-.5, -1);
		ctx.lineTo(.1, -.46);
		ctx.lineTo(-.3, .08);
		ctx.lineTo(-1, .1);
		ctx.strokeStyle = "#ffbe35";
		ctx.stroke();
	} else {
		const dy = 4 * m.height * (2 * p - 1) + 108 * p;
		ctx.rotate(Math.atan2(dy, m.dx));
		const trail = Math.hypot(m.dx, dy) * .022;
		ctx.strokeStyle = p < .6 ? "#ff5b04" : "#b1280a";
		ctx.lineWidth = 2.15 * r;
		ctx.beginPath();
		ctx.moveTo(-trail, 0);
		ctx.lineTo(0, 0);
		ctx.stroke();
		ctx.fillStyle = p < .52 ? "#fff6af" : "#ffac23";
		ctx.beginPath();
		ctx.ellipse(0, 0, r * .96, r * .66, 0, 0, fx.tau);
		ctx.fill();
	}
	ctx.restore();
}

export function playEruption(player, fire) {
	if (!player?.isConnected) return;
	const layout = eruptionLayout(player, fire);
	const { streams, spray } = makeLava(layout, fire);
	lib.skill.MasterSpark_yzs?.playSpellEffect?.(player, [], fire ? 1570 : 1190, (fx, t) => {
		const { ctx, ease, glow } = fx;
		ctx.translate(layout.x, layout.y);
		const pressure = ease((.58 - t) * 4) * (.9 + .1 * Math.cos(51 * t));
		const vent = (fire ? 23 : 15) * pressure;
		// 上升的烟团和背光先画在熔岩之后。
		for (let i = 0; i < (fire ? 15 : 8); i++) {
			const u = (t - .07 - (i % 4) * .046) * 1.21;
			if (u <= 0 || u > 1) continue;
			ctx.save();
			ctx.globalAlpha *= ease(u * 6) * ease((1 - u) * 2);
			const x = (Math.sin(i * 2.4) * .64 + layout.bias) * layout.w * u;
			const y = -layout.h * (1 - (1 - u) ** 2) * (.6 + .36 * Math.cos(3 * i));
			const r = (fire ? 57 : 38) * (.35 + u);
			glow(x, y, r, "#241621d6");
			if (u < .5) glow(x, y + r * .25, r * .8, "#dc44043a");
			ctx.restore();
		}
		glow(0, -vent, 5 * vent, "#ff3300ed");
		for (const m of streams) drawStream(fx, m, t);
		for (const m of spray) drawDrop(fx, m, t);
		if (vent > 0) {
			// 沿卡图的倾斜岩口翻涌，前沿保留一圈烧红的岩壳。
			ctx.rotate(-.8);
			glow(0, 0, vent * 2.3, "#ff7000ed");
			ctx.scale(vent / 21, vent / 21);
			ctx.beginPath();
			ctx.moveTo(-19, 0);
			ctx.quadraticCurveTo(-16, -9, 3, -7);
			ctx.quadraticCurveTo(18, -8, 20, 0);
			ctx.lineTo(15, 5);
			ctx.lineTo(7, 4);
			ctx.lineTo(1, 8);
			ctx.lineTo(-12, 6);
			ctx.closePath();
			const pool = ctx.createLinearGradient(0, -6, 0, 8);
			pool.addColorStop(0, "#ff9f00");
			pool.addColorStop(.4, "#ffffae");
			pool.addColorStop(.72, "#ff8000");
			pool.addColorStop(1, "#7a150d");
			ctx.fillStyle = pool;
			ctx.fill();
			for (let i = 0; i < 5; i++) {
				const x = -12 + i * 6;
				glow(x, -3 + 1.8 * Math.sin(t * 38 + i * 2), 6, "#fffba0d9");
			}
		}
	});
}

// 牌边持续燃烧。火舌从牌底卷起，侧边留出牌名、花色和点数的位置。
function drawCardFire(ctx, time) {
	const width = 108, height = 150;
	ctx.clearRect(0, 0, width, height);
	ctx.save();
	const border = ctx.createLinearGradient(0, 0, 0, height);
	border.addColorStop(0, "#ffa82a");
	border.addColorStop(.48, "#f34007");
	border.addColorStop(1, "#ffd030");
	ctx.strokeStyle = border;
	ctx.lineWidth = 3;
	ctx.shadowColor = "#ff3b00";
	ctx.shadowBlur = 9;
	ctx.strokeRect(1, 1, width - 2, height - 2);
	ctx.strokeRect(1, 1, width - 2, height - 2);
	ctx.shadowBlur = 0;
	const heat = ctx.createLinearGradient(0, 92, 0, height);
	heat.addColorStop(0, "#ff420000");
	heat.addColorStop(.62, "#f32b0042");
	heat.addColorStop(1, "#c41d00da");
	ctx.fillStyle = heat;
	ctx.fillRect(0, 92, width, 58);

	// 火舌分层叠画，让相邻火苗的亮芯连成一片，尖端各自卷曲。
	for (const [size, color] of [[1, "#e22902cc"], [.78, "#ff7000ed"], [.54, "#ffbe15"], [.28, "#fff4a1"]]) {
		ctx.fillStyle = color;
		ctx.beginPath();
		for (let i = 0; i < 12; i++) {
			const phase = time * (5.5 + i % 3) + i * 3.6;
			const x = i * 10 + 2 * Math.cos(phase);
			const edge = Math.abs(x - 54) / 54;
			const length = (22 + 34 * edge ** 3) * (1 + .43 * Math.sin(phase) + .18 * Math.cos(phase * 1.7));
			const bend = 7 * Math.cos(phase * .8) + 3 * Math.sin(time * 4);
			const h = size * length, w = 8 + 4 * size;
			ctx.moveTo(x - w, height + 2);
			ctx.bezierCurveTo(x - w, height - h * .56, x + bend, height - h * .38, x - bend * size, height - h);
			ctx.bezierCurveTo(x + 4 - bend * size, height - h * .69, x + w + bend, height - h * .39, x + w, height + 2);
			ctx.closePath();
		}
		ctx.fill();
	}
	for (let i = 0; i < 24; i++) {
		const u = (time * (.69 + i % 4 * .13) + i * .618) % 1;
		const x = (i * 37 % 107) + Math.sin(11 * u + i) * 5;
		const y = height - 8 - u * (48 + i * 19 % 92);
		ctx.globalAlpha = Math.sin(u * Math.PI);
		ctx.fillStyle = i % 3 === 0 ? "#ff4f05" : "#fff29d";
		ctx.fillRect(x, y, 1.6, 2 + i % 3);
	}
	ctx.restore();
}

// 【熔火】和【莱瓦汀】的明置牌共用火焰。引擎重绘标签或移走实体牌时自动解绑。
// 同一客户端的所有明置牌共用一个动画循环，其他玩家未挂入手牌栏的牌不参与绘制。
if (typeof customElements !== "undefined" && !customElements.get("yzs-ronghuo-mark")) {
	const burning = new Set();
	let frame, last = 0;
	function animate(now) {
		if (now - last >= 40) {
			last = now;
			for (const mark of burning) {
				const { card, ctx, offset } = mark;
				if (card.classList.contains("glows") || card.classList.contains("infohidden")) {
					ctx.clearRect(0, 0, 108, 150);
				} else {
					drawCardFire(ctx, now / 1000 + offset);
				}
			}
		}
		frame = requestAnimationFrame(animate);
	}
	customElements.define("yzs-ronghuo-mark", class extends HTMLElement {
		connectedCallback() {
			const card = this.closest(".handcards > .card");
			const skill = this.dataset.skill || "yzs_ronghuo";
			if (!card?.hasGaintag?.("visible_" + skill) || this.parentElement !== card.node?.gaintag) return;
			this.hidden = skill === "yzs_ronghuo" && card.hasGaintag("yzs_ronghuo");
			// 同一张牌有多个燃烧标记时只画一层，移除标记后由剩余的第一个接管。
			if (this.parentElement.querySelector("yzs-ronghuo-mark") !== this) return;
			const canvas = document.createElement("canvas");
			const ctx = canvas.getContext("2d");
			if (!ctx) return;
			canvas.className = "yzs-ronghuo-fire";
			canvas.setAttribute("aria-hidden", "true");
			canvas.width = 162;
			canvas.height = 225;
			canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;border-radius:inherit;pointer-events:none;";
			ctx.scale(1.5, 1.5);
			// 放在牌图与文字之间，非 fullskin 牌的 .image 本身可能被隐藏。
			card.node.image.after(canvas);
			this.card = card;
			this.ctx = ctx;
			this.offset = burning.size * .37;
			burning.add(this);
			if (burning.size === 1) frame = requestAnimationFrame(animate);
		}
		disconnectedCallback() {
			if (!burning.delete(this)) return;
			this.ctx.canvas.remove();
			this.ctx = this.card = null;
			if (!burning.size) cancelAnimationFrame(frame);
		}
	});
}
// #endregion

// #region SCP-096【狂暴】【咆哮】
// 0 为额外回合的长吼，1、2 为连续出杀的两段咆哮。每帧约 40ms，强度按各自录音的响度归一化。
const roarProfiles = [
	[3657, [45, 73, 82, 89, 83, 80, 94, 86, 100, 100, 96, 79, 98, 70, 46, 28, 20, 12].flatMap(n => Array(5).fill(n))],
	[2717, [
		0, 9, 48, 66, 79, 84, 79, 88, 82, 55, 24, 22, 17, 16, 20, 25, 26, 29, 14, 8,
		12, 13, 12, 15, 25, 12, 24, 40, 37, 53, 38, 20, 19, 16, 12, 15, 9, 9, 6, 7,
		10, 5, 4, 4, 4, 5, 3, 3, 10, 37, 100, 90, 90, 52, 35, 19, 16, 16, 14, 14,
		5, 4, 2, 0, 0, 0, 0, 0,
	]],
	[1593, [
		2, 8, 15, 22, 71, 100, 73, 67, 67, 63, 53, 54, 50, 50, 48, 46, 45, 47, 44, 50,
		49, 52, 47, 49, 37, 43, 44, 43, 32, 47, 36, 41, 43, 40, 44, 36, 43, 43, 57, 10,
	]],
];

export function playRoar(player, variant = 0, audio) {
	if (!player?.animate) return;
	const id = "kuangbao_yzs_roar";
	// 快速连杀时只重启自己的抖动，保留横置、选中和换位等变换。
	player.getAnimations().find(anim => anim.id === id)?.cancel();
	const [duration, power] = roarProfiles[variant];
	const rest = { translate: "0% 0%", rotate: "0deg" };
	const frames = [rest];
	for (let i = 0; i < power.length; i++) {
		const strength = power[i] / 100;
		const x = (i % 2 ? -1 : 1) * (6 + 2 * Math.sin(i * 1.7)) * strength;
		const y = 4.5 * Math.sin(i * 2.37 + 0.6) * strength;
		const angle = 3.6 * Math.cos(i * 2.86) * strength;
		frames.push({ translate: x + "% " + y + "%", rotate: angle + "deg" });
	}
	frames.push(rest);
	const motion = player.animate(frames, { id, duration, composite: "add" });
	// 首次解码时 playing 可能早于实际起音，按本机音轨进度取帧。无语音时动画自行播放。
	if (audio && !audio.error) {
		motion.pause();
		const start = performance.now();
		const sync = now => {
			if (motion.playState === "idle") return;
			const time = audio.currentTime * 1000;
			if (audio.ended || time >= duration) return motion.finish();
			// 音频缺失、被拦截或中途停滞时，不让武将牌定格在倾斜状态。
			if (audio.error || now - start - time > 750) return motion.play();
			motion.currentTime = time;
			requestAnimationFrame(sync);
		};
		requestAnimationFrame(sync);
	}
	return motion;
}
// #endregion

// #region 六魂花的试炼与战败
// 游戏和本地演示共用一条时间轴。组件只处理画面，外部负责结算和播放进度。
if (typeof customElements !== "undefined" && !customElements.get("yzs-soul-orbit")) {
	customElements.define("yzs-soul-orbit", class extends HTMLElement {
		setup(avatar, scene, imageRoot, defeat, reduced = matchMedia("(prefers-reduced-motion: reduce)").matches) {
			this.setAttribute("aria-hidden", "true");
			this.style.cssText = "display:block;position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:1000000;contain:strict";
			this.defeat = defeat;
			this.reduced = reduced;
			this.releaseAt = Infinity;
			this.fadeAt = Infinity;
			// 在任何抖动开始前取一次位置。相对坐标也适用于缩放的游戏界面和演示窗口。
			const box = this.getBoundingClientRect(), src = avatar?.getBoundingClientRect();
			this.x = src?.width && box.width ? (src.left + src.width / 2 - box.left) / box.width : 0.5;
			this.y = src?.height && box.height ? (src.top + src.height / 2 - box.top) / box.height : 0.15;
			this.hearts = [];
			// 从青色开始顺时针排列。沿六张 464px 原图的共同阶梯边缘裁去黑底。
			const souls = [
				["patience", "#93f2ff"], ["justice", "#fff821"], ["kindness", "#63e838"],
				["perseverance", "#b621ff"], ["honesty", "#2145ff"], ["courage", "#ffac4c"],
			];
			for (const [name, color] of souls) {
				const heart = document.createElement("span");
				heart.style.cssText = "position:absolute;left:0;top:0;display:block;image-rendering:pixelated;will-change:transform;filter:drop-shadow(0 1px 2px #000)";
				const sprite = document.createElement("span");
				sprite.style.cssText = "position:absolute;inset:0;background:" + color + " center / 100% 100% no-repeat;clip-path:polygon(10% 0,30% 0,30% 5%,34% 5%,34% 10%,42% 10%,42% 25%,56% 25%,56% 10%,60% 10%,60% 5%,68% 5%,68% 0,84% 0,84% 5%,92% 5%,92% 10%,100% 10%,100% 59%,84% 59%,84% 75%,75% 75%,75% 84%,59% 84%,59% 100%,35% 100%,35% 84%,25% 84%,25% 75%,10% 75%,10% 59%,0 59%,0 10%,10% 10%)";
				sprite.style.backgroundImage = 'url("' + imageRoot + 'SixSouls_yzs_' + name + '_test.png")';
				sprite.style.backgroundSize = "166% 166%";
				sprite.style.backgroundPosition = "55% 55%";
				heart.appendChild(sprite);
				this.appendChild(heart);
				this.hearts.push(heart);
			}
			this.white = document.createElement("span");
			this.white.style.cssText = "position:absolute;inset:0;background:white;opacity:0;pointer-events:none";
			this.appendChild(this.white);
			// 只作用于灵魂下方的战场，保留游戏原本的缩放和滤镜。暂停后由 draw 定位，支持拖动预览。
			if (defeat && !reduced && scene.animate) {
				const frames = [];
				for (let i = 0; i <= 360; i++) {
					const u = i / 360, amp = (0.28 + u) * Math.min(1, u * 35);
					const x = Math.round(Math.sin(i * 2.47) * 7 * amp);
					const y = Math.round(Math.sin(i * 1.93) * 5 * amp);
					const hue = 360 * (u * 8 + u * u * 10);
					frames.push({
						translate: x + "px " + y + "px",
						filter: "hue-rotate(" + hue + "deg) saturate(" + (1 + Math.min(3, u * 80)) + ") contrast(" + (1 + amp * 0.22) + ")",
					});
				}
				this.camera = scene.animate(frames, { duration: 14500, fill: "both", composite: "add" });
				this.camera.cancel();
			}
		}

		draw(ms) {
			const clamp = x => Math.min(1, Math.max(0, x));
			const smooth = x => {
				x = clamp(x);
				return x * x * (3 - 2 * x);
			};
			const width = this.clientWidth, height = this.clientHeight, side = Math.min(width, height);
			const defeat = this.defeat, reduced = this.reduced;
			const fly = smooth((ms - (defeat ? 80 : 370)) / (defeat ? 1250 : 2080));
			const fan = smooth(ms / (defeat ? 480 : 660));
			const exit = clamp((ms - this.releaseAt) / 1050);
			const rush = clamp((ms - 9500) / 14500);
			const x = width * (this.x + (0.5 - this.x) * fly);
			const y = height * (this.y + (0.5 - this.y) * fly);
			const seconds = ms / 1000;
			// 试炼时从小环舒展为圆阵。战败时先在半空停留，第二声闪响后持续提速。
			let turns = defeat
				? -0.2 * (1 - fly) + 0.04 * Math.sin(seconds * 1.3) + 0.15 * smooth((ms - 7000) / 2500) + 7 * rush + 9 * rush * rush
				: -0.3 + seconds * 0.22 + 0.16 * fly;
			if (reduced) turns = seconds * 0.09;
			const radial = defeat ? 0.355 + 0.025 * Math.sin(rush * 27) : 0.282 + 0.012 * Math.sin(seconds * 2.4);
			const radius = side * (0.052 * fan + (radial - 0.052) * fly) + exit * exit * Math.hypot(width, height) * 0.65;
			const size = Math.max(14, Math.round(side * 0.047));
			for (let i = 0; i < this.hearts.length; i++) {
				const heart = this.hearts[i], angle = (turns + i / 6) * Math.PI * 2;
				const left = Math.round(x + radius * Math.cos(angle) - size / 2);
				const top = Math.round(y + radius * Math.sin(angle) - size / 2);
				if (this.size !== size) heart.style.width = heart.style.height = size + "px";
				heart.style.transform = "translate3d(" + left + "px," + top + "px,0) scale(" + (0.4 + 0.6 * fan) + ")";
				heart.style.opacity = smooth(ms / 180) * (1 - smooth((exit - 0.63) / 0.37));
			}
			this.size = size;
			if (!defeat) return;
			const white = smooth((ms - 19500) / 4050);
			const fade = smooth((ms - Math.min(this.fadeAt, 25000)) / 1500);
			if (this.camera) {
				if (ms >= 9500 && white < 1) {
					this.camera.currentTime = ms - 9500;
					this.camera.pause();
				} else if (this.camera.playState !== "idle") this.camera.cancel();
			}
			const flash = t => smooth(t / 80) * (1 - smooth((t - 80) / 410));
			this.white.style.opacity = Math.max(white * (1 - fade), reduced ? 0 : 0.86 * (flash(ms) + flash(ms - 9500)));
			if (white === 1) {
				for (const heart of this.hearts) heart.style.opacity = 0;
			}
		}

		disconnectedCallback() {
			this.camera?.cancel();
			cancelAnimationFrame(this.frame);
		}
	});
}
// #endregion

// #region 校园众人【战甲】【绿巨】
// playSpellEffect 的坐标以头像中心为原点、宽 116。靠近边缘时，略向牌桌内侧让出空间。
function suitAnchor(player, halfWidth, halfHeight) {
	const p = portrait(player);
	const unit = Math.max(.45, Math.min(1.8, p.size / 116));
	const shift = (v, radius, length) => {
		const pad = Math.min(length / 2, radius * unit);
		return (Math.max(pad, Math.min(length - pad, v)) - v) / unit;
	};
	return [shift(p.x, halfWidth, innerWidth), shift(p.y, halfHeight, innerHeight)];
}

// 每块甲片都有自己的装配轴和锁止点。坐标从躯干中心计算，左右肢体共用一套零件。
function armorParts() {
	const parts = [];
	const add = (side, at, x, y, dx, dy, shape, trim, facets, light) => {
		parts.push({ side, at, x, y, dx, dy, shape: new Path2D(shape),
			trim: new Path2D(trim), facets: new Path2D(facets), light: new Path2D(light) });
	};
	add(1, 0, 0, 0, 0, 340,
		"M-15 -53L15 -53L30 -30L18 6L23 19L14 28L0 23L-14 28L-23 19L-18 6L-30 -30Z",
		"M-14 -13L0 -3L14 -13L12 -7L0 2L-12 -7Z M-12 1L0 7L12 1L11 7L0 12L-11 7Z",
		"M-21 -10L-9 -2L-8 14L-18 8ZM21 -10L9 -2L8 14L18 8Z M-16 -54L16 -54L13 -41H-12Z",
		"M-18 13L0 18L18 13M-13 -47H13");
	for (const s of [-1, 1]) {
		add(s, .065, 17, 39, 145, 330,
			"M4 20L20 13L29 21L33 51L28 64L16 63L10 52Z",
			"M8 23L16 21L22 47L29 50L23 55L16 52Z",
			"M21 15L29 21L33 51L28 44Z M14 51L28 58L24 65L17 62Z",
			"M11 20L19 17L26 21L29 39");
		add(s, .155, 29, 79, 295, 180,
			"M14 59L22 51L32 55L37 66L35 90L45 100L45 106L21 106L18 101L21 91Z",
			"M18 59L23 55L30 58L26 64L22 64ZM33 69L33 87L29 93L28 78Z",
			"M15 62L22 68L25 96L20 101L20 89ZM21 99L36 96L45 103L44 106L21 106Z",
			"M18 57L23 53L31 56M26 70L27 87M24 99L36 98L41 101");
		add(s, .03, 41, -19, 315, -54,
			"M25 -37L43 -39L53 -9L47 3L35 0L31 -15Z",
			"M33 -31L44 -26L49 -11L43 -5L37 -8Z",
			"M26 -27L33 -22L39 -3L35 2ZM41 -4L49 -8L49 1L40 7Z",
			"M44 -25L48 -13M32 -27L37 -12");
		add(s, .205, 53, 15, 322, 84,
			"M37 3L50 -7L57 -3L62 22L66 33L62 42L52 42L46 37L47 30L41 19Z",
			"M50 -2L54 0L60 24L53 21L46 6Z M51 31L62 28L63 32L52 35Z",
			"M37 3L45 8L52 26L47 30L41 19ZM47 31L53 37L65 34L62 41L52 42L46 37Z",
			"M42 1L51 -5L55 -2L58 11M56 35L55 40M60 34L59 39");
		add(s, .105, 38, -39, 240, -212,
			"M18 -43L34 -53L46 -50L54 -39L53 -28L45 -32L32 -30Z",
			"M30 -48L36 -51L46 -47L50 -40L41 -44Z",
			"M25 -39L46 -39L53 -28L45 -32L32 -30Z",
			"M25 -45L35 -51L45 -48L51 -40");
		add(s, .24, 15, -26, 252, -130,
			"M0 -38L12 -47L30 -43L35 -34L25 -14L13 -9L0 -16Z",
			"M1 -35L14 -44L27 -41L15 -39L2 -30ZM3 -19L23 -25L16 -20L6 -15Z",
			"M17 -12L25 -25L35 -34L25 -14L13 -9L2 -15Z",
			"M3 -36L13 -45L29 -42L31 -37M8 -31L23 -35");
	}
	add(1, .31, 0, -25, 0, 320,
		"M0 -39L14 -29L0 -9L-14 -29Z", "M0 -36L11 -28L0 -12L-11 -28Z",
		"M0 -33L8 -27L0 -16L-8 -27Z", "M-11 -29L0 -37L11 -29");
	add(1, .335, 0, -63, -95, -315,
		"M-16 -69L-12 -80L-4 -84L8 -83L15 -77L17 -64L12 -50L5 -45L-5 -45L-12 -50Z",
		"M-15 -68L-10 -62L0 -59L10 -62L15 -68L12 -56L5 -49H-5L-12 -56Z",
		"M-9 -81L0 -76L9 -81L6 -71L0 -67L-6 -71Z M-14 -70L0 -65L14 -70L11 -59L0 -56L-11 -59Z",
		"M-13 -72L-10 -78L-5 -80M3 -82L10 -80L14 -75");
	return parts;
}

export function playArmor(player) {
	if (!player?.isConnected) return;
	const parts = armorParts(), [x, y] = suitAnchor(player, 70, 104);
	lib.skill.MasterSpark_yzs?.playSpellEffect?.(player, [], 2150, ({ ctx: c, glow }, t) => {
		const charge = smooth((t - .54) / .08), pulse = Math.sin(Math.PI * clamp((t - .55) / .22));
		c.translate(x, y - 10 - 3 * charge);
		glow(0, -4, 119, "#fa37007c");
		// 内衬先在关节处扣合，外层肩甲与护膝随后覆盖接缝。
		c.save();
		c.globalAlpha *= smooth((t - .19) / .16);
		for (const side of [-1, 1]) {
			c.save();
			c.scale(side, 1);
			paint(c, "M0 -47L22 -44L43 -36L49 -3L43 10L33 -6L29 -28L19 2L14 23L5 22L0 13Z", "#19192a", "#56212b");
			oval(c, 25, 56, 9, 11, "#19192a", "#652431");
			c.restore();
		}
		c.restore();
		for (const part of parts) {
			const { side, at, dx, dy, shape, trim, facets, light } = part;
			const u = (t - at) / .235;
			if (u < 0) continue;
			const fly = 1 - clamp(u), lock = Math.sin(Math.PI * clamp((u - 1) * 4));
			const a = dx * fly ** 1.55, b = dy * fly ** 1.55;
			c.save();
			c.scale(side, 1);
			c.translate(part.x + a - lock * dx * .008, part.y + b - lock * dy * .008);
			if (fly > 0) {
				const tail = gradient(c, 0, 0, dx * .31, dy * .31, ["#ffedbe", "#ff5e15b0", "#ff360000"]);
				paint(c, "M-4 -4L" + dx * .31 + " " + dy * .31 + "L4 4Z", tail);
				c.rotate(fly * (dy > 0 ? 1.6 : -1.85));
				c.scale(1 - fly * .55, 1);
			}
			c.translate(-part.x, -part.y);
			const h = part.y, k = part.x;
			paint(c, shape, gradient(c, k - 8, h - 17, k + 8, h + 17, ["#68091e", "#ff7561", "#e31d26", "#9c001b", "#420921"]), "#160e21", 1.8);
			paint(c, trim, band(c, h - 12, h + 16, ["#fff4ab", "#f2a537", "#98470e", "#ffda82"]), "#501a12", .75);
			paint(c, facets, band(c, h - 6, h + 10, ["#080e20", "#3b404d", "#110e1a"]));
			paint(c, light, null, "#ffe9bb", 1.35);
			if (lock > 0) {
				glow(k, h, lock * 28, "#fff5bf");
				for (let j = 0; j < 7; j++) {
					const angle = j * 2.4 + h, d = 14 + (u - 1) * (98 + j * 8);
					glint(c, k + d * Math.cos(angle), h + d * Math.sin(angle), 3 * lock, "#fff5ba");
				}
			}
			c.restore();
		}
		if (!charge) return;
		c.save();
		c.globalAlpha *= charge;
		const white = "#eaffff";
		paint(c, "M-13 -67L0 -62L13 -67L9 -61L0 -59L-9 -61Z M0 -32L7 -27L0 -17L-7 -27Z", white, "#29eeff", 1.2);
		c.globalCompositeOperation = "lighter";
		glow(0, -26, 19 + pulse * 25, "#33dfffaa");
		glow(0, -63, 17 + pulse * 6, "#10cfff8a");
		c.translate(0, -26);
		c.scale(1, .095);
		glow(0, 0, 25 + pulse * 110, "#bcffff99");
		c.restore();
	});
}

let roarImage;
export async function playGreenRoar(player) {
	if (!player?.isConnected) return;
	// 保留原图，在绘制时沿人物剪影裁切，让双拳伸出头像两侧。
	if (!roarImage) {
		roarImage = new Image();
		roarImage.src = lib.assetURL + "extension/一中杀/image/yzs_lvju.png";
	}
	const image = roarImage;
	try {
		await image.decode();
	} catch {
		roarImage = null;
		return;
	}
	if (!player.isConnected) return;
	const outline = new Path2D(
		"M18 111Q18 104 32 102Q34 93 49 88Q61 80 70 64Q86 44 118 45Q128 44 146 31Q162 19 193 32Q211 24 230 31" +
		"Q241 4 255 8Q290 5 290 39Q301 43 314 55Q346 55 357 75L371 98Q396 99 409 126L421 158Q432 169 437 186" +
		"Q451 197 437 204L414 211Q394 211 393 201L390 174L380 160Q362 154 357 145Q339 140 332 119Q319 118 310 135" +
		"L289 157Q334 189 337 266H260L264 250Q247 238 245 221L220 225Q207 244 184 266H125Q122 246 140 225Q154 198 185 163" +
		"L183 139L160 90Q153 97 132 96L87 99Q74 104 68 125L56 136Q23 132 18 111Z");
	// 合成剪影后单独淡化下沿，不把背后的放射光一并擦掉。
	const silhouette = document.createElement("canvas");
	silhouette.width = 474;
	silhouette.height = 266;
	const layer = silhouette.getContext("2d");
	if (!layer) return;
	paint(layer, outline, "#142805", "#ccff80", 5);
	layer.save();
	layer.clip(outline);
	layer.drawImage(image, 0, 0, 474, 266);
	layer.restore();
	layer.globalCompositeOperation = "destination-out";
	layer.fillStyle = band(layer, 156, 259, ["#00000000", "#00000060", "#000"]);
	layer.fillRect(110, 156, 240, 110);
	const [x, y] = suitAnchor(player, 103, 61);
	lib.skill.MasterSpark_yzs?.playSpellEffect?.(player, [], 1800, ({ ctx: c, glow }, t) => {
		const launch = smooth(t / .18), impact = Math.sin(Math.PI * clamp((t - .12) / .24));
		const force = launch * (1 - smooth((t - .24) / .54));
		c.translate(x + 2 * force * Math.sin(167 * t), y + 41 * (1 - launch) + 2 * force * Math.sin(214 * t));
		const size = .47 + .53 * launch + .105 * impact;
		c.scale(size, size);
		glow(0, 0, 137, "#61ff16f5");
		for (let i = 0; i < 36; i++) {
			c.save();
			c.rotate(i * tau / 36 + Math.sin(i * 39) * .06);
			const end = 68 + 23 * Math.sin(i * 7.5) + impact * 31 + Math.sin(24 * t + i) * 9;
			paint(c, "M17 -9L" + end + " 0L25 7Z", gradient(c, 24, 0, end, 0, ["#1a410b", "#beff238a", "#c7ff4000"]));
			c.restore();
		}
		c.save();
		c.scale(.486, .486);
		c.translate(-231, -127);
		c.drawImage(silhouette, 0, 0);
		c.restore();
		// 声浪从张开的嘴发出，近处粗亮，向外撕裂为断弧与碎石。
		c.translate(12, -26);
		for (let i = 0; i < 3; i++) {
			const v = (t - .14 - .145 * i) / .49;
			if (v <= 0 || v >= 1) continue;
			c.save();
			c.globalAlpha *= (1 - v) * smooth(v * 6);
			for (let j = 0; j < 7; j++) {
				const a = j * tau / 7 + .31 * i;
				const r = 7 + 137 * v ** .8 + 4 * Math.sin(j * 12);
				c.beginPath();
				c.ellipse(0, 0, r, r * .7, 0, a, a + .47 + .22 * Math.sin(j));
				c.strokeStyle = j % 2 ? "#efffb6" : "#8fff4e";
				c.lineWidth = (1 - v) * (j % 2 ? 3 : 6);
				c.stroke();
			}
			c.restore();
		}
		for (let i = 0; i < 32; i++) {
			const v = clamp((t - .11 - i % 6 * .043) * 1.7), a = i * 2.4, r = 22 + v * (93 + i % 9 * 9);
			c.save();
			c.translate(r * Math.cos(a), r * Math.sin(a) * .7 + 83 * v * v);
			c.scale(v * (1 - v) * 4, v * (1 - v) * 4);
			c.rotate(a + 7 * v);
			paint(c, "M-4 -1L0 -4L3 -2L2 5Z", i % 3 ? "#223615" : "#b5ff53", "#cfff69", .7);
			c.restore();
		}
	});
}
// #endregion

// #region 校园众人【响指】
// 移植自《朔夜》0.1.77（作者 朔夜，GPL-3.0，见扩展根目录 LICENSE）。
// 2026-12-29：保留 character/miebaFx.js 的 k=6 演出和 miebaAsh.js 的灰化。
// 不注册灭霸、装备或永久离场规则。私有作用域与独立滤镜 ID 允许两个扩展同时启用。
export const { playSnap, snapDelay } = (() => {
  // The live player and the dust share a moving, torn edge. Never move, clone or delete
  // a player node: equipment, death prevention, resurrection and other UI skins own it.
  const palette = ["#201c23", "#342f33", "#615e5e", "#89827c", "#b7b4ae", "#e4d8c2", "#ffb353"];
  const activeMasks = new WeakMap();
  // 裂边只取决于目标序号和画质，缓存常用的前八个位置。缓存不持有角色或动画节点。
  const edges = [];
  function makeEdge(index, low) {
    const key = index * 2 + Number(low);
    if (edges[key]) return edges[key];
    let seed = (index + 17) * 739;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const mask = document.createElement("canvas");
    const w = mask.width = low ? 96 : 160, h = low ? 136 : 224;
    mask.height = h * 3;
    const c = mask.getContext("2d");
    const data = c.createImageData(w, h * 3);
    const phase = random() * 6.28;
    const edge = new Float32Array(w);
    // Precompute the alpha field once, then move it by two card heights. The two
    // outer thirds guarantee a completely intact start and a completely empty end.
    for (let i = 0; i < w; i++) {
      const x = i / w;
      edge[i] = 1.18 + .64 * x + .058 * Math.sin(x * 14 + phase)
        + .025 * Math.sin(x * 33 - phase) + .018 * Math.cos(x * 72 + phase) + .047 * (random() - .5);
      for (let j = h; j < 3 * h; j++) {
        const d = j / h - edge[i];
        const noise = d < -.09 ? 0 : d > .12 ? 1 : clamp(.52 + d * 7 + 1.04 * (random() - .5));
        data.data[(j * w + i) * 4 + 3] = Math.round(255 * noise);
      }
    }
    c.putImageData(data, 0, 0);
    // PNG 编码留给浏览器的异步任务。只有切后台等情况来不及预备时，才在真正扫到该牌时兜底。
    const result = { edge, seed, mask };
    const ready = data => {
      if (result.url) return;
      result.url = "url(" + data + ")";
      result.mask = null;
      // 台词期间让浏览器解码裂边。此时不把蒙版或滤镜挂到任何武将牌上。
      const image = new Image();
      image.src = data;
      image.decode?.().catch(() => {});
    };
    if (mask.toBlob && typeof FileReader === "function") {
      mask.toBlob(blob => {
        if (result.url) return;
        if (!blob) return ready(mask.toDataURL());
        const reader = new FileReader();
        reader.onload = () => ready(reader.result);
        reader.onerror = () => { if (!result.url) ready(mask.toDataURL()); };
        reader.readAsDataURL(blob);
      });
    } else ready(mask.toDataURL());
    if (index < 8) edges[key] = result;
    return result;
  }

  createTitanAsh.prime = function* (count, low) {
    if (!smokeTexture) {
      smoke();
      yield;
    }
    for (let i = 0; i < Math.min(8, count); i++) {
      if (!edges[i * 2 + Number(low)]) {
        makeEdge(i, low);
        yield;
      }
    }
  };
  function prepareMask(url, sweepMs) {
    const mask = typeof CSS !== "undefined" && CSS.supports("mask-image", "linear-gradient(black,black)");
    const frame = (t, filter) => mask ? {
      offset: t, maskImage: url, maskSize: "100% 300%", maskRepeat: "no-repeat",
      maskPosition: "0% " + (1 - t) * 100 + "%", filter,
    } : { offset: t, opacity: 1 - t, filter };
    const frames = [
      frame(0, "grayscale(0) sepia(0) brightness(1)"),
      frame(.13, "grayscale(.44) sepia(.26) brightness(1.28)"),
      frame(.52, "grayscale(.91) sepia(.3) brightness(.72)"),
      frame(1, "grayscale(1) sepia(.38) brightness(.32)"),
    ];
    const timing = { duration: sweepMs, fill: "both", easing: "linear" };
    // 先解析关键帧，轮到这名角色时才绑定。时间仍由同一响指时钟驱动。
    if (typeof KeyframeEffect === "function" && typeof Animation === "function" && document.timeline &&
      Object.getOwnPropertyDescriptor(KeyframeEffect.prototype, "target")?.set) {
      try {
        const effect = new KeyframeEffect(null, frames, timing);
        const motion = new Animation(effect, document.timeline);
        return target => {
          effect.target = target;
          return motion;
        };
      } catch { /* 旧 WebView 只支持 Element.animate */ }
    }
    return target => {
      const motion = target.animate(frames, timing);
      motion.pause();
      return motion;
    };
  }

  let smokeTexture;
  function smoke() {
    if (smokeTexture) return smokeTexture;
    const cv = document.createElement("canvas");
    cv.width = cv.height = 96;
    const c = cv.getContext("2d");
    const p = c.createImageData(96, 96);
    for (let j = 0; j < 96; j++) for (let i = 0; i < 96; i++) {
      const x = (i - 48) / 48, y = (j - 48) / 48, q = 4 * (j * 96 + i);
      const swirl = Math.sin(9 * x + Math.cos(y * 8) * 1.7) * Math.cos(y * 7 - 3 * x);
      const grain = Math.sin(x * 41 + y * 22) * Math.cos(y * 28 + 7 * swirl);
      const l = 110 + 39 * swirl + 23 * grain;
      p.data[q] = l + 9;
      p.data[q + 1] = l;
      p.data[q + 2] = l - 7;
      p.data[q + 3] = 155 * clamp(1 - (x * x + y * y)) ** 2 * (.92 + .53 * swirl + .25 * grain);
    }
    c.putImageData(p, 0, 0);
    return smokeTexture = cv;
  }

  function makeFlakes({ edge, seed }, density, sweepMs) {
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    return Array.from({ length: density }, () => {
      const x = random(), y = random(), f = edge[Math.floor(x * edge.length)];
      const born = (.5 * (2 + y - f) + .06 * (random() - .5)) * sweepMs;
      const shade = random(), glint = shade > .951;
      return {
        x, y, born, life: 480 + random() * 560, speed: .24 + .91 * random(),
        lift: .13 + .98 * random(), phase: random() * 6.28, wobble: random() * .14,
        size: glint ? .009 : .0045 + .029 * random() ** 3, glint,
        color: palette[glint ? 6 : Math.floor(shade * 6)],
      };
    });
  }

  function disintegrate(target, index, density, low, reduced, sweepMs) {
    let motion, bindMask, rect, shape, flakes, plume, finished = false, swept = false;
    function prepare() {
      if (!shape) {
        shape = makeEdge(index, low);
        flakes = makeFlakes(shape, density, sweepMs);
        if (!reduced) plume = smoke();
      }
      if (!bindMask && shape.url && target.animate) bindMask = prepareMask(shape.url, sweepMs);
      return !!bindMask || !target.animate;
    }
    function measure() {
      // 灰化扫完或已结算死亡后，余烬从最后的牌面位置继续飘散。
      // 结算弹窗、移除角色和复活都不应把飞出的颗粒带走。
      if (rect && (swept || finished || target.classList?.contains("dead"))) return;
      if (!target.isConnected) return;
      const next = target.getBoundingClientRect();
      if (next.width && next.height) rect = next;
    }
    measure();
    function release() {
      finished = true;
      motion?.cancel();
      if (activeMasks.get(target) === release) activeMasks.delete(target);
    }
    activeMasks.get(target)?.();
    activeMasks.set(target, release);
    function draw(c, ms) {
      if (ms < 0 || !rect?.width || !rect.height) return;
      const { left, top, width: w, height: h } = rect;
      // 跳过蓄力或从后台切回来时，直接补齐尚未准备的部分。
      if (!shape) prepare();
      const { edge } = shape;
      if (!finished && !swept) {
        if (!motion && target.animate) {
          if (!bindMask) {
            shape.url ??= "url(" + shape.mask.toDataURL() + ")";
            shape.mask = null;
            bindMask = prepareMask(shape.url, sweepMs);
          }
          motion = bindMask(target);
        }
        if (motion) motion.currentTime = Math.min(ms, sweepMs);
        swept = ms >= sweepMs;
      }
      const t = clamp(ms / sweepMs), size = Math.min(w, h);
      const drift = left + w / 2 < innerWidth * .22 ? 1 : left + w / 2 > innerWidth * .78 ? -1 : .78;
      c.save();
      c.translate(left, top);
      const alpha = c.globalAlpha;
      // Fine ash curls farther than the heavier charcoal fragments.
      if (plume) for (let j = 0; j < flakes.length; j += low ? 16 : 21) {
        const f = flakes[j], a = (ms - f.born) / 960;
        if (a <= 0 || a >= 1) continue;
        const diameter = size * (.24 + .6 * a);
        const x = f.x * w + size * a * (.56 * drift + .13 * Math.cos(f.phase + a * 5));
        const y = f.y * h - size * (.35 + .68 * f.lift) * a;
        c.globalAlpha = alpha * Math.sin(Math.PI * a) * .46;
        c.drawImage(plume, x - diameter / 2, y - diameter / 2, diameter, diameter);
      }
      c.globalAlpha = alpha;
      if (t > 0 && t < 1) {
        // A thin ragged carbon band with a few still-hot points follows the mask.
        c.save();
        c.beginPath();
        c.rect(0, 0, w, h);
        c.clip();
        const dx = w / edge.length;
        for (let j = 0; j < edge.length; j++) {
          const y = h * (edge[j] - 2 + 2 * t);
          if (y < -.1 * h || y > h * 1.12) continue;
          const x = j * dx, grain = Math.sin(edge[j] * 682 + j * 11.4 + t * 51);
          c.fillStyle = "#241d20a8";
          c.fillRect(x, y - .021 * h, dx + .35, (.055 + grain * .026) * h);
          c.fillStyle = grain > .75 ? "#ffb45dc2" : "#c0af9590";
          c.fillRect(x, y - .013 * h, dx + .2, (.013 + grain * .008) * h);
        }
        c.restore();
      }
      for (const f of flakes) {
        const a = (ms - f.born) / f.life;
        if (a <= 0 || a >= 1) continue;
        const angle = f.phase + a * (5 + 4 * f.speed);
        const wind = reduced ? .14 : 1;
        const x = f.x * w + wind * size * (drift * f.speed * a ** 1.35 + Math.sin(angle) * a * f.wobble);
        const y = f.y * h - wind * size * (f.lift * a + a * f.wobble * Math.cos(angle) - .19 * a * a);
        const radius = Math.max(.72, f.size * size) * (1 - .66 * a);
        c.globalAlpha = alpha * Math.min(1, a * 18) * (1 - a * a);
        c.fillStyle = f.color;
        if (f.glint) {
          c.fillRect(x - radius * 1.5, y, radius * 2.9, radius * .84);
        } else if (low || radius < 1.1) {
          c.fillRect(x, y, 1.4 * radius, radius);
        } else {
          const u = radius * Math.cos(angle), v = radius * Math.sin(angle);
          c.beginPath();
          c.moveTo(x - u, y - v);
          c.lineTo(x - v * .8, y + u * .8);
          c.lineTo(x + u, y + v);
          c.lineTo(x + v * .25, y - u * .25);
          c.fill();
        }
      }
      c.restore();
    }
    return { prepare, measure, draw, stop: release };
  }

  function createTitanAsh(targets, low, reduced) {
    const players = Array.from(new Set(targets)).filter(t => t?.getBoundingClientRect);
    const { sweepMs, finish } = createTitanAsh.timing(targets.length);
    const density = low ? 330 : 900;
    const cards = players.map((target, i) => disintegrate(target, i, reduced ? 48 : density, low, reduced, sweepMs));
    const pending = cards.slice();
    return {
      duration: finish + 690,
      // 在台词期间每帧只准备一份素材。保持原来的响指和灰化时点。
      warm() {
        if (!pending.length) return;
        if (!reduced && !smokeTexture) {
          smoke();
          return;
        }
        const card = pending.shift();
        if (!card.prepare()) pending.push(card);
      },
      draw(c, ms, holdPosition = false) {
        // 依次扫过角色牌。只有前一张牌剩下的余烬可以与下一张重叠。
        const last = Math.min(cards.length - 1, Math.floor(ms / sweepMs));
        const first = Math.max(0, Math.floor((ms - 1100) / sweepMs) - 1);
        // 牌面和画布随镜头一起动，震动期间沿用击响前的坐标，避免重复布局和二次偏移。
        if (!holdPosition) for (let i = first; i <= last; i++) cards[i].measure();
        for (let i = first; i <= last; i++) cards[i].draw(c, ms - i * sweepMs);
      },
      stop() { for (const card of cards) card.stop(); },
    };
  }

  // 画面与主机结算共用时长。单人保留原速，多人适度加快每张牌的消散。
  createTitanAsh.timing = function (count) {
    const n = Math.max(1, count);
    const sweepMs = Math.max(560, Math.round(1510 / Math.sqrt(n)));
    return { sweepMs, finish: n * sweepMs };
  };

  // miebaFx.js：宝石、手套各关节、镜头和法阵。
  const colors = ["#b058ff", "#239aff", "#ff2544", "#30f996", "#ffdc38", "#ff812e"];
  const tau = Math.PI * 2,
    sin = Math.sin,
    cos = Math.cos,
    clamp = x => Math.max(0, Math.min(1, x));
  function circle(c, x, y, r, fill) {
    c.beginPath();
    c.arc(x, y, Math.max(.01, r), 0, tau);
    c.fillStyle = fill;
    c.fill();
  }
  const halos = new Map();
  function glow(c, x, y, r, col, a = 1) {
    const alpha = c.globalAlpha;
    if (alpha * a < .002 || r <= 0) return;
    let img = halos.get(col);
    if (!img) {
      img = document.createElement("canvas");
      img.width = img.height = 128;
      const b = img.getContext("2d");
      const g = b.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, col);
      g.addColorStop(.24, col + "88");
      g.addColorStop(1, col + "00");
      b.fillStyle = g;
      b.fillRect(0, 0, 128, 128);
      halos.set(col, img);
    }
    c.globalAlpha = alpha * a;
    c.drawImage(img, x - r, y - r, 2 * r, 2 * r);
    c.globalAlpha = alpha;
  }
  function path(c, pts, fill, stroke, w = 1, close = true) {
    c.beginPath();
    for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    if (close) c.closePath();
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = w;
      c.stroke();
    }
  }
  function metal(c, x, y, X, Y, cold = false) {
    const g = c.createLinearGradient(x, y, X, Y);
    (cold ? ["#202035", "#667086", "#f5f6ff", "#7d869e", "#252941", "#bcc4db", "#49566f"] : ["#422215", "#c88332", "#fff0ac", "#bd7d27", "#6b3818", "#f5c764", "#754123"]).forEach((s, i) => g.addColorStop([0, .16, .27, .4, .65, .87, 1][i], s));
    return g;
  }
  const facets = new Map();
  function stone(c, x, y, r, col, dim = false) {
    const key = dim ? col + ":dim" : col;
    let img = facets.get(key);
    if (!img) {
      img = document.createElement("canvas");
      img.width = img.height = 288;
      const b = img.getContext("2d");
      b.lineJoin = "round";
      if (dim) b.globalAlpha = .62;
      paintStone(b, 144, 144, 48, col);
      facets.set(key, img);
    }
    c.drawImage(img, x - r * 3, y - r * 3, r * 6, r * 6);
  }
  function paintStone(c, x, y, r, col) {
    c.save();
    c.translate(x, y);
    c.scale(.81, 1);
    glow(c, 0, 0, 3 * r, col, .6);
    const points = (s, a) => Array.from({
      length: 8
    }, (_, j) => [cos(j * tau / 8 + a) * r * s, sin(j * tau / 8 + a) * r * s]);
    const A = points(1, .39),
      B = points(.61, .15);
    path(c, A.flat(), col, "#fff9dd", r * .04);
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      path(c, [...A[i], ...A[j], ...B[j]], i > 3 ? "#ffffff77" : "#0f032566");
      path(c, [...A[i], ...B[i], ...B[j]], i % 2 ? "#ffffff40" : "#08031750");
    }
    const core = c.createRadialGradient(-r*.13,-r*.21,1,0,0,r*.8);
    core.addColorStop(0,"#ffffffbd");
    core.addColorStop(.38,col + "ae");
    core.addColorStop(1,"#1b0d33b8");
    path(c, B.flat(), core, "#ffffff99", r * .024);
    glow(c, -.25 * r, -.36 * r, .49 * r, "#ffffff", .92);
    c.rotate(-.41);
    for (const [u,v,w,h,ink] of [[-.05,-.6,.38,.078,"#fffef1c9"],[-.1,.71,.3,.042,"#fffcdfbb"]]) {
      c.beginPath();
      c.ellipse(u*r,v*r,w*r,h*r,0,0,tau);
      c.fillStyle = ink;
      c.fill();
    }
    c.restore();
  }
  const smooth = t => clamp(t) ** 2 * (3 - 2 * clamp(t));
  // The shell, the dark leather gusset underneath and the two brass pivots have separate contours.
  // Reuse vector outlines across frames. Only the local projection of each phalanx changes.
  const stamping = new Map();
  function emboss(c, d, finish, edge = null, weight = 1) {
    let form = stamping.get(d);
    if (!form) {
      form = new Path2D(d);
      stamping.set(d, form);
    }
    if (finish) {
      c.fillStyle = finish;
      c.fill(form);
    }
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = weight;
      c.stroke(form);
    }
  }
  function band(c, x, y, X, Y, stops) {
    const grad = c.createLinearGradient(x, y, X, Y);
    stops.forEach((v, i) => grad.addColorStop(i / (stops.length - 1), v));
    return grad;
  }
  // 只缓存金属零件本身。每节手指的长度、转角、明暗和遮挡顺序仍由当帧姿势决定。
  const parts = [];
  function part(c, key, paint) {
    if (!parts[key]) {
      const img = document.createElement("canvas");
      img.width = 132;
      img.height = 192;
      const b = img.getContext("2d");
      b.setTransform(3, 0, 0, 3, 66, 138);
      b.lineJoin = b.lineCap = "round";
      paint(b);
      parts[key] = img;
    }
    c.drawImage(parts[key], -22, -46, 44, 64);
  }
  function hinge(c, x, y, a, w, curl) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.scale(w / 36, .65 + .32 * curl);
    part(c, 0, hingeArt);
    c.restore();
  }
  function hingeArt(c) {
    const casing = band(c, -17, -2, 17, 0, ["#1a1018", "#764f36", "#362331", "#18141f", "#241619", "#935d2c", "#261416"]);
    emboss(c, "M-16 -4 Q-14 -11 -3 -11 Q11 -12 16 -5 L17 4 Q13 11 1 10 Q-11 10 -17 5Z", casing, "#150e15", 1.65);
    emboss(c, "M-14 -6 Q-1 -11 14 -5 M-15 -2 Q0 -7 15 -1 M-16 2 Q-1 -3 16 3", null, "#bb844b", 1.05);
    emboss(c, "M-15 -4 Q-1 -9 15 -3 M-15 0 Q0 -5 15 1", null, "#120e19", 1.5);
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      emboss(c, "M12 -4 L16 -6 Q19 -3 18 3 L15 6 L12 4Z", "#b78139", "#2f1d18", 1);
      circle(c, 15.35, 0, 2.05, "#4e2721");
      circle(c, 15, -.5, 1.1, "#ffdc87");
      c.restore();
    }
  }
  function knuckle(c, x, y, a, w, curl) {
    const turn = smooth((curl - .21) / .79);
    if (turn < .01) return;
    c.save();
    c.translate(x, y);
    c.rotate(a);
    // 弯指时甲片逐渐盖住转轴，避免中途把厚实的指节压成一条金线。
    c.globalAlpha *= smooth(turn / .53);
    c.scale(w / 36, .59 + .41 * turn);
    part(c, 1, knuckleArt);
    c.restore();
  }
  function knuckleArt(c) {
    const crown = band(c, -15, -14, 16, 0, ["#673016", "#d88b2e", "#fff4bf", "#e7ac59", "#945221", "#693117", "#efb454"]);
    const lip = band(c, 0, -14, 2, 8, ["#ffc660", "#aa6125", "#602922", "#341816"]);
    emboss(c, "M-18 5 Q-19 -9 -10 -13 Q-1 -17 9 -14 Q18 -11 18 4 L11 12 L-10 12Z", lip, "#20111b", 1.55);
    emboss(c, "M-16 1 Q-15 -9 -8 -12 Q0 -15 8 -12 Q15 -10 16 1 L10 5 L0 1 L-11 5Z", crown, "#642b14", 1.16);
    emboss(c, "M-15 -4 Q-11 -13 0 -13 Q12 -13 15 -4 M-13 5 L0 0 L13 5", null, "#ffedaf", 1.3);
    emboss(c, "M-8 0 L0 -7 L8 0 L0 -3Z", "#783613");
    emboss(c, "M-8 -1 L0 -8 L8 -1", null, "#fff9cc", 1.04);
  }
  function shell(c, x, y, a, w, len, tip, curl) {
    if (len < .3) return;
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.scale(w / 36, len / 40);
    const top = tip ? "M-16 3 L-16 -17 Q-15 -34 -8 -38 Q0 -42 8 -38 Q16 -34 16 -16 L16 3 Q8 -4 0 -3 Q-10 -3 -16 3Z" : "M-17 3 Q-19 -10 -16 -24 L-17 -32 Q-9 -38 0 -37 Q9 -38 17 -32 L16 -24 Q19 -9 17 3 Q8 -4 0 -3 Q-9 -3 -17 3Z";
    part(c, tip ? 2 : 3, b => shellArt(b, top, tip));
    if (curl > .01) {
      c.globalAlpha *= curl * .51;
      emboss(c, top, band(c, 0, -31, 0, 1, ["#fff2bb30", "#4f230730", "#1f0d15"]));
    }
    c.restore();
  }
  function shellArt(c, top, tip) {
    const side = band(c, -18, -8, 18, -13, ["#341924", "#ad692b", "#e6a751", "#ffdc86", "#7a3815", "#4c211c", "#c08437", "#6c3920"]);
    const crown = band(c, -12, -37, 8, -7, ["#8b4d1a", "#fcd880", "#fff3ba", "#d89947", "#7f401a", "#b87a30", "#64311e"]);
    const shade = band(c, -7, -37, 12, -13, ["#ffe39e", "#c18335", "#9b561f", "#551f12", "#9a5121"]);
    emboss(c, top, side, "#241318", 1.75);
    if (tip) {
      emboss(c, "M-13 -15 Q-14 -32 -5 -36 Q0 -38 5 -36 Q13 -32 13 -15 L0 -8Z", crown, "#613116", 1.05);
      emboss(c, "M0 -9 L1 -34 Q12 -29 12 -16Z", shade);
      emboss(c, "M-12 -22 Q-10 -36 0 -36 Q9 -35 12 -26 M-10 -16 L0 -10 L10 -16", null, "#fff2b2", 1.45);
      emboss(c, "M-12 -9 Q0 -15 12 -9 L10 -7 Q0 -11 -10 -7Z", "#46241c");
    } else {
      // A curved lip on each plate overlaps the articulated knuckle by a few millimetres.
      emboss(c, "M-16 -28 Q-1 -39 16 -28 L14 -24 Q0 -30 -14 -24Z", "#392124");
      emboss(c, "M-16 -32 Q0 -41 16 -32 L15 -28 Q-1 -36 -15 -28Z", crown, "#633112", .9);
      emboss(c, "M-15 -32 Q-2 -40 15 -32", null, "#fff3b6", 1.65);
      emboss(c, "M-13 -25 L0 -31 L13 -25 L12 -13 L0 -5 L-12 -13Z", crown, "#592817", 1.25);
      emboss(c, "M0 -29 L12 -24 L11 -14 L0 -6Z", shade);
      emboss(c, "M-12 -24 L0 -30 L11 -25 M-12 -14 L0 -6 L11 -13", null, "#ffe397", 1.1);
      emboss(c, "M-9 -23 L0 -27 L9 -23 L0 -24Z", "#663216");
      emboss(c, "M-13 -13 L-8 -9 L-15 -6Z M13 -13 L8 -9 L15 -6Z", "#451d1e");
      emboss(c, "M-14 -6 Q0 -13 14 -6", null, "#ebbb67", 1.2);
    }
  }
  // Draw from fingertips towards the camera. A folded fingertip disappears behind its own PIP joint.
  function digit(c, x, y, length, spread, bend, width, press = 0, flick = 0, inward = 0) {
    const nodes = [];
    const contact = press + flick;
    for (let i = 0; i < 3; i++) {
      const curl = smooth((bend - [.13, .025, 0][i]) / [.87, .94, .76][i]);
      const theta = curl * [1.09, 2.54, 3.42][i];
      // 捏合时只从中指的第一道铰链向拇指折。近节仍朝上，后两节潜入食指背面。
      // 中节向右下折到 (43, -95)，末节再落到食指近节后方 (57, -74)。
      // 松开时保留屈曲角，只缩短向掌心投影的长度，避免指尖先向上弹出。
      const angle = spread * (1 + .075 * i) - inward * i + contact * [0, 2.265, 2.56][i];
      const projection = Math.max(0, cos(theta));
      const len = length * [.462, .291, .247][i] * (i && contact
        ? projection * (1 - contact) + (i === 1 ? .89 : .77) * press : projection);
      const w = width * [1, .93, .85][i];
      nodes.push([x, y, angle, w, len, Math.max(curl, i ? .65 * contact : 0)]);
      x += sin(angle) * len;
      y -= cos(angle) * len;
    }
    for (let i = 2; i >= 0; i--) {
      const [u, v, a, w, len, curl] = nodes[i];
      if (!len) continue;
      if (i !== 2) hinge(c, u + sin(a) * len, v - cos(a) * len, a, w * .95, curl);
      shell(c, u, v, a, w, len, i === 2, curl);
      if (i === 0) knuckle(c, u + sin(a) * len, v - cos(a) * len, a, w, Math.max(curl, smooth(contact * 1.54), smooth((nodes[1][5] - .33) / .4)));
      if (i === 1 && len > 1) knuckle(c, u + sin(a) * len, v - cos(a) * len, a, w * .94, smooth((nodes[2][5] - .23) / .31) * smooth(len / 14));
    }
  }
  // 前臂的层叠护腕和掌心的日轮镶座不随手指弯曲。在两张小画布上烘好高光、刻线与暗面。
  const plates = [];
  function fixedPlate(c, key, paint) {
    if (!plates[key]) {
      const cv = document.createElement("canvas");
      cv.width = key ? 344 : 534;
      cv.height = key ? 352 : 762;
      const b = cv.getContext("2d");
      b.setTransform(3, 0, 0, 3, cv.width / 2, key ? 73 : 215);
      b.lineJoin = b.lineCap = "round";
      paint(b);
      plates[key] = cv;
    }
    const cv = plates[key];
    c.drawImage(cv, -cv.width / 6, -(key ? 73 : 215) / 3, cv.width / 3, cv.height / 3);
  }
  function bracer(c) {
    const rim = "#30151a", gilt = "#ffda90";
    const gilding = band(c,-78,65,76,98,["#40201d","#9f5630","#f6c478","#fff4d6","#db9851","#854025","#4e201c","#b06d38","#fee8b0","#97502c","#271624"]);
    const depth = band(c,-72,104,63,135,["#190e19","#673127","#c2834a","#6a3124","#261420","#52241b","#c0783d","#2a1421"]);
    emboss(c, "M-62 48 L62 49 Q55 79 79 151 Q14 187 -6 177 L-78 152 Q-54 82 -62 48Z",depth,rim,2);
    for (let n = 0; n < 4; n++) {
      c.save();
      c.translate(0, 59 + 21 * n);
      c.scale(.83 + n * .059, 1);
      emboss(c, "M-73 0 Q-25 29 0 23 Q28 24 73 -2 L77 24 Q18 49 -1 48 Q-31 45 -77 23Z",depth,rim,1.6);
      emboss(c, "M-71 2 Q-20 28 2 24 Q31 22 71 -1 L74 12 Q28 39 1 41 Q-24 40 -74 14Z",gilding,rim,1.2);
      emboss(c, "M-70 4 Q-19 30 2 26 Q29 25 71 1 M-73 14 Q-24 41 0 41 L20 37",null,"#ffedb680",1.3);
      emboss(c, "M-73 9 Q-25 35 0 34 Q29 31 72 7 M-33 31 L-24 33",null,"#55201da8",1.05);
      emboss(c, "M-72 18 Q-24 45 1 44 Q30 40 74 17",null,"#d99052",.84);
      for (const side of [-1,1]) {
        const u = 61*side, v = 12-side;
        circle(c,u,v,2.4,rim);
        circle(c,u,v+.2,1.74,"#a25e31");
        circle(c,u-.52,v-.62,.95,gilt);
      }
      c.restore();
    }
    emboss(c,"M-80 -44 L-35 -63 L22 -66 L77 -50 L83 10 Q74 61 54 73 L2 103 Q-27 94 -65 70 L-83 1Z",gilding,rim,2);
    for (const side of [-1,1]) {
      c.save();
      c.scale(side,1);
      for (let j=0; j<3; j++) {
        c.save();
        c.translate(-j*5,j*17);
        emboss(c,"M28 15 Q61 0 81 -13 L75 13 Q56 24 30 43 L7 48Z",gilding,rim,1.55);
        emboss(c,"M28 28 Q50 14 76 -4 L68 10 L26 39Z",depth);
        emboss(c,"M33 18 L78 -9 M34 33 L67 11",null,"#ffdfa1",1.1);
        c.restore();
      }
      c.restore();
    }
    emboss(c,"M-56 50 Q0 88 56 50 L42 85 L0 113 L-48 85Z",depth,rim,1.2);
    emboss(c,"M-48 70 L0 102 L47 68 L39 82 L0 108 L-41 82Z",gilding,rim,1);
  }
  function medallion(c) {
    const gold = band(c,-49,14,54,42,["#632824","#d9995d","#ffecb6","#a85826","#61271e","#dda85c","#fff0b6","#6a3323"]);
    const shade = band(c,-21,-12,26,68,["#201219","#8a4d29","#341822","#ae6b32","#412126"]);
    emboss(c,"M-53 -1 L-34 -14 L-18 -10 L0 -19 L25 -11 L35 -14 L53 -1 Q41 24 49 47 L27 70 L0 88 L-24 73 L-48 52 Q-40 19 -53 -1Z",gold,"#381612",1.6);
    emboss(c,"M-46 3 L-19 -7 L0 -13 L21 -6 L46 3 Q39 21 45 46 L0 79 L-43 49 Q-38 23 -46 3Z",shade,"#ffd78e",1.25);
    for (const side of [-1,1]) {
      c.save();
      c.scale(side,1);
      emboss(c,"M0 -14 L23 -9 L37 -16 L49 -12 L41 5 L36 25 L42 47 L29 58 L24 43 L8 61 L0 75Z",gold,"#532919",1.15);
      emboss(c,"M23 -3 L39 -8 L35 9 L38 27 L34 38 L36 47 L20 57Z",shade,"#ffeab5",1.16);
      emboss(c,"M32 4 L39 -1 M34 11 L44 8 M35 24 L45 20 M33 36 L44 37 M30 49 L43 46 M27 58 L30 63",null,"#461b15",2.3);
      emboss(c,"M32 3 L39 -2 M34 10 L44 7 M35 23 L44 19 M33 35 L44 36 M30 48 L43 45 M27 57 L30 62",null,"#ffe6a2",1.1);
      c.restore();
    }
    c.translate(0,28);
    c.scale(.868,1);
    for (const [r,ink] of [[40,"#40201a"],[39,gold],[37,"#36161c"],[36,gold]]) circle(c,0,0,r,ink);
    for (let i=0; i<32; i++) {
      c.rotate(tau/32);
      path(c,[-1.5,35,0,37.4,1.5,35],i%2 ? "#ffecac" : "#763120");
    }
  }
  function drawShell(c, bend, pinch, kick) {
    const line = "#241419";
    const plate = (p, f, w = 1.6) => path(c, p, f, line, w);
    const bronze = (x, y, w, h) => metal(c, x - w * .52, y - h * .12, x + w * .52, y + h * .12);
    const joints = [[-60, -44, 89, -.25, 32], [-23, -55, 114, -.092, 36], [17, -59, 124, .052, 37.5], [56, -52, 109, .2, 36.5]];
    const mounts = [];
    c.save();
    c.lineJoin = "round";
    const thumb = smooth((bend - .31) / .69);
    // 甲座固定在虎口下缘与掌甲的交界，两节拇指都从这里伸出。
    // 只转动指骨，拇指的时间宝石和通向腕甲的光纹始终固定在掌根。
    const tx = 80, ty = 32;
    const aligned = pinch + kick, axis = -.21553 * pinch + .69 * kick;
    const proximal = (.69 - .39 * thumb) * (1 - aligned) + axis;
    const distal = (.53 - 1.58 * thumb) * (1 - aligned) + axis;
    // 两指内收后，拇指仍沿同一直线抵住中指末端 (56.7, -74.5)。
    const len = 61 - 21 * thumb + 19 * pinch + 21 * kick,
      tip = 48 - 21 * thumb + 23 * pinch + 24 * kick;
    const webX = tx + sin(proximal) * len * .68, webY = ty - cos(proximal) * len * .68;
    path(c, [63, -26, 80, -5, webX, webY, tx, ty + 9, 56, 50], "#34212a", line, 1.8);
    plate([51, 15, 77, 4, 98, 17, 99, 34, 88, 49, 58, 64, 43, 46], bronze(71, 33, 55, 63));
    path(c, [89, 45, 63, 60, 70, 51], "#ffdc88");
    const ipx = tx + sin(proximal) * len,
      ipy = ty - cos(proximal) * len;
    shell(c, ipx, ipy, distal, 34, tip, true, thumb * .5);
    hinge(c, ipx, ipy, proximal, 38, thumb);
    shell(c, tx, ty, proximal, 41, len, false, thumb * .37);
    knuckle(c, ipx, ipy, proximal, 38, thumb * (1 - .98 * pinch - .95 * kick));
    // Four metacarpals, each with its own spread, closing speed and three projected joints.
    // From the back of the hand the index is closest to the viewer, even during release.
    for (const j of [0, 1, 2, 3]) {
      const [x, y, L, a, W] = joints[j];
      let f = clamp((bend - .053 * j) / .841);
      if (j === 2) f *= 1 - .76 * pinch;
      if (j === 3) f *= (1 - aligned) ** 2 + .03 * pinch + .11 * kick;
      const X = x * (1 + .045 * f),
        Y = y + 9 * f;
      // 食指从指根向掌心收拢，远端再轻收。中指近节稍斜，仍露出第一道关节。
      const angle = a * (1 - .84 * f) - (j === 2 ? .038 * pinch : 0);
      if (j === 3) digit(c, X, Y, L + 35 * pinch + 31 * kick, angle - .175 * pinch - .15 * kick, f, W + 4 * aligned, 0, 0, .034 * aligned);
      else if (j === 2) digit(c, X, Y, L + 6 * pinch, angle, f, W + pinch, pinch, kick);
      else digit(c, X, Y, L, angle, f, W);
      mounts[j] = [X, Y];
    }
    fixedPlate(c, 0, bracer);
    for (const [x,y] of mounts) {
      c.save();
      c.translate(x,y);
      const face = bronze(0, 1, 43, 65);
      emboss(c, "M-19 -4 L-16 -16 Q-6 -22 0 -22 L15 -17 L19 -4 Q18 9 12 27 L0 44 L-14 24Z",face,"#391918",1.4);
      emboss(c, "M-15 -14 Q0 -26 15 -14 M-16 5 L-12 22 L0 38 L12 21",null,"#ffecba",1.05);
      emboss(c, "M-10 17 L0 27 L10 17 L8 24 L0 33 L-8 23Z","#602919");
      c.restore();
    }
    fixedPlate(c, 1, medallion);
    c.restore();
    // 手背朝向观众，指节从左到右为灵魂、现实、空间、力量，拇指为时间，掌心为心灵。
    // 返回顺序仍按技能编号排列。收集、发光和飞向目标的起点共用同一组坐标。
    return [mounts[3], mounts[2], mounts[1], [tx, ty], [0, 28], mounts[0]];
  }
  // 只缓存握拳、捏合停留和弹指完成三种稳定姿势，活动的关节仍逐帧绘制。
  const shells = [], bezels = [];
  function bezel(c, x, y, r, filled) {
    const i = (r === 26 ? 2 : 0) + Number(filled);
    const size = r + 10;
    if (!bezels[i]) {
      const cv = document.createElement("canvas");
      cv.width = cv.height = 6 * size;
      const b = cv.getContext("2d");
      b.setTransform(3, 0, 0, 3, 3 * size, 3 * size);
      b.scale(.87, 1);
      const edge = (2 * r + 13) * .52;
      const lip = metal(b, -edge, -6, edge, 6);
      const well = b.createRadialGradient(0,r*.32,0,0,0,r+2);
      well.addColorStop(0, filled ? "#180e1a" : "#5a3629");
      well.addColorStop(.58,"#382027");
      well.addColorStop(.9,"#170f1a");
      well.addColorStop(1,"#7b4924");
      for (const [extra, paint] of [[9,"#2a1620"],[7.7,lip],[5.8,"#63321b"],[4.7,lip],[3,"#4e2015"],[2,"#ffe7a1"],[1,well]]) circle(b, 0, 0, r + extra, paint);
      for (let j = 0; j < 12; j++) {
        b.rotate(tau / 12);
        path(b,[-1.5,r+5,0,r+7,1.5,r+5,0,r+3],"#53281d");
        circle(b,0,r+5,.73,j%3 ? "#e19543" : "#fffcd5");
      }
      if (!filled) {
        for (let j = 0; j < 8; j++) {
          b.rotate(tau/8);
          path(b,[-.2*r,r*.77,0,r*.52,.2*r,r*.77,0,r*.61],"#ae754360");
        }
        ring(b,0,0,r*.77,"#ffc47252",.85,.75,1.83);
        ring(b,0,0,r*.44,"#0a081299",1.3);
      }
      bezels[i] = cv;
    }
    c.drawImage(bezels[i], x - size, y - size, size * 2, size * 2);
  }
  function gauntlet(c, bend, active, owned, energy, pinch = 0, kick = 0, idle = 0) {
    c.save();
    c.lineJoin = "round";
    let mounts;
    const pose = !bend && !pinch && !kick ? 3 : bend !== 1 ? -1 : !pinch && !kick ? 0 : pinch === 1 && !kick ? 1 : !pinch && kick === 1 ? 2 : -1;
    if (pose >= 0) {
      const offset = pose === 3 ? 276 : 208;
      if (!shells[pose]) {
        const img = document.createElement("canvas");
        img.width = pose ? 664 : 480;
        img.height = pose ? 816 : 640;
        const ctx = img.getContext("2d");
        ctx.setTransform(2, 0, 0, 2, offset, img.height - 376);
        ctx.imageSmoothingQuality = "medium";
        shells[pose] = { img, mounts: drawShell(ctx, bend, pinch, kick) };
      }
      const img = shells[pose].img;
      c.drawImage(img, -offset / 2, 188 - img.height / 2, img.width / 2, img.height / 2);
      mounts = shells[pose].mounts;
    } else mounts = drawShell(c, bend, pinch, kick);
    // Illuminated inlays run only from the active sockets down to the cuff.
    for (const [i, [x, y]] of mounts.entries()) {
      const sign = x < 0 ? -1 : 1;
      const rail = i === 3 ? [x, y, 53, 46, 31, 68, 0, 89, 0, 115]
        : i === 4 ? [0, y, 0, 115]
        : [x, y, x * .86, Math.max(y + 16, 1), sign * (42 + Math.abs(x) * .12), 38, sign * 31, 68, 0, 89, 0, 115];
      path(c, rail, null, "#4c280e", 3.5, false);
      path(c, rail, null, "#efbd62", 1.2, false);
      const light = active & 1 << i ? energy : owned & 1 << i ? .58*idle : 0;
      if (light > .002) {
        c.save();
        c.globalCompositeOperation = "lighter";
        c.globalAlpha *= light;
        path(c, rail, null, colors[i] + "44", 7, false);
        path(c, rail, null, colors[i], 2.5, false);
        c.restore();
      }
    }
    for (const [i, [x, y]] of mounts.entries()) {
      const on = active & 1 << i,
        has = owned & 1 << i,
        light = on ? energy : .58*idle,
        col = colors[i],
        R = i === 4 ? 26 : 12;
      bezel(c, x, y, R, !!(has || on));
      if (!has && !on) continue;
      c.save();
      if (on) c.globalAlpha *= .62 + light * .37;
      else if (idle) c.globalAlpha *= .62 + idle * .215;
      // 只让本次点亮的晶面在镶座里略微凸起，保留一圈金色的包边。
      const lift = (i === 4 ? .105 : .16) * light;
      stone(c, x, y, R * (1 + lift), col, !on && !idle);
      c.restore();
      if (light > .002) {
        c.save();
        // Six adjacent sockets need a saturated rim between the overlapping halos.
        const all = active === 63 || owned === 63 && idle > 0;
        if (all) {
          const alpha = c.globalAlpha;
          if (active !== 63) c.globalAlpha *= idle;
          c.beginPath();
          c.ellipse(x, y, .8 * R, R, 0, 0, tau);
          c.strokeStyle = col;
          c.lineWidth = R * .24;
          c.stroke();
          c.globalAlpha = alpha;
        }
        c.globalCompositeOperation = "lighter";
        c.globalAlpha *= light;
        glow(c, x, y, R * (all ? 3.85 : 3.55), col, all ? .87 : .66);
        glow(c, x, y, R * (all ? .93 : .9), "#ffffff", all ? .75 : .42);
        c.translate(x, y);
        c.rotate(.12);
        for (let j = 0; j < 4; j++) {
          const L = R * (j % 2 ? 1.48 : all ? 2.6 : 2.88);
          path(c, [0, -1.6, L, 0, 0, 1.6], "#fff4bb");
          c.rotate(Math.PI / 2);
        }
        c.restore();
      }
    }
    c.restore();
    return mounts;
  }
  function gesture(t, snap) {
    const f = smooth((t - .07) / .53);
    const pinch = snap ? smooth((t - .22) / .4) * (1 - smooth((t - .84) / .11)) : 0;
    const kick = snap ? smooth((t - .84) / .11) : 0;
    return {
      f,
      pinch,
      kick
    };
  }
  function snapPulse(t) {
    // 响指第一帧六石全亮，蓄力时只轻微起伏，弹指瞬间再到峰值。
    return Math.min(1, .94 + .035 * cos(17 * t) + .025 * (1 - smooth(t / .25)) + .105 * Math.exp(-((t - .935) ** 2) / .0019));
  }
  // 对整幅画面做轻微红青错位与失焦。色差层在游戏和手套上方，不改页面本身的缩放或滤镜。
  let snapVeilId = 0;
  function snapVeil(size, low) {
    const veil = document.createElement("div");
    veil.dataset.yzsSnapVeil = "";
    veil.setAttribute("aria-hidden", "true");
    veil.style.cssText = "position:fixed;inset:0;z-index:2147483001;pointer-events:none;transition:none;opacity:0;will-change:opacity;" +
      "background-image:linear-gradient(108deg,#ff83ac24,#ffdd8112 25%,#c9fff809 48%,#67dfff1c 76%,#af8dff26)";
    const shift = Math.max(1.5, Math.min(3.5, size / 260));
    const soft = low ? "blur(1.6px) hue-rotate(25deg)" : "blur(2.6px) saturate(1.25) hue-rotate(32deg)";
    veil.style.backdropFilter = veil.style.webkitBackdropFilter = soft;
    // 旧 WebView 和低画质保留整屏偏色和模糊，不做分通道合成。
    if (!low && globalThis.CSS?.supports?.("backdrop-filter", "url(#rgb)")) {
      const id = "yzs-snap-rgb-" + ++snapVeilId;
      veil.innerHTML = '<svg width="0" height="0" style="position:absolute">' +
        '<filter id="' + id + '" color-interpolation-filters="sRGB">' +
        '<feOffset in="SourceGraphic" dx="-' + shift + '"/>' +
        '<feColorMatrix values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="red"/>' +
        '<feOffset in="SourceGraphic" dx="' + shift + '"/>' +
        '<feColorMatrix values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0"/>' +
        '<feBlend in2="red" mode="screen"/></filter></svg>';
      veil.style.backdropFilter = "url(#" + id + ") " + soft;
    }
    return veil;
  }
  // 击响时整屏推近，白光退去时回震。和原有的页面变换叠加，不改本体的 body 缩放。
  const snapKickMs = 350;
  let screenKick;
  function prepareScreenKick(size, low) {
    const screen = document.documentElement;
    if (!screen.animate) return null;
    const distance = Math.min(18, size * .019) * (low ? .7 : 1);
    const zoom = low ? .065 : .09;
    // 毫秒、推近量、横向和纵向位移。推近留出的边距始终大于震幅。
    const frames = [
      [0, 0, 0, 0], [9, .32, -.48, .28], [32, .9, .45, -1], [66, 1, -.88, .58],
      [106, .96, 1, .32], [142, .8, -.84, -.55], [178, .48, .56, .42],
      [214, .23, -.38, .15], [250, .28, .22, -.17], [298, .075, -.08, .06],
      [snapKickMs, 0, 0, 0],
    ].map(([ms, push, x, y]) => ({
      offset: ms / snapKickMs,
      transform: "translate3d(" + x * distance + "px," + y * distance + "px,0) scale(" + (1 + zoom * push) + ")",
    }));
    let motion;
    try {
      // 捏指时先让浏览器合成整屏，停在原位，等本机响指落点再动。
      motion = screen.animate(frames, { duration: snapKickMs, composite: "add", fill: "none" });
      motion.pause();
      motion.currentTime = 0;
    } catch {
      motion?.cancel();
      return null;
    }
    screenKick?.cancel();
    const promote = !screen.style.willChange;
    if (promote) screen.style.willChange = "transform";
    function release() {
      if (screenKick !== camera) return;
      if (promote && screen.style.willChange === "transform") screen.style.willChange = "";
      screenKick = null;
    }
    const camera = {
      moving: false,
      play(elapsed) {
        if (screenKick !== camera) return;
        // 久切后台后不补震。正常掉帧仍从第一下冲击开始，灰化和结算按原时钟走。
        if (elapsed >= 2 * snapKickMs) return camera.cancel();
        try {
          motion.currentTime = Math.max(9, Math.min(16, elapsed));
          motion.play();
          camera.moving = true;
        } catch { camera.cancel(); }
      },
      cancel() {
        motion.cancel();
        release();
      },
    };
    motion.oncancel = motion.onfinish = release;
    screenKick = camera;
    return camera;
  }
  function wristAngle(f, pinch = 0, kick = 0) {
    return -.17 + .22 * f - .13 * pinch + .15 * kick;
  }
  // 保留掌宽、腕向和两轴夹角。横置的武将也走最短转角，途中手背不会被压扁。
  function handPose(from, amount, x, y, angle, scale) {
    if (!from || amount >= 1) {
      const ax = scale*cos(angle), ay = scale*sin(angle);
      return { x, y, ax, ay, bx:-ay, by:ax };
    }
    const rest = 1 - amount, start = Math.atan2(from.ay, from.ax);
    const a = start + Math.atan2(sin(angle-start), cos(angle-start)) * amount;
    const width = Math.hypot(from.ax,from.ay);
    const lean = (from.ax*from.bx + from.ay*from.by) / width * rest;
    const h = (from.ax*from.by - from.ay*from.bx) / width * rest + scale*amount;
    const w = width*rest + scale*amount;
    return {
      x:from.x*rest + x*amount, y:from.y*rest + y*amount,
      ax:cos(a)*w, ay:sin(a)*w, bx:cos(a)*lean - sin(a)*h, by:sin(a)*lean + cos(a)*h
    };
  }
  function fist(c, x, y, size, t, mask, owned, snap = false, flight = null) {
    let { f, pinch, kick } = gesture(t, snap);
    const lift = flight?.amount ?? 1;
    let idle = 0;
    let pulse = snap ? snapPulse(t) : smooth((t - .4) / .19) * (.81 + .19 * sin(t * 21));
    if (lift < 1) {
      // 从常驻握姿张开再握拳。回程先收拢拇指，回到立绘原来的六个镶座。
      const open = smooth((lift - .08) / .63);
      f = 1 - (1 - f) * open;
      pinch *= open;
      kick *= open;
      idle = 1 - open;
      pulse = .58 * idle + pulse * open;
    }
    y += size * (.08 - .115 * f + .022 * sin(f * Math.PI) - .055 * kick);
    const scale = size / 360 * (.85 + .15 * f + .07 * Math.exp(-((t - .64) ** 2) * 240));
    const pose = handPose(flight?.from, lift, x, y, wristAngle(f, pinch, kick), scale);
    if (flight) flight.pose = pose;
    const { ax, ay, bx, by } = pose;
    c.save();
    if (flight) c.globalAlpha = 1;
    c.transform(ax, ay, bx, by, pose.x, pose.y);
    glow(c, 0, 0, 202, "#100821", .94 * lift);
    const sockets = gauntlet(c, f, snap ? 63 : mask, snap ? 63 : owned, pulse, pinch, kick, idle);
    if (snap) {
      c.globalCompositeOperation = "lighter";
      glow(c, 57, -74, 16, "#ffe07c", .45 * pinch * pulse);
      glow(c, 57, -74, 104, "#fffbea", .8 * Math.exp(-((t - .935) ** 2) / .0014));
    }
    c.restore();
    if (!snap) return sockets.map(([u,v]) => [pose.x + ax*u + bx*v, pose.y + ay*u + by*v]);
  }
  function ring(c, x, y, r, col, w = 1, a = 0, len = tau) {
    c.beginPath();
    c.arc(x, y, Math.max(.1, r), a, a + len);
    c.strokeStyle = col;
    c.lineWidth = w;
    c.stroke();
  }
  function glyph(c, x, y, r, col, t, num) {
    c.save();
    c.translate(x, y);
    c.rotate(t * 2);
    ring(c, 0, 0, r, col, 1.4);
    ring(c, 0, 0, r * .95, col, .55);
    // 刻度和菱形按线宽分组，位置仍由当前半径和转角决定。
    c.beginPath();
    for (let j = 0; j < num; j++) {
      c.rotate(tau / num);
      if (j % 5) {
        c.moveTo(r * .96, 0);
        c.lineTo(r * 1.02, 0);
      } else {
        c.moveTo(r * .86, -4);
        c.lineTo(r * .92, 0);
        c.lineTo(r * .86, 4);
        c.lineTo(r * .8, 0);
        c.closePath();
      }
    }
    c.lineWidth = 1;
    c.stroke();
    c.beginPath();
    c.rotate(tau / num);
    for (let j = 0; j < num; j += 5) {
      c.moveTo(r * .96, 0);
      c.lineTo(r * 1.09, 0);
      c.rotate(5 * tau / num);
    }
    c.lineWidth = 2;
    c.stroke();
    c.restore();
  }

  // 响指解锁时按画质分批预绘手套、闪光和灰化裂边。六石和指节仍按当帧姿势绘制。
  const snapPrimed = [-1, -1];
  function* prepareSnap(count, low) {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 192;
    const c = cv.getContext("2d");
    if (!c) return;
    glow(c, 96, 96, 90, "#fff0bb");
    yield;
    for (const pose of [0, .79, 1]) {
      fist(c, 96, 96, 150, pose, 63, 63, true);
      yield;
    }
    yield* createTitanAsh.prime(count, low);
  }
  playTitan.primeSnap = function (count, low) {
    if (typeof document === "undefined" || document.hidden) return;
    const wanted = Math.min(8, Math.max(0, Number(count) || 0)), key = Number(!!low);
    if (snapPrimed[key] >= wanted) return;
    snapPrimed[key] = wanted;
    queueTitanWork(prepareSnap(wanted, !!low), () => {
      if (snapPrimed[key] === wanted) snapPrimed[key] = -1;
    });
  };
  function queueTitanWork(work, reset) {
    function schedule() {
      if (typeof requestIdleCallback === "function") requestIdleCallback(step, { timeout: 160 });
      else setTimeout(step, 24);
    }
    function step(deadline) {
      if (document.hidden) { reset?.(); return; }
      const until = performance.now() + 2;
      try {
        do {
          if (work.next().done) return;
        } while (performance.now() < until && (!deadline || deadline.timeRemaining() > 3));
      } catch (err) {
        reset?.();
        console.warn("朔夜·手套预绘", err);
        return;
      }
      schedule();
    }
    schedule();
  }
  // 只在本机连续丢帧时降低动效的像素预算，短时间内的连击沿用，避免反复试探。
  let lightUntil = 0;

  // playTitan 只保留响指分支。校园众人没有灭霸的常驻手套立绘，沿用原版无立绘的居中手势。
  function playTitan(ts, low, clock) {
    if (typeof document === "undefined" || !document.body) return;
    const canvas = document.createElement("canvas"),
      c = canvas.getContext("2d");
    if (!c) return;
    const w = innerWidth,
      h = innerHeight,
      s = Math.min(w, h);
    if (!w || !h) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const budget = 1600000, leanBudget = 860000;
    let late = 0, light = low || performance.now() < lightUntil;
    let d = Math.min(devicePixelRatio || 1, light ? 1 : 1.6, Math.sqrt((light ? leanBudget : budget) / (w * h)));
    canvas.width = Math.ceil(w * d);
    canvas.height = Math.ceil(h * d);
    canvas.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;z-index:1000000;pointer-events:none";
    // 响指在结算窗口上方独立播完，不拦截操作。
    canvas.style.zIndex = "2147483000";
    canvas.className = "yzs-snap";
    canvas.setAttribute("aria-hidden", "true");
    const ash = createTitanAsh(ts, low, reduced);
    // 按原版计时收指并闪屏，不播放灭霸的角色对白。
    const holdAt = clock.windup * .81;
    const flashMs = 360;
    // 无名杀把缩放变换放在 body 上。使用视口坐标，避免二次缩放导致命中点偏移。
    document.documentElement.appendChild(canvas);
    const veil = !reduced ? snapVeil(s, low) : null;
    let id, kick, kicked = false;
    function stop() {
      cancelAnimationFrame(id);
      clearTimeout(timer);
      ash?.stop();
      veil?.remove();
      kick?.cancel();
      canvas.remove();
    }
    const timer = setTimeout(stop, 7000 + ash.duration);
    const col = "#ffbf58", title = "响  指", captionAt = .805;
    const F = Math.min(w / (title.length + 5), Math.max(18, Math.min(38, s * .041)));
    const maxText = w;
    let captionImage;
    const start = performance.now();
    let previous = -Infinity;
    function draw(now) {
      const stamp = now;
      const age = Math.max(0, now - start),
        impact = now - clock.strike,
        z = impact < 0 ? .443 * clamp(age / clock.windup) : .443 + .557 * clamp(impact / 2200);
      if (!canvas.isConnected || impact >= ash.duration) return stop();
      // 命中信号可能在刷新时间戳之后到达，限帧只比较原始时间戳。
      const interval = stamp - previous;
      const striking = !reduced && impact >= -80 && impact < 150;
      const startKick = !reduced && !kicked && impact >= 0;
      if (document.hidden || (!startKick && interval < (low ? striking ? 15 : 31 : 10))) {
        id = requestAnimationFrame(draw);
        return;
      }
      late = !light && interval > 27 && interval < 220 ? late + 1 : 0;
      const shaking = screenKick?.moving;
      if (late >= 2 && !striking && !shaking) {
        lightUntil = performance.now() + 6000;
        light = true;
        const scale = Math.min(d, 1, Math.sqrt(leanBudget / (w * h)));
        if (scale < d) {
          d = scale;
          canvas.width = Math.ceil(w * d);
          canvas.height = Math.ceil(h * d);
        }
      }
      previous = stamp;
      if (veil && kick === undefined && (age >= 320 || startKick)) kick = prepareScreenKick(s, low);
      if (!captionImage && impact < 0 && age > 450) {
        const label = document.createElement("canvas"), scale = Math.max(1, d);
        const ctx = label.getContext("2d");
        if (ctx) {
          const half = captionHalf(ctx);
          label.width = Math.ceil((2 * half + F * 6 + 24) * scale);
          label.height = Math.ceil((F * 1.7 + 24) * scale);
          const x = label.width / (2 * scale), y = F * 1.2 + 12;
          ctx.scale(scale, scale);
          paintCaption(ctx, x, y, half);
          captionImage = { label, x, y, half, scale };
        }
      } else if (impact < 0 && age > 260) ash.warm();
      c.setTransform(d, 0, 0, d, 0, 0);
      c.clearRect(0, 0, w + 2, h + 2);
      c.globalAlpha = clamp(age / 215) * clamp((ash.duration - impact) / 450);
      c.save();
      c.globalAlpha *= 1 - .87 * smooth(impact / 460);
      c.fillStyle = "#0a071ac9";
      c.fillRect(0, 0, w, h);
      c.restore();
      c.globalCompositeOperation = "lighter";
      const r = Math.min(128, s * .18);
      const x = w / 2,
        y = h * .45,
        b = clamp(impact / 1160);
      const elapsed = now - clock.soundAt;
      const phase = veil ? clamp(elapsed / flashMs) : 0;
      const amount = smooth(phase / .17) * (1 - smooth((phase - .53) / .47));
      if (amount > 0) {
        if (!veil.isConnected) document.documentElement.appendChild(veil);
        // 先回落白光，再让全屏色差和失焦一起收回。
        veil.style.opacity = amount;
        const white = .955 * (1 - smooth((phase - .32) / .35));
        veil.style.backgroundColor = "rgba(255,255,255," + white + ")";
      } else if (veil && !veil.isConnected && age >= holdAt && impact < -100) {
        // 定姿时用低于 1/255 的透明度预热一帧全屏滤镜，不提前涂白。
        veil.style.opacity = ".003";
        document.documentElement.appendChild(veil);
      } else if (veil?.isConnected) {
        if (phase >= 1) veil.remove();
        else veil.style.opacity = "0";
      }
      if (z < .64) {
        c.save();
        c.globalAlpha *= clamp((.64 - z) * 6);
        if (amount > 0) {
          // 整屏推近时，手套和法阵只做小幅独立回摆。
          const roll = sin(tau * phase) * amount;
          c.translate(x + s * .015 * roll, y - s * .012 * amount);
          c.rotate(-.055 * roll);
          c.scale(1 + .06 * amount, 1 + .06 * amount);
          c.translate(-x, -y);
        }
        for (let j = 0; j < 6; j++) {
          const a = j * tau / 6 + (reduced ? 0 : z * 3),
            R = reduced ? 0 : s * .39 * (1 - clamp(z / .44)) ** 1.3;
          const X = x + cos(a) * R,
            Y = y + sin(a) * R;
          glow(c, X, Y, r * .85, colors[j], .7);
          if (!reduced && z < .43) stone(c, X, Y, r * .13, colors[j]);
          ring(c, x, y, s * (.28 + b * .65), colors[j], 2, a, .98);
        }
        glyph(c, x, y, s * (.26 + b * .68), col, -z, 120);
        const flash = reduced ? 0 : Math.exp(-((impact / 83) ** 2));
        // Keep the white shock behind the hand so all six colours survive the flash.
        glow(c, x, y, s * .8, "#fff0bb", flash);
        c.save();
        c.globalAlpha *= flash;
        path(c, [x - w * .48, y, x, y - 4, x + w * .48, y, x, y + 4], "#fff2bc");
        c.restore();
        if (z < .52 && impact < 304) {
          c.save();
          // 弹开约 27ms 后才进入可复用的定姿。避开活动指节和渐变甲片的半透明重绘，
          // 待定姿后再淡出，仍在响指后 304ms 收尾。台词和击响时点不变。
          c.globalAlpha = 1 - smooth((impact - 34) / 270);
          c.globalCompositeOperation = "source-over";
          // Hold the middle finger against the thumb until the last syllable has ended.
          const pose = .79 * clamp(age / holdAt) + .145 * clamp((impact + 98) / 98) + .065 * clamp(impact / 115);
          fist(c, x, y, s * .51, reduced ? impact < 0 ? .79 : 1 : pose, 63, 63, true);
          c.restore();
        }
        c.restore();
      }
      if (b > 0 && b < 1 && !reduced) {
        const wave = b ** .65 * Math.hypot(w, h) * .66;
        ring(c, x, y, wave, "#ffdc95", 1.6);
        ring(c, x, y, wave * .98, "#efa15345", 10);
      }
      c.globalCompositeOperation = "source-over";
      if (impact >= 0) {
        ash.draw(c, impact, shaking);
        if (startKick) {
          kicked = true;
          kick?.play(impact);
        }
      }
      if (impact >= 0) {
        const half = captionImage?.half ?? captionHalf(c);
        const x = w / 2, y = h * captionAt;
        if (captionImage) {
          const { label, scale } = captionImage;
          c.drawImage(label, x - captionImage.x, y - captionImage.y, label.width / scale, label.height / scale);
        } else paintCaption(c, x, y, half);
      }
      id = requestAnimationFrame(draw);
    }
    function captionHalf(c) {
      c.font = "bold " + F + "px STKaiti, KaiTi, serif";
      return Math.min(maxText, c.measureText(title).width) / 2;
    }
    function paintCaption(c, x, y, half) {
      c.textAlign = "center";
      c.font = "bold " + F + "px STKaiti, KaiTi, serif";
      c.shadowColor = "#000";
      c.shadowBlur = 6;
      const g = c.createLinearGradient(x, y - F, x, y + 3);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(1, col);
      c.fillStyle = g;
      c.fillText(title, x, y, maxText);
      c.shadowBlur = 0;
      const offset = half + F * .55;
      for (const side of [-1, 1]) path(c, [x + side * offset, y - F * .36, x + side * (offset + F * .5), y - F * .42, x + side * (offset + F * 2.25), y - F * .36, x + side * (offset + F * .5), y - F * .3], col);
    }
    id = requestAnimationFrame(draw);
    return stop;
  }

  // miebaVoice.js 的完整蓄力时长、捏指间隔、击响峰值和结算余量。各端以本机时钟计时。
  const windup = 1944, soundAt = windup + 120, strike = soundAt + 62;
  function snapDelay(count) {
    return strike + createTitanAsh.timing(count).finish + 40;
  }
  function playSnap(player, victims) {
    if (!player?.isConnected || !ui.arena?.isConnected) return;
    const targets = [...victims, player], low = !!lib.config.low_performance;
    playTitan.primeSnap(targets.length, low);
    const start = performance.now();
    return playTitan(targets, low, { windup, soundAt: start + soundAt, strike: start + strike });
  }
  return { playSnap, snapDelay };
})();
// #endregion
