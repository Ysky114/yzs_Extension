// 游戏和本地演示共用一条时间轴。组件只处理画面，外部负责结算和播放进度。
if (!customElements.get("yzs-soul-orbit")) {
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
