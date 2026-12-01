// 鸽府包旧文件是累计快照，不能还原为逐局记录，也不能将武将出场数当作对局数。
const object = value => value && typeof value === "object" && !Array.isArray(value);
const fields = ["games", "win", "draw"];

function score(value, keys = fields) {
	if (!object(value)) throw new Error("旧版战绩计数格式错误");
	const counts = keys.map(key => {
		const raw = value[key] ?? 0;
		const number = typeof raw === "number" || typeof raw === "string" ? Number(raw) : NaN;
		if (!Number.isSafeInteger(number) || number < 0) throw new Error("旧版战绩含有无效计数");
		return number;
	});
	const [games, win, draw] = counts;
	if (win > games || draw > games - win) throw new Error("旧版战绩的胜场与平局数超过总场次");
	return { games, win, loss: games - win - draw, draw, unknown: 0 };
}

export function parseGefuRecords(data) {
	if (!object(data?.data) || !object(data.player_winner)) throw new Error("不是鸽府包战绩文件");
	const buckets = [];
	for (const [mode, characters] of Object.entries(data.data)) {
		if (!object(characters)) throw new Error("旧版战绩的模式数据格式错误");
		const heroes = Object.create(null);
		for (const [name, value] of Object.entries(characters)) {
			const all = score(value, ["changci", "shengchang", "pingju"]);
			const personal = score(value, ["mechangci", "meshengchang", "mepingju"]);
			if (all.games || personal.games) heroes[name] = { all, personal };
		}
		if (Object.keys(heroes).length) buckets.push({ online: mode === "connect", mode: mode === "connect" ? "" : mode, submode: "", heroes });
	}
	return readLegacySnapshot({ source: "gefu", player: data.player || "鸽府包旧战绩", timestamp: data.timestamp || "",
		total: score(data.player_winner, ["changci", "shengchang", "pingju"]), buckets });
}

export function readLegacySnapshot(value) {
	if (!object(value) || value.source !== "gefu" || typeof value.player !== "string" || !value.player.trim() || value.player.length > 200 || !Array.isArray(value.buckets)) {
		throw new Error("旧版战绩汇总格式错误");
	}
	if (typeof value.timestamp !== "string" || value.timestamp && !Number.isFinite(Date.parse(value.timestamp))) throw new Error("旧版战绩时间格式错误");
	const snapshot = { source: "gefu", player: value.player, timestamp: value.timestamp, total: score(value.total), buckets: [] };
	const seen = new Set();
	for (const bucket of value.buckets) {
		if (!object(bucket) || typeof bucket.online !== "boolean" || typeof bucket.mode !== "string" || typeof bucket.submode !== "string" || !object(bucket.heroes)) throw new Error("旧版战绩的模式格式错误");
		const key = JSON.stringify([bucket.online, bucket.mode, bucket.submode]);
		if (seen.has(key)) throw new Error("旧版战绩含有重复模式汇总");
		seen.add(key);
		const heroes = Object.create(null);
		for (const [name, entry] of Object.entries(bucket.heroes)) {
			if (!name || name.length >= 160 || !object(entry)) throw new Error("旧版战绩的武将格式错误");
			const all = score(entry.all), personal = score(entry.personal);
			if (all.games || personal.games) heroes[name] = { all, personal };
		}
		if (Object.keys(heroes).length) snapshot.buckets.push({ online: bucket.online, mode: bucket.mode, submode: bucket.submode, heroes });
	}
	return snapshot;
}

export function legacyCategories(bucket) {
	const scope = bucket.online ? "connect" : "offline";
	// 没有联机模式信息的旧数据只进入联机总计，不虚构模式，也不混入其他分类。
	if (bucket.online && !bucket.mode) return ["connect"];
	return ["all", scope, ...(bucket.mode ? [`${scope}/${bucket.mode}`] : []), ...(bucket.mode && bucket.submode ? [`${scope}/${bucket.mode}/${bucket.submode}`] : [])];
}

export function mergeLegacySnapshots(current = {}, incoming = {}) {
	if (!object(incoming)) throw new Error("旧版战绩汇总格式错误");
	// 先完整校验，错误文件不能只导入一半。
	const snapshots = Object.values(incoming).map(readLegacySnapshot);
	const merged = Object.assign(Object.create(null), current);
	let changed = 0, entries = 0;
	for (const snapshot of snapshots) {
		const key = "gefu:" + snapshot.player;
		const previous = merged[key];
		// 同一玩家导出的文件是累计快照，采用较新的快照替换，不能逐次相加。
		if (previous && (Date.parse(snapshot.timestamp) || 0) <= (Date.parse(previous.timestamp) || 0)) continue;
		merged[key] = snapshot;
		changed++;
		entries += snapshot.buckets.reduce((sum, bucket) => sum + Object.keys(bucket.heroes).length, 0);
	}
	return { merged, changed, entries };
}
