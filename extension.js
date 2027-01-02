import { lib, game, ui, get, ai, _status } from "../../noname.js";

// 扩展版本唯一来源：更新检查、扩展信息和介绍共用，genManifest.js 自动读取。
const EXTENSION_VERSION = "0.99.8.2";
export const type = "extension";

// 启动安装与中断恢复移植自《朔夜》v0.1.80。先安装，后导入，避免本次启动仍使用旧模块。
let startupError;
const cache = "extension/一中杀/backup/yzs-update/";
const journal = cache + "yzs-install.json";

// 安装器自身也可能是上次更新的目标。入口只负责救回缺失或被截断的安装器，
// 其余文件由安装器统一核对，恢复前不加载技能。
async function ensureInstaller() {
	const { format, id, rows } = JSON.parse(new TextDecoder().decode(await game.promises.readFile(journal)));
	if (format !== 1 || typeof id !== "string" || !/^yzs-backup-\d{10,16}-[a-z0-9]{1,16}$/.test(id) || !Array.isArray(rows)) {
		throw new Error("一中杀安装记录损坏，已保留备份");
	}
	const i = rows.findIndex(row => row.file === "update.js");
	if (i < 0) return;
	const path = "extension/一中杀/update.js";
	const digest = async data => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-1", data)),
		byte => byte.toString(16).padStart(2, "0")).join("");
	const { oldHash, hash } = rows[i];
	let current;
	if (await game.promises.checkFile(path) === 1) {
		current = await game.promises.readFile(path);
		const actual = await digest(current);
		if (actual === oldHash || actual === hash) return;
	}
	const before = await game.promises.readFile(cache + id + "-" + i + ".bak");
	if (await digest(before) !== oldHash) throw new Error("旧安装器备份校验失败");
	if (current?.byteLength) {
		const partial = new Uint8Array(current);
		function isPrefixOf(data) {
			const full = new Uint8Array(data);
			return partial.length < full.length && partial.every((byte, index) => byte === full[index]);
		}
		// 写入新版和恢复旧版的过程都有可能被打断。
		if (!isPrefixOf(before)) {
			if (typeof hash !== "string" || !/^[a-f0-9]{40}$/.test(hash)) throw new Error("安装器记录无效");
			const key = await digest(new TextEncoder().encode("update.js"));
			const staged = await game.promises.readFile(cache + "yzs-" + hash + "-" + key + ".part");
			if (await digest(staged) !== hash || !isPrefixOf(staged)) {
				throw new Error("安装器已有其他改动，已保留文件和备份");
			}
		}
	}
	if (_status.gameStarted || game.online || game.importedPack) throw new Error("当前不能恢复安装器");
	const defer = typeof lib.status?.reload === "number" && typeof game.reload2 === "function";
	game.importedPack = true;
	if (defer) lib.status.reload++;
	try {
		await game.promises.writeFile(before, "extension/一中杀", "update.js");
		if (await digest(await game.promises.readFile(path)) !== oldHash) throw new Error("旧安装器恢复失败");
	} finally {
		if (game.importedPack === true) game.importedPack = false;
		if (defer) game.reload2();
	}
}

// 先处理上次下载的文件，再加载本次对局。安装器使用独立的模块地址，
// 以免它们占用新版本的模块缓存。这里不连更新源，也不调用 game.reload()。
async function prepareLaunch() {
	try {
		if (typeof game.checkFile === "function" && await game.promises.checkFile(cache + "yzs-install.ready") === 1) {
			await ensureInstaller();
			const { recoverInterruptedUpdate } = await import("./update.js?yzs-recovery");
			return await recoverInterruptedUpdate();
		}
		if (lib.config.extension_一中杀_enable === false || !localStorage.getItem("yzs_pending_update")) return;
		const installer = await import("./update.js?yzs-startup");
		const version = await installer.installPendingUpdate(EXTENSION_VERSION);
		if (installer.updateStatus.startsWith("更新未完成")) startupError = installer.updateStatus;
		return version;
	} catch (error) {
		startupError = "启动安装未完成：" + (error.message || error);
		console.warn("[一中杀] 未能安装预下载的更新", error);
	}
}

