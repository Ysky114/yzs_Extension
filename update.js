import { lib, game, ui, get, ai, _status } from "../../noname.js";
import { checkVersion, createProgress } from "../../noname/library/update.js";

const REPO = "https://raw.githubusercontent.com/Ysky114/yzs_Extension/refs/heads/main";
const SOURCES = ["https://proxy.aestarin.com/", "", "https://gh-proxy.com/", "https://hk.gh-proxy.com/", "https://tvv.tw/"];
const EXT_DIR = "extension/一中杀";
const isCodeFile = file => /\.(?:[cm]?js|css|json|html)$/i.test(file);
const isDevelopmentFile = file => /(^|\/)(?:tests?|node_modules|\.git|\.github)(\/|$)|\.(?:test|spec)\.[cm]?js$/i.test(file);

async function sha1(data) {
	const digest = await crypto.subtle.digest("SHA-1", data);
	return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

function validateManifest(manifest) {
	if (typeof manifest?.version !== "string" || !manifest.files || typeof manifest.files !== "object" || Array.isArray(manifest.files) || !manifest.files["extension.js"]) {
		throw new Error("更新清单格式不正确");
	}
	for (const [file, hash] of Object.entries(manifest.files)) {
		if (file.split("/").some(part => !part || part === "." || part === "..") || /[\\:?#]/.test(file) || !/^[a-f0-9]{40}$/i.test(hash)) {
			throw new Error(`更新清单中的文件信息不正确：${file}`);
		}
	}
}

async function writeUpdateFile(file, data) {
	const fullPath = `${EXT_DIR}/${file}`;
	const parts = fullPath.split("/");
	const name = parts.pop();
	let current = "";
	for (const part of parts) {
		current += (current ? "/" : "") + part;
		if (await game.promises.checkDir(current) !== 1) await game.promises.createDir(current);
	}
	await game.promises.writeFile(data, parts.join("/"), name);
}

async function downloadUpdateFile(file, hash, preferred) {
	const sources = [preferred, ...SOURCES.filter(source => source !== preferred)];
	let lastError;
	for (const source of sources) {
		const controller = new AbortController();
		const timeout = setTimeout(() => controller.abort(), 120000);
		try {
			const url = `${source}${REPO}/${file.split("/").map(encodeURIComponent).join("/")}`;
			const response = await fetch(url, { cache: "no-store", signal: controller.signal });
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			const data = await response.arrayBuffer();
			if (await sha1(data) !== hash.toLowerCase()) throw new Error("文件校验失败，更新源可能尚未同步");
			return data;
		} catch (error) {
			lastError = error;
			console.warn(`下载失败，尝试其他源：${file}`, error);
		} finally {
			clearTimeout(timeout);
		}
	}
	throw new Error(`${file}：${lastError?.message || "下载失败"}`);
}

// 先取齐并校验全部代码，所有下载成功后才替换；入口和清单最后写入。
// 大型图片、音频逐个落盘，避免将整包资源同时保留在内存中。
async function installUpdateFiles(files, manifest, source, progress) {
	const staged = new Map();
	for (let i = 0; i < files.length; i++) {
		const file = files[i];
		progress.setFileName(`正在下载并校验：${file}`);
		const data = await downloadUpdateFile(file, manifest.files[file], source);
		if (isCodeFile(file)) staged.set(file, data);
		else await writeUpdateFile(file, data);
		progress.setProgressValue(i + 1);
		await new Promise(resolve => setTimeout(resolve, 200));
	}
	const ordered = [...staged.keys()].filter(file => file !== "extension.js");
	if (staged.has("extension.js")) ordered.push("extension.js");
	ordered.push("manifest.json");
	staged.set("manifest.json", JSON.stringify(manifest, null, 2));
	const backups = new Map();
	for (const file of ordered) {
		backups.set(file, await game.promises.checkFile(`${EXT_DIR}/${file}`) === 1 ? await game.promises.readFile(`${EXT_DIR}/${file}`) : null);
	}
	const attempted = [];
	try {
		for (const file of ordered) {
			progress.setFileName(`正在安装：${file}`);
			// 写入失败时也可能已经截断文件，因此当前文件也要恢复。
			attempted.push(file);
			await writeUpdateFile(file, staged.get(file));
		}
	} catch (error) {
		const failed = [];
		for (const file of attempted.reverse()) {
			try {
				const oldData = backups.get(file);
				if (oldData !== null) await writeUpdateFile(file, oldData);
				else if (await game.promises.checkFile(`${EXT_DIR}/${file}`) === 1) await game.promises.removeFile(`${EXT_DIR}/${file}`);
			} catch (restoreError) {
				failed.push(file);
				console.error(`恢复旧文件失败：${file}`, restoreError);
			}
		}
		throw new Error(failed.length ? `安装失败，以下文件无法恢复，请重新安装扩展：${failed.join("、")}；${error.message}` : `安装失败，已恢复更新前的代码：${error.message}`);
	}
}

async function fetchUpdateManifest() {
	const sources = SOURCES;
	const preferred = sources[lib.config.extension_一中杀_update_source] ?? "";
	const controllers = [];

	async function request(source) {
		const controller = new AbortController();
		controllers.push(controller);
		const timeout = setTimeout(() => controller.abort(), 8000);
		try {
			const response = await fetch(`${source}${REPO}/manifest.json`, { cache: "no-store", signal: controller.signal });
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			const manifest = await response.json();
			validateManifest(manifest);
			return { source, manifest };
		} finally {
			clearTimeout(timeout);
		}
	}

	// 首选源独享前 400 毫秒；若提前失败，其他源立即加入竞速。
	const first = request(preferred);
	let headStartTimer;
	try {
		const headStart = new Promise(resolve => { headStartTimer = setTimeout(resolve, 400); });
		const earlyResult = await Promise.race([first.catch(() => null), headStart]);
		if (earlyResult) return earlyResult;

		const backups = sources.filter(source => source !== preferred).map(request);
		return await Promise.any([first, ...backups]);
	} finally {
		clearTimeout(headStartTimer);
		for (const controller of controllers) controller.abort();
	}
}

// ============ 提取出的核心更新逻辑 ============
async function performUpdate(isManual, localVersion) {
	// 网络状态检查（手动才弹窗）
	if (_status.connectMode && isManual) {
		throw new Error("联机状态下无法更新");
	}
	if (!window.navigator.onLine && isManual) {
		throw new Error("断网状态下无法检查更新，请检查网络连接");
	}
	// 自动更新时，若本次会话已检查过则跳过（此时外部应已 return）
	if (!isManual && sessionStorage.yzs_check) return;

	let picked;
	try {
		picked = await fetchUpdateManifest();
	} catch (e) {
		console.warn("所有更新源均未能获取清单", e);
		const msg = '清单文件获取失败，请检查网络连接';
		throw new Error(msg);
	}
	const { source, manifest: m } = picked;
	console.log(`使用${source || '直连'}源获取清单成功`);

	// 先比较版本，再检查哈希，避免本地开发版被仓库旧版覆盖。
	// checkVersion 按数字分段比较（0.98.11 > 0.98.6），相同版本仍允许修复文件。
	if (checkVersion(localVersion, m.version) > 0) {
		sessionStorage.yzs_check = true;
		if (isManual) alert(`本地《一中杀》版本 ${localVersion} 高于仓库版本 ${m.version}，已跳过更新`);
		return;
	}

	// 比对文件
	const entries = Object.entries(m.files);
	const onlyCode = lib.config.extension_一中杀_update_method;
	let updateFiles = [];

	for (let i = 0; i < entries.length; i += 5) {
		const batch = entries.slice(i, i + 5);
		await Promise.all(batch.map(async ([f, h]) => {
			if (isDevelopmentFile(f)) return;
			if (onlyCode && !isCodeFile(f)) return;
			const path = `extension/一中杀/${f}`;
			if (await game.promises.checkFile(path) !== 1) {
				updateFiles.push(f);
				return;
			}
			try {
				const localHash = await sha1(await game.promises.readFile(path));
				if (localHash !== h.toLowerCase()) updateFiles.push(f);
			} catch {
				updateFiles.push(f);
			}
		}));
	}

	// 标记已检查（自动更新不会再次弹窗）
	sessionStorage.yzs_check = true;

	if (updateFiles.length === 0) {
		if (isManual) alert('已经是最新版本，无需更新');
		return;
	}

	if (!confirm(`《一中杀》发现新版本 ${m.version}\n${updateFiles.length}个文件需更新，是否继续？\n更新说明:\n${m.update || '无'}`)) return;

	// 开始下载与清理
	let prog = createProgress("更新 一中杀 扩展", updateFiles.length);

	try {
		await installUpdateFiles(updateFiles, m, source, prog);

		// 清理旧文件
		const clean = async (path, pre = '') => {
			const [dirs, files] = await game.promises.getFileList(path);
			let list = files.map(file => pre ? `${pre}/${file}` : file);
			for (const d of dirs) list = list.concat(await clean(`${path}/${d}`, pre ? `${pre}/${d}` : d));
			return list;
		};

		const fList = (await clean("extension/一中杀")).filter(file => {
			if (file === "manifest.json") return false;
			if (isDevelopmentFile(file)) return false;
			if (m.files[file]) return false;
			if (onlyCode && !isCodeFile(file)) return false;
			return true;
		});

		if (fList.length) {
			const cleanProg = createProgress("清理文件", fList.length);
			for (let i = 0; i < fList.length; i++) {
				cleanProg.setProgressValue(i + 1);
				try {
					await game.promises.removeFile(`extension/一中杀/${fList[i]}`);
				} catch (e) {
					console.warn(`清理文件失败: ${fList[i]}`, e);
				}
			}
			cleanProg.remove();
		}
		localStorage.yzs_clean = true;

		prog.remove();
		alert('更新完成！（将自动重启）');
		game.reload();
	} catch (e) {
		// 出现异常时确保进度条关闭
		if (prog) prog.remove();
		// 自动检测也必须告知已确认更新的玩家下载失败，不能只写控制台。
		if (!isManual) alert(`《一中杀》更新失败：${e.message}\n请稍后使用“检查更新”重试。`);
		throw e;  // 重新抛出，让外部调用者处理
	}
}


// ============ 导出主函数 ============
let autoUpdateQueue = Promise.resolve();
export default async (b, localVersion = lib.extensionPack["一中杀"]?.version) => {

	if (b) {
		// ===== 手动更新：强制获取锁，执行核心逻辑 =====
		game.importedPack = true;
		try {
			await performUpdate(true, localVersion);
		} catch (e) {
			console.warn(e);
			alert(`《一中杀》更新失败：${e.message}\n请稍后使用“检查更新”重试。`);
			throw e;
		} finally {
			game.importedPack = false;
		}
	} else {
		// ===== 自动更新：排队、等待锁，执行核心逻辑 =====
		async function doAutoUpdate() {
			if (sessionStorage.yzs_check) return;      // 本次会话已检查过

			// 等待其他更新释放锁
			if (game.importedPack) {
				await new Promise(resolve => {
					const check = () => {
						if (!game.importedPack) resolve();
						else setTimeout(check, 300);
					};
					check();
				});
			}

			game.importedPack = true;
			try {
				await performUpdate(false, localVersion);
			} finally {
				game.importedPack = false;
			}
		}

		autoUpdateQueue = autoUpdateQueue.then(() => doAutoUpdate()).catch(error => console.warn("《一中杀》自动更新失败", error));
		await autoUpdateQueue;
		// 注意：自动更新完成或出错后不需要再 return，函数自然结束
	}
};
