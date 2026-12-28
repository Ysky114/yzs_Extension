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
