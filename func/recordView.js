import { aggregateRecords, recordCategories, searchCharacters } from "./records.js";
import { legacyCategories } from "./recordLegacy.js";

export function openRecordView(lib, game, ui, get, records) {
	if (document.querySelector(".yzs-records")) return;
	const element = (tag, className, text, parent) => {
		const node = document.createElement(tag);
		if (className) node.className = className;
		if (text != null) node.textContent = text;
		parent?.appendChild(node);
		return node;
	};
	const root = element("div", "yzs-records", null, document.body);
	const panel = element("section", "yzs-record-panel", null, root);
	panel.setAttribute("role", "dialog"); panel.setAttribute("aria-modal", "true"); panel.setAttribute("aria-label", "历史战绩");
	const header = element("header", "yzs-record-header", null, panel);
	element("h2", "", "战绩", header);
	const close = element("button", "", "关闭", header);
	const state = { category: "all", personal: false, sort: "rate", descending: true, page: 0 };
	const controls = element("div", "yzs-record-controls", null, panel);
	const mode = element("select", "", null, controls); mode.setAttribute("aria-label", "模式分类");
	const personal = element("button", "", "全部参战武将", controls);
	const search = element("input", "", null, controls);
	search.type = "search"; search.placeholder = "武将名 / 拼音 / 扩展名"; search.setAttribute("aria-label", "搜索武将或扩展");
	const tools = element("div", "yzs-record-tools", null, panel);
	const exportButton = element("button", "", "导出", tools);
	const importButton = element("button", "", "导入合并", tools);
	const clearButton = element("button", "", "清空记录", tools);
	const summary = element("div", "yzs-record-summary", null, panel);
	const legacySummary = element("p", "yzs-record-hint", "", panel);
	const hint = element("p", "yzs-record-hint", "记录本机参与的对局；变身按开局武将归属，替补按实际出场记录，召唤物不单独计场。胜率包含平局，未判定结果不计入胜率。", panel);
	const scroll = element("div", "yzs-record-scroll", null, panel);
	const table = element("table", "", null, scroll);
	const head = element("tr", "", null, element("thead", "", null, table));
	const columns = [["name", "武将"], ["games", "出场"], ["win", "胜"], ["loss", "负"], ["draw", "平"], ["rate", "胜率"], ["unknown", "未判定"]];
	const headings = [];
	for (const [key, label] of columns) {
		const cell = element("th", "", null, head), button = element("button", "", label, cell);
		headings.push({ key, label, button });
		button.onclick = () => { state.descending = state.sort === key ? !state.descending : key !== "name"; state.sort = key; state.page = 0; render(); };
	}
	const body = element("tbody", "", null, table);
	const footer = element("footer", "yzs-record-footer", null, panel);
	const previous = element("button", "", "上一页", footer), pageLabel = element("span", "", "", footer), next = element("button", "", "下一页", footer);
	const rate = value => value == null ? "—" : (value * 100).toFixed(2) + "%";
	const modeName = category => {
		if (category === "all") return "全部对局";
		if (category === "connect") return "联机总计（所有模式）";
		if (category === "offline") return "单机总计（所有模式）";
		const [scope, name, submode] = category.split("/");
		const modeConfig = lib.mode?.[name];
		const sublabel = (scope === "connect" ? modeConfig?.connect?.["connect_" + name + "_mode"] : modeConfig?.config?.[name + "_mode"])?.item?.[submode] || lib.translate[submode] || submode;
		return `${scope === "connect" ? "联机" : "单机"} · ${modeConfig?.name || get.translation(name)}${submode ? " · " + sublabel : ""}`;
	};
	function refreshModes() {
		const categories = new Set(["all", "connect", "offline"]);
		for (const match of Object.values(records.getData().matches)) for (const category of recordCategories(match)) categories.add(category);
		for (const snapshot of Object.values(records.getData().legacy || {})) for (const bucket of snapshot.buckets) for (const category of legacyCategories(bucket)) categories.add(category);
		mode.replaceChildren();
		for (const category of categories) {
			const option = element("option", "", modeName(category), mode); option.value = category;
		}
		if (!categories.has(state.category)) state.category = "all";
		mode.value = state.category;
	}
	function render() {
		const data = records.getData();
		const { heroes, total, legacyTotal, legacyEntries } = aggregateRecords(data.matches, state.category, state.personal, data.legacy);
		const hasLegacy = Object.keys(data.legacy || {}).length > 0;
		const index = records.getIndex();
		const names = searchCharacters(Object.keys(heroes), search.value, index, lib.config.extensions || []);
		names.sort((a, b) => {
			let diff = state.sort === "name" ? (index[a]?.label || a).localeCompare(index[b]?.label || b, "zh-CN") :
				(heroes[a][state.sort] ?? -1) - (heroes[b][state.sort] ?? -1);
			if (diff) return state.descending ? -diff : diff;
			return heroes[b].games - heroes[a].games || a.localeCompare(b);
		});
		summary.textContent = `${modeName(state.category)}${hasLegacy ? " · 新记录" : ""}：${total.games} 局　我的战绩 ${total.win} 胜 / ${total.loss} 负 / ${total.draw} 平　胜率 ${rate(total.rate)}${total.unknown ? `　${total.unknown} 局未判定` : ""}`;
		legacySummary.hidden = !hasLegacy;
		legacySummary.textContent = `本分类已合入 ${legacyEntries} 条旧版武将累计记录。旧版个人总计（未分模式）：${legacyTotal.games} 局，${legacyTotal.win} 胜 / ${legacyTotal.loss} 负 / ${legacyTotal.draw} 平，胜率 ${rate(legacyTotal.rate)}。无具体模式的旧版联机记录仅在“联机总计”中显示。`;
		for (const { key, label, button } of headings) button.textContent = label + (state.sort === key ? state.descending ? " ↓" : " ↑" : "");
		body.replaceChildren();
		const pages = Math.max(1, Math.ceil(names.length / 40)); state.page = Math.min(state.page, pages - 1);
		for (const name of names.slice(state.page * 40, state.page * 40 + 40)) {
			const row = element("tr", "", null, body), card = element("td", "yzs-record-character", null, row);
			const avatar = element("div", "yzs-record-avatar", null, card);
			// 本体的头像接口支持扩展图、数据库图片及已安装的替换资源。
			try { if (lib.character[name] && avatar.setBackground) avatar.setBackground(name, "character"); } catch { /* 已卸载武将仍显示文字战绩。 */ }
			const label = element("span", "", null, card);
			element("strong", "", index[name]?.label || get.translation(name), label);
			element("small", "", index[name]?.extensions?.join(" / ") || index[name]?.packs?.[0] || name, label);
			card.title = name;
			for (const key of ["games", "win", "loss", "draw", "rate", "unknown"]) element("td", "", key === "rate" ? rate(heroes[name].rate) : heroes[name][key], row);
		}
		if (!names.length) { const cell = element("td", "yzs-record-empty", "暂无符合条件的战绩。完成一局游戏后会自动记录。", element("tr", "", null, body)); cell.colSpan = 7; }
		pageLabel.textContent = `${names.length} 名武将 · ${state.page + 1} / ${pages} 页`;
		previous.disabled = state.page === 0; next.disabled = state.page + 1 >= pages;
	}
	mode.onchange = () => { state.category = mode.value; state.page = 0; render(); };
	personal.onclick = () => { state.personal = !state.personal; personal.textContent = state.personal ? "仅我使用的武将" : "全部参战武将"; personal.classList.toggle("active", state.personal); state.page = 0; render(); };
	let timer;
	search.oninput = () => { clearTimeout(timer); timer = setTimeout(() => { state.page = 0; render(); }, 160); };
	search.onkeydown = event => { event.stopPropagation(); if (event.key === "Enter") { clearTimeout(timer); state.page = 0; render(); } };
	previous.onclick = () => { state.page--; render(); }; next.onclick = () => { state.page++; render(); };
	exportButton.onclick = () => {
		const url = URL.createObjectURL(new Blob([JSON.stringify(records.getData(), null, 2)], { type: "application/json" }));
		const link = element("a", "", null, root); link.href = url; link.download = `一中杀战绩_${new Date().toISOString().slice(0, 10)}.json`; link.click(); link.remove();
		setTimeout(() => URL.revokeObjectURL(url), 1000);
	};
	importButton.onclick = () => {
		const input = element("input", "", null, root); input.type = "file"; input.accept = ".json,application/json"; input.hidden = true;
		input.onchange = async () => {
			try {
				const file = input.files[0]; if (!file) return;
				const count = records.merge(JSON.parse((await file.text()).replace(/^\uFEFF/, "")));
				const info = records.getImportInfo();
				if (info.showConnect) state.category = "connect";
				refreshModes(); render();
				hint.textContent = info.hasLegacy ? `已合并 ${info.matches} 局新记录，更新 ${info.legacySources} 份旧版汇总（${info.legacyEntries} 条武将记录）。同名玩家采用较新的旧版快照，重复或更早的快照不会累加。` : `已合并 ${count} 局记录，重复对局已跳过。`;
			}
			catch (error) { hint.textContent = "导入失败：" + error.message; }
			finally { input.remove(); }
		}; input.click();
	};
	clearButton.onclick = () => { if (confirm("清空一中杀的全部战绩？建议先导出备份。")) { records.clear(); refreshModes(); render(); } };
	const onKey = event => { if (event.key === "Escape") close.click(); };
	close.onclick = () => { clearTimeout(timer); document.removeEventListener("keydown", onKey); root.remove(); };
	document.addEventListener("keydown", onKey);
	// 面板仅遮挡操作，不改变游戏的暂停状态，关闭时不会误解除其他对话框的暂停。
	refreshModes(); render(); search.focus();
}