export default async function (...args) {
	const entryVersion = await prepareLaunch();
	if (entryVersion) {
		// 入口自身也更新了，本次重开直接交给新入口，避免再重启一次。
		const entry = await import("./extension.js?yzs=" + entryVersion);
		return entry.default(...args);
	}
	const [
		{ default: characters, characterSubstitutes, characterTitles, characterIntros, characterReplaces, characterSort },
		{ default: skills }, { default: skills1 }, { default: skills2 }, { default: skills3 },
		{ default: skills4 }, { default: skills5 }, { default: skills6 }, { default: skills7 },
		{ default: translates }, { default: dynamicTranslates }, { installMediaGuards }, updater,
	] = await Promise.all([
		import("./character.js"),
		import("./skill.js"), import("./skill1.js"), import("./skill2.js"), import("./skill3.js"),
		import("./skill4.js"), import("./skill5.js"), import("./skill6.js"), import("./skill7.js"),
		import("./translate.js"), import("./dynamicTranslate.js"), import("./func/media.js"), import("./update.js"),
	]);
	const checkLabel = '<span style="color:#4caf50;text-decoration:underline">检查更新</span>';
	/** @type { importExtensionConfig } */
	return {
		name: "一中杀",
		editable:false,
		arenaReady() { },
		async precontent() {
			installMediaGuards(lib, game, ui, _status);
			// 战绩是附加功能；旧版在线更新中断、漏下其依赖时，仍允许进入游戏补全更新。
			try {
				const { installRecords } = await import("./func/records.js");
				installRecords(lib, game, ui, get, _status);
			} catch (error) {
				console.error("《一中杀》历史战绩模块加载失败，请检查更新以补齐文件", error);
			}
			let version = "1.11.6"
			const cur = lib.version.split('.').map(Number);
			const req = version.split('.').map(Number);
			for (let i = 0; i < Math.max(cur.length, req.length); i++) {
				const c = cur[i] || 0;
				const r = req[i] || 0;
				if (c < r) alert(`当前无名杀版本为：${lib.version}\n\n可能导致本扩展出现BUG！\n\n建议更新无名杀资源包至新版！`)
			}
			// 新增势力
			// 背景音乐
			let list = ["My Sunset", "泡沫、哀のまほろば", "Time Bomb", "inhuman", "Lupinus", "Pigstep (Stereo Mix)",
				"Puppet in the Dark(PartⅡBuried Away)", "RYUKYUVANIA V2", "Vagrant", "メグルユメ", "東方緋想天 (Arrange Version) _ あきやまうに",
				"果てなき風の軌跡さえ", "輝く針の小人族　～ Little Princess", "神々が恋した幻想郷", "月に叢雲華に風"]
			for (let name of list) {
				if (!lib.config.customBackgroundMusic) lib.config.customBackgroundMusic = {};
				if (lib.config.extension_一中杀_yzs_bgm) lib.config.customBackgroundMusic[`ext:一中杀/audio/${name}.mp3`] = name
				else delete lib.config.customBackgroundMusic[`ext:一中杀/audio/${name}.mp3`]
			}
			game.saveConfig("customBackgroundMusic", lib.config.customBackgroundMusic)
			//武将评级
			lib.arenaReady.push(function () {
				//至臻
				const pj_prestige = ["NatsukiSubaru_yzs", "DarkKnight_yzs", "jealous_witch_yzs", "Qianmian_Limu_yzs",
					"Xiangbolin_yzs", "ChenDao_yzs", "Tenshi_yzs", "Sakuya_yzs", "UsamiSumireko_yzs"];
				//传说 SSS
				var pj_sss = ["HuangJOJO_yzs", "WZZS_lilixin_yzs", "Zbro_yzs", "OnionMan_yzs", "Noir_yzs", "WangQian_yzs", "Lazy_twins_yzs", "Cayuu_yzs",
					"LilyCommie_yzs", "LawfulXu_yzs", "toothFairy_yzs", "Halo_yzs", "LightCB_yzs",  "AomanSzy_yzs",  "KinMiho_yzs",
					"FengCthulhu_yzs",
				];
				//史诗 SS
				var pj_ss = [
					"Jovanlin_yzs", "lianhua_yzs", "yagamiLight_yzs", "Floris_yzs", "yzs_Kenjaku", "yzs_GetoSuguru","yzs_Levi",
					"Seele_Vollerei_yzs", "TimeThief_yzs", "QiGongMaster_yzs", "yinBochen_yzs", "Ren_yzs", "BaiLu_yzs", "HaiWeier_yzs", "Rafau_yzs",
					"GunTwins_yzs", "Cana_yzs", "AngryFeng_yzs", "Zhonghuang_yzs", "AdmiredWitch_yzs", "yzs_Youmu", "cunhe_yzs", "Patriot_yzs",
					"DimensionWitch_yzs", "LegolaShuang_yzs",  "VanXiongYong_yzs", "Tanya_yzs", "SCP096_yzs", "FushiguroToji_yzs",
					"Guanjun_yzs", "SukunaShinmyoumaru_yzs", "Akyuu_yzs", "Youmu_yzs", "Byakuren_yzs", "Reimu_yzs", "hunziKing_yzs",
					"Mokou_yzs", "Reisen_yzs", "Getian_yzs", "KaalaBaauna_yzs", "YouBeier_yzs", "Fern_yzs", "Linie_yzs", "Innocent_xiangzi_yzs",
					"Reg_yzs",  "yzs_JoGo", "SCP079_yzs", "DaZuo_yzs", "RatTiger_yzs", "yzs_DanHeng", "Frisk_yzs", "Himmel_yzs", 
					"yzs_Reimu", "yzs_ThreeBirds", "Macht_yzs", "Aura_yzs", "Remilia_Scarlet_yzs", "yzs_Elysia", "yzs_Remilia_Scarlet",
				];
				//精品 S
				var pj_s = [
					"shenfu_Limu_yzs", "Chino_yzs", "ChengGuixiang_yzs", "BoFengShuiKun_yzs", "YanLaFeng_yzs", "yzs_Mazhikang", "yzs_Regulus",
					"JiLiangJiTao_yzs", "Reze_yzs", "Alastor_yzs", "LoverW_yzs", "DomenicoPucci_yzs", "Arlecchino_yzs", "Stark_yzs", "Irumyuui_yzs",
					"WhiteSnake_EnricoPucci_yzs", "wuyingYFY_yzs", "Unbelieve_xiangzi_yzs", "ChainsawCock_yzs", "Riko_yzs", "Yan_yzs", "LiTong_yzs",
					"tangjiheChao_yzs", "DreamWitch_yzs", "jianSheng_yzs", "RenEmperor_yzs", "VanXiongFeng_yzs", "yzs_Dio", "yzs_mjAvengers",
					"LeiChenjing_yzs", "yzs_DragonSlayerLLX", "Patchouli_Knowledge_yzs", "Marisa_yzs", "Onozuka_Komachi_yzs", "PhantomEnsemble_yzs",
					"Yuyuko_yzs", "Okina_yzs", "Mamizou_yzs", "Yugi_yzs", "DoremySweet_yzs", "ReiujiUtsuho_yzs", "KomeijiSatori_yzs", "Flandre_yzs",
					"Marcus_yzs", "Serie_yzs", "Nanachi_yzs", "ZeninNaoya_yzs", "YoungGojo_yzs", "SCP173_yzs", "yzs_Ishigoriryu",
					"Faputa_yzs", "FushiguroMegumi_yzs", "Keiki_yzs", "Frieren_yzs", "yzs_QianWitch", "KunYee_yzs", "yzs_ItadoriYuji", "yzs_Mahito",	
				];
				//平凡
				var pj_a = ["WaiJiaoDaChen_yzs", "ChenJiahao_yzs", "Denglanxitaro_yzs", "EastYang_yzs", "shenChangzhang_yzs", "LU_Captain_xiangsiniao_yzs", "IceGirl_yzs",
					"Cirno_yzs", "Yorigami_twins_yzs", "Ibuki_Suika_yzs", "LilyWhite_yzs", "ZeninMaki_yzs", "SCP049_yzs", "SCP106_yzs", "SCP939_yzs", "APPLe_yzs", "changzhang_yzs",
					"chenxu_yzs", "lianjinzhencai_yzs", "TimeGuard_yzs", "weaponmaster_yzs", "yzs_TakabaFumihiko", "yzs_Flowey", "BDCheTianke_yzs"];

				lib.rank.rarity.prestige ??= [];
				lib.rank.rarity.prestige.addArray(pj_prestige);
				lib.translate.prestige = "至臻";
				const originalGetRarity = game.getRarity;
				game.getRarity = function (name) {
					if (lib.rank.rarity.prestige.includes(name)) return "prestige";
					return originalGetRarity.apply(this, arguments);
				};
				const originalCreateRarity = ui.create.rarity;
				ui.create.rarity = function (button) {
					if (game.getRarity(button.link) !== "prestige") {
						return originalCreateRarity.apply(this, arguments);
					}
					if (!lib.config.show_rarity) return;
					const intro = button.node.intro;
					intro.classList.add("showintro");
					// 与 REACGN 的至臻外观一致，直接设置标签样式以支持不同选将布局。
					intro.style.fontFamily = "yuanli";
					intro.style.fontSize = "16px";
					intro.style.bottom = "6px";
					intro.style.left = "6px";
					intro.style.textShadow = "rgb(200, 20, 20) 0px 0px 2px, rgb(200, 20, 20) 0px 0px 5px, rgb(200, 20, 20) 0px 0px 5px, rgb(200, 20, 20) 0px 0px 5px, black 0px 0px 1px";
					intro.dataset.nature = "prestigem";
					intro.textContent = get.translation("prestige");
				};

				for (var i = 0; i < pj_sss.length; i++) {
					lib.rank.rarity.legend.push(pj_sss[i]);
				}
				for (var i = 0; i < pj_ss.length; i++) {
					lib.rank.rarity.epic.push(pj_ss[i]);
				}
				for (var i = 0; i < pj_s.length; i++) {
					lib.rank.rarity.rare.push(pj_s[i]);
				}
				for (var i = 0; i < pj_a.length; i++) {
					lib.rank.rarity.junk.push(pj_a[i]);
				}
			});
			//冰【杀】
			if (game.addNature) {
				game.addNature("yzsIce", "冻", {
					audio: "ext:一中杀/audio/card/sha_ice",
					linked: true,
					order: 63,
					background: "extension/一中杀/image/card/icesha_yzs.png",
					lineColor: "#a6ecf7",
					color: "blue",
				});
			}
			//顶部字幕播报(抄自扩展《错乱时空》)
			if (lib.config.extension_一中杀_yzs_title) {
				let delay = 10000;
				if (lib.config.extension_错乱时空_cl_tuobao) {
					delay+=20000
				}
				var gtbbUI = {};
				function yzsTitles(randomNames) {
					var playerLabel = "玩家";
					var nickname = lib.config.connect_nickname;
					//字幕内容
					var randomNames = [
						`点按武将头像框下的按钮可以发动瞬发技，快去试试吧！`,
						`鹤元海可以反弹杀，打他时请确保你手里有闪！`,
						`翔子有两个版本-审判翔和纯真翔，后者可以觉醒进化！`,
						`千面李暮拥有高贵的开局无敌和随机技能，强而有力。`,
						`六魂花和宿傩是挑战boss，联机时最好事先约定好再掏。`,
						"《一中杀》会时不时举办扩展联机，想玩的可以加群1015772605联系作者",
						`《一中杀》中的部分武将存在羁绊彩蛋，比如辛美尔和芙莉莲。`,
						`武器大师-车杳只需要发动武器技能就可以刷新大招，理论上限一回合十刀！`,
						`希儿削废了。没有了。`,
						`《一中杀》是支持联机游玩的扩展，你甚至可以操作召唤物和自己武将的复制体！`,
						`《一中杀》中有很多恶搞向武将，此类武将的卡图仅作参考。`,
						"三国杀是个很残酷的游戏，通常需要很多个玩家才能开始，但是只有一个玩家能玩。",
						"如果你在生活中遇到了什么糟糕的事，想都不用想，肯定是三国杀干的",
						"当你觉得一个武将是大作文时，你可以先不看他的技能，多挨打几次就知道了。",
						"“小提示”（就是你现在在看的这个）可以在扩展设置里被关闭。",
						`大佐·鲁日立的“必定生效”效果不只是强中那么简单。`,
						`莉可如果牌序不当，将会非常容易暴毙。`,
						`选择雷古就能开局直接睡觉，把压力留给队友。`,
						`被洋葱怪人寄生的武将死后将会原地爆出一个全新的洋葱怪人。`,
						`鬼香玩家只需要一直放闪电就好了，其他的交给天意。`,
						`纵使身死，辛美尔也可以庇护队友。`,
						`稗田阿求只要队友存活就可以无限复活。`,
						`次元魔女许如荧可以瞬发开大，拉取两人单挑，机制T0，数值你别问。`,
						`爱诺琪丝拥有全扩最多的无咏唱技能。那么代价是什么呢？`,
						`幽幽子的血条非常特殊：她的血量越高，处境越危险。`,
						`你知道吗？菜月昴可以投降自杀触发死亡回归。`,
						`变大！针妙丸的宝槌真的可以让人变大！`,
						`“听，是动物朋友的声音”——璐璐杨·哈洛`,
						`如果你喜欢爽开【无中生有】，那你可以试试马哈特。`,
						`蕾赛一血进回合了，又有人要遭殃了。`,
						`网友手操五条悟 VS 网友手操宿傩？胜负由你决定！`,
						`你知道吗？管郡的仆从有三种随机原画。`,
					];
					var suiji = randomNames.randomGet();
					var name = [suiji, nickname].randomGet();
					/*定义部分属性--手杀同款*/
					var fontset = "FZLBJW"; /*字体*/
					var colorA = "#efe8dc"; /*颜色a*/
					var colorB = "#22c622"; /*颜色b*/
					gtbbUI.div.show();
					setTimeout(function () {
						gtbbUI.div.hide();
					}, 20000);
					gtbbUI.div2.innerHTML = '<marquee direction="left" behavior="scroll" scrollamount="9.8" loop="1" width="100%" height="50" align="absmiddle">' + '<font face="' + fontset + '"color="' + colorA + '"><b>' + suiji + '</b></font></marquee>';
				}
				gtbbUI.div = ui.create.div("");
				gtbbUI.div2 = ui.create.div("", gtbbUI.div);
				/*----------手杀托报样式-------*/
				gtbbUI.div.style.cssText = "pointer-events:none;width:100%;height:25px;font-size:23px;z-index:6;";
				gtbbUI.div2.style.cssText = "pointer-events:none;background:rgba(0,0,0,0.5);width:100%;height:27px;";
				/*------------------------*/
				var id = setInterval(function () {
					if (!gtbbUI.div.parentNode && ui.window) {
						ui.window.appendChild(gtbbUI.div);
						clearInterval(id);
						yzsTitles();
						setInterval(yzsTitles, parseFloat(40000));
					}
				}, delay);
			};
			//装备技能修改
			if (lib.config.extension_一中杀_yzs_Exequip) {
				if (!_status.postReconnect.yzs_Exequip) {
					_status.postReconnect.yzs_Exequip = [
						function () {
							lib.skill.hanbing_skill = {
								equipSkill: true,
								trigger: {
									source: "damageBegin2",
								},
								audio: true,
								filter(event) {
									return event.card && event.card.name === "sha" && event.notLink() && event.player.getCards("he").length > 0;
								},
								prompt2(event, player) {
									return `你可以防止此伤害(${Math.max(event.num, 0)}点)，然后依次弃置目标角色的${Math.max(event.num + 1, 1)}张牌。`
								},
								check(event, player) {
									var target = event.player;
									var eff = get.damageEffect(target, player, player, event.nature);
									if (get.attitude(player, target) > 0) {
										if (
											eff >= 0 ||
											(event.nature &&
												target.isLinked() &&
												game.hasPlayer(cur => {
													return cur !== target && cur.isLinked() && get.damageEffect(cur, player, player, event.nature) > 0;
												}))
										) {
											return false;
										}
										return true;
									}
									if (eff <= 0) {
										return true;
									}
									if (target.hp === 1 || player.hasSkill("tianxianjiu")) {
										return false;
									}
									if (
										!target.hasSkillTag("filterDamage", null, {
											player: player,
											card: event.card,
											jiu: player.hasSkill("jiu"),
										})
									) {
										if (
											event.num > 1 ||
											player.hasSkillTag("damageBonus", true, {
												player: player,
												card: event.card,
											})
										) {
											return false;
										}
									}
									if (target.countCards("he") < 2) {
										return false;
									}
									var num = 0;
									var cards = target.getCards("he");
									for (var i = 0; i < cards.length; i++) {
										if (get.value(cards[i]) > 6) {
											num++;
										}
									}
									if (num >= 2) {
										return true;
									}
									return false;
								},
								logTarget: "player",
								async content(event, trigger, player) {
									trigger.cancel();
									let num = Math.max(trigger.num + 1, 1)
									while (num > 0 && trigger.player.countDiscardableCards(player, "he")) {
										player.line(trigger.player);
										await player.discardPlayerCard("he", trigger.player, true);
										num--
									}
								},
								"skill_id": "hanbing_skill",
								"_priority": -25,
							};
							lib.translate.hanbing_info = "当你因执行【杀】的效果而造成伤害时，若目标角色有能被弃置的牌，则你可以防止此伤害，然后依次弃置目标角色的X+1张牌。(X为伤害值且至少为0)";
							lib.translate.hanbing_skill_info = "当你因执行【杀】的效果而造成伤害时，若目标角色有能被弃置的牌，则你可以防止此伤害，然后依次弃置目标角色的X+1张牌。(X为伤害值且至少为0)";
							lib.skill.cixiong_skill = {
								equipSkill: true,
								trigger: {
									player: "useCardToPlayered",
								},
								audio: true,
								logTarget: "target",
								check(event, player) {
									if (get.attitude(player, event.target) > 0) {
										return true;
									}
									var target = event.target;
									return target.countCards("h") === 0 || !target.hasSkillTag("noh");
								},
								filter(event, player) {
									if (event.card.name !== "sha") {
										return false;
									}
									if (!player.countDiscardableCards("h", player)) return false;
									return true
								},
								async cost(event, trigger, player) {
									event.result = await player.chooseToDiscard(player, "h", false)
										.set("filterCard", (card, player) => {
											return true
										})
										.set("selectCard", 1)
										.set("prompt", `是否对 ${get.translation(trigger.target)} 发动【雌雄双股剑】？`)
										.set("prompt2", `当你使用【杀】指定目标角色后，你可以弃置一张手牌，令其选择一项：1.弃置一张手牌；2.令你摸一张牌`)
										.set("chooseonly", true)
										.forResult();
								},
								async content(event, trigger, player) {
									await player.modedDiscard(event.cards);
									if (!trigger.target.countCards("h")) {
										event.result = { bool: false };
									} else {
										event.result = await trigger.target
											.chooseToDiscard("弃置一张手牌，或令" + get.translation(player) + "摸一张牌")
											.set("ai", function (card) {
												const bool = get.event().bool;
												if (!bool) {
													return 0;
												}
												if (get.name(card) === "shan") {
													return bool - get.event().shan * get.value(card);
												}
												return bool - get.value(card);
											})
											.set(
												"bool",
												(function () {
													const hs = trigger.target.countCards("h"),
														att = get.attitude(trigger.target, trigger.player);
													if (!hs || att > 0) {
														return false;
													}
													if (trigger.target.hasSkillTag("noh")) {
														return 8;
													}
													if (get.effect(trigger.target, trigger.card, player, trigger.target) >= 0) {
														return 6;
													}
													return -att - Math.max(0, 4 - trigger.target.hp) * 2;
												})()
											)
											.set(
												"shan",
												(function () {
													if (
														player.hasSkillTag("directHit_ai", true, {
															target: trigger.target,
															card: trigger.card,
														})
													) {
														return 0;
													}
													const shans = trigger.target.mayHaveShan(trigger.target, "use", true, "count");
													if (shans === 0 || shans > 2) {
														return 1;
													}
													if (shans === 1) {
														return 3.6 / Math.min(3.6, trigger.target.getHp());
													}
													return 1.8 / Math.min(1.8, trigger.target.getHp());
												})()
											)
											.forResult();
									}
									if (event.result.bool === false) {
										await player.draw();
									}
								},
								"skill_id": "cixiong_skill",
								"_priority": -25,
							};
							lib.translate.cixiong_skill_info = "当你使用【杀】指定目标角色后，你可以弃置一张手牌，令其选择一项：1.弃置一张手牌；2.令你摸一张牌。";
							lib.translate.cixiong_info = "当你使用【杀】指定目标角色后，你可以弃置一张手牌，令其选择一项：1.弃置一张手牌；2.令你摸一张牌。";
						},
						[],
					];
				}
				lib.skill.hanbing_skill = {
					equipSkill: true,
					trigger: {
						source: "damageBegin2",
					},
					audio: true,
					filter(event) {
						return event.card && event.card.name === "sha" && event.notLink() && event.player.getCards("he").length > 0;
					},
					prompt2(event, player) {
						return `你可以防止此伤害(${Math.max(event.num, 0)}点)，然后依次弃置目标角色的${Math.max(event.num+1, 1)}张牌。`
					},
					check(event, player) {
						var target = event.player;
						var eff = get.damageEffect(target, player, player, event.nature);
						if (get.attitude(player, target) > 0) {
							if (
								eff >= 0 ||
								(event.nature &&
									target.isLinked() &&
									game.hasPlayer(cur => {
										return cur !== target && cur.isLinked() && get.damageEffect(cur, player, player, event.nature) > 0;
									}))
							) {
								return false;
							}
							return true;
						}
						if (eff <= 0) {
							return true;
						}
						if (target.hp === 1 || player.hasSkill("tianxianjiu")) {
							return false;
						}
						if (
							!target.hasSkillTag("filterDamage", null, {
								player: player,
								card: event.card,
								jiu: player.hasSkill("jiu"),
							})
						) {
							if (
								event.num > 1 ||
								player.hasSkillTag("damageBonus", true, {
									player: player,
									card: event.card,
								})
							) {
								return false;
							}
						}
						if (target.countCards("he") < 2) {
							return false;
						}
						var num = 0;
						var cards = target.getCards("he");
						for (var i = 0; i < cards.length; i++) {
							if (get.value(cards[i]) > 6) {
								num++;
							}
						}
						if (num >= 2) {
							return true;
						}
						return false;
					},
					logTarget: "player",
					async content(event,trigger,player) {
						trigger.cancel();
						let num = Math.max(trigger.num + 1, 1)
						while (num > 0 && trigger.player.countDiscardableCards(player, "he")) {
							player.line(trigger.player);
							await player.discardPlayerCard("he", trigger.player, true);
							num--
						}
					},
					"skill_id": "hanbing_skill",
					"_priority": -25,
				};
				lib.translate.hanbing_info="当你因执行【杀】的效果而造成伤害时，若目标角色有能被弃置的牌，则你可以防止此伤害，然后依次弃置目标角色的X+1张牌。(X为伤害值且至少为0)";
				lib.translate.hanbing_skill_info = "当你因执行【杀】的效果而造成伤害时，若目标角色有能被弃置的牌，则你可以防止此伤害，然后依次弃置目标角色的X+1张牌。(X为伤害值且至少为0)";
				lib.skill.cixiong_skill = {
					equipSkill: true,
					trigger: {
						player: "useCardToPlayered",
					},
					audio: true,
					logTarget: "target",
					check(event, player) {
						if (get.attitude(player, event.target) > 0) {
							return true;
						}
						var target = event.target;
						return target.countCards("h") === 0 || !target.hasSkillTag("noh");
					},
					filter(event, player) {
						if (event.card.name !== "sha") {
							return false;
						}
						if (!player.countDiscardableCards("h", player)) return false;
						return true
					},
					async cost(event, trigger, player) {
						event.result = await player.chooseToDiscard(player, "h", false)
							.set("filterCard", (card, player) => {
								return true
							})
							.set("selectCard", 1)
							.set("prompt", `是否对 ${get.translation(trigger.target)} 发动【雌雄双股剑】？`)
							.set("prompt2", `当你使用【杀】指定目标角色后，你可以弃置一张手牌，令其选择一项：1.弃置一张手牌；2.令你摸一张牌`)
							.set("chooseonly", true)
							.forResult();
					},
					async content(event, trigger, player) {
						await player.modedDiscard(event.cards);
						if (!trigger.target.countCards("h")) {
							event.result = { bool: false };
						} else {
							event.result = await trigger.target
								.chooseToDiscard("弃置一张手牌，或令" + get.translation(player) + "摸一张牌")
								.set("ai", function (card) {
									const bool = get.event().bool;
									if (!bool) {
										return 0;
									}
									if (get.name(card) === "shan") {
										return bool - get.event().shan * get.value(card);
									}
									return bool - get.value(card);
								})
								.set(
									"bool",
									(function () {
										const hs = trigger.target.countCards("h"),
											att = get.attitude(trigger.target, trigger.player);
										if (!hs || att > 0) {
											return false;
										}
										if (trigger.target.hasSkillTag("noh")) {
											return 8;
										}
										if (get.effect(trigger.target, trigger.card, player, trigger.target) >= 0) {
											return 6;
										}
										return -att - Math.max(0, 4 - trigger.target.hp) * 2;
									})()
								)
								.set(
									"shan",
									(function () {
										if (
											player.hasSkillTag("directHit_ai", true, {
												target: trigger.target,
												card: trigger.card,
											})
										) {
											return 0;
										}
										const shans = trigger.target.mayHaveShan(trigger.target, "use", true, "count");
										if (shans === 0 || shans > 2) {
											return 1;
										}
										if (shans === 1) {
											return 3.6 / Math.min(3.6, trigger.target.getHp());
										}
										return 1.8 / Math.min(1.8, trigger.target.getHp());
									})()
								)
								.forResult();
						}
						if (event.result.bool === false) {
							await player.draw();
						}
					},
					"skill_id": "cixiong_skill",
					"_priority": -25,
				};
				lib.translate.cixiong_skill_info="当你使用【杀】指定目标角色后，你可以弃置一张手牌，令其选择一项：1.弃置一张手牌；2.令你摸一张牌。";
				lib.translate.cixiong_info = "当你使用【杀】指定目标角色后，你可以弃置一张手牌，令其选择一项：1.弃置一张手牌；2.令你摸一张牌。";
			}
			// 音乐背景由 func/media.js 按播放请求管理，不再拦截所有音频元素的 src。
			// 导入角色
			game.import('character', function () {
				const poolCharacters = { ...characters };
				const bossInPool = lib.config.extension_一中杀_yzs_boss_pool === true;
				for (const name of ["SixSoulsFlowey_yzs", "MegumiSukuna_yzs", "GojoSatoru_yzs"]) {
					// 仅调整本次导入的副本；关闭时仍可点将，开启时解除随机选将限制。
					poolCharacters[name] = { ...characters[name], isAiForbidden: !bossInPool };
					if (bossInPool && lib.config.mode !== "boss") {
						// BOSS 标签还会自动加入 forbidai，并被 characterDisabled2 排除。
						// 普通模式解除该标签，挑战模式保留原始 BOSS 定义。
						poolCharacters[name].isBoss = false;
					}
				}
				const banRarities = ["rare", "epic", "legend", "prestige"];
				const characterFilter = {};
				for (const name of Object.keys(characters)) {
					characterFilter[name] = () => {
						const threshold = banRarities.indexOf(lib.config.extension_一中杀_yzs_ban_rarity);
						return threshold < 0 || banRarities.indexOf(game.getRarity(name)) < threshold;
					};
				}
				var YZS = {
					name: 'SCHyzs',
					connect: true,
					character: poolCharacters,
					characterFilter,
					characterIntro: { ...characterIntros },
					characterSubstitute: { ...characterSubstitutes },
					characterTitle: { ...characterTitles },
					characterSort: {
						SCHyzs: { ...characterSort }
					},
					characterReplace: { ...characterReplaces },
					dynamicTranslate: { ...dynamicTranslates },
					skill: {
						...skills,
						...skills1,
						...skills2,
						...skills3,
						...skills4,
						...skills5,
						...skills6,
						...skills7,
					},
					translate: { ...translates, },
				};
				return YZS;
			});
			let abc = function () {
				window.yzs(lib, game, ui, get, ai, _status);
			};
			let path = lib.assetURL + "extension/" + "一中杀" + "/";
			let yzs = {};
			//武将
			if (!yzs.character) yzs.character = [];
			//卡牌
			if (!yzs.card) yzs.card = [];
			//自定义函数
			if (!yzs.func) yzs.func = [];
			yzs.func.add("trigger");
			yzs.func.add("settle");
			lib.init.css(path, 'extension');
			//循环导入
			for (let id in yzs) {
				let list = yzs[id];
				if (list && Array.isArray(list)) {
					for (let idx of list) {
						if (typeof idx === "string") lib.init.js(path + id, idx, abc);
					};
				};
			};
			//卡牌
			lib.init.js(path, "card");

		},
		content: function (config, pack) {
			//【更新说明】
			let gengxin_yzs = [
				{
					type: "text",
					data: `○新增武将：`,
				},
				{
					type: "players", data: [
						"yzs_Laetitia",
						"yzs_GetoSuguru",
						"yzs_TakabaFumihiko",
						"yzs_Regulus",
						"yzs_Dio",
						"yzs_Levi",
						"yzs_Flowey"
					]
				},
				{
					type: "text",
					data: `○武将调整：`,
				},
				{
					type: "players", data: [
						"CMoon_EnricoPucci_yzs",
						"SCP079_yzs",
						"SCP106_yzs",
						"yzs_ThreeBirds",
						"yzs_JoGo",
						"yzs_Remilia_Scarlet",
						"Yan_yzs",
						"Fern_yzs"
					]
				},
			];
			game.showExtensionChangeLog(gengxin_yzs, "一中杀");
			// 本体解除加载超时检查后再联网。联机各端各自下载，当前对局继续使用已加载的版本。
			const check = () => updater.startAutoUpdate(EXTENSION_VERSION);
			if (Array.isArray(lib.onfree)) lib.onfree.push(check);
			else check();
		
		},
		help: {},
		config: {
			yzs_records: {
				name: "查看战绩",
				intro: "查看单机、联机总计及各模式的武将胜率；支持武将名、拼音和完整扩展名搜索。",
				clear: true,
				onclick() {
					if (game.yzsRecords?.open) game.yzsRecords.open();
					else alert("历史战绩模块未能加载，请使用《一中杀》的“检查更新”补齐文件后重启游戏。");
				},
			},
			yzs_ban_rarity: {
				name: "一键禁用",
				intro: "生成选将候选时，禁用所选品质及以上的《一中杀》武将。",
				init: "off",
				item: {
					off: "关闭",
					rare: "精品及以上",
					epic: "史诗及以上",
					legend: "传说及以上",
					prestige: "仅至臻",
				},
			},
			yzs_boss_pool: {
				name: "BOSS进将池",
				intro: "开启后，六魂花、宿傩（伏黑惠）和五条悟可进入随机将池；仍遵循手动禁将及“一键禁用”设置。重启游戏后生效；联机随机将池由房主设置决定。",
				init: false,
			},
			version_display: {
				name: "<span style=\"color:#ffa348\">当前版本：v" + EXTENSION_VERSION + "</span>",
				clear: true,
				intro: "点击查看更新进度、待安装版本和检查结果。",
				onclick() {
					const lines = ["《一中杀》当前版本 v" + EXTENSION_VERSION];
					if (startupError) lines.push(startupError);
					if (updater.pendingVersion && !updater.updateStatus.startsWith("v" + updater.pendingVersion + " ")) {
						lines.push("已下载并保留 v" + updater.pendingVersion);
					}
					lines.push(updater.updateStatus);
					alert(lines.join("\n"));
				},
			},
			update_source: {
				name: `<font color="#9c27b0">更新镜像源`,
				init: "0",
				item: {
					0: "扩展官方源",
					1: "GitHub官方源",
					2: "gh-proxy全球镜像",
					3: "gh-proxy国内镜像",
					4: "tvv.tw镜像源",
				}
			},
			update_method: {
				name: `<font color="#2196f3">极速更新`,
				init: false,
				intro: "开启后，在线更新将跳过音频、视频和图片等大文件，仅更新代码、样式和配置文件，显著加快更新速度。",
			},
			auto_update: {
				name: `<font color="#e91e63">自动静默更新</font>`,
				init: true,
				intro: "启动时按清单检查一次本地缺失文件，即使版本和清单都相同也会自动补齐。极速更新仅检查代码、样式和配置。之后每10分钟检查仓库改动，遇到本地修改冲突会暂停。单机和联机都能边玩边下，不弹窗、不自动重启。重启游戏或联机重载页面后生效。点「当前版本」查看进度和结果。",
				onclick(enabled) {
					game.saveExtensionConfig("一中杀", "auto_update", enabled);
					if (enabled) updater.startAutoUpdate(EXTENSION_VERSION);
					else updater.stopAutoUpdate();
				},
			},
			check_update: {
				name: checkLabel,
				intro: "手动检查可修复同版本文件。再次点击可停止检查或下载。对局中和联机时只下载，重启后生效。单机对局外可确认安装并重启。",
				clear: true,
				onclick: async function () {
					if (this.yzsChecking) {
						this.textContent = updater.cancelUpdate() ? "正在取消…" : "正在安装，请稍候";
						return;
					}
					clearTimeout(this.yzsReset);
					this.yzsChecking = true;
					this.innerHTML = `<span style="color:#ffa348">检查中 · 点击取消</span>`;
					try {
						await updater.default(true, EXTENSION_VERSION);
						this.textContent = "检查结束";
					} catch {
						this.textContent = "更新失败";
					} finally {
						this.yzsChecking = false;
						this.yzsReset = setTimeout(() => {
							this.innerHTML = checkLabel;
						}, 2000);
					}
				},
			},
			"yzs_bgm": {
				name: `<font color="#e91e63">专属BGM<small>(下局生效)`,
				init: true,
				intro: "场上存在本扩展角色时是否播放BGM<br><small>(下局生效)</small><br>开启后，部分的角色的角色曲将会加入背景BGM<small>(重启2次生效)",
			},
			"yzsTotem": {
				name: `<font color="#E661A0">开启${get.poptip("storm_yzs")}<small>(下局生效)`,
				init: false,
				intro: `是否开启开局${get.poptip("Totem_yzs")}？（关闭后，非风暴相关机制武将将无法召引风暴）<br>下局游戏生效`,
			},
			"yzsProtect": {
				name: `<font color="#f1e48e">开局护甲保护<small>(下局生效)`,
				intro: `是否开启开局护甲保护？（开启后，持续时间内，所有角色轮次开始时获得1点${get.poptip("tempHujia")}，持续至下一轮）<br>下局游戏生效`,
				init: '0',
				item: {
					0: '无保护',
					1: '持续1轮',
					2: '持续2轮',
					3: '持续3轮',
				},
			},
			"yzsUndying": {
				name: '<font color="#f1e48e">开局丝血保护<small>(下局生效)',
				intro: `是否开启开局丝血保护？（开启后，每名角色在自己的回合开始前，体力值至多下降至1<br><small>
				特殊地，以下情况不适用丝血保护：
				<br>嗔嘘发动【舍身】而受到伤害
				<br>“爱国者”发动【坚盾】而受到伤害<br> </small>下局游戏生效`,
				init: false,
			},
			yzs_title: {
				name: '<font color="#f1e48e">小提示<small>(重启生效)',
				intro: `开启小提示，开启后游戏期间屏幕顶部随机播放小提示`,
				init: true,
			},
			yzs_Exequip: {
				name: '<font color="#f1e48e">装备修改<small>(重启生效)',
				intro: `开启后修改装备部分装备的技能效果（雌雄双股剑和寒冰剑）`,
				init: true,
			},
			yzs_rg: {
				name: '<font color="#f1e48e">开启肉鸽<small>(重启生效)',
				intro: `开启后开启boss武将的肉鸽模式（对boss造成伤害可以抽取随机技能或复活币）`,
				init: true,
			},
		},
		package: {
			intro: `
            <div style="color:#ffa348">• 有问题可加群：</div><br>
            <div style="color:#ffa348">&nbsp;&nbsp;Q:1015772605</div><br>
            <div style="color:#ffa348">• 角色设计：御.sky/先天虚体阿阳/加农/海马吉人/Etermpty</div><br>
            <div style="color:#ffa348">• 版本号：v${EXTENSION_VERSION}</div><br>
            `,
			author: "御.sky",
			diskURL: "",
			forumURL: "",
			version: EXTENSION_VERSION,
		},
		files: {}, connect: true
	};
}
