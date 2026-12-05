import { openRecordView } from "./recordView.js";
import { parseGefuRecords, mergeLegacySnapshots, legacyCategories } from "./recordLegacy.js";
import { save as persistConfig } from "../../../noname/util/config.js";

const KEY = "extension_一中杀_records_v1";
const SESSION_KEY = "extension_一中杀_record_session";
const outcomes = new Set(["win", "loss", "draw", "unknown"]);
const cleanText = value => String(value || "").replace(/<[^>]*>/g, "");
export const normalizeSearch = value => cleanText(value).normalize("NFKD").replace(/[\u0300-\u036f\s·'’_-]/g, "").toLowerCase();

// 昵称、当前操控视角和人物牌名称都可能改变；记录始终绑定开局本体。
export function recordOwner(player) {
	const seen = new Set();
	while (player && !seen.has(player)) {
		seen.add(player);
		const owner = player._trueMe || player.storage?.OnionCells_yzs_source || player._source || player.jifengbaoxiang_yzs || player.ciyuanzhimen_yzs;
		if (!owner || owner === player) break;
		player = owner;
	}
	return player;
}

export function isRecordSummon(player) {
	return !!(player._noCheckResult || player._yzsSharedVictory || player._yzsNeutral ||
		player.isNoPlayer_OnionCells_yzs || player._source || player.jifengbaoxiang_yzs || player.ciyuanzhimen_yzs);
}

export function buildCharacterIndex(lib, get, saved = {}) {
	const result = Object.create(null);
	for (const [name, meta] of Object.entries(saved)) result[name] = { ...meta, packs: [...(meta.packs || [])], extensions: [...(meta.extensions || [])] };
	const extensions = [...new Set([...(lib.config.extensions || []), ...Object.keys(lib.extensionPack || {}), "一中杀", "REACGN"])];
	for (const [pack, characters] of Object.entries(lib.characterPack || {})) {
		const label = cleanText(lib.translate[pack + "_character_config"] || pack);
		let owners = extensions.filter(ext => [pack, pack.replace(/^mode_extension_/, ""), label].some(value => normalizeSearch(value) === normalizeSearch(ext)));
		if (pack === "SCHyzs") owners = ["一中杀"];
		for (const [name, info] of Object.entries(characters)) {
			if (!info || typeof info !== "object") continue;
			const meta = result[name] ||= { label: name, packs: [], extensions: [] };
			meta.label = cleanText(lib.translate[name] || meta.label || name);
			meta.packs = [...new Set([...meta.packs, label, pack])];
			let sources = owners;
			// 分包名与扩展名不同的扩展，使用人物牌原始图片路径识别来源。
			if (!sources.length) {
				const paths = [info.img, ...(info.trashBin || (Array.isArray(info) ? info[4] || [] : []))];
				sources = paths.flatMap(path => {
					if (typeof path !== "string") return [];
					const match = path.match(/^(?:ext:|(?:.*\/)?extension\/)([^/]+)\//) || path.match(/^db:extension-([^:]+):/);
					return match ? [match[1]] : [];
				});
			}
			meta.extensions = [...new Set([...meta.extensions, ...sources])];
		}
	}
	for (const meta of Object.values(result)) {
		try {
			const pinyin = get.pinyin(meta.label, false);
			meta.pinyin = normalizeSearch(pinyin.join(""));
			meta.initials = normalizeSearch(pinyin.map(part => part[0]).join(""));
		} catch { /* 未装载拼音字典时仍可按姓名、ID、扩展搜索。 */ }
	}
	return result;
}

export function searchCharacters(names, query, index, extensionNames = []) {
	const keyword = normalizeSearch(query);
	if (!keyword) return names;
	const extension = [...extensionNames, ...Object.values(index).flatMap(info => info.extensions || [])]
		.find(name => normalizeSearch(name) === keyword);
	if (extension) return names.filter(name => index[name]?.extensions?.some(ext => normalizeSearch(ext) === keyword));
	return names.filter(name => [name, index[name]?.label, index[name]?.pinyin, index[name]?.initials]
		.some(value => normalizeSearch(value).includes(keyword)));
}

export function validMatch(value) {
	return value && typeof value.id === "string" && value.id.length < 160 && typeof value.mode === "string" &&
		typeof value.submode === "string" && typeof value.online === "boolean" && Array.isArray(value.players) &&
		value.players.length > 0 && value.players.length <= 200 && value.players.every(row =>
			typeof row.id === "string" && Array.isArray(row.heroes) && row.heroes.length > 0 && row.heroes.length <= 20 &&
			row.heroes.every(name => typeof name === "string" && name.length < 160) && outcomes.has(row.result));
}

export function recordCategories(match) {
	const scope = match.online ? "connect" : "offline";
	return ["all", scope, `${scope}/${match.mode}`, ...(match.submode ? [`${scope}/${match.mode}/${match.submode}`] : [])];
}

const emptyScore = () => ({ games: 0, win: 0, loss: 0, draw: 0, unknown: 0 });
export function aggregateRecords(matches, category = "all", personal = false, legacy = {}) {
	const heroes = Object.create(null), total = emptyScore(), legacyTotal = emptyScore();
	let legacyEntries = 0;
	for (const match of Object.values(matches)) {
		if (!validMatch(match) || !recordCategories(match).includes(category)) continue;
		total.games++;
		const mine = match.players.find(row => (match.mine || []).includes(row.id));
		total[mine?.result || "unknown"]++;
		for (const row of match.players) {
			if (personal && !(match.mine || []).includes(row.id)) continue;
			for (const name of new Set(row.heroes)) {
				const score = heroes[name] ||= emptyScore();
				score.games++;
				score[row.result]++;
			}
		}
	}
	for (const snapshot of Object.values(legacy)) {
		// 旧文件个人总计没有模式信息，单独展示，不分摊到任何模式的对局数。
		for (const key of Object.keys(legacyTotal)) legacyTotal[key] += snapshot.total[key];
		for (const bucket of snapshot.buckets) {
			if (!legacyCategories(bucket).includes(category)) continue;
			for (const [name, entry] of Object.entries(bucket.heroes)) {
				const source = personal ? entry.personal : entry.all;
				if (!source.games) continue;
				const target = heroes[name] ||= emptyScore();
				for (const key of Object.keys(target)) target[key] += source[key];
				legacyEntries++;
			}
		}
	}
	for (const score of [total, legacyTotal, ...Object.values(heroes)]) {
		score.rate = score.games > score.unknown ? score.win / (score.games - score.unknown) : null;
	}
	return { heroes, total, legacyTotal, legacyEntries };
}

export function installRecords(lib, game, ui, get, _status) {
	if (game.yzsRecords) return game.yzsRecords;
	let db = lib.config[KEY];
	if (!db || db.version !== 1 || !db.matches) db = { version: 1, matches: {}, characters: {} };
	db.characters ||= {};
	db.legacy ||= {};
	let session = null, explicitWinners = null, index = null, importInfo = null;
	let onlineSessionId = null, pendingOnlineResult = null;
	let pendingSave = Promise.resolve();
	function saveConfig(key, value) {
		// 联机回调可能来自沙盒；只把本地域的纯数据交给 IndexedDB。
		const snapshot = JSON.parse(JSON.stringify(value));
		lib.config[key] = snapshot;
		pendingSave = pendingSave.then(() => persistConfig(key, "config", snapshot)).catch(reportError);
		return pendingSave;
	}
	const save = () => saveConfig(KEY, db);
	// additionaldead 在部分对决模式中含有纯战报对象，不能把它当成另一名参战玩家。
	const roster = () => [...new Set([...(game.players || []), ...(game.dead || []), ...(game.additionaldead || [])])]
		.filter(player => player && typeof player.isAlive === "function");
	const enabled = () => !_status.video && !game.observe;
	const identity = player => session?.rows.find(row => row.player === recordOwner(player));
	const modeInfo = () => ({ online: !!_status.connectMode, mode: get.mode() || "unknown", submode: String(_status.mode || "") });
	const reportError = error => console.error("[一中杀战绩]", error);
	const guard = fn => (...args) => { try { return fn(...args); } catch (error) { reportError(error); } };

	function receiveStart(data, assignedMine) {
		if (!enabled() || !data?.id || !Array.isArray(data.seats)) return;
		data = JSON.parse(JSON.stringify(data));
		const previous = lib.config[SESSION_KEY];
		const owner = recordOwner(game.me);
		const mine = previous?.id === data.id && previous.mine || assignedMine || data.seats.find(row => row.playerid === owner?.playerid)?.id;
		// 同一局重连保留开局归属，不能把切换后的召唤物当成新操作者。
		if (!data.seats.some(row => row.id === mine)) return;
		onlineSessionId = data.id;
		if (!_status.over) pendingOnlineResult = null;
		saveConfig(SESSION_KEY, { ...modeInfo(), ...data, mine });
		if (game.online && _status.over && pendingOnlineResult) finishOnline(pendingOnlineResult.result);
	}

	const startPacket = () => ({ id: session.id, time: session.time, online: session.online, mode: session.mode, submode: session.submode,
		seats: session.rows.map(row => ({ id: row.id, playerid: row.playerid, heroes: row.heroes.slice() })) });

	function start() {
		if (session?.finished && !_status.over) { session = null; explicitWinners = null; }
		if (game.online || !enabled() || session || !_status.gameStarted && !game.players?.length) return;
		const id = `yzs-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
		session = { id, ...modeInfo(), rows: [], seen: new Set(), time: Date.now() };
		capture();
		const data = startPacket();
		game.broadcastAll(data => game.yzsRecords?.receiveStart(data), data);
	}

	function capture() {
		if (!session || game.online) return;
		for (const player of roster()) {
			if (session.seen.has(player) || isRecordSummon(player)) continue;
			session.seen.add(player);
			const heroes = [...new Set([player.name1 || player.name, player.name2].filter(name => name && name !== "unknown" && !name.startsWith("unknown")))];
			if (!heroes.length) { session.seen.delete(player); continue; }
			session.rows.push({ id: `${session.id}:${session.rows.length}`, playerid: player.playerid, player, heroes });
		}
	}

	function enter(event) {
		capture();
		if (!session || !["single", "versus"].includes(session.mode) || isRecordSummon(event.player)) return;
		// 本体替补出场与技能变身区别处理；这里只读取房主完整的事件树。
		const replacement = event.getParent?.(parent => ["replacePlayer", "replacePlayerOL", "replacePlayerTwo", "replacePlayerSingle"].includes(parent.name));
		const row = identity(event.player);
		if (row && replacement?.name) {
			row.heroes = [...new Set([...row.heroes, event.player.name1 || event.player.name, event.player.name2].filter(Boolean))];
			game.broadcastAll(data => game.yzsRecords?.receiveStart(data), startPacket());
		}
	}

	function outcome(row, result) {
		const player = row.player, me = recordOwner(game.me);
		if (explicitWinners) return explicitWinners.has(recordOwner(player)) ? "win" : "loss";
		// 即使存在全员败北名单，最终仍可能由本体结算为平局。
		if (typeof result !== "boolean") return "draw";
		if (player === me) return result ? "win" : "loss";
		if (Array.isArray(_status.winner) && _status.winner.includes(player)) return "win";
		if (Array.isArray(_status.loser) && _status.loser.includes(player)) return "loss";
		// 本体国战的 checkOnlineResult 读取 game.me 而非参数，需要按最终胜方逐人判断。
		if (session.mode === "guozhan") {
			const winner = lib.playerOL?.[game.winner_id] || game.playerMap?.[game.winner_id] ||
				session.rows.find(row => row.player.playerid === game.winner_id)?.player;
			return winner?.isFriendOf ? (winner.isFriendOf(player) ? "win" : "loss") : "unknown";
		}
		// 两阵营模式以本局实际结算和所属阵营推导；主将阵亡时败方仍可能有人存活。
		if (["versus", "chess", "stone", "boss"].includes(session.mode) && typeof player.side === "boolean" && typeof me?.side === "boolean") {
			return (player.side === me.side) === result ? "win" : "loss";
		}
		if (session.mode === "versus" && session.submode === "siguo" && _status.winside != null) {
			return player.side === _status.winside ? "win" : "loss";
		}
		// 使用当前模式已装载（含一中杀召唤物适配）的接口，不自行按主公尸体推算。
		if (typeof game.checkOnlineResult === "function") {
			try {
				const value = game.checkOnlineResult(player);
				if (value === true) return "win";
				if (value === false) return "loss";
				if (value === null) return "draw";
			} catch (error) { reportError(error); }
		}
		// 无联机结算接口的本体阵营模式，使用其明确的阵营关系。
		if (session.mode === "boss" && game.boss && me) {
			return ((player === game.boss) === (me === game.boss)) === result ? "win" : "loss";
		}
		// 第三方模式没有提供结果时单独列出，不能猜测胜方污染胜率。
		return "unknown";
	}

	function receive(packet) {
		if (!enabled() || !validMatch(packet)) return false;
		packet = JSON.parse(JSON.stringify(packet));
		const previous = db.matches[packet.id];
		// 客机先记自己的明确胜负；房主完整结果到达后替换同一局，不重复累计。
		if (previous && (!previous.provisional || packet.provisional)) return false;
		const local = lib.config[SESSION_KEY];
		const mine = local?.id === packet.id ? local.mine : packet.players.find(row => row.playerid === recordOwner(game.me)?.playerid)?.id;
		if (!mine) return false; // 中途观战及未参战客户端不写入战绩。
		const match = { id: packet.id, time: packet.time, online: packet.online, mode: packet.mode, submode: packet.submode,
			mine: [mine], players: packet.players.map(row => ({ id: row.id, heroes: row.heroes.slice(), result: row.result })) };
		if (packet.provisional) match.provisional = true;
		Object.defineProperty(db.matches, packet.id, { value: match, writable: true, enumerable: true, configurable: true });
		index = buildCharacterIndex(lib, get, db.characters);
		for (const row of match.players) for (const name of row.heroes) {
			Object.defineProperty(db.characters, name, { value: index[name] || { label: cleanText(get.translation(name)), packs: [], extensions: [] }, writable: true, enumerable: true, configurable: true });
		}
		save();
		return true;
	}

	function finishOnline(result) {
		if (!game.online || !enabled()) return;
		pendingOnlineResult = { result };
		const local = lib.config[SESSION_KEY];
		// 没收到本局开局包时等待 hello 补发，不能把本次胜负写进上局保存的席位。
		if (!local?.mine || local.id !== onlineSessionId || !Array.isArray(local.seats)) return;
		// 只采用房主结算消息给本人的结果，不能根据客机不完整的场面猜测他人胜负。
		receive({ id: local.id, time: local.time, online: true, mode: local.mode, submode: local.submode,
			provisional: true, players: local.seats.map(row => ({ ...row,
				result: row.id === local.mine ? (result === true ? "win" : result === false ? "loss" : "draw") : "unknown" })) });
	}

	function finish(result) {
		if (game.online || !enabled() || !session || session.finished) return;
		capture();
		const packet = { id: session.id, time: session.time, online: session.online, mode: session.mode, submode: session.submode,
			players: session.rows.map(row => ({ id: row.id, playerid: row.playerid, heroes: row.heroes, result: outcome(row, result) })) };
		session.finished = true;
		session.packet = packet;
		// 客机的 game.over 会提前返回，不依赖客机 lib.onover，也不替换 game.over。
		game.broadcastAll(packet => game.yzsRecords?.receive(packet), packet);
	}

	const api = game.yzsRecords = {
		start: guard(start), capture: guard(capture), enter: guard(enter), finish: guard(finish), finishOnline: guard(finishOnline), receive: guard(receive), receiveStart: guard(receiveStart),
		flush: () => pendingSave,
		victory(players) { explicitWinners = new Set(players.map(recordOwner)); },
		getData: () => db,
		getImportInfo: () => importInfo,
		getIndex: () => index ||= buildCharacterIndex(lib, get, db.characters),
		open() { openRecordView(lib, game, ui, get, api); },
		clear() { db = { version: 1, matches: {}, characters: {}, legacy: {} }; index = null; save(); },
		merge(data) {
			if (data?.data && data.player_winner) {
				const snapshot = parseGefuRecords(data);
				data = { version: 1, matches: {}, legacy: { snapshot } };
			}
			if (data?.version !== 1 || !data.matches || typeof data.matches !== "object") throw new Error("不是一中杀战绩文件");
			const legacy = mergeLegacySnapshots(db.legacy, data.legacy || {});
			let count = 0;
			for (const match of Object.values(data.matches)) {
				if (!validMatch(match) || Object.hasOwn(db.matches, match.id)) continue;
				const copy = JSON.parse(JSON.stringify(match));
				copy.mine = (Array.isArray(copy.mine) ? copy.mine : []).filter(id => copy.players.some(row => row.id === id));
				Object.defineProperty(db.matches, copy.id, { value: copy, writable: true, enumerable: true, configurable: true });
				count++;
			}
			for (const [name, meta] of Object.entries(data.characters || {})) {
				if (!meta || typeof meta.label !== "string") continue;
				Object.defineProperty(db.characters, name, { value: { label: cleanText(meta.label),
					packs: (Array.isArray(meta.packs) ? meta.packs : []).filter(x => typeof x === "string"),
					extensions: (Array.isArray(meta.extensions) ? meta.extensions : []).filter(x => typeof x === "string") }, writable: true, enumerable: true, configurable: true });
			}
			db.legacy = legacy.merged;
			index = buildCharacterIndex(lib, get, db.characters);
			for (const snapshot of Object.values(db.legacy)) for (const bucket of snapshot.buckets) for (const name of Object.keys(bucket.heroes)) {
				Object.defineProperty(db.characters, name, { value: index[name] || { label: cleanText(get.translation(name)), packs: [], extensions: [] }, writable: true, enumerable: true, configurable: true });
			}
			index = null;
			importInfo = { matches: count, legacySources: legacy.changed, legacyEntries: legacy.entries,
				hasLegacy: Object.keys(data.legacy || {}).length > 0,
				showConnect: Object.values(data.legacy || {}).some(snapshot => snapshot.buckets.some(bucket => bucket.online && !bucket.mode)) };
			save(); return count + legacy.changed;
		},
	};
	// 以最高优先级保存开局人物牌；后续复活、变身和控制权切换不增加同一席位场次。
	lib.skill._yzs_record_start = {
		trigger: { global: ["gameStart", "phaseBefore", "enterGame"] },
		forced: true, silent: true, charlotte: true, firstDo: true, priority: Infinity,
		filter() { return !game.online && enabled() && !_status.over; },
		async content(event, trigger) {
			game.yzsRecords.start();
			if (event.triggername === "enterGame") game.yzsRecords.enter(trigger);
			else game.yzsRecords.capture();
		},
	};
	game.addGlobalSkill("_yzs_record_start");
	lib.onover.push(api.finish);
	lib.message.server.yzs_record_hello = function () {
		if (!session || lib.node?.observing?.includes(this)) return;
		const player = lib.playerOL[this.id], row = identity(player);
		if (row) this.send((data, mine) => game.yzsRecords?.receiveStart(data, mine), startPacket(), row.id);
		if (row && session.packet) this.send(packet => game.yzsRecords?.receive(packet), session.packet);
	};
	// 原生客机 game.over 提前返回，不执行 onover；远端函数还会直接执行，不能靠替换 game.over 捕获。
	const originalExec = lib.message.client.exec;
	lib.message.client.exec = function (func, ...args) {
		const wasOver = !!_status.over;
		try {
			return originalExec.call(this, func, ...args);
		} finally {
			if (game.online && !wasOver && _status.over && enabled()) {
				if (args.length >= 2 && typeof args[0] === "string" && (typeof args[1] === "boolean" || args[1] == null)) {
					api.finishOnline(args[1]);
				}
				// 结算回调比房主 onover 更早到达；主动索取完整结果，断线重连也可补发。
				try { game.send("yzs_record_hello"); } catch (error) { reportError(error); }
			}
		}
	};
	// arenaReady 通常早于加入房间；在真正收到入房/重连消息后再索取席位和已结束的战绩。
	for (const name of ["init", "reinit"]) {
		const original = lib.message.client[name];
		if (typeof original !== "function") continue;
		lib.message.client[name] = function (...args) {
			const result = original.apply(this, args);
			if (game.online && enabled()) {
				try { game.send("yzs_record_hello"); } catch (error) { reportError(error); }
			}
			return result;
		};
	}
	lib.arenaReady.push(() => {
		index = null;
		ui.create.system("历史战绩", () => api.open());
		// 重连时向房主索取原参战席位，网络连接身份优先于昵称及当前人物牌。
		if (game.online && !game.observe) game.send("yzs_record_hello");
	});
	return api;
}
