import {
	lib,
	game,
	ui,
	get,
	ai,
	_status
} from "../../noname.js";
import {
	playPrisonRealm, sealDuration, playGoldenCoil, playDigestCircle, playBrownSpray,
	playArmor, playGreenRoar, playSnap, snapDelay,
} from "./func/effects.js";
/** @type { importCharacterConfig['skill'] } */
const skills = {
	//蓄能
	yzs_PP: {
		charlotte: true,
		locked: true,
		mark: true,
		markimage: 'extension/一中杀/image/Fuka_yzs.png',
		intro: {
			name: "蓄能",
			content: function (storage, player) {
				const max = player.yzs_getPPLimit()
				return "当前蓄能点：" + player.countMark("yzs_PP") + "/" + max;
			},
		},
	},
	//博丽灵梦
	yzs_bolijiejie: {
		settle(player) {
			const targets = game.filterPlayer();
			const outside = [];
			const inside = [];
			for (let target of targets) {
				if (target.hasSkill("yzs_bolijiejie_buff")) {
					inside.push(target);
				} else {
					outside.push(target)
				}
			}
			var imagePath = lib.assetURL + "/extension/一中杀/image/background/InBarrier_yzs_skill.jpg"
			// 创建一个唯一的ID来标识这个背景
			var id = "yzs_bolijiejie";

			// 2. 广播创建图片
			game.broadcastAll((imagePath, zIndex, id, inside) => {
				if (inside.includes(game.me)) {
					let img = document.getElementById(id);
					if (img) {
						clearTimeout(img._yzsRemoveTimer);
						delete img._yzsRemoveTimer;
						img.style.opacity = "1";
						return;
					}
					img = game.yzs_createEffectMedia("img");
					img.id = id; // 给图片加上唯一标识
					img.src = imagePath;
					img.style.position = "fixed";
					img.style.left = "0";
					img.style.top = "0";
					img.style.width = "100%";
					img.style.height = "100%";
					img.style.objectFit = "cover";
					img.style.zIndex = zIndex;
					img.style.opacity = 0;
					img.style.pointerEvents = "none";
					img.style.transition = "opacity 0.5s ease-out";
					document.body.appendChild(img);
					setTimeout(() => {
						if (!img._yzsRemoveTimer && img.isConnected) img.style.opacity = "1";
					}, 50);
				} else {
					let img = document.getElementById(id);
					if (img) {
						img.style.opacity = "0";
						clearTimeout(img._yzsRemoveTimer);
						img._yzsRemoveTimer = setTimeout(() => {
							img.remove(); // 渐隐后移除
						}, 600);
					}
				}
			}, imagePath, 0, id, inside);
		},

		group: ["yzs_bolijiejie_hujia"],
		subSkill: {
			buff: {
				mark: true,
				charlotte: true,
				marktext: "界",
				intro: {
					content: "当前处于结界内",
					name: "结界内",
				},
			},
			hujia: {
				trigger: {
					player: ["changeHujiaAfter", "dieAfter"]
				},
				priority: 1245,
				forced: true,
				popup: false,
				filter(event, player) {
					if (event.name == "die") return true;
					return event.num < 0 && !player.hujia;
				},
				async content(event, trigger, player) {
					for (let target of game.filterPlayer()) {
						target.removeSkill("yzs_bolijiejie_buff")
						target.removeTip("yzs_bolijiejie_buff");
					}
					lib.skill.yzs_bolijiejie.settle(player);
				},
			},
		},
		nobracket: true,
		enable: "phaseUse",
		filter(event, player) {
			return !game.hasPlayer(target => target.hasSkill("yzs_bolijiejie_buff")) && player.countMark("yzs_PP") > 0;
		},
		filterTarget(card, player, target) {
			return !target.hasSkill("hidden_yzs");
		},
		selectTarget: 1,
		async content(event, trigger, player) {
			player.yzs_removePP()
			event.target.addTip("yzs_bolijiejie_buff", "结界内", false);
			event.target.addSkill("yzs_bolijiejie_buff");
			lib.skill.yzs_bolijiejie.settle(player);
			let num = 1 - player.hujia;
			if (num == 0) return;
			await player.changeHujia(num);
		},
		ai: {
			order(item, player) {
				return player.hujia > 1 ? 0 : 9;
			},
			result: {
				target(player, target) {
					if (target.hasSkill("yzs_leyuan")) return 3;
					return 1 + (target.hp <= 1 ? 3 : 0) + Math.max(0, 3 - target.countCards("h")) / 3;
				},
			},
		},
	},
	yzs_leyuan: {
		global: ["yzs_leyuan_global"],
		group: ["yzs_leyuan_damage"],
		subSkill: {
			damage: {
				locked: true,
				forced: true,
				priority: 23,
				trigger: {
					global: "damageBegin4",
				},
				filter(event, player) {
					if (player.hujia <= 0) return false;
					if (!event.player.hasSkill("yzs_bolijiejie_buff")) return false;
					return event.num >= event.player.hp && event.num > 0;
				},
				async content(event, trigger, player) {
					trigger.cancel();
					await player.changeHujia(-trigger.num);
				}
			},
			global: {
				charlotte: true,
				forced: true,
				priority: 77,
				trigger: {
					player: "phaseDrawBegin2",
				},
				forced: true,
				filter(event, player) {
					return !event.numFixed && player.hasSkill("yzs_bolijiejie_buff")// && game.hasPlayer(target => target.hasSkill("yzs_bolijiejie")&&target.hujia>0);
				},
				async content(event, trigger, player) {
					trigger.num += player.hasSkill("yzs_leyuan") ? 2 : 1;
				},
				ai: {
					threaten: 2.3,
				},
				mod: {
					maxHandcard(player, num) {
						if (!player.hasSkill("yzs_bolijiejie_buff")) return num;
						//	if (!game.hasPlayer(target => target.hasSkill("yzs_bolijiejie") && target.hujia > 0)) return num;
						if (player.hasSkill("yzs_leyuan")) return num + 2;
						return num + 1;
					},
					globalTo(from, to, num) {
						//	if (!game.hasPlayer(target => target.hasSkill("yzs_bolijiejie") && target.hujia > 0)) return;
						if (from.hasSkill("yzs_leyuan") || to.hasSkill("yzs_leyuan")) return num;
						if (from.hasSkill("yzs_bolijiejie_buff") != to.hasSkill("yzs_bolijiejie_buff")) return Infinity;
					},
				},
			},
		},
		locked: true,
		forced: true,
		priority: 11,
		trigger: {
			player: ["phaseBegin", "useCard", "respond"]
		},
		filter(event, player) {
			if (player.countMark("yzs_PP") >= player.yzs_getPPLimit()) return false;
			if (event.name == "phase") return true;
			else if (event.name == "useCard" || event.name == "respond") {
				return get.color(event.card, player) == "red"
			}
			return false;
		},
		async content(event, trigger, player) {
			player.yzs_addPP();
		}
	},
	yzs_yinyangyu: {
		subSkill: {
			buff: {
				charlotte: true,
				mod: {
					cardUsable(card, player, num) {
						if (card.name == "sha") return num + player.countMark("yzs_yinyangyu_buff");
					},
				},
				onremove: "storage",
				sub: true,
				sourceSkill: "yzs_yinyangyu",
			},
		},
		nobracket: true,
		enable: "phaseUse",
		filter(event, player) {
			return player.countMark("yzs_PP") > 0;
		},
		manualConfirm: true,
		prompt(event, player) {
			if (player.hasSkill("yzs_bolijiejie_buff")) return `出牌阶段，你可消耗1点${get.poptip("yzs_PP")}，若你为“结界”内角色，你本回合出【杀】数+1并获得1枚【梦】标记，然后你可令1名角色加入或离开“结界”内`;
			return `出牌阶段，你可消耗1点${get.poptip("yzs_PP")}，若你为“结界”外角色，你摸1张牌并指定1名其他角色，你观看其手牌并可与其交换1张手牌`;
		},
		async content(event, trigger, player) {
			player.yzs_removePP();
			game.trySkillAudio("bagua_skill");
			player.playEffectOL(lib.skill.yinyangyu_yzs.Effect);
			if (player.hasSkill("yzs_bolijiejie_buff")) {
				player.addTempSkill("yzs_yinyangyu_buff")
				player.addMark("yzs_yinyangyu_buff", 1, false)
				player.addMark("yzs_mengxiangfengyin");
				let result = await player.chooseTarget("你可令1名角色加入或离开“结界”内")
					.set("onChooseTarget", function () {
						const event = get.event();
						event.targetprompt2.add(target => {
							if (!target.classList.contains("selectable")) {
								return;
							}
							if (target.hasSkill("yzs_bolijiejie_buff")) return "逐出结界内";
							return "纳入结界内"
						});
					})
					.set("filterTarget", (card, player, target) => {
						return !target.hasSkill("hidden_yzs")
					})
					.set("ai", target => {
						const player = get.player();
						const att = get.attitude(player, target);
						const benefit = att * (target.hp <= 1 ? 2 : 1);
						return target.hasSkill("yzs_bolijiejie_buff") ? -benefit : benefit;
					})
					.forResult();
				if (result?.bool && result.targets?.length) {
					let target = result.targets[0];
					if (target.hasSkill("yzs_bolijiejie_buff")) {
						target.removeSkill("yzs_bolijiejie_buff")
						target.removeTip("yzs_bolijiejie_buff");
					} else {
						target.addTip("yzs_bolijiejie_buff", "结界内", false);
						target.addSkill("yzs_bolijiejie_buff")
					}
					lib.skill.yzs_bolijiejie.settle(player);
				}
			} else {
				await player.draw();
				if (!game.hasPlayer(target => player != target && target.countCards("h") && !target.hasSkill("hidden_yzs"))) return;
				let result = await player.chooseTarget()
					.set("filterTarget", function (card, player, target) {
						return player != target && target.countCards("h") && !target.hasSkill("hidden_yzs")
					})
					.set("forced", true)
					.set("ai", target => {
						const player = get.player();
						return -get.attitude(player, target) + Math.min(2, target.countCards("h") / 2);
					})
					.set("prompt", "阴阳玉")
					.set("prompt2", "观看并与1名其他角色交换1张手牌")
					.setHiddenSkill(event.name.slice(0, -5))
					.forResult();
				if (!result.bool) return;
				const target = result.targets[0];
				const num = 1;
				let dialog = [];
				function filterButton(button, player) {
					if (!ui.selected.buttons || !ui.selected.buttons.length) return true;
					const select = get.event().selectButton;
					const max = Array.isArray(select) ? select[1] : select;
					let players = ui.selected.buttons.filter(i => get.owner(i.link) == player);
					let targets = ui.selected.buttons.filter(i => get.owner(i.link) != player);
					if (players.length >= max / 2) {
						if (get.owner(button.link) == player) return false;
					}
					if (targets.length >= max / 2) {
						if (get.owner(button.link) != player) return false;
					}
					return true
				}
				function filterOk(button) {
					const player = get.event().player
					if (!ui.selected.buttons || !ui.selected.buttons.length) return true;
					let players = ui.selected.buttons.filter(i => get.owner(i.link) == player);
					let targets = ui.selected.buttons.filter(i => get.owner(i.link) != player);
					if (players.length != targets.length) return false;
					return true;
				}
				function processAI(button) {
					const { player, target } = get.event();
					const card = button.link;
					const mine = get.owner(card) === player;
					const friendly = get.attitude(player, target) > 0;
					const value = get.value(card, player);
					if (friendly) {
						// 友方只交换双方各自更需要的牌。
						return mine ? get.value(card, target) - value : value - get.value(card, target);
					}
					if (!ui.selected.buttons.length) {
						if (mine) return 0;
						const cheapest = Math.min(...player.getCards("h").map(c => get.value(c, player)));
						return value - cheapest;
					}
					return get.value(ui.selected.buttons[0].link, player) - value;
				}

				if (target.getCards("h").length > 0) {
					dialog.push(`${get.translation(target)}的手牌`);
					dialog.push(target.getCards("h"))
				}
				if (player.getCards("h").length > 0) {
					dialog.push(`你的手牌`);
					dialog.push(player.getCards("h"))
				}
				if (!dialog.length) {
					return;
				}
				let next = player.chooseButton([2, 2 * num], dialog);
				next.set("target", target);
				next.set("forced", false);
				next.set("filterButton", filterButton);
				next.set("filterOk", filterOk);
				next.set("complexSelect", true);
				next.set("ai", processAI);
				result = await next.forResult();
				if (result.bool && result.links.length) {
					let cards1 = result.links.filter(i => get.owner(i) == player)
					let cards2 = result.links.filter(i => get.owner(i) != player)
					await player.swapHandcards(target, cards1, cards2);
				}
				await game.delayex();
			}
		},
		ai: {
			order(item, player) {
				if (!player.hasSkill("yzs_bolijiejie_buff")) return 6;
				const dreams = player.countMark("yzs_mengxiangfengyin");
				const pp = player.countMark("yzs_PP");
				if (dreams >= 3 && pp === 1) return 0;
				if (player.hasSha() && player.getCardUsable("sha") < 1) return 10;
				return dreams % 3 === 2 && pp > 1 ? 7 : 2;
			},
			result: {
				player: 1,
			},
		},
	},
	yzs_mengxiangfengyin: {
		nobracket: true,
		audio: "mengxiangfengyin_yzs",
		nobracket: true,
		marktext: "梦",
		intro: {
			content: "当前有#枚【梦】标记",
			name: "梦",
		},
		enable: "phaseUse",
		filter(event, player) {
			return game.hasPlayer(target => target.hasSkill("yzs_bolijiejie_buff")) && player.countMark("yzs_PP") > 0 && player.countMark("yzs_mengxiangfengyin") >= 3;
		},
		filterTarget(card, player, target) {
			return !target.hasSkill("hidden_yzs");
		},
		selectTarget: 1,
		async content(event, trigger, player) {
			player.yzs_removePP();
			let num = Math.floor(player.countMark("yzs_mengxiangfengyin") / 3);
			const result = await player
				.chooseNumbers('梦想封印', [{ prompt: '请选择你要造成伤害的次数', min: 1, max: num }], true)
				.set('processAI', () => {
					const { victim, numz } = get.event();
					return [Math.min(numz, Math.max(1, victim.hp + (victim.hujia || 0)))];
				})
				.set("victim", event.target)
				.set('numz', num)
				.forResult()
			if (result?.bool && result.numbers?.length) {
				num = result.numbers[0];
				player.removeMark("yzs_mengxiangfengyin", 3 * num);
				while (num--) {
					await event.target.damage();
				}
			}
		},
		ai: {
			order: 8,
			result: {
				target(player, target) {
					return get.damageEffect(target, player, target);
				},
			},
		}
	},
	//终末鸟
	yzs_chengjie: {
		group: ["yzs_chengjie_damage"],
		subSkill: {
			damage: {
				forced: true,
				popup: false,
				priority: 89,
				trigger: {
					player: "useCard"
				},
				filter(event, player) {
					//	game.log(event.getParent().name)
					return event.getParent()?.logSkill == "yzs_chengjie"
				},
				async content(event, trigger, player) {
					if (!trigger.baseDamage) trigger.baseDamage = 0;
					trigger.baseDamage++;
				}
			}
		},
		locked: true,
		forced: true,
		popup: false,
		priority: 4,
		mod: {
			cardUsable: function (card, player, num) {
				if (player.countMark("yzs_chengjie")) return;
				if (_status.currentPhase == player) {
					if (card.name == 'sha') return false;
				}
			},
			cardEnabled(card, player) {
				if (player.countMark("yzs_chengjie")) return;
				if (_status.currentPhase == player) {
					if (card.name == 'sha') return false;
				}
			},
		},
		trigger: {
			player: "damageAfter",
			source: 'damageAfter',
		},
		filter(event, player) {
			if (event.player == player) {
				return event.source && player.canUse({ name: "sha" }, event.source, false);
			}
			if (event.source == player) {
				return event.player && player.canUse({ name: "sha" }, event.player, false);
			}
			return false;
		},
		async content(event, trigger, player) {
			let target = player == trigger.source ? trigger.player : trigger.source;
			await player
				.chooseToUse(
					function (card, player, event) {
						var name = get.name(card);
						if (name != "sha") {
							return false;
						}
						return lib.filter.cardEnabled.apply(this, arguments);
					},
					"惩戒：是否对【" + get.translation(target) + "】使用一张【杀】？(此牌伤害+1)"
				)
				.set("logSkill", "yzs_chengjie")
				.set("complexSelect", true)
				.set("filterTarget", function (card, player, target) {
					return target == get.event().sourcex;
				})
				.set("sourcex", target)
				.set("ai2", target => {
					const effect = get.cacheEffectUse(target);
					return effect > 0 && target.hp + target.hujia <= 2 ? effect * 2 : effect;
				})
				.set("addCount", false);
		},
	},
	yzs_shenpan: {
		locked: true,
		priority: 4,
		mod: {
			cardUsable: function (card, player, num) {
				if (player.countMark("yzs_shenpan")) return;
				if (_status.currentPhase == player) {
					if (get.type2(card, player) == "trick") return false;
				}
			},
			cardEnabled(card, player) {
				if (player.countMark("yzs_shenpan")) return;
				if (_status.currentPhase == player) {
					if (get.type2(card, player) == "trick") return false;
				}
			},
		},
		trigger: {
			player: "useCardToPlayered",
			target: "useCardToTargeted",
		},
		filter(event, player) {
			if (get.type2(event.card) != "trick") return false;
			let target = event.player == player ? event.target : event.player;
			return target?.isIn() && player.canCompare(target);
		},
		check(event, player) {
			const other = event.player === player ? event.target : event.player;
			if (get.attitude(player, other) >= 0) return false;
			return player.hasCard(card => get.number(card, player) >= 10 ||
				(get.value(card, player) < 5 && (other.countCards("h") <= 2 || player.needsToDiscard())), "h");
		},
		prompt(event, player) {
			let target = event.player == player ? event.target : event.player;
			return `是否与 ` + get.translation(target) + ` 拼点？`;
		},
		prompt2: "若你胜则摸1张牌",
		async content(event, trigger, player) {
			let target = trigger.player == player ? trigger.target : trigger.player;
			let result = await player.chooseToCompare(target).forResult();
			if (result.tie) { return }
			var players = [player, target];
			if (result.bool) players.reverse();
			const winner = players[1];
			const loser = players[0]
			if (winner == player) await winner.draw();
		},
	},
	yzs_jianshi: {
		locked: true,
		priority: 4,
		mod: {
			cardUsable: function (card, player, num) {
				if (player.countMark("yzs_jianshi")) return;
				if (_status.currentPhase == player) {
					if (get.type(card, player) == "equip") return false;
				}
			},
			cardEnabled(card, player) {
				if (player.countMark("yzs_jianshi")) return;
				if (_status.currentPhase == player) {
					if (get.type(card, player) == "equip") return false;
				}
			},
		},
		trigger: {
			global: "useCardAfter"
		},
		filter(event, player) {
			return get.type(event.card) == "equip" && player.countCards("e");
		},
		async cost(event, trigger, player) {
			let str = `你可弃置1张装备以与${get.translation(trigger.player)}各摸1张牌`
			let next = player.chooseToDiscard("e", false);
			next.set("filterCard", (card) => get.type(card) == "equip")
			next.set("prompt", str)
			next.set("ai", card => {
				const player = get.event().player;
				const target = get.event().target;
				if (get.attitude(player, target) <= 0) return 0;
				return (target === player ? 8 : 6) - get.value(card, player);
			})
			next.set("target", trigger.player)
			next.set("chooseonly", true)
			event.result = await next.forResult();
		},
		async content(event, trigger, player) {
			await player.modedDiscard(event.cards);
			await player.draw();
			await trigger.player.draw();
		},
	},
	yzs_ezhao: {
		locked: true,
		forced: true,
		priority: 312,
		trigger: {
			player: "phaseZhunbeiBegin"
		},
		async content(event, trigger, player) {
			let result = await player.chooseButton([
				`每项限1次：准备阶段，你删除【惩戒/审判/监视】的首句描述。均删除后，失去本技能并获得${get.poptip("yzs_zhongmo")}`,
				[
					[
						["yzs_chengjie", lib.translate["yzs_chengjie_info"]],
						["yzs_shenpan", lib.translate["yzs_shenpan_info"]],
						["yzs_jianshi", lib.translate["yzs_jianshi_info"]],
					],
					"textbutton",
				],
			])
				.set("forced", true)
				.set("selectButton", 1)
				.set("filterButton", function (button) {
					let player = _status.event.player
					return !player.countMark(button.link)
				})
				.set("ai", (button) => {
					const player = get.player();
					const hand = player.getCards("h");
					if (button.link === "yzs_chengjie") return 2 + 3 * Number(player.hasSha());
					if (button.link === "yzs_shenpan") return 2.5 + 2 * hand.filter(c => get.type2(c, player) === "trick" && get.name(c, player) !== "wuxie").length;
					return 1 + 2 * hand.filter(c => get.type(c, player) === "equip" && player.canEquip(c, true)).length;
				})
				.forResult();
			if (result?.bool && result.links?.length) {
				let skill = result.links[0];
				player.addMark(skill, 1, false);
				if (player.countMark("yzs_chengjie") && player.countMark("yzs_shenpan") && player.countMark("yzs_jianshi")) {
					//	await player.recoverTo(player.maxHp)
					player.playEffectOL(lib.skill.Sacrifice_yzs.Effect);
					game.broadcastAll(function (current) {
						_status.tempMusic = `ext:一中杀/audio/Second.mp3`;
						game.yzs_playBackgroundMusic();
						game.yzs_setBackgroundImage(ui.background, 'extension/一中杀/image/background/yzs_ezhao.jpg');
					}, player)
					//player.removeSkill("yzs_ezhao");
					await player.reinitCharacter(player.name1, 'yzs_ThreeBirds2');
					if (player.name2) {
						await player.reinitCharacter(player.name2, 'yzs_ThreeBirds2');
					}
				}
			}
		}
	},
	yzs_zhongmo: {
		discardPriority(button) {
			const player = get.player();
			if (!player.hasSkill(button.link)) return 0;
			if (button.link === "yzs_chengjie") return player.hasSha() ? 1 : 3;
			if (button.link === "yzs_shenpan") return player.hasCard(c => get.number(c, player) >= 10, "h") ? 2 : 4;
			return player.countCards("e") ? 2.5 : 5;
		},
		//group: ["yzs_zhongmo_lose"],
		subSkill: {
			lose: {
				locked: true,
				forced: true,
				priority: 21,
				trigger: {
					player: "loseMaxHpAfter"
				},
				filter(event, player) {
					let num = 0;
					if (player.countMark("yzs_chengjie")) num++;
					if (player.countMark("yzs_shenpan")) num++;
					if (player.countMark("yzs_jianshi")) num++;
					return player.maxHp <= 2 * num - 2;
				},
				async content(event, trigger, player) {
					let result = await player.chooseButton(["你体力上限下降至4/2时，失去【惩戒/审判/监视】其中一个",
						[
							[
								["yzs_chengjie", lib.translate["yzs_chengjie_info"]],
								["yzs_shenpan", lib.translate["yzs_shenpan_info"]],
								["yzs_jianshi", lib.translate["yzs_jianshi_info"]],
							],
							"textbutton",
						],
					])
						.set("forced", true)
						.set("selectButton", 1)
						.set("filterButton", function (button) {
							let player = _status.event.player
							return player.countMark(button.link)
						})
						.set("ai", (button) => {
							return lib.skill.yzs_zhongmo.discardPriority(button);
						})
						.forResult();
					if (result?.bool && result.links?.length) {
						let skill = result.links[0];
						player.removeSkill(skill);
						let num = 0;
						if (player.countMark("yzs_chengjie")) num++;
						if (player.countMark("yzs_shenpan")) num++;
						if (player.countMark("yzs_jianshi")) num++;
						if (player.maxHp <= 2 * num - 2) {
							let result = await player.chooseButton(["你体力上限下降至4/2时，失去【惩戒/审判/监视】其中一个",
								[
									[
										["yzs_chengjie", lib.translate["yzs_chengjie_info"]],
										["yzs_shenpan", lib.translate["yzs_shenpan_info"]],
										["yzs_jianshi", lib.translate["yzs_jianshi_info"]],
									],
									"textbutton",
								],
							])
								.set("forced", true)
								.set("selectButton", 1)
								.set("filterButton", function (button) {
									let player = _status.event.player
									return player.countMark(button.link)
								})
								.set("ai", (button) => {
									return lib.skill.yzs_zhongmo.discardPriority(button);
								})
								.forResult();
							if (result?.bool && result.links?.length) {
								let skill = result.links[0];
								player.removeSkill(skill);
							}
						};
					}
				}
			},
		},
		locked: true,
		priority: -2,
		trigger: {
			player: "dying"
		},
		filter(event, player) {
			return player.hp < 2 && ["yzs_chengjie", "yzs_shenpan", "yzs_jianshi"].some(skill => player.hasSkill(skill))
		},
		async cost(event, trigger, player) {
			event.result = { bool: false };
			let skills = ["yzs_chengjie", "yzs_shenpan", "yzs_jianshi"].filter(skill => player.hasSkill(skill));
			if (!skills.length) return false;
			const list = skills.map(i => [i, lib.translate[i + "_info"]])
			let result = await player.chooseButton(["你可失去【惩戒/审判/监视】其中一个，然后恢复体力至2点并摸3张牌",
				[
					list,
					"textbutton",
				],
			])
				.set("forced", false)
				.set("selectButton", 1)
				.set("filterButton", function (button) {
					return true;
				})
				.set("ai", (button) => {
					return lib.skill.yzs_zhongmo.discardPriority(button);
				})
				.forResult();
			if (result?.bool && result.links?.length) {
				event.result = { bool: true, cost_data: result.links }
			}
		},
		async content(event, trigger, player) {
			player.removeSkill(event.cost_data);
			await player.recoverTo(2);
			await player.draw(3);
		}
	},
	//五条悟
	yzs_SixEyes: {
		locked: true,
		priority: -32,
		trigger: {
			global: "roundStart"
		},
		check(event, player) {
			if (player.hp <= 0 || player.hasSkillTag("nogain")) return false;
			if (player.hp === 1) return lib.skill.fanzhuanshushi_yzs.canSelfSave(player, true);
			const heal = player.hasCard({ name: "tao" }, "h");
			return heal || player.hp >= 3 && player.maxHp >= 2 || player.hp === 2 && player.countCards("h") < 2 && player.maxHp >= 3;
		},
		async content(event, trigger, player) {
			await player.draw(player.maxHp);
			await player.loseHp();
		}
	},
	// 彩蛋跟随五条悟本人，避免【无下限】熔断时一并禁用，或被其他角色复制。
	_yzs_gojoDie: {
		charlotte: true,
		ruleSkill: true,
		forceDie: true,
		forced: true,
		popup: false,
		priority: -21314,
		trigger: { player: "dieBegin" },
		filter(event, player) {
			return player.name === "GojoSatoru_yzs";
		},
		async content(event, trigger, player) {
			player.storage.yzs_gojoDeathPortrait = true;
			game.broadcastAll(current => {
				if (current.node.avatar) game.yzs_setBackgroundImage(current.node.avatar, "extension/一中杀/image/GojoSatoru_yzs_die.png");
			}, player);

			const source = trigger.source;
			if (!source?.isAlive() || source === player) return;
			// 只替换台词中的称呼，击杀归属和回应者仍为实际伤害来源。
			const opponent = get.itemtype(source._source) === "player" ? source._source : source;
			const name = opponent.hasSkill("zuzhouzhiwang_yzs") ? "宿傩" : get.translation(opponent);
			player.chat(`没能让${name}大人尽兴，真是抱歉啊`);
			source.chat("令人愉悦！");
			setTimeout(() => {
				source.chat(`${get.translation(player)}，我大概这辈子都不会忘了你吧`);
			}, 1500);
		},
	},
	_yzs_gojoRevive: {
		audio: "SixEyes_yzs_revive",
		charlotte: true,
		ruleSkill: true,
		forced: true,
		forceDie: true,
		popup: false,
		priority: 13,
		trigger: { player: ["reviveEnd", "recoverEnd"] },
		filter(event, player) {
			return player.name === "GojoSatoru_yzs" && player.hp > 0 && player.storage.yzs_gojoDeathPortrait;
		},
		async content(event, trigger, player) {
			delete player.storage.yzs_gojoDeathPortrait;
			game.broadcastAll(current => {
				if (current.node.avatar) game.yzs_setBackgroundImage(current.node.avatar, "extension/一中杀/image/GojoSatoru_yzs.png");
			}, player);
			for (const target of game.filterPlayer(cur => cur.hasSkill("zuzhouzhiwang_yzs"))) {
				target.chat("真的假的？");
			}
		},
	},
	yzs_wuxiaxian: {
		group: ["yzs_wuxiaxian_equip"],
		subSkill: {
			equip: {
				yzs_PPSkill: true,
				equipSkill: true,
				noHidden: true,
				inherit: "yzs_wuxiaxian_wuxian_skill",
				audio: "wuxiaxianshushi_yzs",
				priority: 2,
				trigger: {
					player: "damageBegin3",
				},
				filter(event, player) {
					if (!lib.skill.yzs_wuxiaxian_wuxian_skill.filter(event, player)) {
						return false;
					}
					if (!player.hasEmptySlot(2)) {
						return false;
					}
					return true;
				},
				check(event, player) {
					const hp = player.hp + (player.hujia || 0);
					return event.num >= 2 || event.num >= hp || hp <= 2 || player.countMark("yzs_PP") >= 4;
				},
				prompt2(event, player) {
					const num = Math.pow(2, player.countMark("yzs_wuxiaxian_wuxian_skill_mark"))
					return `${get.poptip("yzs_PPSkill")}：你即将受到${event.num}点伤害，可消耗2点${get.poptip("yzs_PP")}，无效之。`
				},
				async content(event, trigger, player) {
					const num = Math.pow(2, player.countMark("yzs_wuxiaxian_wuxian_skill_mark"))
					player.yzs_removePP(2)
					trigger.cancel();
					player.addTempSkill("yzs_wuxiaxian_wuxian_skill_mark");
					player.addMark("yzs_wuxiaxian_wuxian_skill_mark", 1, false)
				},
			},
		},
		nobracket: true,
		init(player, skill) {
			player.addExtraEquip(skill, "yzs_wuxiaxian_wuxian", true, (player2) => player2.hasEmptySlot(2) && lib.card.yzs_wuxiaxian_wuxian);
		},
		onremove(player, skill) {
			player.removeExtraEquip(skill);
		},
		forced: true,
		locked: false,
		priority: 21,
		trigger: {
			player: "useCard"
		},
		filter(event, player) {
			return player.countMark("yzs_PP") < player.yzs_getPPLimit();
		},
		async content(event, trigger, player) {
			player.yzs_addPP();
		}
	},
	yzs_canghe: {
		group: ["yzs_canghe_reset"],
		subSkill: {
			reset: {
				forced: true,
				priority: 231,
				popup: false,
				trigger: {
					global: "phaseBegin"
				},
				async content(event, trigger, player) {
					if (player.storage.yzs_canghe) player.changeZhuanhuanji("yzs_canghe");
				}
			}
		},
		audio: "wuxiaxianshushi_yzs",
		nobracket: true,
		yzs_PPSkill: true,
		zhuanhuanji: true,
		mark: true,
		marktext: "☯",
		intro: {
			content(storage, player) {
				if (storage) {
					return `转换技：反转：你可消耗任意点${get.poptip("yzs_PP")}并刷新出【杀】数，然后获得1张点数为消耗蓄能数的【赫】`;
				}
				return `转换技：顺转：你可消耗任意点${get.poptip("yzs_PP")}并刷新出【杀】数，然后获得1张点数为消耗蓄能数的【苍】并令本技能本回合失效`;
			},
		},
		enable: "phaseUse",
		filter(event, player) {
			return player.countMark("yzs_PP") > 0;
		},
		ai: {
			order(item, player) {
				if (player.hasSha() && player.getCardUsable("sha") < 1) return 9;
				return player.countMark("yzs_PP") > 2 || player.hp > 2 ? 6 : 0;
			},
			result: { player: 1 },
		},
		chooseButton: {
			dialog(event, player) {
				let num = player.countMark("yzs_PP");
				const list = [];
				for (let i = 1; i <= num; i++) {
					list.push(i)
				}
				let str = player.getStorage("yzs_canghe") ? `消耗任意点${get.poptip("yzs_PP")}并刷新出【杀】数，然后获得1张点数为消耗蓄能数的【赫】`
					: `消耗任意点${get.poptip("yzs_PP")}并刷新出【杀】数，然后获得1张点数为消耗蓄能数的【苍】并令本技能本回合失效`
				return ui.create.dialog(str, [list, "tdnodes"], "hidden");
			},
			select: 1,
			filter(button) {
				return true;
			},
			check(button) {
				const player = get.player(), cost = Number(button.link);
				const pair = player.storage.yzs_canghe ? "yzs_cang" : "yzs_he";
				const match = player.hasCard(c => get.name(c, player) === pair && get.number(c, player) === cost, "h");
				const reserve = player.hasEmptySlot(2) && player.hp <= 2 ? 2 : 0;
				const excess = Math.max(0, cost + reserve - player.countMark("yzs_PP"));
				return (match && player.hasSkill("yzs_xushici") ? 10 + cost : 3 + Math.min(cost, 3) / 2) - 2 * excess;
			},
			prompt(links, player) {
				const items = links;
				const cost = links[0];
				const storage = player.getStorage("yzs_canghe");
				if (storage) {
					return `消耗${cost}点${get.poptip("yzs_PP")}并刷新出【杀】数，然后获得1张点数为${cost}(${player.countMark("yzs_PP")})的【赫】`;
				}
				return `消耗${cost}点${get.poptip("yzs_PP")}并刷新出【杀】数，然后获得1张点数为${cost}(${player.countMark("yzs_PP")})的【苍】并令本技能本回合失效`;
			},
			backup(links, player) {
				return {
					links: links,
					filterCard: () => false,
					selectCard: -1,
					//manualConfirm: true,
					ai1: () => 1,
					async content(event, trigger, player) {
						player.changeZhuanhuanji("yzs_canghe");
						const num = lib.skill.yzs_canghe_backup.links[0];;
						player.yzs_removePP(num);
						player.getStat().card.sha = 0;
						if (player.storage.yzs_canghe) {
							player.tempBanSkill("yzs_canghe")
							await player.gain(game.createCard("yzs_cang", "black", num), "gain2", "bySelf")
						} else {
							await player.gain(game.createCard("yzs_he", "red", num), "gain2", "bySelf")
						}
					},
				}
			},
		},
	},
	yzs_xushici: {
		Effect: async function (player, target) {
			const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
			game.yzs_playAudio("ext:一中杀/audio/skill/xushici_yzs2.mp3");
			// 1. 基础准备
			let others = game.players.concat(game.dead).filter(cur => cur != player && cur != target);
			let pRect = player.getBoundingClientRect();
			let tRect = target.getBoundingClientRect();
			let pX = pRect.left + pRect.width / 2;
			let pY = pRect.top + pRect.height / 2;

			let scene = document.createElement('div');
			scene.style.cssText = `position:fixed;left:0;top:0;width:100%;height:100%;z-index:1000;pointer-events:none;overflow:hidden;`;
			document.body.appendChild(scene);

			// 辅助函数：创建更亮的光球（中心纯白）
			const createEnergyBall = (mainColor, offsetX) => {
				let ball = document.createElement('div');
				ball.style.cssText = `
        position:absolute; width:100px; height:100px; border-radius:50%;
        left:${pX - 50 + offsetX}px; top:${pY - 50}px;
        /* 去除黑色：背景由白转色再转透明 */
        background: radial-gradient(circle, #fff 20%, ${mainColor} 50%, rgba(255,255,255,0) 70%);
        box-shadow: 0 0 40px #fff, 0 0 70px ${mainColor};
        transition: all 0.6s cubic-bezier(0.2, 0.8, 0.2, 1.2);
        opacity:0; transform: scale(0.4);
    `;
				scene.appendChild(ball);
				return ball;
			};

			// 2. 苍与赫：生成
			let red = createEnergyBall('#ff2200', -130);
			let blue = createEnergyBall('#0066ff', 130);

			await game.resume();
			red.style.opacity = blue.style.opacity = '1';
			red.style.transform = blue.style.transform = 'scale(1.3)';

			await sleep(600);

			// 靠拢融合
			red.style.transform = `translateX(130px) scale(1.6) rotate(180deg)`;
			blue.style.transform = `translateX(-130px) scale(1.6) rotate(-180deg)`;

			await sleep(600);

			// 3. 虚式·融合：紫色球体
			red.remove(); blue.remove();
			let purple = document.createElement('div');
			purple.style.cssText = `
    position:absolute; width:140px; height:140px; border-radius:50%;
    left:${pX - 70}px; top:${pY - 70}px;
    background: radial-gradient(circle, #fff 15%, #bf40ff 45%, rgba(191,64,255,0) 75%);
    box-shadow: 0 0 50px #fff, 0 0 100px #bf40ff, 0 0 150px rgba(191,64,255,0.5);
    z-index: 1002; transition: all 0.3s ease-out;
`;
			scene.appendChild(purple);

			// 极暗背景增强对比
			others.forEach(p => {
				p.style.transition = 'filter 0.4s';
				p.style.filter = 'brightness(0.1) saturate(0.5)';
			});
			ui.background.style.transition = 'filter 0.4s';
			ui.background.style.filter = 'brightness(0.05) contrast(1.2)';

			await sleep(400);

			// 4. 爆发与震动
			let angle = Math.atan2(tRect.top - pRect.top, tRect.left - pRect.left) * 180 / Math.PI;
			let screenMax = Math.max(window.innerWidth, window.innerHeight) * 2;

			// 【关键改进】：去除黑色部分，使用渐变和透明度控制
			let beam = document.createElement('div');
			beam.style.cssText = `
    position:absolute; height:160px; width:0;
    left:${pX}px; top:${pY - 80}px;
    /* 核心渐变：两侧全透明，中心纯白，过渡区紫色 */
    background: linear-gradient(to bottom, 
        rgba(191,64,255,0) 0%, 
        #bf40ff 30%, 
        #ffffff 45%, 
        #ffffff 55%, 
        #bf40ff 70%, 
        rgba(191,64,255,0) 100%
    );
    /* 发光效果：使用紫色和白色的外发光 */
    box-shadow: 0 0 60px #bf40ff, 0 0 100px rgba(191,64,255,0.6);
    transform-origin: 0 50%;
    transform: rotate(${angle}deg);
    transition: width 0.3s cubic-bezier(0.2, 1, 0.2, 1);
    z-index: 1001;
    mix-blend-mode: screen; /* 混合模式设为滤色，自动过滤黑色 */
`;
			scene.appendChild(beam);

			// 震动动画
			let style = document.createElement('style');
			style.innerHTML = `
    @keyframes strongShake {
        0% { transform: translate(0,0); }
        20% { transform: translate(-15px, 12px); }
        40% { transform: translate(15px, -12px); }
        60% { transform: translate(-15px, -8px); }
        80% { transform: translate(15px, 8px); }
        100% { transform: translate(0,0); }
    }
    .shaking { animation: strongShake 0.1s infinite; }
`;
			document.head.appendChild(style);
			document.body.classList.add('shaking');

			setTimeout(() => {
				beam.style.width = `${screenMax}px`;
				purple.style.transform = 'scale(6)';
				purple.style.opacity = '0';
			}, 50);

			await sleep(800);

			// 5. 恢复
			document.body.classList.remove('shaking');
			beam.style.opacity = '0';
			beam.style.transition = 'opacity 0.8s, width 0.5s';

			others.forEach(p => p.style.filter = '');
			ui.background.style.filter = '';

			setTimeout(() => {
				scene.remove();
				style.remove();
			}, 800);
		},
		group: ["xushici_yzs_sing1"],
		subSkill: {
			sing: {
				charlotte: true,
				onremove: true,
				"skill_id": "xushici_yzs_sing",
				sub: true,
				sourceSkill: "xushici_yzs",
				"_priority": 0,
			},
			"sing1": {
				audio: "ext:一中杀/audio/skill:1",
				name: "九纲",
				enable: "phaseUse",
				position: "h",
				filter(event, player) {
					if (player.name != "GojoSatoru_yzs") return false;
					if (player.getStorage("xushici_yzs_sing")?.length) return false;
					return player.countCards("h")
				},
				prompt: "咒词咏唱：你可完整念出咒词，增加【虚式·茈】的伤害。(连续弃置4张相同花色的手牌)",
				filterCard(card, player) {
					return true;
				},
				selectCard: 1,
				ai: { order: 9.5, result: { player: 1 } },
				check(card) {
					return lib.skill.xushici_yzs.aiChant(card, get.player());
				},
				async content(event, trigger, player) {
					player.addTempSkill("xushici_yzs_sing");
					player.addTempSkill("xushici_yzs_sing2");
					player.setStorage("xushici_yzs_sing", [get.suit(event.cards[0])])
					player.$fullscreenpop("九纲", "thunder");
				},
				"skill_id": "xushici_yzs_sing1",
				sub: true,
				sourceSkill: "xushici_yzs",
				"_priority": 0,
			},
			"sing2": {
				audio: "ext:一中杀/audio/skill:1",
				name: "偏光",
				enable: "phaseUse",
				position: "h",
				filter(event, player) {
					if (player.name != "GojoSatoru_yzs") return false;
					let suits = player.getStorage("xushici_yzs_sing");
					if (!suits || !suits.length) return false;
					return player.countCards("h", { suit: suits[0] })
				},
				prompt: "咒词咏唱：你可完整念出咒词，增加【虚式·茈】的伤害。(连续弃置4张相同花色的手牌)",
				filterCard(card, player) {
					let suits = player.getStorage("xushici_yzs_sing");
					if (!suits || !suits.length) return false;
					return get.suit(card, player) == suits[0];
				},
				selectCard: 1,
				ai: { order: 9.5, result: { player: 1 } },
				check(card) {
					return lib.skill.xushici_yzs.aiChant(card, get.player());
				},
				async content(event, trigger, player) {
					player.removeSkill("xushici_yzs_sing2")
					player.addTempSkill("xushici_yzs_sing3");
					player.$fullscreenpop("偏光", "thunder");
				},
				"skill_id": "xushici_yzs_sing2",
				sub: true,
				sourceSkill: "xushici_yzs",
				"_priority": 0,
			},
			"sing3": {
				audio: "ext:一中杀/audio/skill:1",
				name: "乌与声明",
				enable: "phaseUse",
				position: "h",
				filter(event, player) {
					if (player.name != "GojoSatoru_yzs") return false;
					let suits = player.getStorage("xushici_yzs_sing");
					if (!suits || !suits.length) return false;
					return player.countCards("h", { suit: suits[0] })
				},
				prompt: "咒词咏唱：你可完整念出咒词，增加【虚式·茈】的伤害。(连续弃置4张相同花色的手牌)",
				filterCard(card, player) {
					let suits = player.getStorage("xushici_yzs_sing");
					if (!suits || !suits.length) return false;
					return get.suit(card, player) == suits[0];
				},
				selectCard: 1,
				ai: { order: 9.5, result: { player: 1 } },
				check(card) {
					return lib.skill.xushici_yzs.aiChant(card, get.player());
				},
				async content(event, trigger, player) {
					player.removeSkill("xushici_yzs_sing3")
					player.addTempSkill("xushici_yzs_sing4");
					player.$fullscreenpop("乌与声明", "thunder");
				},
				"skill_id": "xushici_yzs_sing3",
				sub: true,
				sourceSkill: "xushici_yzs",
				"_priority": 0,
			},
			"sing4": {
				audio: "ext:一中杀/audio/skill:1",
				name: "表里之间",
				enable: "phaseUse",
				position: "h",
				filter(event, player) {
					if (player.name != "GojoSatoru_yzs") return false;
					let suits = player.getStorage("xushici_yzs_sing");
					if (!suits || !suits.length) return false;
					return player.countCards("h", { suit: suits[0] })
				},
				prompt: "咒词咏唱：你可完整念出咒词，增加【虚式·茈】的伤害。(连续弃置4张相同花色的手牌)",
				filterCard(card, player) {
					let suits = player.getStorage("xushici_yzs_sing");
					if (!suits || !suits.length) return false;
					return get.suit(card, player) == suits[0];
				},
				selectCard: 1,
				ai: { order: 9.5, result: { player: 1 } },
				check(card) {
					return lib.skill.xushici_yzs.aiChant(card, get.player());
				},
				async content(event, trigger, player) {
					player.removeSkill("xushici_yzs_sing4")
					player.addTempSkill("xushici_yzs_sing5");
					player.$fullscreenpop("表里之间", "thunder");
				},
				"skill_id": "xushici_yzs_sing4",
				sub: true,
				sourceSkill: "xushici_yzs",
				"_priority": 0,
			},
			"sing5": {
				charlotte: true,
				onremove: true,
				"skill_id": "xushici_yzs_sing5",
				sub: true,
				sourceSkill: "xushici_yzs",
				"_priority": 0,
			},
		},
	//	audio: "xushici_yzs",
		nobracket: true,
		enable: "phaseUse",
		position: "h",
		equal(card1, card2, player) {
			if (get.name(card1, player) == get.name(card2, player)) return false;
			return get.number(card1, player) == get.number(card2, player)
		},
		filter(event, player) {
			let cards = player.getCards("h");
			cards = cards.filter(card => ["yzs_cang", "yzs_he"].includes(get.name(card, player)));
			if (!cards.length) return false;
			for (let card1 of cards) {
				for (let card2 of cards) {
					if (lib.skill.yzs_xushici.equal(card1, card2, player)) return true
				}
			}
			return false;
		},
		filterCard(card, player) {
			if (!["yzs_cang", "yzs_he"].includes(get.name(card, player))) return false;
			if (ui.selected.cards.length) {
				return lib.skill.yzs_xushici.equal(ui.selected.cards[0], card, player)
			}
			const cards2 = player.getCards("h");
			for (let i2 = 0; i2 < cards2.length; i2++) {
				if (card != cards2[i2]) {
					if (lib.skill.yzs_xushici.equal(cards2[i2], card, player)) {
						return true;
					}
				}
			}
			return false;
		},
		selectCard: 2,
		complexCard: true,
		check(card) {
			const player = get.player();
			if (!game.hasPlayer(t => t !== player && !t.hasSkill("hidden_yzs") && get.damageEffect(t, player, player) > 0)) return 0;
			if (!ui.selected.cards.length && !player.hasCard(other =>
				["yzs_cang", "yzs_he"].includes(get.name(other, player)) && lib.skill.yzs_xushici.equal(card, other, player), "h")) return 0;
			return 10 + (get.number(card, player) || 0) - get.value(card, player) / 2;
		},
		filterTarget: function (card, player, target) {
			return !target.hasSkill("hidden_yzs") && player != target;
		},
		selectTarget: [0, 1],
		async content(event, trigger, player) {
			//	await player.tempBanSkill(event.name);
			if (typeof event.baseDamage !== "number") {
				event.baseDamage = 0;
			}
			if (event.cards?.length && typeof get.number(event.cards[0]) == "number") event.baseDamage += get.number(event.cards[0]);
			if (player.hasSkill("xushici_yzs_sing5")) {
				player.removeSkill("xushici_yzs_sing5");
				event.baseDamage *= 2;
			}
			if (!event.targets?.length) {
				game.broadcastAll(() => {
					var video = game.yzs_createEffectMedia("VIDEO");
					video.className = "anime";
					game.yzs_playAudio("ext:一中杀/audio/skill/xushici_yzs2.mp3");
					Object.assign(video, {
						src: lib.assetURL + "/extension/一中杀/image/background/xushici_yzs2.MP4",
						autoplay: true,//准备就绪后自动播放
						loop: false,//是否循环播放
						muted: false,//是否静音
						preload: true,//是否提前加载
					})
					Object.assign(video.style, {
						position: "fixed",
						left: "0",
						top: "0",
						width: "100%",
						height: "100%",
						objectFit: "cover",
						minWidth: "100vw",
						minHeight: "100vh",
						opacity: "0",//透明度
						pointerEvents: "none",//不阻挡点击事件
						zIndex: "2",
						transition: "opacity 1s ease-out",
					})
					video.addEventListener("ended", () => {
						video.style.opacity = "0";
						setTimeout(() => {
							video.remove();
						}, 1000)//1s后移除视频
					})
					document.body.appendChild(video);
					setTimeout(() => {
						video.style.opacity = "1";
					}, 50)

				});
			} else if (player.name != "GojoSatoru_yzs") {
				game.broadcastAll(() => {
					var video = game.yzs_createEffectMedia("VIDEO");
					video.className = "anime";
					game.yzs_playAudio("ext:一中杀/audio/skill/xushici_yzs1.mp3");
					Object.assign(video, {
						src: lib.assetURL + "/extension/一中杀/image/background/xushici_yzs.MP4",
						autoplay: true,//准备就绪后自动播放
						loop: false,//是否循环播放
						muted: false,//是否静音
						preload: true,//是否提前加载
					})
					Object.assign(video.style, {
						position: "fixed",
						left: "0",
						top: "0",
						width: "100%",
						height: "100%",
						objectFit: "cover",
						minWidth: "100vw",
						minHeight: "100vh",
						opacity: "0",//透明度
						pointerEvents: "none",//不阻挡点击事件
						zIndex: "0",
						transition: "opacity 1s ease-out",
					})
					video.addEventListener("ended", () => {
						video.style.opacity = "0";
						setTimeout(() => {
							video.remove();
						}, 1000)//1s后移除视频
					})
					document.body.appendChild(video);
					setTimeout(() => {
						video.style.opacity = "1";
					}, 50)

				});
			} else {
				player.playEffectOL(lib.skill.yzs_xushici.Effect, event.target);
			}
			if (event.baseDamage >= 3) {
				player.$fullscreenpop("虚式", "thunder")
				setTimeout(() => {
					player.$fullscreenpop("茈", "thunder")
				}, 1500)
			}
			await new Promise(r => setTimeout(r, 2000))

			if (!event.targets?.length) event.targets = game.filterPlayer(cur => !cur.hasSkill("hidden_yzs"));
			//	game.log(event.targets)
			for (let target of event.targets) {
				await target.damage();
			}
		},
		ai: {
			basic: {
				order: 8.5,
				useful: 1,
				value: 5,
			},
			result: {
				target(player, target) {
					return get.damageEffect(target, player, target);
				},
			},
		},
	},
	yzs_yuzhe: {
		group: ["yzs_yuzhe_awake", "yzs_yuzhe_dying"],
		derivation: ["fanzhuanshushi_yzs", "yzs_xushici"],
		subSkill: {
			dying: {
				forced: true,
				popup: false,
				priority: 33,
				//	audio: "ext:一中杀/audio/skill:1",
				trigger: {
					player: "dyingAfter"
				},
				filter(event, player) {
					if (player.countMark("yzs_yuzhe_dying")) return false;
					return player.name == "YoungGojo_yzs" && event.source?.name == "FushiguroToji_yzs"
				},
				async content(event, trigger, player) {
					player.addMark("yzs_yuzhe_dying", 1, false)
					game.trySkillAudio("yuzhe_yzs_dying")
				}
			},
			awake: {
				forced: true,
				skillAnimation: true,
				animationColor: "thunder",
				priority: 321,
				trigger: {
					player: "useCardAfter"
				},
				filter(event, player) {
					return event.card?.storage?.yzs_yuzhe_dying && !player.isDying() && !_status.dying.includes(player)
				},
				async content(event, trigger, player) {
					player.awakenSkill(event.name);
					game.broadcastAll(function (current) {
						if (current.node.avatar) game.yzs_setBackgroundImage(current.node.avatar, "extension/一中杀/image/YoungGojo_yzs2.png");
					}, player)
					player.awakenSkill('yzs_yuzhe_dying');
					player.addMark("yzs_yuzhe_dying", 1, false)
					if (game.hasPlayer(cur => cur.name == "FushiguroToji_yzs") && player.name == "YoungGojo_yzs") {
						let toji = game.filterPlayer(cur => cur.name == "FushiguroToji_yzs")
						toji[0].chat("真的假的？")
						game.broadcastAll((current) => {
							game.yzs_playAudio("ext:一中杀/audio/skill/yuzhe_yzs_awake.MP3");
							setTimeout(() => {
								game.yzs_playAudio("ext:一中杀/audio/skill/yuzhe_yzs_awake1.MP3");
							}, 8000)
						}, player);
					} else {
						game.broadcastAll((current) => {
							game.yzs_playAudio("ext:一中杀/audio/skill/yuzhe_yzs_awake1.MP3");
						})
					}
					player.removeSkill("yzs_yuzhe")
					await player.addSkill(['fanzhuanshushi_yzs', "yzs_xushici"]);
				}
			}
		},
		hiddenCard(player, name) {
			return name == "tao"
		},
		juexingji: true,
		enable: "chooseToUse",
		position: "h",
		viewAs: {
			name: "tao",
			storage: { yzs_yuzhe_dying: true, }
		},
		filter(event, player) {
			let cards = player.getCards("h");
			for (let card of cards) {
				if (cards.some(c => c != card && get.number(c, player) == get.number(card, player))) return true;
			}
			return false;
		},
		filterCard(card, player) {
			if (ui.selected.cards.length) {
				return get.number(card) == get.number(ui.selected.cards[0]);
			}
			const cards2 = player.getCards("h");
			for (let i2 = 0; i2 < cards2.length; i2++) {
				if (card != cards2[i2]) {
					if (get.number(card) == get.number(cards2[i2])) {
						return true;
					}
				}
			}
			return false;
		},
		selectCard: 2,
		complexCard: true,
		mod: {
			playerEnabled(card, player, target) {
				if (card?.storage?.yzs_yuzhe_dying && card?.name == "tao") {
					if (target != player || (!target.isDying() && !_status.dying.includes(target))) return false;
				}
			},
			cardSavable(card, player) {
				if (card?.storage?.yzs_yuzhe_dying && player !== _status.event.dying && card?.name === "tao") {
					return false;
				}
			},
		},
		prompt: "你可将2张同点数的手牌当做【桃】对濒死的自己使用，结算后若你脱离濒死，你觉醒",
		viewAsFilter(player) {
			return player.countCards("h") > 1;
		},
		check(card) {
			const player = get.player();
			const value = get.value(card, player);
			if (ui.selected.cards.length) return 20 - value;
			const pairs = player.getCards("h", c => c !== card && get.number(c) === get.number(card));
			if (!pairs.length) return 0;
			return Math.max(1, 25 - value - Math.min(...pairs.map(c => get.value(c, player))));
		},
		ai: {
			threaten: 1.5,
			basic: {
				order: (card, player) => {
					if (player.hasSkillTag("pretao")) {
						return 9;
					}
					return 2;
				},
				useful: (card, i) => {
					let player = _status.event.player;
					if (!game.checkMod(card, player, "unchanged", "cardEnabled2", player)) {
						return 2 / (1 + i);
					}
					let fs = game.filterPlayer(current => {
						return get.attitude(player, current) > 0 && current.hp <= 2;
					}),
						damaged = 0,
						needs = 0;
					fs.forEach(f => {
						if (f.hp > 3 || !lib.filter.cardSavable(card, player, f)) {
							return;
						}
						if (f.hp > 1) {
							damaged++;
						} else {
							needs++;
						}
					});
					if (needs && damaged) {
						return 5 * needs + 3 * damaged;
					}
					if (needs + damaged > 1 || player.hasSkillTag("maixie")) {
						return 8;
					}
					if (player.hp / player.maxHp < 0.7) {
						return 7 + Math.abs(player.hp / player.maxHp - 0.5);
					}
					if (needs) {
						return 7;
					}
					if (damaged) {
						return Math.max(3, 7.8 - i);
					}
					return Math.max(1, 7.2 - i);
				},
				value: (card, player) => {
					let fs = game.filterPlayer(current => {
						return get.attitude(_status.event.player, current) > 0;
					}),
						damaged = 0,
						needs = 0;
					fs.forEach(f => {
						if (!player.canUse("tao", f)) {
							return;
						}
						if (f.hp <= 1) {
							needs++;
						} else if (f.hp === 2) {
							damaged++;
						}
					});
					if ((needs && damaged) || player.hasSkillTag("maixie")) {
						return Math.max(9, 5 * needs + 3 * damaged);
					}
					if (needs || damaged > 1) {
						return 8;
					}
					if (damaged) {
						return 7.5;
					}
					return Math.max(5, 9.2 - player.hp);
				},
			},
			result: {
				target: (player, target) => {
					if (target.hasSkillTag("maixie")) {
						return 3;
					}
					return 2;
				},
				"target_use": (player, target, card) => {
					let mode = get.mode(),
						taos = player.getCards("hs", i => get.name(i) === "tao" && lib.filter.cardEnabled(i, target, "forceEnable"));
					if (target !== _status.event.dying) {
						if (
							!player.isPhaseUsing() ||
							player.needsToDiscard(0, (i, player) => {
								return !player.canIgnoreHandcard(i) && taos.includes(i);
							}) ||
							player.hasSkillTag(
								"nokeep",
								true,
								{
									card: card,
									target: target,
								},
								true
							)
						) {
							return 2;
						}
						let min = 8.1 - (4.5 * player.hp) / player.maxHp,
							nd = player.needsToDiscard(0, (i, player) => {
								return !player.canIgnoreHandcard(i) && (taos.includes(i) || get.value(i) >= min);
							}),
							keep = nd ? 0 : 2;
						if (nd > 2 || (taos.length > 1 && (nd > 1 || (nd && player.hp < 1 + taos.length))) || (target.identity === "zhu" && (nd || target.hp < 3) && (mode === "identity" || mode === "versus" || mode === "chess")) || !player.hasFriend()) {
							return 2;
						}
						if (
							game.hasPlayer(current => {
								return player !== current && current.identity === "zhu" && current.hp < 3 && (mode === "identity" || mode === "versus" || mode === "chess") && get.attitude(player, current) > 0;
							})
						) {
							keep = 3;
						} else if (nd === 2 || player.hp < 2) {
							return 2;
						}
						if (nd === 2 && player.hp <= 1) {
							return 2;
						}
						if (keep === 3) {
							return 0;
						}
						if (taos.length <= player.hp / 2) {
							keep = 1;
						}
						if (
							keep &&
							game.countPlayer(current => {
								if (player !== current && current.hp < 3 && player.hp > current.hp && get.attitude(player, current) > 2) {
									keep += player.hp - current.hp;
									return true;
								}
								return false;
							})
						) {
							if (keep > 2) {
								return 0;
							}
						}
						return 2;
					}
					if (target.isZhu2() || target === game.boss) {
						return 2;
					}
					if (player !== target) {
						if (target.hp < 0 && taos.length + target.hp <= 0) {
							return 0;
						}
						if (Math.abs(get.attitude(player, target)) < 1) {
							return 0;
						}
					}
					if (!player.yzs_getFriends().length) {
						return 2;
					}
					let tri = _status.event.getTrigger(),
						num = game.countPlayer(current => {
							if (get.attitude(current, target) > 0) {
								return current.countCards("hs", i => get.name(i) === "tao" && lib.filter.cardEnabled(i, target, "forceEnable"));
							}
						}),
						dis = 1,
						t = _status.currentPhase || game.me;
					while (t !== target) {
						let att = get.attitude(player, t);
						if (att < -2) {
							dis++;
						} else if (att < 1) {
							dis += 0.45;
						}
						t = t.next;
					}
					if (mode === "identity") {
						if (tri && tri.name === "dying") {
							if (target.identity === "fan") {
								if ((!tri.source && player !== target) || (tri.source && tri.source !== target && player.yzs_getFriends().includes(tri.source.identity))) {
									if (num > dis || (player === target && player.countCards("hs", { type: "basic" }) > 1.6 * dis)) {
										return 2;
									}
									return 0;
								}
							} else if (tri.source && tri.source.isZhu && (target.identity === "zhong" || target.identity === "mingzhong") && (tri.source.countCards("he") > 2 || (player === tri.source && player.hasCard(i => i.name !== "tao", "he")))) {
								return 2;
							}
							//if(player!==target&&!target.isZhu&&target.countCards('hs')<dis) return 0;
						}
						if (player.identity === "zhu") {
							if (
								player.hp <= 1 &&
								player !== target &&
								taos + player.countCards("hs", "jiu") <=
								Math.min(
									dis,
									game.countPlayer(current => {
										return current.identity === "fan";
									})
								)
							) {
								return 0;
							}
						}
					} else if (mode === "stone" && target.isMin() && player !== target && tri && tri.name === "dying" && player.side === target.side && tri.source !== target.getEnemy()) {
						return 0;
					}
					return 2;
				},
			},
			tag: {
				recover: 1,
				save: 1,
			},
		},
	},
	//万芊之魔女
	yzs_xiebeng: {
		derivation: "yzs_shengjie",
		subSkill: {
			awake: {
				juexingji: true,
				skillAnimation: "epic",
				animationColor: "thunder",
				async content(event, trigger, player) {

				}
			},
		},
		locked: true,
		init(player, skill) {
			const countDowns = [{
				num: 3,
				repeatNum: 3,
				command: {
					async todo(player) {
						var damageAudioInfo = "ext:一中杀/audio/skill/yzs_xiebeng";
						const index = 4;
						damageAudioInfo += index + ".mp3";
						game.broadcastAll(function (damageAudioInfo) {
							if (lib.config.background_audio) {
								game.yzs_playAudio(damageAudioInfo);
							}
						}, damageAudioInfo);
						let num = game.roundNumber;
						if (num > 0) {
							const maps = {};
							while (num > 0) {
								const result = await player.chooseTarget(`###邪迸###请选择分配伤害的目标（剩余${num}点）`, 1)
									.set("assigned", { ...maps })
									.set('ai', target => {
										const player = get.player();
										const left = target.hp + (target.hujia || 0) - (get.event().assigned[target.playerid] || 0);
										return left > 0 ? get.damageEffect(target, player, player) : 0;
									})
									.forResult();
								if (result.bool) {
									const next2 =
										num == 1
											? {
												bool: true,
												numbers: [1],
											}
											: await player
												.chooseNumbers('邪迸', [{ prompt: '请选择你要分配数值', min: 1, max: num }], true)
												.set('processAI', () => {
													return [get.event().numz];
												})
												.set("numz", Math.min(num, Math.max(1, result.targets[0].hp + (result.targets[0].hujia || 0) - (maps[result.targets[0].playerid] || 0))))
												.forResult();
									if (next2.bool) {
										const num2 = next2.numbers?.[0];
										maps[result.targets[0].playerid] = (maps[result.targets[0].playerid] || 0) + num2;
										num -= num2;
									}
								} else {
									break;
								}
							}
							if (Object.keys(maps).length) {
								for (const target of game.filterPlayer()) {
									if (maps[target.playerid]) {
										await target.damage(maps[target.playerid]);
									}
								}
							}
						}
						await player.loseMaxHp(2);
						for (let target of game.filterPlayer()) {
							target.addSkill("yzs_fengmo")
						}
					},
					list: [player],
				},
				value(item, player) {
					return 3;
				},
				name: "yzs_xiebeng",
				prompt: `你分配X点伤害并减少2点体力上限，然后所有其他角色获得${get.poptip("yzs_fengmo")}。（X为当前轮次数）`,
				skill: "yzs_xiebeng"
			}]
			for (let item of countDowns) {
				if (!player.yzs_hasCountDown(i => i.name == item.name)) player.yzs_setCountDown(item);
			}
		},
		onremove(player, skill) {
			const countDowns = [{
				num: 3,
				repeatNum: 3,
				command: {
					async todo(player) {
						var damageAudioInfo = "ext:一中杀/audio/skill/yzs_xiebeng";
						const index = 4;
						damageAudioInfo += index + ".mp3";
						game.broadcastAll(function (damageAudioInfo) {
							if (lib.config.background_audio) {
								game.yzs_playAudio(damageAudioInfo);
							}
						}, damageAudioInfo);
						let num = game.roundNumber;
						if (num > 0) {
							const maps = {};
							while (num > 0) {
								const result = await player.chooseTarget(`###邪迸###请选择分配伤害的目标（剩余${num}点）`, 1)
									.set("assigned", { ...maps })
									.set('ai', target => {
										const player = get.player();
										const left = target.hp + (target.hujia || 0) - (get.event().assigned[target.playerid] || 0);
										return left > 0 ? get.damageEffect(target, player, player) : 0;
									})
									.forResult();
								if (result.bool) {
									const next2 =
										num == 1
											? {
												bool: true,
												numbers: [1],
											}
											: await player
												.chooseNumbers('邪迸', [{ prompt: '请选择你要分配数值', min: 1, max: num }], true)
												.set('processAI', () => {
													return [get.event().numz];
												})
												.set("numz", Math.min(num, Math.max(1, result.targets[0].hp + (result.targets[0].hujia || 0) - (maps[result.targets[0].playerid] || 0))))
												.forResult();
									if (next2.bool) {
										const num2 = next2.numbers?.[0];
										maps[result.targets[0].playerid] = (maps[result.targets[0].playerid] || 0) + num2;
										num -= num2;
									}
								} else {
									break;
								}
							}
							if (Object.keys(maps).length) {
								for (const target of game.filterPlayer()) {
									if (maps[target.playerid]) {
										await target.damage(maps[target.playerid]);
									}
								}
							}
						}
						await player.loseMaxHp(2);
						for (let target of game.filterPlayer()) {
							target.addSkill("yzs_fengmo")
						}
					},
					list: [player],
				},
				value(item, player) {
					return 3;
				},
				name: "yzs_xiebeng",
				prompt: `你分配X点伤害并减少2点体力上限，然后所有其他角色获得${get.poptip("yzs_fengmo")}。（X为当前轮次数）`,
				skill: "yzs_xiebeng"
			}]
			for (let item of countDowns) {
				if (player.yzs_hasCountDown(i => i.name == item.name)) player.yzs_clearCountDown(player.yzs_getCountDown(i => i.name == item.name));
			}
		},
		forced: true,
		audio: "ext:一中杀/audio/skill:4",
		usable: 1,
		priority: -93,
		trigger: {
			player: "dying"
		},
		async content(event, trigger, player) {
			await player.recover();
			if (player.getEquips(1).length && player.getEquips(2).length) {
				await player.gain(player.getEquips(1).concat(player.getEquips(2)));
				await player.useSkill("yzs_xiebeng_awake");
				game.broadcastAll(function (current) {
					if (current.node.avatar) game.yzs_setBackgroundImage(current.node.avatar, "extension/一中杀/image/yzs_QianSaint.png");
				}, player)
				await player.recoverTo(player.maxHp);
				await player.removeSkills("yzs_xiebeng");
				await player.addSkills("yzs_shengjie")
			}
		}
	},
	yzs_fengmo: {
		enable: "phaseUse",
		discard: false,
		lose: false,
		delay: 0,
		filter(event, player) {
			return player.countCards("h", card => get.type(card, player) == "equip" && game.hasPlayer(cur => cur.name == "yzs_QianWitch"));
		},
		filterCard(card) {
			return get.type(card) == 'equip';
		},
		check(card) {
			const player = get.player();
			const target = game.findPlayer(t => t.name === "yzs_QianWitch" && !t.hasSkill("hidden_yzs"));
			if (!target || get.attitude(player, target) <= 0) return 0;
			const empty = !target.getEquips(get.subtype(card)).length;
			return 6 + (empty ? 3 : 0) + get.equipValue(card, target) / 2 - get.value(card, player);
		},
		selectCard: true,
		prompt: `出牌阶段，你可对“钟映暄”使用装备牌并与其各摸1张牌，然后若其对应装备栏本无牌，你可令其${get.poptip("yzs_xiebeng")}${get.poptip("sing_yzs_count")}+1，或令其
${get.poptip("yzs_shengjie")}吟唱-1。若你不为“钟映暄”，本回合本技能失效`,
		filterTarget: function (card, player, target) {
			if (target.hasSkill("hidden_yzs") || target.name !== "yzs_QianWitch") return false;
			if (!ui.selected?.cards?.length) return false;
			return true
		},
		selectTarget: 1,
		async content(event, trigger, player) {
			if (player.name != "yzs_QianWitch") player.tempBanSkill("yzs_fengmo");
			let card = event.cards[0];
			let pos = get.subtype(card).slice(5, 6);
			const bool = event.target.getEquips("equip" + pos).length
			await player.useCard(card, event.target, "yzs_fengmo");
			await player.draw();
			await event.target.draw();
			if (get.subtype(card).startsWith("equip")) {
				if (!bool) {
					if (event.target.yzs_hasCountDown(i => i.name == "yzs_xiebeng")) {
						let result = await player.chooseTarget(`你可令${get.translation(event.target)}${get.poptip("yzs_xiebeng")}${get.poptip("sing_yzs_count")}+1`)
							.set("filterTarget", (card, player, target) => {
								return target == _status.event.target;
							})
							.set("ai", target => {
								const att = get.attitude(get.player(), target);
								return target.maxHp <= 2 ? att : -att;
							})
							.set('target', event.target)
							.set("onChooseTarget", function () {
								const event = get.event();
								event.targetprompt2.add(target => {
									if (!target.classList.contains("selectable")) {
										return;
									}
									return "邪迸";
								});
							})
							.forResult();
						if (result?.bool) {
							await event.target.yzs_updateCountDown(event.target.yzs_getCountDown(i => i.name == "yzs_xiebeng"), -1);
						}
					} else if (player.yzs_hasCountDown(i => i.name == "yzs_shengjie")) {
						let result = await player.chooseTarget(`你可令${get.translation(event.target)}${get.poptip("yzs_shengjie")}${get.poptip("sing_yzs_count")}-1`)
							.set("filterTarget", (card, player, target) => {
								return target == _status.event.target;
							})
							.set("ai", target => {
								return get.attitude(get.player(), target);
							})
							.set('target', event.target)
							.set("onChooseTarget", function () {
								const event = get.event();
								event.targetprompt2.add(target => {
									if (!target.classList.contains("selectable")) {
										return;
									}
									return "圣洁";
								});
							})
							.forResult();
						if (result?.bool) {
							await event.target.yzs_updateCountDown(event.target.yzs_getCountDown(i => i.name == "yzs_shengjie"));
						}
					}
				}
			}
		},
		ai: {
			order: 8,
			result: {
				target: 2,
			}
		}
	},
	yzs_shengjie: {
		locked: true,
		init(player, skill) {
			const countDowns = [{
				num: 3,
				repeatNum: 3,
				command: {
					async todo(player) {
						var damageAudioInfo = "ext:一中杀/audio/skill/yzs_shengjie";
						const index = 5;
						damageAudioInfo += index + ".mp3";
						game.broadcastAll(function (damageAudioInfo) {
							if (lib.config.background_audio) {
								game.yzs_playAudio(damageAudioInfo);
							}
						}, damageAudioInfo);
						await player.discard(player.getDiscardableCards(player, "ej"));
						const result = await player.chooseCard("展示任意张不同牌名的即时牌，视为使用之", [1, Infinity], "h", "allowChooseAll", (card, player) => {
							if (!ui.selected.cards.length) {
								return true;
							}
							const name = get.name(card, player);
							var type = get.type(name);
							if (type != 'basic' && type != 'trick') return false
							if (!player.hasUseTarget(card)) return false;
							return ui.selected.cards.every((cardx) => get.name(cardx, player) != name);
						})
							.set("complexCard", true)
							.set("ai", (card) => {
								const player = get.player();
								if (!["basic", "trick"].includes(get.type(card, player))) return 0;
								return player.getUseValue(card);
							})
							.forResult();
						if (result?.bool && result.cards?.length) {
							await player.showCards(result.cards, "【圣洁】展示牌");
							let cards = result.cards;
							while (cards.some(i => player.hasUseTarget(i))) {
								let result = await player
									.chooseButton(["圣洁：是否使用其中的一张牌？", cards])
									.set("filterButton", button => {
										return _status.event.player.hasUseTarget(button.link);
									})
									.set("ai", button => {
										const player = get.player();
										return player.getUseValue(button.link) > 0 ? 1 + Math.max(0, get.order(button.link, player)) : 0;
									})
									.forResult();
								if (!result?.bool) break;
								let card = result.links[0];
								cards.remove(card);
								await player.chooseUseTarget(true, card, false);
							}
						}
					},
					list: [player],
				},
				value(item, player) {
					return 3;
				},
				name: "yzs_shengjie",
				prompt: `你弃置装备区和延时区的所有牌，然后展示任意张不同牌名的即时牌，视为使用之`,
				skill: "yzs_shengjie"
			}]
			for (let item of countDowns) {
				if (!player.yzs_hasCountDown(i => i.name == item.name)) player.yzs_setCountDown(item);
			}
		},
		onremove(player, skill) {
			const countDowns = [{
				num: 3,
				repeatNum: 3,
				command: {
					async todo(player) {
						var damageAudioInfo = "ext:一中杀/audio/skill/yzs_shengjie";
						const index = 5;
						damageAudioInfo += index + ".mp3";
						game.broadcastAll(function (damageAudioInfo) {
							if (lib.config.background_audio) {
								game.yzs_playAudio(damageAudioInfo);
							}
						}, damageAudioInfo);
						await player.discard(player.getDiscardableCards(player, "ej"));
						const result = await player.chooseCard("展示任意张不同牌名的即时牌，视为使用之", [1, Infinity], "h", "allowChooseAll", (card, player) => {
							if (!ui.selected.cards.length) {
								return true;
							}
							const name = get.name(card, player);
							var type = get.type(name);
							if (type != 'basic' && type != 'trick') return false
							if (!player.hasUseTarget(card)) return false;
							return ui.selected.cards.every((cardx) => get.name(cardx, player) != name);
						})
							.set("complexCard", true)
							.set("ai", (card) => {
								const player = get.player();
								if (!["basic", "trick"].includes(get.type(card, player))) return 0;
								return player.getUseValue(card);
							})
							.forResult();
						if (result?.bool && result.cards?.length) {
							await player.showCards(result.cards, "【圣洁】展示牌");
							let cards = result.cards;
							while (cards.some(i => player.hasUseTarget(i))) {
								let result = await player
									.chooseButton(["圣洁：是否使用其中的一张牌？", cards])
									.set("filterButton", button => {
										return _status.event.player.hasUseTarget(button.link);
									})
									.set("ai", button => {
										const player = get.player();
										return player.getUseValue(button.link) > 0 ? 1 + Math.max(0, get.order(button.link, player)) : 0;
									})
									.forResult();
								if (!result?.bool) break;
								let card = result.links[0];
								cards.remove(card);
								await player.chooseUseTarget(true, card, false);
							}
						}
					},
					list: [player],
				},
				value(item, player) {
					return 3;
				},
				name: "yzs_shengjie",
				prompt: `你弃置装备区和延时区的所有牌，然后展示任意张不同牌名的即时牌，视为使用之`,
				skill: "yzs_shengjie"
			}]
			for (let item of countDowns) {
				if (player.yzs_hasCountDown(i => i.name == item.name)) player.yzs_clearCountDown(player.yzs_getCountDown(i => i.name == item.name));
			}
		},
		priority: 7,
		mod: {
			maxHandcard: function (player, num) {
				return 7;
			},
		},
		audio: "ext:一中杀/audio/skill:5",
		trigger: {
			player: "useCardToTargeted",
		},
		forced: true,
		filter: function (event, player) {
			return get.suit(event.card, player) == "heart";
		},
		async content(event, trigger, player) {
			trigger.getParent().effectCount++;
		},
	},
	//虎杖悠仁
	yzs_chuilian: {
		group: ["yzs_chuilian_mahito"],
		subSkill: {
			mahito: {
				priority: 14,
				forced: true,
				popup: false,
				trigger: {
					global: "dieAfter"
				},
				filter(event, player) {
					return event.source?.name == "yzs_Mahito" && !player.countMark("yzs_chuilian_mahito");
				},
				async content(event, trigger, player) {
					player.addMark("yzs_chuilian_mahito", 1, false);
					player.chat("你这家伙到底是什么东西？！")
					trigger.source.chat("不用喊那么大声我也听得见，虎杖悠仁！")
					var damageAudioInfo = "ext:一中杀/audio/skill/yzs_chuilian_mahito.mp3";
					game.broadcastAll(function (damageAudioInfo) {
						if (lib.config.background_audio) {
							game.yzs_playAudio(damageAudioInfo);
						}
					}, damageAudioInfo);
				}
			},
			jie: {
				enable: "phaseUse",
				filter(event, player) {
					return game.countPlayer(function (target) {
						return lib.skill.yzs_chuilian_jie.filterTarget(null, player, target)
					}) > 0
				},
				filterTarget: function (card, player, target) {
					return !target.hasSkill("hidden_yzs") && player != target;
				},
				selectTarget: 1,
				async content(event, trigger, player) {
					await player.tempBanSkill(event.name);
					event.target.playEffectOL(lib.skill.jie_yzs.Effect);
					await player.discardPlayerCard(event.target, 'h', true);
					await player.discardPlayerCard(event.target, 'e', true);
					await event.target.damage();
				},
				ai: {
					order: 8,
					result: {
						target(player, target) {
							const loss = Number(target.countDiscardableCards(player, "h") > 0) + Number(target.countDiscardableCards(player, "e") > 0);
							return get.damageEffect(target, player, target) - loss;
						},
					},
					expose: 0.3,
					threaten: 1.2,
				},
			}
		},
		audio: "ext:一中杀/audio/skill:4",
		locked: true,
		priority: -8,
		marktext: "炼",
		forced: true,
		intro: {
			markcount: "storage",
			mark(dialog, content, player) {
				const storage = player.getStorage("yzs_chuilian").sort(function (a, b) {
					return a - b;
				});
				if (storage.length) {
					dialog.addText(`已重铸过的点数：`);
					let str = ``;
					for (let num of storage) {
						str += num + ' ';
					}
					dialog.addText(str);
				} else {
					dialog.addText(`当前未重铸过牌`);
				}
			},
		},
		trigger: {
			player: ["useCardAfter", "respondAfter"],
		},
		filter(event, player) {
			return get.type(event.card) == "basic";
		},
		async content(event, trigger, player) {
			let target = player;
			await target.draw();
			let result =
				target.countCards("h") < 1
					? { bool: false }
					: await target
						.chooseCard('h', "锤炼", `你可重铸1张手牌，并记录此牌点数`)
						.set("forced", false)
						.set("ai", card => {
							const player = get.event().player;
							const target = get.event().target;
							if (get.attitude(player, target) <= 0) return 0;
							let v = 7 - get.value(card, player);
							if (!target.storage.yzs_chuilian || !target.storage.yzs_chuilian.includes(get.number(card))) v += 4;
							return v;
						})
						.set("target", player)
						.forResult();
			if (result?.bool && result.cards?.length) {
				player.markAuto("yzs_chuilian", result.cards[0].number)
				await player.recast(result.cards);
			}
			if (player.countMark("yzs_chuilian_awake") && player.getStorage("yzs_chuilian").length >= 13) {
				player.addSkill("yzs_chuilian_jie")
			}
		},
	},
	yzs_jintingquan: {
		group: "yzs_jintingquan_effect",
		subSkill: {
			effect: {
				forced: true,
				popup: false,
				priority: -32,
				trigger: {
					source: "damageBegin4"
				},
				filter(event, player) {
					const evt = event.getParent(2);
					//	game.log(evt.name)
					if (evt?.yzs_jintingquan) return true;
				},
				async content(event, trigger, player) {
					trigger.player.playEffectOL(lib.skill.yzs_jintingquan.Effect);
					var damageAudioInfo = "ext:一中杀/audio/skill/yzs_jintingquan1.mp3";
					game.broadcastAll(function (damageAudioInfo) {
						if (lib.config.background_audio) {
							game.yzs_playAudio(damageAudioInfo);
						}
					}, damageAudioInfo);
				}
			}
		},
		Effect: function (player, target) {
			if (!player) return;

			/* ---------- 工具 ---------- */
			const toEl = v => {
				if (!v) return null;
				if (v.nodeType === 1) return v;
				if (v.jquery && v[0]) return v[0];
				if (v.element) return toEl(v.element);
				if (v.$element) return toEl(v.$element);
				return null;
			};
			const pEl = toEl(player);
			if (!pEl) return;

			const rect = pEl.getBoundingClientRect();
			if (!rect.width && !rect.height) return;

			const cx = rect.left + rect.width / 2;
			const cy = rect.top + rect.height / 2;
			const baseLen = Math.max(rect.width, rect.height) / 2 + 26;
			const rand = (a, b) => a + Math.random() * (b - a);
			const NS = 'http://www.w3.org/2000/svg';

			/* ---------- 容器 ---------- */
			const wrap = document.createElement('div');
			wrap.style.cssText =
				'position:fixed;left:0;top:0;width:100%;height:100%;' +
				'pointer-events:none;overflow:visible;z-index:999999;';
			document.body.appendChild(wrap);

			/* ---------- SVG 画布 ---------- */
			const svg = document.createElementNS(NS, 'svg');
			svg.setAttribute('width', '100%');
			svg.setAttribute('height', '100%');
			svg.style.cssText = 'position:absolute;left:0;top:0;overflow:visible;';
			wrap.appendChild(svg);

			/* 红色辉光滤镜 */
			const fid = 'bf' + Math.random().toString(36).slice(2, 8);
			const defs = document.createElementNS(NS, 'defs');
			const filter = document.createElementNS(NS, 'filter');
			filter.setAttribute('id', fid);
			filter.setAttribute('x', '-150%');
			filter.setAttribute('y', '-150%');
			filter.setAttribute('width', '400%');
			filter.setAttribute('height', '400%');

			const blur = document.createElementNS(NS, 'feGaussianBlur');
			blur.setAttribute('stdDeviation', '5');
			blur.setAttribute('result', 'glow');

			const merge = document.createElementNS(NS, 'feMerge');
			['glow', 'glow', 'SourceGraphic'].forEach(name => {
				const node = document.createElementNS(NS, 'feMergeNode');
				node.setAttribute('in', name);
				merge.appendChild(node);
			});

			filter.appendChild(blur);
			filter.appendChild(merge);
			defs.appendChild(filter);
			svg.appendChild(defs);

			/* ---------- 生成中心线（相对中心 0,0） ---------- */
			const genCenterLine = (angle, len) => {
				const SEG = 6;
				const pts = [];
				for (let i = 0; i <= SEG; i++) {
					const t = i / SEG;
					const r = len * t;
					const env = 0.3 + 0.7 * Math.sin(Math.PI * t);   // 中段抖动大，两端收敛
					const off = i === 0 ? 0 : (Math.random() - 0.5) * len * 0.45 * env;
					const x = Math.cos(angle) * r - Math.sin(angle) * off;
					const y = Math.sin(angle) * r + Math.cos(angle) * off;
					pts.push([x, y]);
				}
				return pts;
			};

			/* ---------- 按渐宽把中心线展开为填充多边形 ----------
			   baseW：根部宽度；tipW：末端宽度（越大越粗） */
			const taperPath = (pts, baseW, tipW) => {
				const N = pts.length;
				const left = [], right = [];
				for (let i = 0; i < N; i++) {
					const t = i / (N - 1);
					const w = baseW + (tipW - baseW) * t;      // 宽度随距离线性增长
					const prev = pts[Math.max(0, i - 1)];
					const next = pts[Math.min(N - 1, i + 1)];
					let dxs = next[0] - prev[0];
					let dys = next[1] - prev[1];
					const dl = Math.hypot(dxs, dys) || 1;
					dxs /= dl; dys /= dl;
					const nx = -dys, ny = dxs;                 // 中心线的法线方向
					left.push([pts[i][0] + nx * w / 2, pts[i][1] + ny * w / 2]);
					right.push([pts[i][0] - nx * w / 2, pts[i][1] - ny * w / 2]);
				}
				let d = 'M ' + left[0][0].toFixed(1) + ' ' + left[0][1].toFixed(1);
				for (let i = 1; i < N; i++) {
					d += ' L ' + left[i][0].toFixed(1) + ' ' + left[i][1].toFixed(1);
				}
				for (let i = N - 1; i >= 0; i--) {
					d += ' L ' + right[i][0].toFixed(1) + ' ' + right[i][1].toFixed(1);
				}
				return d + ' Z';
			};

			/* ---------- 生成并播放一条闪电 ---------- */
			const spawnBolt = (angle, len) => {
				const pts = genCenterLine(angle, len);

				// 每道闪电整体粗细再随机浮动一下，避免千篇一律
				const R = rand(0.85, 1.2);

				// 三层各自的渐宽：辉光最宽 → 红轮廓 → 黑芯最窄
				const glowD = taperPath(pts, 9 * R, 30 * R);   // 根部 ~9px  末端 ~30px
				const edgeD = taperPath(pts, 5.5 * R, 21 * R);  // 根部 ~5.5px 末端 ~21px
				const coreD = taperPath(pts, 3.2 * R, 15 * R);  // 根部 ~3.2px 末端 ~15px

				const g = document.createElementNS(NS, 'g');

				// 1) 外层红色辉光（模糊）
				const halo = document.createElementNS(NS, 'path');
				halo.setAttribute('d', glowD);
				halo.setAttribute('fill', '#ff1414');
				halo.setAttribute('opacity', '0.85');
				halo.setAttribute('filter', 'url(#' + fid + ')');
				halo.setAttribute('stroke-linejoin', 'miter');

				// 2) 红色外轮廓
				const edge = document.createElementNS(NS, 'path');
				edge.setAttribute('d', edgeD);
				edge.setAttribute('fill', '#ff3a3a');
				edge.setAttribute('stroke-linejoin', 'miter');

				// 3) 黑色闪电主体
				const core = document.createElementNS(NS, 'path');
				core.setAttribute('d', coreD);
				core.setAttribute('fill', '#08080b');
				core.setAttribute('stroke-linejoin', 'miter');

				g.appendChild(halo);
				g.appendChild(edge);
				g.appendChild(core);
				svg.appendChild(g);

				const LIFE = 320;

				// 从中心向外"窜"出 + 闪烁淡出
				g.style.willChange = 'transform, opacity';
				g.animate([
					{ transform: `translate(${cx}px, ${cy}px) scale(0.02)`, opacity: 0 },
					{ transform: `translate(${cx}px, ${cy}px) scale(1.08)`, opacity: 1, offset: 0.22 },
					{ transform: `translate(${cx}px, ${cy}px) scale(1)`, opacity: 1, offset: 0.48 },
					{ transform: `translate(${cx}px, ${cy}px) scale(1)`, opacity: 0.35, offset: 0.68 },
					{ transform: `translate(${cx}px, ${cy}px) scale(1)`, opacity: 0 }
				], { duration: LIFE, easing: 'ease-out', fill: 'forwards' });

				setTimeout(() => g.remove(), LIFE + 60);
			};

			/* ---------- 三波放射状闪电（0 / 150 / 300ms） ---------- */
			[
				{ delay: 0, count: 5 },
				{ delay: 150, count: 4 },
				{ delay: 300, count: 4 }
			].forEach(wave => {
				const base = Math.random() * Math.PI * 2;
				for (let i = 0; i < wave.count; i++) {
					const angle = base + (i / wave.count) * Math.PI * 2 + rand(-0.35, 0.35);
					const len = baseLen + rand(8, 76);
					setTimeout(() => spawnBolt(angle, len), wave.delay + rand(0, 70));
				}
			});

			/* ---------- 暗色核心闪光 ---------- */
			const dark = document.createElement('div');
			dark.style.cssText =
				`position:absolute;left:${cx}px;top:${cy}px;` +
				'width:100px;height:100px;margin:-50px 0 0 -50px;border-radius:50%;' +
				'pointer-events:none;opacity:0;' +
				'background:radial-gradient(circle,' +
				'rgba(0,0,0,.98) 0%,' +
				'rgba(14,0,0,.85) 38%,' +
				'rgba(255,30,30,.4) 66%,' +
				'rgba(255,30,30,0) 100%);';
			wrap.appendChild(dark);
			dark.animate([
				{ transform: 'scale(.35)', opacity: 0 },
				{ transform: 'scale(1.15)', opacity: 1, offset: .35 },
				{ transform: 'scale(1.7)', opacity: 0 }
			], { duration: 620, easing: 'ease-out', fill: 'forwards' });

			/* ---------- 红色冲击环 ---------- */
			const ring = document.createElement('div');
			ring.style.cssText =
				`position:absolute;left:${cx}px;top:${cy}px;` +
				'width:120px;height:120px;margin:-60px 0 0 -60px;border-radius:50%;' +
				'border:3px solid rgba(255,45,45,.95);pointer-events:none;opacity:0;' +
				'box-shadow:0 0 26px rgba(255,40,40,.95), inset 0 0 26px rgba(255,40,40,.7);';
			wrap.appendChild(ring);
			ring.animate([
				{ transform: 'scale(.25)', opacity: 1, borderWidth: '6px' },
				{ transform: 'scale(1.9)', opacity: 0, borderWidth: '1px' }
			], { duration: 480, easing: 'cubic-bezier(.15,.8,.3,1)', fill: 'forwards' });

			/* ---------- 角色受击抖动 ---------- */
			if (pEl.animate) {
				pEl.animate([
					{ transform: 'translate(0px, 0px)' },
					{ transform: 'translate(2px, -2px)' },
					{ transform: 'translate(-3px, 1px)' },
					{ transform: 'translate(2px, 2px)' },
					{ transform: 'translate(-1px, -1px)' },
					{ transform: 'translate(0px, 0px)' }
				], { duration: 240, easing: 'linear' });
			}

			/* ---------- 清理 ---------- */
			setTimeout(() => { wrap.remove(); }, 820);
		},
		locked: true,
		nobracket: true,
		forced: true,
		priority: -11,
		trigger: {
			player: "useCard",
		},
		filter(event, player) {
			if (event.card.name != "sha") return false;
			return true
		},
		async content(event, trigger, player) {
			//	trigger.yzs_jintingquan = true;
			if (player.getStorage("yzs_chuilian").includes(trigger.card.number)) {
				if (!trigger.baseDamage) trigger.baseDamage = 1;
				trigger.baseDamage++;
				trigger.yzs_jintingquan = true;
				player.getStat().card.sha = 0;
			} else {
				var damageAudioInfo = "ext:一中杀/audio/skill/yzs_jintingquan2.mp3";
				game.broadcastAll(function (damageAudioInfo) {
					if (lib.config.background_audio) {
						game.yzs_playAudio(damageAudioInfo);
					}
				}, damageAudioInfo);
				for (let target of game.filterPlayer()) {
					const id = target.playerid;
					const map = trigger.customArgs;
					if (!map[id]) {
						map[id] = {};
					}
					if (typeof map[id].shanRequired == "number") {
						map[id].shanRequired++;
					} else {
						map[id].shanRequired = 2;
					}
				}
			}
		}
	},
	yzs_suzhou: {
		subSkill: {
			count2: {
				charlotte: true,
				onremove: true,
			},
			count: {
				popup: false,
				forced: true,
				priority: 29,
				trigger: {
					global: "taoBegin"
				},
				filter(event, player) {
					if (player.countMark("yzs_qikuo_nosukuna")) return false;
					return event.target == player;
				},
				async content(event, trigger, player) {
					player.addTempSkill("yzs_suzhou_count2");
					player.addMark("yzs_suzhou_count2", 1, false)
					if (player.countMark("yzs_suzhou_count2") >= 5) {
						player.removeSkill("yzs_suzhou_count")
						player.addMark("yzs_qikuo_nosukuna", 1, false)
						await player.useSkill("yzs_suzhou_summon")
					}
				}
			},
			summon: {
				skillAnimation: true,
				animationColor: "orange",
				forced: true,
				priority: 29,
				async content(event, trigger, player) {
					player.playEffectOL(lib.skill.Sacrifice_yzs.Effect);
					player.removeSkill("yzs_qikuo")
					await player.reinitCharacter(player.name1, 'yzs_ItadoriSukuna');
					if (player.name2) {
						await player.reinitCharacter(player.name2, 'yzs_ItadoriSukuna');
					}
					game.broadcastAll(function (damageAudioInfo) {
						if (lib.config.background_audio) {
							game.yzs_playAudio(damageAudioInfo);
							_status.tempMusic = `ext:一中杀/audio/Malevolent Shrine.mp3`;
							game.yzs_playBackgroundMusic();
						}
					}, damageAudioInfo);
					if (player.identity == "zhu") player.addSkill("BossRule_yzs")
					else {
						game.broadcastAll(
							function (source, identity2) {
								if (source.node.dieidentity) {
									source.node.dieidentity.innerHTML = get.translation(identity2 + 2);
								}
								source.identity = identity2;
								source.showIdentity()
							},
							player,
							"nei"
						);
					}
				}
			},
		},
		limited: true,
		audio: "ext:一中杀/audio/skill:1",
		derivation: "yzs_qikuo",
		skillAnimation: true,
		animationColor: "orange",
		priority: -5,
		init(player, skill) {
			player.addSkill("yzs_suzhou_count");
		},
		trigger: {
			player: "dieBefore",
		},
		frequent: true,
		check(event, player) {
			return true;
		},
		filter(event, player) {
			if (event.getParent().name == "giveup") return false;
			return true;
		},
		async content(event, trigger, player) {
			player.awakenSkill("yzs_suzhou")
			player.flashAvatar("yzs_suzhou", "yzs_ItadoriSukuna");
			trigger.cancel("yzs_suzhou");
			player.addSkill("yzs_qikuo");
			await player.recoverTo(player.maxHp);
			await player.drawTo(4);
		},
		mark: true,
		intro: {
			content: "limited",
		},
	},
	yzs_qikuo: {
		limited: true,
		skillAnimation: true,
		animationColor: "orange",
		priority: 5,
		enable: "phaseUse",
		ai: {
			// 只有变身后至回合结束前的死亡才可用于换人，不能等到出完牌才发动。
			order: 11,
			result: {
				player(player) {
					// 复活者将带着宿傩技能以内奸身份继续游戏，原身份和操作者类型不影响意愿。
					if (game.hasPlayer(t => t !== player && t.hp <= 1)) return 5;
					return game.hasPlayer(t => t !== player && t.hp === 2 && !t.hujia && !t.countCards("h")) ? 2 : 0;
				},
			},
		},
		async content(event, trigger, player) {
			player.awakenSkill("yzs_qikuo")
			player.addSkill("yzs_qikuo_buff");
			player.removeSkill("yzs_qikuo")
			await player.reinitCharacter(player.name1, 'yzs_ItadoriSukuna');
			if (player.name2) {
				await player.reinitCharacter(player.name2, 'yzs_ItadoriSukuna');
			}
			let skills = lib.character["yzs_ItadoriSukuna"][3].filter(skill => {
				return player.hasSkill(skill);
			});
			player.tempBanSkill(skills)
		}
	},
	yzs_qikuo_buff: {
		group: ["yzs_qikuo_buff_use"],
		subSkill: {
			use: {
				usable: 1,
				priority: 134,
				forced: true,
				popup: false,
				trigger: {
					player: "useCard"
				},
				filter(event, player) {
					return get.is.damageCard(event.card) && event.targets?.includes(player);
				},
				async content(event, trigger, player) {
					var damageAudioInfo = "ext:一中杀/audio/skill/yzs_qikuo_buff_use.mp3";
					game.broadcastAll(function (damageAudioInfo) {
						if (lib.config.background_audio) {
							game.yzs_playAudio(damageAudioInfo);
						}
					}, damageAudioInfo);
				}
			},
		},
		charlotte: true,
		forced: true,
		onremove(player, skill) {
			for (let target of game.filterPlayer2()) {
				target.clearMark("yzs_qikuo_buff", false);
			}
		},
		popup: false,
		mod: {
			playerEnabled(card, player, target) {
				if (get.is.damageCard(card) && target != player) return false;
			},
		},
		priority: 1277,
		trigger: {
			global: ["phaseEnd", "dieAfter"]
		},
		async content(event, trigger, player) {
			if (trigger.name == "die") {
				if (trigger.player !== player) trigger.player.addMark("yzs_qikuo_buff")
			} else {
				if (game.hasPlayer2(target => target.isDead() && target.countMark("yzs_qikuo_buff"))) {
					let result = await player.chooseTarget(false, `令1名本回合死亡的角色复活并恢复体力值至1，然后其将身份改为内奸、获得你全部技能并与你互换操作权`, (card, player, target) => {
						if (!target.isDead() || !target.countMark("yzs_qikuo_buff")) return false;
						return true
					})
						.set("deadTarget", true)
						.set("ai", target => 1 + get.rank(target.name, true) + Math.min(5, target.maxHp))
						.forResult();
					const target = result?.targets?.[0];
					if (result?.bool && target?.isDead() && target.countMark("yzs_qikuo_buff")) {
						await target.reviveEvent(1);

						game.broadcastAll(
							function (source, identity2) {
								if (source.node.dieidentity) {
									source.node.dieidentity.innerHTML = get.translation(identity2 + 2);
								}
								source.identity = identity2;
								if (source.showIdentity) source.showIdentity();
								else source.setIdentity(identity2);
							},
							target,
							"nei"
						);

						var damageAudioInfo = "ext:一中杀/audio/skill/yzs_qikuo1.mp3";
						game.broadcastAll(function (damageAudioInfo) {
							if (lib.config.background_audio) {
								game.yzs_playAudio(damageAudioInfo);
								_status.tempMusic = `ext:一中杀/audio/Malevolent Shrine.mp3`;
								game.yzs_playBackgroundMusic();
							}
						}, damageAudioInfo);
						if (target.name == "FushiguroMegumi_yzs") {
							game.broadcastAll(function (current) {
								if (current.node.avatar) game.yzs_setBackgroundImage(current.node.avatar, "extension/一中杀/image/FushiguroMegumi_yzs2.png");
								var video = game.yzs_createEffectMedia("VIDEO");
								video.className = "anime";

								Object.assign(video, {
									src: lib.assetURL + "/extension/一中杀/image/background/shizhongyingfashu_yzs_start.MP4",
									autoplay: true,//准备就绪后自动播放
									loop: false,//是否循环播放
									muted: false,//是否静音
									preload: true,//是否提前加载
								})
								Object.assign(video.style, {
									position: "fixed",
									left: "0",
									top: "0",
									width: "100%",
									height: "100%",
									objectFit: "cover",
									minWidth: "100vw",
									minHeight: "100vh",
									opacity: "0",//透明度
									pointerEvents: "none",//不阻挡点击事件
									zIndex: "99",
									transition: "opacity 1s ease-out",
								})
								video.addEventListener("ended", () => {
									video.style.opacity = "0";
									setTimeout(() => {
										video.remove();
									}, 1000)//1s后移除视频
								})
								document.body.appendChild(video);
								setTimeout(() => {
									video.style.opacity = "1";
								}, 50)
							}, target)
							await new Promise(r => setTimeout(r, 8000))
						}
						target.addSkill(lib.character.yzs_ItadoriSukuna[3].slice());
						player.addMark("yzs_qikuo_nosukuna", 1, false)
						if (_status.connectMode) {
							// 双方任一方有连接都需要互换。纯电脑之间由各自的新身份继续决策。
							await game.yzs_swapPlayerOL(player, target);
						} else if (player === game.me || target === game.me) {
							game.swapPlayerAuto(player === game.me ? target : player);
						}
						target.chat("我说过了吧，会看到很有趣的东西")
					}

				}
				player.removeSkill("yzs_qikuo")
				player.removeSkill("yzs_qikuo_buff")
				await player.reinitCharacter(player.name1, 'yzs_ItadoriYuji');
				if (player.name2) {
					await player.reinitCharacter(player.name2, 'yzs_ItadoriYuji');
				}
			}
		},
		sub: true,
		sourceSkill: "yzs_qikuo"
	},
	//真人
	yzs_wuweizhuanbian: {
		audio: "ext:一中杀/audio/skill:3",
		nobracket: true,
		frequent: true,
		priority: -71,
		check(event, player) {
			const target = event.target;
			return get.attitude(player, target) < 0 || target.countCards("h") > 2 || target === player && player.needsToDiscard();
		},
		trigger: {
			player: ["shaDamage", "taoAfter", "jiuAfter"]
		},
		filter(event, player) {
			if (get.type(event.card) != "basic") return false;
			if (event.target.countCards("h") < 1) return false;
			const list = get.inpileVCardList(info => {
				const name = info[2], type = get.type(name), infox = get.info({ name: name });
				return type == "equip";
			})
			if (!list.length) return false;
			return true;
		},
		async content(event, trigger, player) {
			let dialog = [];
			const target = trigger.target;
			function filterButton(button, player) {
				if (!ui.selected.buttons || !ui.selected.buttons.length) return true;
				const cardsx = get.event().cardsx;
				if (ui.selected.buttons.some(btn => cardsx.includes(btn.link))) return !cardsx.includes(button.link)
				return cardsx.includes(button.link)
			}
			function filterOk(button) {
				if (!ui.selected.buttons || !ui.selected.buttons.length) return false;
				const cardsx = get.event().cardsx;
				if (ui.selected.buttons.some(btn => cardsx.includes(btn.link)) && ui.selected.buttons.some(btn => !cardsx.includes(btn.link))) return true
				return false;
			}

			function processAI(button) {
				const { player, target, cardsx } = get.event();
				const ally = get.attitude(player, target) > 0;
				if (cardsx.includes(button.link)) {
					const value = get.value(button.link, target);
					return ally ? 10 - value : 2 + value;
				}
				const equip = { name: button.link[2], isCard: true };
				if (!target.canEquip(equip, true)) return 0;
				const old = target.getEquips(get.subtype(equip));
				const gain = get.equipValue(equip, target) - old.reduce((sum, c) => sum + get.equipValue(c, target), 0);
				return 10 + (ally ? gain : -gain);
			}

			if (target.getCards("h").length > 0) {
				dialog.push(`${get.translation(target)}的手牌`);
				dialog.push(target.getCards("h"))
			}
			const list = get.inpileVCardList(info => {
				const name = info[2], type = get.type(name), infox = get.info({ name: name });
				return type == "equip";
			})
			if (list.length > 0) {
				dialog.push(`可转化的装备牌`);
				dialog.push([list, "vcard"])
			}
			if (dialog.length < 4) {
				return;
			}
			let cardsx = target.getCards("h")
			let next = player.chooseButton(2, dialog);
			next.set("target", target);
			next.set("forced", true);
			next.set("filterButton", filterButton);
			next.set("filterOk", filterOk);
			next.set("cardsx", cardsx)
			next.set("complexSelect", true);
			next.set("ai", processAI);
			let result = await next.forResult();
			if (result?.bool && result.links.length) {
				if ((target.name == "yzs_ItadoriYuji" && !target.countMark("yzs_qikuo_nosukuna")) || target.name == "yzs_ItadoriSukuna") {
					player.flashAvatar("yzs_suzhou", "yzs_ItadoriSukuna");
					var damageAudioInfo = "ext:一中杀/audio/skill/yzs_wuweizhuanbian_sukuna.mp3";
					game.broadcastAll(function (damageAudioInfo) {
						if (lib.config.background_audio) {
							game.yzs_playAudio(damageAudioInfo);
						}
					}, damageAudioInfo);
					target.chat("给我有点自知之明，蠢货！")
				}
				let cards = result.links.filter(card => cardsx.includes(card));
				let name = result.links.filter(card => !cardsx.includes(card))[0][2];
				// 来源记录在本次视为使用的装备上，避免底牌离开装备区后仍保留标记。
				await player.useCard(cards, { name, storage: { yzs_wuweizhuanbian: true } }, target);
			}
		}
	},
	yzs_suhun: {
		audio: "ext:一中杀/audio/skill:5",
		enable: "phaseUse",
		filter(event, player) {
			return game.hasPlayer(target => lib.skill.yzs_suhun.filterTarget(null, player, target));
		},
		filterTarget: function (card, player, target) {
			if (target.hasSkill("hidden_yzs")) return false;
			if (!target.countDiscardableCards(player, "e")) return false;
			return true
		},
		selectTarget: 1,
		async content(event, trigger, player) {
			// 弃置后虚拟装备可能被移除，提前保存带有来源标记的装备区牌。
			const transformedCards = event.target.getCards("e").filter(card => card[card.cardSymbol]?.storage?.yzs_wuweizhuanbian);
			let result = await player.discardPlayerCard(event.target, "e", 1, true)
				.set("ai", button => {
					const { player, target } = get.event();
					const card = button.link;
					const transformed = card[card.cardSymbol]?.storage?.yzs_wuweizhuanbian;
					const loss = get.value(card, target);
					return 10 + (transformed ? 5 : 0) + (get.attitude(player, target) > 0 ? -loss : loss);
				}).forResult();
			if (!result?.bool || !result.cards?.length) return;
			if (result.cards.some(card => !transformedCards.includes(card))) {
				player.tempBanSkill("yzs_suhun", { player: "phaseUseAfter" });
			}
			await player.draw();
			result = await player
				.chooseButton([`令 ${get.translation(event.target)} 恢复或失去1点体力`, [[["recover", "回血"], ["loseHp", "扣血"]], "tdnodes"]])
				.set("filterButton", button => {
					return true;
				})
				.set("ai", button => {
					const player = get.event().player;
					const target = get.event().target;
					return button.link === "recover" ? get.recoverEffect(target, player, player) :
						get.effect(target, { name: "losehp" }, player, player);
				})
				.set("target", event.target)
				.set("selectButton", 1)
				.forResult();
			if (result?.bool && result?.links?.length) {
				const link = result.links[0];
				await event.target[link]();
			}
		},
		ai: {
			order: 6,
			result: {
				target(player, target) {
					const cards = target.getDiscardableCards(player, "e");
					const repeat = cards.some(c => c[c.cardSymbol]?.storage?.yzs_wuweizhuanbian);
					if (get.attitude(player, target) < 0) return -(2 + Number(repeat) + (target.hp === 1 ? 3 : 0));
					if (!target.isDamaged()) return 0;
					const cost = Math.min(...cards.map(c => get.value(c, target)));
					return get.recoverEffect(target, player, target) / 4 - cost / 3 + Number(repeat);
				},
			},
			threaten: 2,
		},
	},
	yzs_tuisheng: {
		derivation: ["yzs_zibiyuandunguo", "yzs_bianshajilingti"],
		group: ["yzs_tuisheng_gain"],
		subSkill: {
			gain: {
				popup: false,
				forced: true,
				priority: 43,
				trigger: {
					player: "gainMaxHpAfter"
				},
				filter(event, player) {
					return (player.maxHp >= 6 && !player.countMark("yzs_tuisheng_zibiyuandunguo")) || (player.maxHp >= 8 && !player.countMark("yzs_tuisheng_bianshajilingti"))
				},
				async content(event, trigger, player) {
					if (player.maxHp >= 6 && !player.countMark("yzs_tuisheng_zibiyuandunguo")) {
						player.addMark("yzs_tuisheng_zibiyuandunguo", 1, false)
						player.addSkill("yzs_zibiyuandunguo")
						var damageAudioInfo = "ext:一中杀/audio/skill/yzs_tuisheng_zibiyuandunguo.mp3";
						game.broadcastAll(function (damageAudioInfo) {
							if (lib.config.background_audio) {
								game.yzs_playAudio(damageAudioInfo);
							}
						}, damageAudioInfo);
						//	await player.recover(2);
					}
					if (player.maxHp >= 8 && !player.countMark("yzs_tuisheng_bianshajilingti")) {
						player.addMark("yzs_tuisheng_bianshajilingti", 1, false)
						player.addSkill("yzs_bianshajilingti");
						var damageAudioInfo = "ext:一中杀/audio/skill/yzs_tuisheng_bianshajilingti.mp3";
						game.broadcastAll(function (damageAudioInfo) {
							if (lib.config.background_audio) {
								game.yzs_playAudio(damageAudioInfo);
							}
						}, damageAudioInfo);
						player.yzs_tuisheng_expandEquip = function (params) {
							const next = game.createEvent("yzs_tuisheng_expandEquip");
							next.player = this;
							next.slots = [];
							const args = [...arguments];
							if (args.length === 1 && typeof params === "object" && !Array.isArray(params) && params !== null && get.itemtype(params) == null) {
								Object.assign(next, params);
							} else {
								for (const arg of args) {
									if (get.itemtype(arg) == "player") {
										next.source = arg;
									} else if (Array.isArray(arg)) {
										for (var slot of arg) {
											if (typeof slot == "string") {
												if (slot.startsWith("equip") && parseInt(slot.slice(5)) > 0) {
													next.slots.push(slot);
												}
											} else if (typeof slot == "number") {
												next.slots.push("equip" + slot);
											}
										}
									} else if (typeof arg == "string") {
										if (arg.startsWith("equip") && parseInt(arg.slice(5)) > 0) {
											next.slots.push(arg);
										}
									} else if (typeof arg == "number") {
										next.slots.push("equip" + arg);
									}
								}
							}
							if (!next.source) {
								next.source = _status.event.player;
							}
							if (!next.slots.length) {
								_status.event.next.remove(next);
								next.resolve();
							}
							next.setContent(async function (event, trigger, player) {
								const { slots } = event;
								if (!slots.length) {
									return;
								}
								const slotsx = [];
								if (get.is.mountCombined()) {
									for (const slot of slots) {
										if (slot == "equip3" || slot == "equip4") {
											slotsx.add("equip3_4");
										} else {
											slotsx.add(slot);
										}
									}
								} else {
									slotsx.addArray(slots);
								}
								slotsx.sort();
								for (const slot of slotsx) {
									let expand = get.numOf(slots, slot);
									expand = 114;
									let slot_key = slot;
									if (slot == "equip3_4") {
										expand = Math.max(get.numOf(slots, "equip3"), get.numOf(slots, "equip4"));
										slot_key = "equip3";
									}
									//game.log(player, `获得了${get.cnNumber(expand)}个额外的`, `#g${get.translation(slot)}栏`);
									player.expandedSlots ??= {};
									player.expandedSlots[slot_key] ??= 0;
									player.expandedSlots[slot_key] += expand;
								}
								player.$syncExpand();
								player.unmarkSkill("expandedSlots")
							});
							return next;
						}
						player.yzs_tuisheng_expandEquip(1)

						//	await player.recover(2);
					}
				}
			}
		},
		locked: true,
		forced: true,
		audio: "ext:一中杀/audio/skill:3",
		priority: 80,
		trigger: {
			player: "recoverBegin"
		},
		filter(event, player) {
			return player.maxHp < 8 && !player.isDying();
		},
		prompt2(event, player) {
			return `你即将恢复${event.num}点体力。你可改为增加1点体力上限`
		},
		check(event, player) {
			return player.maxHp - player.hp < 3 && event.num < 2;
		},
		async content(event, trigger, player) {
			//	trigger.cancel();
			await player.gainMaxHp();
		},
	},
	yzs_zibiyuandunguo: {
		group: ["yzs_zibiyuandunguo_fight"],
		subSkill: {
			fight: {
				trigger: {
					global: "yzs_ExpandDomainBegin",
				},
				priority: 78,
				filter(event, player) {
					if (event.player == player) return false;
					if (event.ExpandPlayerList?.includes(player)) return false;
					return _status._yzsDomainPlayer != player && player.countCards("h") > 0;
				},
				async cost(event, trigger, player) {
					event.result = await player.chooseToDiscard(`${get.translation(trigger.player)}展开了${trigger.num}个回合的领域${get.translation(trigger.domain)}，是否进行“领域对拼”？`, "h", [1, Infinity])
						.set("chooseonly", true)
						.set("target", trigger.player)
						.set("contest", lib.skill.fumoyuchuzi_yzs.contestInfo(trigger))
						.set("ai", lib.skill.fumoyuchuzi_yzs.aiContest)
						.set("allowChooseAll", true)
						.forResult()
				},
				async content(event, trigger, player) {
					await player.discard(event.cards);
					//		player.tempBanSkill("yzs_zibiyuandunguo", { global: "roundStart" })
					const animation = () => {
						var video = game.yzs_createEffectMedia("VIDEO");
						video.className = "anime";

						Object.assign(video, {
							src: lib.assetURL + "/extension/一中杀/image/background/yzs_zibiyuandunguo.MP4",
							autoplay: true,//准备就绪后自动播放
							loop: false,//是否循环播放
							muted: true,//是否静音
							preload: true,//是否提前加载
						})
						Object.assign(video.style, {
							position: "fixed",
							left: "0",
							top: "0",
							width: "100%",
							height: "100%",
							objectFit: "cover",
							minWidth: "100vw",
							minHeight: "100vh",
							opacity: "0",//透明度
							pointerEvents: "none",//不阻挡点击事件
							zIndex: "2",
							transition: "opacity 1s ease-out",
						})
						video.addEventListener("ended", () => {
							video.style.opacity = "0";
							setTimeout(() => {
								video.remove();
							}, 1000)//1s后移除视频
						})
						document.body.appendChild(video);
						setTimeout(() => {
							video.style.opacity = "1";
						}, 50)
						//if (_status.tempMusic == `ext:一中杀/audio/Malevolent Shrine.mp3`) return;
						// 1. 设置音频路径
						_status.tempMusic = `ext:一中杀/audio/自闭圆顿裹.mp3`;

						// 2. 调用播放逻辑
						game.yzs_playBackgroundMusic();
						if (ui.backgroundMusic) {
							// 资源预检通过、实际音轨就绪后再跳转，避免误跳转旧曲目。
							game.yzs_seekBackgroundMusic(77);
						}
						game.yzs_onBackgroundMusicEnd(() => {
							delete _status.tempMusic;
							game.yzs_playBackgroundMusic();
						}, { once: true });
					}
					trigger.addExpandPlayer(player, "yzs_zibiyuandunguo", "thunder", event.cards.length, animation)
				},
				sub: true,
				sourceSkill: "yzs_zibiyuandunguo",
			},
		},
		nobracket: true,
		limited: true,
		skillAnimation: false,
		locked: true,
		nobracket: true,
		enable: "phaseUse",
		domain: true,
		position: "h",
		filterCard: true,
		selectCard: [1, Infinity],
		allowChooseAll: true,
		prompt: `${get.poptip("lingyuzhankai_yzs")}：你使用的【杀】无视防具且不可响应。其他角色回合结束时，你视为对其使用普通【杀】`,
		check(card) {
			const player = get.player();
			if (get.name(card, player) === "sha" && player.countCards("h", "sha") === 1) return 0;
			return 6 - get.value(card, player);
		},
		filter(event, player) {
			return _status._yzsDomainPlayer != player && player.countCards("h") > 0;
		},
		async content(event, trigger, player) {
			player.awakenSkill(event.name);
			//		player.tempBanSkill(event.name, { global: "roundStart" })
			const animation = () => {
				var video = game.yzs_createEffectMedia("VIDEO");
				video.className = "anime";

				Object.assign(video, {
					src: lib.assetURL + "/extension/一中杀/image/background/yzs_zibiyuandunguo.MP4",
					autoplay: true,//准备就绪后自动播放
					loop: false,//是否循环播放
					muted: true,//是否静音
					preload: true,//是否提前加载
				})
				Object.assign(video.style, {
					position: "fixed",
					left: "0",
					top: "0",
					width: "100%",
					height: "100%",
					objectFit: "cover",
					minWidth: "100vw",
					minHeight: "100vh",
					opacity: "0",//透明度
					pointerEvents: "none",//不阻挡点击事件
					zIndex: "2",
					transition: "opacity 1s ease-out",
				})
				video.addEventListener("ended", () => {
					video.style.opacity = "0";
					setTimeout(() => {
						video.remove();
					}, 1000)//1s后移除视频
				})
				document.body.appendChild(video);
				setTimeout(() => {
					video.style.opacity = "1";
				}, 50)
				//if (_status.tempMusic == `ext:一中杀/audio/Malevolent Shrine.mp3`) return;
				// 1. 设置音频路径
				_status.tempMusic = `ext:一中杀/audio/自闭圆顿裹.mp3`;

				// 2. 调用播放逻辑
				game.yzs_playBackgroundMusic();
				if (ui.backgroundMusic) {
					// 资源预检通过、实际音轨就绪后再跳转，避免误跳转旧曲目。
					game.yzs_seekBackgroundMusic(77);
				}
				game.yzs_onBackgroundMusicEnd(() => {
					delete _status.tempMusic;
					game.yzs_playBackgroundMusic();
				}, { once: true });
			}
			let result = await player.yzs_ExpandDomain(event.name, "thunder", event.cards.length, animation).forResult();
		},
		ai: {
			order(item, player) {
				const cheap = player.countCards("h", card => get.value(card, player) < 6);
				if (cheap <= (_status._yzsDomainCount || 0)) return 0;
				const balance = game.filterPlayer(t => t !== player).reduce((sum, t) =>
					sum + get.effect(t, { name: "sha" }, player, player), 0);
				return balance > 0 || (player.hasSha() && game.hasPlayer(t => t !== player && get.damageEffect(t, player, player) > 0)) ? 8 : 0;
			},
			result: {
				player: 1,
			},
			threaten: 1.5,
		},
	},
	yzs_zibiyuandunguo_skill: {
		locked: true,
		popup: false,
		domainskill: true,
		forced: true,
		trigger: {
			player: ["phaseEnd", "useCard"],
		},
		filter(event, player) {
			if (event.name == "useCard") {
				return event.player == _status._yzsDomainPlayer && !event.yzs_zibiyuandunguo_skill_buff && event.card.name == "sha"
			}
			if (player == _status._yzsDomainPlayer) return false;
			if (player.hasSkill("SimpleDomain_yzs_buff")) return false;
			return get.itemtype(_status._yzsDomainPlayer) == "player"
		},
		async content(event, trigger, player) {
			if (trigger.name == "useCard") {
				trigger.yzs_zibiyuandunguo_skill_buff = true;
				trigger.directHit.addArray(game.filterPlayer(cur => !cur.hasSkill("SimpleDomain_yzs_buff")))
				for (let target of trigger.targets) {
					target.addTempSkill("qinggang2");
					target.storage.qinggang2.add(trigger.card);
				}
				return;
			}
			await _status._yzsDomainPlayer.useCard({ name: "sha" }, player, false)
		},
		priority: -25,
	},
	yzs_bianshajilingti: {
		nobracket: true,
		locked: true,
		priority: 66,
		trigger: {
			player: ["phaseZhunbeiBegin", "phaseJieshuBegin"]
		},
		check(event, player) {
			return player.maxHp > Math.max(2, player.hp) && (player.countCards("h") < 4 || event.name === "phaseZhunbei");
		},
		async content(event, trigger, player) {
			await player.loseMaxHp();
			await player.draw(2);
		}
	},
	//石流龙
	yzs_GraniteBlast: {
		group: ["yzs_GraniteBlast_damage"],
		subSkill: {
			damage: {
				priority: -21,
				forced: true,
				locked: false,
				trigger: {
					player: "damageAfter"
				},
				filter(event, player) {
					return event.num > 0;
				},
				async content(event, trigger, player) {
					player.yzs_addPP(trigger.num);
				}
			}
		},
		nobracket: true,
		locked: false,
		yzs_PPSkill: true,
		enable: ["chooseToUse", "chooseToRespond"],
		getCard(nature) {
			return new lib.element.VCard({
				name: "sha",
				nature,
				isCard: true,
				storage: { yzs_GraniteBlast: nature == "thunder" },
			});
		},
		filter(event, player) {
			const num = player.countMark("yzs_PP");
			if (event.responded || num < 1) return false;
			return [undefined, "thunder"].some(nature => {
				if (nature == "thunder" && num < 2) return false;
				return event.filterCard(lib.skill.yzs_GraniteBlast.getCard(nature), player, event);
			});
		},
		chooseButton: {
			dialog(event, player) {
				return ui.create.dialog("冰沙冲击波", [[["基本", "", "sha"], ["基本", "", "sha", "thunder"]], "vcard"], "hidden");
			},
			filter(button, player) {
				const nature = button.link[3];
				if (player.countMark("yzs_PP") < (nature == "thunder" ? 2 : 1)) return false;
				const evt = get.event().getParent();
				return evt.filterCard(lib.skill.yzs_GraniteBlast.getCard(nature), player, evt);
			},
			check(button) {
				// 响应时优先选消耗较低的普通杀。
				if (get.event().getParent().type != "phase") return button.link[3] == "thunder" ? 1 : 2;
				const player = get.player(), nature = button.link[3];
				const value = player.getUseValue(lib.skill.yzs_GraniteBlast.getCard(nature), true, true);
				if (nature !== "thunder" || value <= 0) return value;
				const basic = player.getUseValue(lib.skill.yzs_GraniteBlast.getCard(), true, true);
				return basic > 0 ? value - (player.countMark("yzs_PP") <= 2 ? 2 : 0.5) : value;
			},
			backup(links, player) {
				return {
					audio: "ext:一中杀/audio/skill:2",
					yzs_PPSkill: true,
					filterCard: () => false,
					selectCard: -1,
					viewAs: lib.skill.yzs_GraniteBlast.getCard(links[0][3]),
					async precontent(event, trigger, player) {
						// 从本次选牌结果取消耗，避免联机重建 backup 后丢失闭包变量。
						const enhanced = event.result.card.storage?.yzs_GraniteBlast;
						const cost = enhanced ? 2 : 1;
						if (player.countMark("yzs_PP") < cost) {
							event.result.cancel = true;
							return;
						}
						player.yzs_removePP(cost);
						if (enhanced) {
							// 传给实际 useCard/respond 事件，不影响普通杀的计次。
							event.result._apply_args ??= {};
							event.result._apply_args.addCount = false;
						}
					},
				};
			},
			prompt(links, player) {
				return links[0][3] == "thunder" ? "消耗2点蓄能，视为使用或打出无次数、距离限制且不计入次数的雷【杀】" : "消耗1点蓄能，视为使用或打出普通【杀】";
			},
		},
		mod: {
			cardUsable(card) {
				if (card.name == "sha" && card.storage?.yzs_GraniteBlast) return Infinity;
			},
			targetInRange(card) {
				if (card.name == "sha" && card.storage?.yzs_GraniteBlast) return true;
			},
		},
		hiddenCard(player, name) {
			return name == "sha" && player.countMark("yzs_PP") >= 1;
		},
		ai: {
			order: 3,
			respondSha: true,
			skillTagFilter(player) {
				return player.countMark("yzs_PP") >= 1;
			},
			result: { player: 1 },
		},
	},
	yzs_yinzhan: {
		audio: "ext:一中杀/audio/skill:2",
		enable: "phaseUse",
		usable: 1,
		filterCard: () => false,
		selectCard: -1,
		selectTarget: 1,
		viewAs: { name: "juedou", isCard: true },
		filterTarget(card, player, target) {
			return lib.filter.filterTarget(card, player, target);
		},
		async precontent(event, trigger, player) {
			const target = event.result.targets[0];
			if (!target || !target.isIn() || !player.isIn()) return;
			event.result._apply_args ??= {};
			const args = event.result._apply_args;
			if (typeof args.baseDamage != "number") args.baseDamage = get.info(event.result.card, false).baseDamage || 1;
			// 目标先选择、自己后选择；各次摸牌完整结算后再继续。
			for (const current of [target, player]) {
				if (!target.isIn() || !player.isIn()) return;
				const other = current == target ? player : target;
				const result = await current.chooseBool(`饮战：是否令${get.translation(other)}摸1张牌，使此【决斗】的伤害+1？`)
					 .set("choice", get.effect(target, event.result.card, player, current) > 0 &&
						(current.countCards("h", "sha") + (current.hasSkill("yzs_GraniteBlast") ? current.countMark("yzs_PP") : 0) >
						other.getKnownCards(current, "sha").length + (current === target ? 1 : 0) ||
						other.hp <= args.baseDamage + 1 && current.hp > args.baseDamage + 1))
					.set("ai", () => get.event().choice)
					.forResult();
				if (result?.bool) {
					args.baseDamage++;
					await other.draw(1);
				}
			}
			if (!target.isIn() || !player.isIn()) return;
			// 同时确定两项奖励，避免第一项摸牌改变第二项的手牌数比较。
			const num = Number(target.hp >= player.hp) + Number(target.countCards("h") >= player.countCards("h"));
			if (num > 0) {
				player.yzs_addPP(num);
				await player.draw(num);
			}
		},
		ai: {
			order: 8,
		},
	},
	//羂索
	yzs_huannaoshushi: {
		nobracket: true,
		hiddenSkill: true,
		derivation: "yzs_zhoulingcaoshu",
		trigger: {
			player: "phaseJieshuBegin"
		},
		prompt: "选择一名未以本技能选择过的已死亡角色：替换换脑所得技能、调整体力至1点并重新隐匿",
		group: ["yzs_huannaoshushi_first", "yzs_huannaoshushi_reveal"],
		getTargets(player) {
			return game.dead.filter(target => target != player && !player.getStorage("yzs_huannaoshushi_used").includes(target.playerid));
		},
		filter(event, player) {
			return lib.skill.yzs_huannaoshushi.getTargets(player).length > 0;
		},
		filterTarget(card, player, target) {
			return lib.skill.yzs_huannaoshushi.getTargets(player).includes(target);
		},
		ai2(target) {
			const player = get.player();
			const skills = [target.name1 || target.name, target.name2].filter(n => n && lib.character[n])
				.flatMap(name => get.character(name).skills).filter(id => !["yzs_huannaoshushi", "yzs_yumenjiang"].includes(id));
			const current = player.additionalSkills.yzs_huannaoshushi || [];
			const value = list => [...new Set(list)].reduce((sum, id) => sum + get.skillRank(id, "in"), 0);
			return value(skills) - value(current) + (target.maxHp - player.maxHp) / 2 - Math.max(0, player.hp - 1);
		},
		async cost(event, trigger, player) {
			event.result = await player.chooseTarget(false, `选择一名未以本技能选择过的已死亡角色：替换换脑所得技能、调整体力至1点并重新隐匿`, (card, player, target) => {
				return lib.skill.yzs_huannaoshushi.getTargets(player).includes(target);
			})
				.set("deadTarget", true)
				.set("ai", lib.skill.yzs_huannaoshushi.ai2)
				.forResult();
		},
		async content(event, trigger, player) {
			const target = event.targets[0];
			if (!lib.skill.yzs_huannaoshushi.getTargets(player).includes(target)) return;
			const names = [target.name1 || target.name, target.name2].filter(name => name && lib.character[name]);
			const gained = [...new Set(names.flatMap(name => get.character(name).skills))]
				.filter(skill => lib.skill[skill] && !["yzs_huannaoshushi", "yzs_yumenjiang"].includes(skill));
			game.broadcastAll(function (player, id) {
				player.storage.yzs_huannaoshushi_used ??= [];
				player.storage.yzs_huannaoshushi_used.add(id);
			}, player, target.playerid);
			// 专属来源只管理换脑所得技能，保留原有技能及其他来源的技能。
			await player.removeAdditionalSkills("yzs_huannaoshushi");
			await player.addAdditionalSkills("yzs_huannaoshushi", gained);
			player.maxHp = target.maxHp;
			player.update();
			if (player.hp > 1) {
				await player.loseHp(player.hp - 1);
			} else if (player.hp < 1) {
				await player.recoverTo(1);
			}
			if (!player.isIn()) return;
			game.broadcastAll(function (player, name, image) {
				const gained = player.additionalSkills.yzs_huannaoshushi || [];
				const innate = ["yzs_huannaoshushi", "yzs_yumenjiang"].filter(skill => player.hasSkill(skill));
				player.hiddenSkills.addArray(innate.concat(gained));
				player.skills.removeArray(innate);
				player.additionalSkills["hidden:yzs_huannaoshushi"] = gained;
				delete player.additionalSkills.yzs_huannaoshushi;
				player.storage.yzs_huannaoshushi_hidden = true;
				player.storage.rawHp = player.hp;
				player.storage.rawMaxHp = player.maxHp;
				player.hp = 1;
				player.maxHp = 1;
				player.name = "unknown";
				player.classList.add("unseen", "unseen_show");
				player.skin ??= {};
				player.skin.name = name;
				if (image) player.node.avatar.style.backgroundImage = image;
				else player.node.avatar.setBackground(name, "character");
				player.addSkill("g_hidden_ai");
				player.update();
			}, player, names[0], target.node.avatar.style.backgroundImage);
		},
		subSkill: {
			first: {
				hiddenSkill: true,
				forced: true,
				popup: false,
				priority: 100,
				trigger: { player: "showCharacterAfter" },
				filter(event, player) {
					return !player.storage.yzs_huannaoshushi_entered;
				},
				async content(event, trigger, player) {
					game.broadcastAll(player => { player.storage.yzs_huannaoshushi_entered = true; }, player);
					await player.addAdditionalSkills("yzs_huannaoshushi", "yzs_zhoulingcaoshu");
				},
			},
			reveal: {
				hiddenSkill: true,
				forced: true,
				popup: false,
				firstDo: true,
				trigger: { player: "showCharacterBegin" },
				filter(event, player) {
					return player.storage.yzs_huannaoshushi_hidden;
				},
				async content(event, trigger, player) {
					game.broadcastAll(function (player) {
						const gained = player.additionalSkills["hidden:yzs_huannaoshushi"] || [];
						player.hiddenSkills.removeArray(gained);
						player.additionalSkills.yzs_huannaoshushi = gained;
						delete player.additionalSkills["hidden:yzs_huannaoshushi"];
						delete player.storage.yzs_huannaoshushi_hidden;
						player.addSkillTrigger(gained, false, true);
					}, player);
				},
			},
		},
		ai: { order: 1, result: { player: 1 } },
	},
	yzs_yumenjiang: {
		playSeal: playPrisonRealm,
		sealDuration,
		nobracket: true,
		hiddenSkill: true,
		trigger: { player: "showCharacterAfter" },
		forced: true,
		filter(event, player) {
			return _status.currentPhase && _status.currentPhase.isIn();
		},
		async content(event, trigger, player) {
			const target = _status.currentPhase;
			if (target == player) {
				await player.draw(2);
			}
			const result = await player.chooseBool(`狱门疆：是否失去本技能，结束当前角色(${get.translation(_status.currentPhase)})的回合并将其调离至全场下一轮结束？`)
				.set("choice", get.attitude(player, target) < 0 &&
					(player.hp <= 1 || target.hp + target.hujia > 1 || target.countCards("h") >= 3 || game.players.length <= 2))
				.set("ai", () => get.event().choice).forResult();
			if (!result.bool || !target.isIn()) return;
			const gojo = get.translation(target).includes("五条悟");
			game.broadcastAll(function (caster, victim, sentAt) {
				if (lib.config.background_audio) game.yzs_playAudio("ext:一中杀/audio/skill/yzs_yumenjiang.mp3");
				lib.skill.yzs_yumenjiang?.playSeal?.(caster, victim, sentAt);
			}, player, target, Date.now());
			player.$fullscreenpop("狱门疆  开门", "fire");
			// 普通目标在黑屏恢复后再继续结算，五条悟沿用原有的彩蛋时间轴。
			await new Promise(r => setTimeout(r, gojo ? 2000 : lib.skill.yzs_yumenjiang.sealDuration));
			if (gojo) {
				player.chat("哟，悟！")
				var damageAudioInfo = "ext:一中杀/audio/skill/yzs_yumenjiang1.mp3";
				game.broadcastAll(function (damageAudioInfo) {
					if (lib.config.background_audio) {
						game.yzs_playAudio(damageAudioInfo);
					}
				}, damageAudioInfo);
				await new Promise(r => setTimeout(r, 2000))
				var damageAudioInfo = "ext:一中杀/audio/skill/yzs_yumenjiang2.mp3";
				game.broadcastAll(function (damageAudioInfo) {
					if (lib.config.background_audio) {
						game.yzs_playAudio(damageAudioInfo);
					}
				}, damageAudioInfo);
				await new Promise(r => setTimeout(r, 13000))

				player.$damage()
				game.broadcastAll(function (damageAudioInfo) {
					if (lib.config.background_audio) {
						game.yzs_playAudio(damageAudioInfo);
					}
				}, "effect/damage2.mp3");
				var damageAudioInfo = "ext:一中杀/audio/skill/yzs_yumenjiang3.mp3";
				game.broadcastAll(function (damageAudioInfo) {
					if (lib.config.background_audio) {
						game.yzs_playAudio(damageAudioInfo);
					}
				}, damageAudioInfo);
			}
			await player.removeSkills("yzs_yumenjiang");
			// 当前为第 N 轮：第 N+2 轮开始即为全场下一轮结束。
			game.broadcastAll(function (target, round) {
				target.storage.yzs_yumenjiang_release = round;
				target.out("yzs_yumenjiang_seal");
			}, target, game.roundNumber + 2);
			target.addSkill("yzs_yumenjiang_seal");
			const phaseUse = trigger.getParent("phaseUse", true);
			if (phaseUse) phaseUse.skipped = true;
			const phase = trigger.getParent("phase", true);
			if (phase) {
				game.log(target, "结束了回合");
				phase.finish();
				phase.untrigger(true);
			}
		},
		subSkill: {
			seal: {
				charlotte: true,
				forceOut: true,
				forceDie: true,
				forced: true,
				popup: false,
				firstDo: true,
				priority: 100,
				trigger: { global: "roundStart" },
				filter(event, player) {
					return game.roundNumber >= player.storage.yzs_yumenjiang_release;
				},
				async content(event, trigger, player) {
					player.removeSkill("yzs_yumenjiang_seal");
				},
				onremove(player) {
					game.broadcastAll(function (player) {
						delete player.storage.yzs_yumenjiang_release;
						player.in("yzs_yumenjiang_seal");
					}, player);
				},
			},
		},
	},
	yzs_zhoulingcaoshu: {
		nobracket: true,
		enable: ["chooseToUse"],
		group: ["yzs_zhoulingcaoshu_collect", "yzs_zhoulingcaoshu_use"],
		hasUsed(player) {
			// 使用与打出共用本回合计数；stat 会随联机选牌状态同步。
			return (player.getStat("skill").yzs_zhoulingcaoshu_backup || 0) > 0;
		},
		canConvert(player, name, event) {
			return player.hasCard(card => {
				if (game.checkMod(card, player, "unchanged", "cardEnabled2", player) === false) return false;
				return !event || event.filterCard(get.autoViewAs({ name }, [card]), player, event);
			}, "h");
		},
		filter(event, player) {
			const info = lib.skill.yzs_zhoulingcaoshu;
			return !event.responded && !info.hasUsed(player) && ["wuxie", "shan"].some(name => info.canConvert(player, name, event));
		},
		hiddenCard(player, name) {
			const info = lib.skill.yzs_zhoulingcaoshu;
			return ["wuxie", "shan"].includes(name) && !info.hasUsed(player) && info.canConvert(player, name);
		},
		chooseButton: {
			dialog() {
				return ui.create.dialog("咒灵操术", [[["锦囊", "", "wuxie"], ["基本", "", "shan"]], "vcard"], "hidden");
			},
			filter(button, player) {
				const evt = get.event().getParent();
				return lib.skill.yzs_zhoulingcaoshu.canConvert(player, button.link[2], evt);
			},
			check() { return 1; },
			backup(links) {
				return {
					audio: "ext:一中杀/audio/skill:1",
					filterCard: true,
					position: "h",
					selectCard: 1,
					viewAs: { name: links[0][2] },
					check(card) {
						const player = get.player();
						return (player.hp <= 1 ? 12 : 8) - get.value(card, player);
					},
					async precontent(event, trigger, player) {
						const cards = event.result.cards || [];
						if (lib.skill.yzs_zhoulingcaoshu.hasUsed(player) || cards.length !== 1 || !player.getCards("h").includes(cards[0])) event.result.cancel = true;
					},
				};
			},
			prompt(links) { return "将一张手牌当" + get.translation(links[0][2]) + "使用"; },
		},
		getRespondedCards(event) {
			let cards;
			if (event.respondTo) {
				const [source, card] = event.respondTo;
				const matches = evt => evt.name == "useCard" && evt.player == source && evt.card == card;
				const original = event.getParent(matches, true) || game.getGlobalHistory("useCard", matches).slice(-1)[0];
				// 响应事件的 cards 是响应牌；应取被响应那次用牌事件的底牌。
				cards = original ? original.cards : (card.cards || (get.itemtype(card) == "card" ? [card] : []));
			} else {
				if (event.name != "useCard" || event.card?.name != "wuxie") return [];
				// 判定阶段的无懈没有 respondTo，只取最近一次无懈所响应的判定事件。
				// 不能直接向上找 phaseJudge，否则无懈另一张无懈时会误取外层延时锦囊。
				const wuxie = event.getParent("_wuxie", true);
				if (wuxie?.triggername != "phaseJudge" || wuxie._trigger?.name != "phaseJudge") return [];
				const card = wuxie._trigger.card;
				if (!card) return [];
				// 虚拟判定牌只收取实体底牌，不将判定区用于显示的替身牌扣置。
				cards = card[card.cardSymbol]?.cards ?? card.cards ??
					(get.itemtype(card) == "card" && !card.isViewAsCard ? [card] : []);
			}
			return Array.from(new Set(cards || [])).filter(card => ["o", "d"].includes(get.position(card, true)));
		},
		marktext: "咒",
		intro: {
			markcount: "expansion",
			mark(dialog, storage, player) {
				const cards = player.getExpansions("yzs_zhoulingcaoshu");
				if (player.isUnderControl(true)) dialog.addAuto(cards);
				else return "共有" + get.cnNumber(cards.length) + "张扣置牌";
			},
		},
		onremove(player) {
			const cards = player.getExpansions("yzs_zhoulingcaoshu");
			if (cards.length) player.loseToDiscardpile(cards);
		},
		subSkill: {
			collect: {
				trigger: { player: ["useCardAfter", "respondAfter"] },
				forced: true,
				filter(event) { return lib.skill.yzs_zhoulingcaoshu.getRespondedCards(event).length > 0; },
				async content(event, trigger, player) {
					const cards = lib.skill.yzs_zhoulingcaoshu.getRespondedCards(trigger);
					if (cards.length) {
						const next = player.addToExpansion(cards, "gain2", false);
						next.gaintag.add("yzs_zhoulingcaoshu");
						await next;
					}
				},
			},
			use: {
				enable: ["chooseToUse", "chooseToRespond"],
				hiddenCard(player, name) { return player.getExpansions("yzs_zhoulingcaoshu").some(card => get.name(card) == name); },
				filter(event, player) {
					return !event.responded && player.getExpansions("yzs_zhoulingcaoshu").some(card => event.filterCard(card, player, event));
				},
				chooseButton: {
					dialog(event, player) { return ui.create.dialog("咒灵操术：使用扣置牌", player.getExpansions("yzs_zhoulingcaoshu"), "hidden"); },
					filter(button, player) {
						const evt = get.event().getParent();
						return evt.filterCard(button.link, player, evt);
					},
					check(button) { return get.event().getParent().type == "phase" ? get.player().getUseValue(button.link) : 1; },
					backup(links) {
						return {
							audio: "ext:一中杀/audio/skill:1",
							card: links[0], viewAs: links[0], position: "x", selectCard: -1,
							filterCard(card) { return card === lib.skill.yzs_zhoulingcaoshu_use_backup.card; },
						};
					},
					prompt(links) { return "使用或打出" + get.translation(links[0]); },
				},
				ai: { order: 8, respondSha: true, respondShan: true, result: { player: 1 } },
			},
		},
		ai: {
			respondShan: true,
			skillTagFilter(player) {
				const info = lib.skill.yzs_zhoulingcaoshu;
				return !info.hasUsed(player) && info.canConvert(player, "shan");
			},
			result: { player: 1 },
		},
	},
	//蕾蒂希娅
	yzs_xiaohuoban: {
		derivation: ["yzs_duoquliwu"],
		init: function (player, skill) {
			game.addGlobalSkill("yzs_xiaohuoban_global");
		},
		subSkill: {
			global: {
				forced: true,
				priority: 124,
				popup: false,
				trigger: {
					player: "phaseDiscardAfter",
				},
				filter(event, player) {
					return event.cards?.some(card => card.name == "yzs_gift");
				},
				async content(event, trigger, player) {
					const cards = trigger.cards.filter(card => card.name == "yzs_gift");
					player.addMark("yzs_xiaohuoban", cards.length, false);
					game.log(player, "增加了", cards.length, "层“心梗”");
					if (player.countMark("yzs_xiaohuoban") >= 3) await player.die();
				},
			},
		},
		markimage: 'extension/一中杀/image/yzs_xiaohuoban.png',
		intro: {
			name: "心梗",
			content: function (storage, player) {
				return "当前有" + player.countMark("yzs_xiaohuoban") + "层“心梗”，达到3层后你将死亡";
			},
		},
		locked: true,
		forced: true,
		nobracket: true,
		priority: 48,
		trigger: {
			global: "roundStart",
		},
		async content(event, trigger, player) {
			const num = game.dead.length + 1;
			const giftResult = await player.chooseTarget([1, num], `选择至多${num}名角色，令其依次各获得1张${get.poptip("yzs_gift")}`)
				.set("filterTarget", (card, player, target) => {
					return !target.hasSkill("hidden_yzs") || player == target;
				})
				.set("ai", target => {
					const player = get.player(), att = get.attitude(player, target);
					if (att <= 0) return 0;
					return att + (target.isDamaged() ? 3 : 0) + (target === player ? 1 : 0) - target.countCards("h") / 5;
				})
				.forResult();
			if (giftResult?.bool && giftResult.targets?.length) {
				for (const target of giftResult.targets.sortBySeat()) {
					if (target.isIn()) await target.gain(game.createCard("yzs_gift", "red", 1), "gain2", "bySelf");
				}
			}
			if (!player.isIn()) return;
			const result = await player.chooseTarget([1, num], `选择至多${num}名角色获得${get.poptip("yzs_duoquliwu")}至本轮结束`)
				.set("filterTarget", (card, player, target) => {
					return !target.hasSkill("hidden_yzs") || player == target;
				})
				.set("gifted", giftResult.targets || [])
				.set("ai", target => {
					const { player, gifted } = get.event();
					const att = get.attitude(player, target);
					if (att <= 0 || target.hasSkill("yzs_duoquliwu")) return 0;
					const needsGift = gifted.includes(target) && target !== player;
					return att + (needsGift ? 6 : 0) + Math.min(2, target.countCards("h") / 3);
				})
				.forResult();
			if (result?.bool && result?.targets?.length) {
				for (const target of result.targets) {
					if (target.isIn()) target.addTempSkill("yzs_duoquliwu", { global: "roundEnd" });
				}
			}
		},
	},
	yzs_duoquliwu: {
		locked: true,
		forced: true,
		nobracket: true,
		priority: -9,
		trigger: {
			source: "damageBegin1"
		},
		filter(event, player) {
			if ([event.player.name, event.player.name1, event.player.name2].includes("yzs_Laetitia")) return false;
			return event.player.countCards("h", { name: "yzs_gift" }) > 0 && event.player != player;
		},
		async content(event, trigger, player) {
			const cards = trigger.player.getCards("h", { name: "yzs_gift" });
			await player.gain(cards.slice(), trigger.player, "giveAuto");
			trigger.num += cards.length;
		}
	},
	yzs_songniliwu: {
		nobracket: true,
		usable: 1,
		forced: true,
		locked: false,
		priority: -1,
		trigger: {
			source: "damageAfter",
		},
		filter(event, player) {
			return event.num > 0 && event.player !== player;
		},
		async content(event, trigger, player) {
			await player.gain(game.createCard("yzs_gift", "red", 1), "gain2", "bySelf");
			if (!player.isIn() || !trigger.player.isIn()) return;
			let result = await player.chooseToGive(1, trigger.player, "he", `你可给予${get.translation(trigger.player)}1张牌以刷新${get.poptip("yzs_songniliwu")}`)
				.set("ai", card => {
					const { player, target } = get.event();
					const value = get.value(card, player);
					const gift = get.name(card, player) === "yzs_gift";
					if (get.attitude(player, target) > 0) {
						if (gift && !target.hasSkill("yzs_duoquliwu")) return 0;
						return (target.hp <= 2 ? 7 : 5) - value;
					}
					if (!gift || target.hasSkill("yzs_duoquliwu") || target.name === "yzs_Laetitia") return 0;
					return player.hasSkill("yzs_duoquliwu") && player.hasSha() && player.canUse("sha", target) ? 1 : 0;
				}).forResult();
			if (result?.bool && result.cards?.length) {
				player.refreshSkill("yzs_songniliwu");
			}
		}
	},
	yzs_jingxilihe: {
		nobracket: true,
		enable: "phaseUse",
		usable: 1,
		filterCard: () => false,
		selectCard: -1,
		selectTarget: 1,
		filterTarget(card, player, target) {
			return target != player && !target.hasSkill("hidden_yzs");
		},
		ai: {
			order: 5,
			result: {
				target(player, target) {
					if (get.attitude(player, target) > 0) return target.hasSkill("yzs_duoquliwu") ? 2 : 0.3;
					if (!player.hasSkill("yzs_duoquliwu") || target.hasSkill("yzs_duoquliwu")) return 0;
					return player.countCards("h") <= 2 && player.hasSha() && player.canUse("sha", target) ? -1 : 0;
				},
			},
		},
		async content(event, trigger, player) {
			const target = event.target;
			if (!player.isIn() || !target.isIn()) return;
			const cards = [game.createCard("yzs_gift", "red", 1), game.createCard("yzs_gift", "red", 1)];
			const gain = player.gain(cards, "gain2", "bySelf");
			gain.gaintag.add("yzs_jingxilihe");
			await gain;
			if (player.isIn() && target.isIn()) {
				const duel = { name: "juedou", isCard: true };
				const canDuel = player.canUse(duel, target);
				const prompt = canDuel ? `获得${get.translation(player)}1张手牌，否则其视为对你使用【决斗】` : `获得${get.translation(player)}1张手牌`;
				const result = player.countGainableCards(target, "h") > 0 ?
					await target.gainPlayerCard(1, player, !canDuel, "h", prompt)
						.set("ai", button => {
							const { player, target } = get.event();
							if (get.effect(player, { name: "juedou" }, target, player) > 5 && player.hasSha()) return 0;
							return button.link?.name && button.link.isKnownBy?.(player) ? 1 + get.value(button.link, player) : 1;
						}).forResult()
					: { bool: false };
				if (!result?.bool && canDuel && player.isIn() && target.isIn() && player.canUse(duel, target)) {
					await player.useCard(duel, target, false);
				}
			}
			// 按本次生成的牌及获得标记筛选；转移给其他角色后即不再由本技能弃置。
			const remaining = player.getCards("h", card => cards.includes(card) && card.hasGaintag("yzs_jingxilihe"));
			if (remaining.length) await player.discard(remaining);
		}
	},
	//夏油杰
	yzs_kuxia: {
		dutySkill: true,
		derivation: "yzs_baiguiyexing",
		trigger: { global: "useCardToTarget" },
		priority: 4,
		group: ["yzs_kuxia_record", "yzs_kuxia_fail", "yzs_kuxia_start"],
		filter(event, player) {
			return player.isIn() && !player.storage.yzs_kuxia && !player.hasSkill("yzs_kuxia_blocked") &&
				event.card.name === "sha" && event.player !== player && event.target !== player &&
				event.target.isIn() && event.targets.includes(event.target) && !event.targets.includes(player) &&
				lib.filter.targetEnabled(event.card, event.player, player);
		},
		async cost(event, trigger, player) {
			event.result = await player.chooseBool(
				`苦夏：是否将${get.translation(trigger.target)}受到的此【杀】转移给你？`
			).set("choice", get.attitude(player, trigger.target) > 0 &&
				(get.effect(player, trigger.card, trigger.player, player) > get.effect(trigger.target, trigger.card, trigger.player, player) ||
				(player.hasShan() && !trigger.getParent().directHit?.includes(player) && trigger.target.hp <= player.hp)))
				.forResult();
		},
		logTarget: "target",
		audio: "ext:一中杀/audio/skill:2",
		async content(event, trigger, player) {
			if (!lib.skill.yzs_kuxia.filter(trigger, player)) return;
			const use = trigger.getParent();
			use.targets.remove(trigger.target);
			use.triggeredTargets2.remove(trigger.target);
			use.targets.add(player);
			// 记录在本次用牌事件上；嵌套使用的其他【杀】不会混入响应记录。
			use.yzs_kuxia ??= [];
			if (!use.yzs_kuxia.some(record => record.player === player)) {
				use.yzs_kuxia.push({ player, responded: false });
			}
			await player.draw();
		},
		getResponseRecord(event, player) {
			if (event.player !== player || !event.respondTo) return;
			if (["chooseToUse", "chooseToRespond"].includes(event.name) && !event.result?.bool) return;
			const [source, card] = event.respondTo;
			const use = event.getParent(evt => evt.name === "useCard" && evt.player === source && evt.card === card, true);
			return use?.yzs_kuxia?.find(record => record.player === player);
		},
		subSkill: {
			record: {
				charlotte: true,
				forced: true,
				popup: false,
				priority: 41,
				trigger: {
					player: ["useCard", "respond", "chooseToUseAfter", "chooseToRespondAfter"],
					global: ["useCardAfter", "useCardCancelled"],
				},
				filter(event, player) {
					return event.yzs_kuxia?.some(record => record.player === player) ||
						!!lib.skill.yzs_kuxia.getResponseRecord(event, player);
				},
				async content(event, trigger, player) {
					const record = trigger.yzs_kuxia?.find(record => record.player === player);
					if (!record) {
						const response = lib.skill.yzs_kuxia.getResponseRecord(trigger, player);
						if (response) response.responded = true;
						return;
					}
					trigger.yzs_kuxia.remove(record);
					if (!record.responded && player.isIn() && !player.storage.yzs_kuxia) {
						player.addTempSkill("yzs_kuxia_blocked", { global: "roundStart" });
						game.log(player, "本轮不能再通过", "#g【苦夏】", "转移【杀】的目标");
					}
				},
			},
			blocked: { charlotte: true },
			fail: {
				audio: "ext:一中杀/audio/skill:1",
				forced: true,
				forceDie: true,
				skillAnimation: true,
				priority: 9,
				animationColor: "water",
				trigger: { global: "dieAfter" },
				filter(event, player) {
					// 本轮失效只限制转移目标，不影响死亡后的使命失败。
					return (player.isIn() || event.player === player) && !player.storage.yzs_kuxia;
				},
				async content(event, trigger, player) {
					player.awakenSkill("yzs_kuxia");
					player.setStorage("yzs_kuxia", true);
					game.log(player, "使命失败");
					if (game.hasPlayer(cur => get.translation(cur).includes("五条悟"))) {
						await new Promise(r => setTimeout(r, 6000))
						game.broadcastAll((current) => {
							game.yzs_playAudio("ext:一中杀/audio/skill/yzs_kuxia_fail2.MP3");
						}, player);
					}
					game.broadcastAll(function (current) {
						if (current.node.avatar) game.yzs_setBackgroundImage(current.node.avatar, "extension/一中杀/image/yzs_GetoSuguru2.png");
					}, player)
					await player.addSkills("yzs_baiguiyexing");
					player.syncSkills();
				},
			},
			start: {
				priority: -32,
				trigger: {
					global: "phaseBefore",
					player: "enterGame",
				},
				locked: true,
				forced: true,
				filter(event, player) {
					return (event.name != "phase" || game.phaseNumber == 0) && game.hasPlayer(cur => get.translation(cur).includes("五条悟"))
				},
				async content(event, trigger, player) {
					game.broadcastAll(function (current) {
						if (current.node.avatar) game.yzs_setBackgroundImage(current.node.avatar, "extension/一中杀/image/YoungGojo_yzs3.png");
					}, game.filterPlayer(cur => get.translation(cur).includes("五条悟"))[0])
					game.broadcastAll(function (current) {
						if (current.node.avatar) game.yzs_setBackgroundImage(current.node.avatar, "extension/一中杀/image/yzs_GetoSuguru3.png");
						game.yzs_setBackgroundImage(ui.background, 'extension/一中杀/image/background/yzs_kuxia_start.jpg');
					}, player)
					game.broadcastAll((current) => {
						game.yzs_playAudio("ext:一中杀/audio/skill/yzs_kuxia_start.MP3");
					}, player);
				},
			},
		},
	},
	yzs_baiguiyexing: {
		nobracket: true,
		audio: "ext:一中杀/audio/skill:1",
		enable: "phaseUse",
		limited: true,
		skillAnimation: true,
		animationColor: "fire",
		filter(event, player) {
			if (player.storage.yzs_baiguiyexing || !player.isIn()) return false;
			return game.hasPlayer(target => target !== player);
		},
		filterTarget(card, player, target) {
			return target !== player && target.isIn();
		},
		selectTarget: 1,
		// 不预判手牌数量：无手牌时仍可能通过转化技/视为使用牌执行第一项。
		async useOrDiscard(player, target) {
			if (!player.isIn()) return false;
			if (!target.isIn()) return true;
			const result = await player.chooseToUse(
				`百鬼夜行：是否对${get.translation(target)}使用一张牌？否则须弃置一张牌`,
				function (card, player, event) {
					const current = event || get.event();
					return !get.info(card).notarget && lib.filter.filterCard(card, player, current) &&
						player.canUse(card, current.sourcex);
				}
			).set("sourcex", target)
				.set("targetRequired", true)
				.set("complexSelect", true)
				.set("complexTarget", true)
				.set("filterTarget", function (card, player, target) {
					const required = get.event().sourcex;
					if (target !== required && !ui.selected.targets.includes(required)) return false;
					return lib.filter.filterTarget(card, player, target);
				})
				.set("filterOk", () => ui.selected.targets.includes(get.event().sourcex))
				.forResult();
			if (result.bool) return true;
			if (!player.isIn()) return false;
			// 对方在询问过程中死亡/离场时跳过这一对，不误判为夏油杰无法行动。
			if (!target.isIn()) return true;
			if (!player.countDiscardableCards(player, "he")) return false;
			const discard = await player.chooseToDiscard("he", 1, true, "百鬼夜行：弃置一张牌").forResult();
			return !!discard.bool;
		},
		getNextTarget(current, player) {
			const visited = new Set();
			let next = current.next;
			while (next && !visited.has(next)) {
				if (next !== player && next.isIn()) return next;
				visited.add(next);
				next = next.next;
			}
			return null;
		},
		async content(event, trigger, player) {
			player.awakenSkill("yzs_baiguiyexing");
			player.syncSkills();
			let target = event.target;
			while (player.isIn() && target && !_status.over) {
				if (target.isIn()) {
					player.line(target, "green");
					if (!await lib.skill.yzs_baiguiyexing.useOrDiscard(player, target)) break;
					if (!player.isIn() || _status.over) break;
					if (target.isIn()) await lib.skill.yzs_baiguiyexing.useOrDiscard(target, player);
				}
				// 每次按最新座次寻找下家；死亡、退场或换位后也不重复使用旧目标列表。
				// 仅剩一名其他角色时仍会再次轮到该角色，不因已走完一圈而结束。
				target = lib.skill.yzs_baiguiyexing.getNextTarget(target, player);
			}
		},
		ai: {
			order(item, player) {
				const cards = player.countCards("he");
				if (cards < 2 || (player.hp <= 1 && !player.hasShan())) return 0;
				const others = game.filterPlayer(t => t !== player);
				const enemies = others.filter(t => get.attitude(player, t) < 0);
				return enemies.some(t => cards >= t.countCards("he") + 2 || (t.hp <= 1 && player.hasSha())) &&
					(enemies.length * 2 >= others.length || cards >= 5) ? 6 : 0;
			},
			result: {
				target(player, target) {
					if (get.attitude(player, target) >= 0) return 0;
					const next = lib.skill.yzs_baiguiyexing.getNextTarget(target, player);
					return -(1 + Math.max(0, 4 - target.countCards("he")) + (target.hp <= 1 ? 3 : 0) +
						(next && get.attitude(player, next) < 0 ? 1 : 0));
				},
			},
		},
	},
	//蕾米莉亚
	yzs_RedMagic: {
		//	group: ["yzs_RedMagic_pp"],
		subSkill: {
			pp: {
				name: "神术「吸血鬼幻想」",
				priority: 91,
				forced: true,
				locked: false,
				trigger: {
					player: ["yzs_xixueBegin1", "yzs_SpeartheGungnirBegin1", "yzs_VampireKissBegin1"]
				},
				async content(event, trigger, player) {
					let results = await player.yzs_throw(6).forResult();
					if (results?.bool && player.countMark("yzs_PP") < player.yzs_getPPLimit()) player.yzs_addPP()
				},
			},
			backup: {

			},
		},
		nobracket: true,
		enable: ["phaseUse"],
		usable: 1,
		filter(event, player) {
			return player.hp > 0;
		},
		chooseButton: {
			dialog(event, player) {
				let dialog = ui.create.dialog(`出牌阶段限1次：你失去至多体力值点体力，然后摸等量张牌并获得等量点${get.poptip("yzs_PP")}`, "hidden");
				let choiceList = [];
				for (let i = 1; i <= player.hp; i++) {
					choiceList.push(i);
				}
				dialog.add([choiceList, "tdnodes"]);
				return dialog;
			},
			filter(button, player) {
				return true;
			},
			check(button) {
				const player = get.player();
				if (player.hp === 1) return Number(button.link) === 1 && lib.skill.fanzhuanshushi_yzs.canSelfSave(player) ? 4 : 0;
				if (button.link >= player.hp) return 0;
				const room = Math.max(0, player.yzs_getPPLimit() - player.countMark("yzs_PP"));
				const safe = Math.max(1, player.hp - (player.hasCard({ name: "tao" }, "h") ? 1 : 2));
				return 4 - Math.abs(Number(button.link) - Math.max(1, Math.min(room, safe)));
			},
			backup(links, player) {
				const num = links[0];
				return {
					num: num,
					filterCard: () => false,
					selectCard: -1,
					async content(event, trigger, player) {
						const num = lib.skill.yzs_RedMagic_backup.num;
						await player.loseHp(num);
						if (!player.isIn()) return;
						await player.draw(num);
						if (player.isIn()) player.yzs_addPP(num);
					}
				};
			},
			prompt(links, player) {
				const effect = links[0],
					str = "###红魔法###";
				return str + '<div class="text center">' + "出牌阶段限1次：你失去至多体力值点体力，然后摸等量张牌并获得等量点蓄能" + "</div>";
			},
		},
		ai: {
			order: 10,
			result: {
				player(player) {
					if (player.hp === 1) return lib.skill.fanzhuanshushi_yzs.canSelfSave(player) ? 1 : 0;
					return player.hp > 1 && (player.hp > 2 || lib.skill.fanzhuanshushi_yzs.canSelfSave(player)) &&
						(player.countMark("yzs_PP") < player.yzs_getPPLimit() || player.countCards("h") < 2) ? 1 : 0;
				},
			},
		},
	},
	yzs_xixue: {
		frequent: true,
		priority: -6,
		trigger: {
			source: "damageAfter"
		},
		filter(event, player) {
			return event.player != player && event.num > 0 && event.player.hp >= player.hp;
		},
		check(event, player) {
			return true;
		},
		async content(event, trigger, player) {
			await event.trigger("yzs_xixueBegin1");
			await player.recover(trigger.num);
		}
	},
	yzs_SpeartheGungnir: {
		Effect: function (player, ...targets) {
			lib.skill.yzs_SpeartheGungnir.playBloodEffect(player, targets, "spear");
		},
		// 两个技能共用血滴与画布；Effect 通过 playEffectOL 在各客户端独立计算头像坐标。
		playBloodEffect(player, targets, kind) {
			if (!player || typeof document === "undefined" || !document.body) return;
			const canvas = document.createElement("canvas");
			const ctx = canvas.getContext("2d");
			if (!ctx) return;
			canvas.className = "yzs-remilia-effect";
			canvas.dataset.effect = kind;
			canvas.setAttribute("aria-hidden", "true");
			canvas.style.cssText = "position:fixed;left:0;top:0;width:100%;height:100%;z-index:99999;pointer-events:none;background:transparent;";
			document.body.appendChild(canvas);
			let bounds = canvas.getBoundingClientRect();
			const point = current => {
				if (!current?.isConnected) return null;
				let rect = current.node?.avatar?.getBoundingClientRect();
				if (!rect?.width || !rect.height) rect = current.getBoundingClientRect();
				if (!rect.width || !rect.height) return null;
				return { x: rect.left + rect.width / 2 - bounds.left, y: rect.top + rect.height / 2 - bounds.top, size: Math.min(rect.width, rect.height) };
			};
			if (!point(player) || !bounds.width || !bounds.height) {
				canvas.remove();
				return;
			}
			const destinations = [...new Set(targets)].filter(target => target !== player)
				.map(target => ({ target, last: point(target) })).filter(item => item.last);
			const duration = kind === "spear" ? (destinations.length ? 2200 : 1450) : kind === "kiss" ? 1800 : 850;
			const particles = Array.from({ length: 48 }, (_, i) => ({
				angle: i * 2.39996, radius: 48 + Math.random() * 65,
				size: 2 + Math.random() * 3, phase: Math.random() * Math.PI * 2,
			}));
			const clamp = value => Math.max(0, Math.min(1, value));
			const ease = value => { const p = clamp(value); return p * p * (3 - 2 * p); };
			const mix = (a, b, p) => a + (b - a) * p;
			const lerp = (a, b, p) => ({ x: mix(a.x, b.x, p), y: mix(a.y, b.y, p) });
			const drop = (x, y, r, angle, opacity, pale = false) => {
				if (opacity <= 0 || r <= 0) return;
				ctx.save();
				ctx.translate(x, y);
				ctx.rotate(angle);
				ctx.globalAlpha = clamp(opacity);
				ctx.fillStyle = pale ? "#ff9da9" : "#d70d35";
				ctx.shadowColor = "#ff214d";
				ctx.shadowBlur = 7;
				ctx.beginPath();
				ctx.moveTo(0, -r * 2);
				ctx.bezierCurveTo(r * 1.5, -r * 0.2, r, r, 0, r);
				ctx.bezierCurveTo(-r, r, -r * 1.5, -r * 0.2, 0, -r * 2);
				ctx.fill();
				ctx.restore();
			};
			const glow = (p, radius, opacity) => {
				ctx.save();
				ctx.globalAlpha = clamp(opacity);
				const color = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius);
				color.addColorStop(0, "rgba(255,150,175,0.75)");
				color.addColorStop(0.3, "rgba(212,9,54,0.35)");
				color.addColorStop(1, "rgba(100,0,24,0)");
				ctx.fillStyle = color;
				ctx.fillRect(p.x - radius, p.y - radius, radius * 2, radius * 2);
				ctx.restore();
			};
			const ring = (p, radius, opacity, rotation = 0) => {
				ctx.save();
				ctx.translate(p.x, p.y);
				ctx.rotate(rotation);
				ctx.globalAlpha = clamp(opacity);
				ctx.strokeStyle = "#f64c70";
				ctx.shadowColor = "#ed1548";
				ctx.shadowBlur = 9;
				ctx.lineWidth = 1.5;
				ctx.beginPath();
				ctx.arc(0, 0, radius, 0, Math.PI * 2);
				for (let i = 0; i < 8; i++) {
					const angle = i * Math.PI / 4;
					ctx.moveTo(Math.cos(angle) * (radius - 5), Math.sin(angle) * (radius - 5));
					ctx.lineTo(Math.cos(angle) * (radius + 5), Math.sin(angle) * (radius + 5));
				}
				ctx.stroke();
				ctx.restore();
			};
			const spear = (p, angle, scale, opacity, flying) => {
				ctx.save();
				ctx.translate(p.x, p.y);
				ctx.rotate(angle);
				ctx.scale(scale, scale);
				ctx.globalAlpha = clamp(opacity);
				ctx.shadowColor = "#ff1643";
				ctx.shadowBlur = 16;
				if (flying) {
					const trail = ctx.createLinearGradient(-180, 0, 35, 0);
					trail.addColorStop(0, "rgba(170,0,30,0)");
					trail.addColorStop(1, "rgba(255,50,85,0.8)");
					ctx.fillStyle = trail;
					ctx.beginPath();
					ctx.moveTo(-180, 0); ctx.lineTo(35, -8); ctx.lineTo(65, 0); ctx.lineTo(35, 8); ctx.closePath();
					ctx.fill();
				}
				const metal = ctx.createLinearGradient(0, -12, 0, 12);
				metal.addColorStop(0, "#720319"); metal.addColorStop(0.45, "#ff5576");
				metal.addColorStop(0.55, "#ffe1e5"); metal.addColorStop(1, "#a30023");
				ctx.fillStyle = metal;
				ctx.fillRect(-105, -3, 145, 6);
				ctx.beginPath();
				ctx.moveTo(78, 0); ctx.lineTo(28, -15); ctx.lineTo(38, -4);
				ctx.lineTo(18, -9); ctx.lineTo(25, 0); ctx.lineTo(18, 9);
				ctx.lineTo(38, 4); ctx.lineTo(28, 15); ctx.closePath();
				ctx.fill();
				ctx.fillRect(-74, -6, 3, 12);
				ctx.fillRect(-64, -6, 3, 12);
				ctx.restore();
			};
			const heart = (p, scale, opacity, flap) => {
				ctx.save();
				ctx.translate(p.x, p.y);
				ctx.scale(scale, scale);
				ctx.globalAlpha = clamp(opacity);
				ctx.shadowColor = "#fa255f"; ctx.shadowBlur = 13;
				for (const side of [-1, 1]) {
					ctx.save(); ctx.scale(side, 1);
					ctx.fillStyle = "#720d36"; ctx.strokeStyle = "#fa638c"; ctx.lineWidth = 1;
					ctx.beginPath(); ctx.moveTo(7, 1);
					ctx.quadraticCurveTo(26, -25 - flap, 49, -20 - flap);
					ctx.quadraticCurveTo(31, -12, 42, 7);
					ctx.quadraticCurveTo(26, -5, 24, 12);
					ctx.quadraticCurveTo(15, 3, 7, 13); ctx.closePath(); ctx.fill(); ctx.stroke();
					ctx.restore();
				}
				const fill = ctx.createLinearGradient(0, -16, 0, 20);
				fill.addColorStop(0, "#ff9cb4"); fill.addColorStop(0.4, "#e81b56"); fill.addColorStop(1, "#78051c");
				ctx.fillStyle = fill; ctx.strokeStyle = "#ffc1d1";
				ctx.beginPath(); ctx.moveTo(0, 20);
				ctx.bezierCurveTo(-30, 1, -17, -24, 0, -10);
				ctx.bezierCurveTo(17, -24, 30, 1, 0, 20); ctx.fill(); ctx.stroke();
				ctx.restore();
			};
			let frame = 0, stopped = false;
			const cleanup = () => {
				if (stopped) return;
				stopped = true;
				cancelAnimationFrame(frame);
				clearTimeout(timer);
				window.removeEventListener("pagehide", cleanup);
				canvas.remove();
			};
			// 后台标签页可能暂停动画帧，另设清理时限，避免留下画布。
			const timer = setTimeout(cleanup, duration + 400);
			window.addEventListener("pagehide", cleanup, { once: true });
			const start = performance.now();
			const draw = now => {
				if (stopped) return;
				const elapsed = now - start;
				bounds = canvas.getBoundingClientRect();
				const origin = point(player);
				if (elapsed >= duration || !canvas.isConnected || !origin || !bounds.width || !bounds.height) return cleanup();
				// 按画布实际屏幕尺寸绘制，兼容界面缩放和不同客户端座次布局。
				const ratio = Math.min(window.devicePixelRatio || 1, 2);
				const width = Math.round(bounds.width * ratio), height = Math.round(bounds.height * ratio);
				if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
				ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
				ctx.clearRect(0, 0, bounds.width, bounds.height);
				const scale = Math.max(0.65, Math.min(1.2, origin.size / 95));
				const ends = destinations.map(item => (item.last = point(item.target) || item.last));
				if (kind === "spear") {
					const hub = { x: origin.x, y: origin.y - origin.size * 0.3 };
					glow(origin, origin.size * 0.85, Math.sin(Math.PI * clamp(elapsed / 1250)) * 0.75);
					for (let i = 0; i < particles.length; i++) {
						const part = particles[i], spread = { x: origin.x + Math.cos(part.angle) * part.radius * scale, y: origin.y + Math.sin(part.angle) * part.radius * scale };
						let p, opacity = 1, shrink = 1;
						if (elapsed < 380) {
							p = lerp(origin, spread, 1 - Math.pow(1 - clamp(elapsed / 380), 3));
							opacity = clamp(elapsed / 100);
						} else if (!ends.length) {
							const back = ease((elapsed - 450) / 700);
							p = lerp(spread, origin, back);
							p.x += Math.sin(back * Math.PI * 2 + part.phase) * 16 * Math.sin(back * Math.PI) * scale;
							opacity = 1 - back; shrink = 1 - back * 0.8;
						} else {
							const end = ends[i % ends.length], angle = Math.atan2(end.y - hub.y, end.x - hub.x);
							const along = ((i * 37 % 177) - 100) * scale;
							p = lerp(spread, { x: hub.x + Math.cos(angle) * along, y: hub.y + Math.sin(angle) * along }, ease((elapsed - 380) / 550));
							opacity = 1 - ease((elapsed - 800) / 170);
						}
						drop(p.x, p.y, part.size * scale * shrink, part.angle + Math.PI / 2, opacity, i % 5 === 0);
					}
					if (!ends.length) ring(origin, origin.size * (0.65 - 0.35 * ease((elapsed - 750) / 650)), Math.sin(Math.PI * clamp((elapsed - 700) / 700)) * 0.75);
					ends.forEach((end, index) => {
						const angle = Math.atan2(end.y - hub.y, end.x - hub.x), launch = 970 + Math.min(index * 65, 300);
						const flight = clamp((elapsed - launch) / 360), impact = (elapsed - launch - 360) / 480;
						if (elapsed >= 530 && impact < 0) {
							const tip = { x: end.x - Math.cos(angle) * 78 * scale, y: end.y - Math.sin(angle) * 78 * scale };
							const p = lerp(hub, tip, flight * flight);
							spear(p, angle, scale * (0.4 + 0.6 * ease((elapsed - 530) / 410)), ease((elapsed - 530) / 320), flight > 0);
						} else if (impact >= 0 && impact < 1) {
							glow(end, (40 + impact * 45) * scale, 1 - impact);
							ring(end, (12 + impact * 48) * scale, 1 - impact, impact);
							for (let j = 0; j < 12; j++) {
								const part = particles[j], radius = part.radius * Math.sqrt(impact) * scale;
								drop(end.x + Math.cos(part.angle) * radius, end.y + Math.sin(part.angle) * radius, part.size * scale, part.angle + Math.PI / 2, 1 - impact);
							}
						}
					});
				} else if (ends.length && kind === "kiss") {
					const end = ends[0], dx = end.x - origin.x, dy = end.y - origin.y, length = Math.hypot(dx, dy) || 1;
					const bend = Math.min(90 * scale, length * 0.22);
					const path = (p, side) => ({ x: mix(origin.x, end.x, p) - dy / length * Math.sin(p * Math.PI) * bend * side, y: mix(origin.y, end.y, p) + dx / length * Math.sin(p * Math.PI) * bend * side });
					ring(origin, origin.size * 0.65, Math.sin(Math.PI * clamp(elapsed / 900)) * 0.7, elapsed / 500);
					for (let i = 0; i < 24; i++) {
						for (const side of [-1, 1]) {
							const progress = (elapsed - (side === 1 ? 200 : 420) - i * 15) / 850;
							if (progress < 0 || progress > 1) continue;
							const p = path(side === 1 ? progress : 1 - progress, side);
							drop(p.x, p.y, (2 + i % 3) * scale, Math.atan2(dy, dx) + (side === 1 ? Math.PI / 2 : -Math.PI / 2), Math.sin(progress * Math.PI), side < 0);
						}
					}
					const travel = ease((elapsed - 180) / 850), fade = 1 - ease((elapsed - 1250) / 450);
					heart(path(travel, 1), scale * (0.6 + 0.4 * ease(elapsed / 350)), clamp(elapsed / 180) * fade, Math.sin(elapsed / 75) * 7);
					glow(end, end.size * 0.7, Math.sin(Math.PI * clamp((elapsed - 850) / 850)) * 0.65);
					ring(end, end.size * (0.4 + ease((elapsed - 900) / 700) * 0.3), Math.sin(Math.PI * clamp((elapsed - 800) / 900)) * 0.8, -elapsed / 600);
				} else if (ends.length && kind === "bite") {
					const end = ends[0], p = clamp(elapsed / 850), alpha = 1 - ease((elapsed - 430) / 420);
					glow(end, end.size * 0.7, Math.sin(Math.PI * p) * 0.8);
					for (const side of [-1, 1]) {
						const x = end.x + side * 13 * scale, y = end.y - (1 - ease(elapsed / 220)) * 28 * scale;
						ctx.save(); ctx.globalAlpha = alpha * clamp(elapsed / 80);
						ctx.fillStyle = "#ffe9ee"; ctx.shadowColor = "#fb3761"; ctx.shadowBlur = 12;
						ctx.beginPath(); ctx.moveTo(x - 6 * scale, y - 18 * scale); ctx.lineTo(x + 6 * scale, y - 18 * scale); ctx.lineTo(x, y + 7 * scale); ctx.closePath(); ctx.fill(); ctx.restore();
						drop(x, end.y + 8 * scale + ease((elapsed - 200) / 650) * 25 * scale, 4 * scale, 0, alpha * clamp((elapsed - 150) / 100));
					}
				}
				frame = requestAnimationFrame(draw);
			};
			frame = requestAnimationFrame(draw);
		},
		nobracket: true,
		enable: "phaseUse",
		position: "he",
		discard: false,
		lose: false,
		delay: false,
		complexCard: true,
		complexSelect: true,
		multitarget: true,
		multiline: true,
		getRecastCount(player) {
			// 用同步的临时记录计算，不依赖客机可能缺失的历史记录。
			return player.countMark("yzs_SpeartheGungnir_used") + 1;
		},
		getNumbers(cards, player) {
			const numbers = { damage: 0, shan: 0, targets: 0 };
			for (const card of cards) {
				switch (get.type2(card, player)) {
					case "basic": numbers.damage++; break;
					case "trick": numbers.shan++; break;
					case "equip": numbers.targets++; break;
				}
			}
			return numbers;
		},
		filter(event, player) {
			return player.countMark("yzs_PP") > 0 && player.countCards("he", card => player.canRecast(card)) >=
				lib.skill.yzs_SpeartheGungnir.getRecastCount(player);
		},
		filterCard(card, player) {
			return player.canRecast(card);
		},
		selectCard() {
			return lib.skill.yzs_SpeartheGungnir.getRecastCount(get.player());
		},
		selectTarget() {
			const player = get.player();
			if (ui.selected.cards.length !== lib.skill.yzs_SpeartheGungnir.getRecastCount(player)) return 0;
			const numbers = lib.skill.yzs_SpeartheGungnir.getNumbers(ui.selected.cards, player);
			return numbers.shan > 0 ? numbers.targets : 0;
		},
		filterTarget(card, player, target) {
			if (ui.selected.cards.length !== lib.skill.yzs_SpeartheGungnir.getRecastCount(player)) return false;
			const numbers = lib.skill.yzs_SpeartheGungnir.getNumbers(ui.selected.cards, player);
			if (!numbers.shan || !numbers.targets || target.hasSkill("hidden_yzs")) return false;
			return player.canUse({ name: "sha", isCard: true, storage: { yzs_SpeartheGungnir: true } }, target, false);
		},
		check(card) {
			const player = get.player(), info = lib.skill.yzs_SpeartheGungnir;
			const chosen = ui.selected.cards, type = get.type2(card, player);
			const count = info.getRecastCount(player);
			const value = get.value(card, player);
			const pool = player.getCards("he", c => player.canRecast(c) && !chosen.includes(c));
			const need = ["basic", "trick", "equip"].filter(k => !chosen.some(c => get.type2(c, player) === k));
			if (count >= 3 && need.every(k => pool.some(c => get.type2(c, player) === k))) {
				if (need.length === count - chosen.length && !need.includes(type)) return 0;
				return 8 + (need.includes(type) ? 5 : type === "basic" ? 2 : 0) - value;
			}
			// 前两次优先重铸低价值牌，保留后续凑齐三种类别的机会。
			const last = pool.filter(c => get.type2(c, player) === type).length === 1;
			return 6 - value - Number(last && player.countMark("yzs_PP") > 1);
		},
		async content(event, trigger, player) {
			// 必须在重铸失去牌之前统计，避免离开原区域后牌的类型发生变化。
			const numbers = lib.skill.yzs_SpeartheGungnir.getNumbers(event.cards, player);
			player.yzs_removePP(1);
			player.addTempSkill("yzs_SpeartheGungnir_used");
			player.addMark("yzs_SpeartheGungnir_used", 1, false);
			player.syncSkills();
			player.playEffectOL(lib.skill.yzs_SpeartheGungnir.Effect, ...event.targets);
			await event.trigger("yzs_SpeartheGungnirBegin1");
			if (!player.isIn()) return;
			await player.recast(event.cards);
			if (!player.isIn()) return;
			const card = { name: "sha", isCard: true, storage: { yzs_SpeartheGungnir: true } };
			const targets = numbers.shan && numbers.targets ? event.targets.filter(target => target.isIn() && player.canUse(card, target, false)) : [];
			if (!targets.length) return;
			const next = player.useCard(card, targets, false);
			next.addCount = false;
			// 不能写成 damage || 1；扩展的伤害函数支持以 0 为初始伤害。
			next.baseDamage = numbers.damage;
			next.customArgs = { default: { shanRequired: numbers.shan } };
			await next;
		},
		subSkill: {
			used: {
				charlotte: true,
				onremove(player) {
					// 原生 onremove: true 只删除本机存储，客机也必须同步清空次数。
					game.broadcastAll(function (current) {
						delete current.storage.yzs_SpeartheGungnir_used;
					}, player);
				},
				mod: {
					cardUsable(card) {
						if (card.storage?.yzs_SpeartheGungnir) return Infinity;
					},
					targetInRange(card) {
						if (card.storage?.yzs_SpeartheGungnir) return true;
					},
				},
				ai: {
					unequip: true,
					unequip_ai: true,
					skillTagFilter(player, tag, arg) {
						const card = tag === "unequip_ai" ? (arg?.card || arg) : arg?.card;
						return card?.storage?.yzs_SpeartheGungnir === true;
					},
				},
			},
		},
		ai: {
			order: 8,
			result: {
				player: 1,
				target(player, target) {
					const numbers = lib.skill.yzs_SpeartheGungnir.getNumbers(ui.selected.cards, player);
					return numbers.damage ? get.damageEffect(target, player, target) : get.attitude(player, target) < 0 ? -0.1 : 0;
				},
			},
		},
	},
	yzs_VampireKiss: {
		Effect: function (player, target) {
			lib.skill.yzs_SpeartheGungnir.playBloodEffect(player, [target], "kiss");
		},
		HitEffect: function (player, target) {
			lib.skill.yzs_SpeartheGungnir.playBloodEffect(player, [target], "bite");
		},
		nobracket: true,
		enable: "phaseUse",
		filter(event, player) {
			return player.countMark("yzs_PP") > 0 && game.hasPlayer(target =>
				lib.skill.yzs_VampireKiss.filterTarget(null, player, target));
		},
		filterTarget(card, player, target) {
			return target !== player && target.isIn() && !target.hasSkill("hidden_yzs") &&
				target.countCards("h") < player.countCards("h");
		},
		selectTarget: 1,
		async content(event, trigger, player) {
			const target = event.target;
			player.yzs_removePP(1);
			await event.trigger("yzs_VampireKissBegin1");
			if (!player.isIn() || !target.isIn()) return;
			player.playEffectOL(lib.skill.yzs_VampireKiss.Effect, target);
			await player.swapHandcards(target);
			if (!player.isIn() || !target.isIn()) return;
			const result = await player.chooseTarget(
				"血吻：是否对" + get.translation(target) + "造成1点伤害？",
				function (card, player, target) {
					return target === get.event().sourcex && target.isIn();
				}
			).set("sourcex", target)
				.set("selectTarget", 1)
				.set("ai", target => get.damageEffect(target, get.player(), get.player()))
				.forResult();
			if (result.bool && result.targets?.includes(target) && player.isIn() && target.isIn()) {
				player.playEffectOL(lib.skill.yzs_VampireKiss.HitEffect, target);
				player.line(target, "red");
				await target.damage(1, player);
			}
		},
		ai: {
			order: 7,
			result: {
				target(player, target) {
					const diff = player.countCards("h") - target.countCards("h");
					if (get.attitude(player, target) > 0) return diff >= 2 && player.needsToDiscard() ? 1 : 0;
					const damage = get.damageEffect(target, player, player);
					if (damage <= 0) return 0;
					return target.hp + (target.hujia || 0) <= 1 ? -4 : diff <= 1 && player.hp < player.maxHp && target.hp >= player.hp ? -1 : 0;
				},
			},
		},
	},
	//高羽史彦
	yzs_chaorenshushi: {
		nobracket: true,
		trigger: { global: "phaseBegin" },
		forced: true,
		onremove: true,
		charlotte: true,
		marktext: "将",
		intro: {
			mark(dialog, storage, player) {
				if (!storage?.length) return "将池中没有角色牌";
				const info = lib.skill.yzs_chaorenshushi;
				dialog.addSmall([storage.map(name => [name, info.getSkills([name])]), info.$createButton]);
			},
			content(storage) {
				return "将池中有" + get.cnNumber(storage?.length || 0) + "张明置的角色牌";
			},
			markcount(storage) {
				return storage?.length || 0;
			},
		},
		getSkills(characters, player, used = []) {
			const skills = [];
			for (const name of characters) {
				for (const skill of get.character(name).skills || []) {
					const info = get.info(skill);
					if (!info || ["unique", "charlotte", "superCharlotte", "equipSkill", "hiddenSkill"].some(tag => info[tag])) continue;
					if (used.includes(skill) || skills.includes(skill) || player?.hasSkill(skill, "invisible", true, false)) continue;
					skills.push(skill);
				}
			}
			return skills;
		},
		getCharacters(player) {
			const packs = (_status.connectMode ? lib.configOL.characterPack : lib.config.characters) || [];
			// 按本体 game/package.js 的包名排除；sgscharacters 会被其他扩展追加，不能据此判定来源。
			const builtin = new Set([
				"standard", "shenhua", "extra", "yijiang", "refresh", "sp", "sp2", "newjiang",
				"onlyOL", "yingbian", "clan", "huicui", "xianding", "mobile", "shiji", "sb",
				"bingshi", "tw", "collab", "old", "offline", "jsrg", "sxrm", "sixiang",
				"diy", "key", "boss", "guozhan", "chess", "stone",
			]);
			const characters = new Set();
			for (const pack of packs) {
				if (builtin.has(pack)) continue;
				if (pack.startsWith("mode_") && !pack.startsWith("mode_extension_")) continue;
				if (pack.startsWith("mode_extension_") && lib.config.all?.stockextension?.includes(pack.slice(15))) continue;
				for (const name of Object.keys(lib.characterPack[pack] || {})) characters.add(name);
			}
			// false 保留局内同名武将；这里只使用本局启用的扩展包，且不占用公共将池。
			return game.initCharacterList(false).filter(name => characters.has(name) && !player.getStorage("yzs_chaorenshushi").includes(name));
		},
		$createButton(item, type, position, noclick) {
			// 技能列表随按钮数据发送，客机无需读取房主的历史或临时事件层。
			const [name, skills] = item;
			const node = ui.create.buttonPresets.character(name, "character", position, noclick);
			const caption = ui.create.div(".yzs-chaorenshushi-skills", node);
			Object.assign(caption.style, {
				position: "absolute", left: "2px", right: "2px", bottom: "18px", top: "auto",
				fontSize: "12px", lineHeight: "15px", textAlign: "left",
				color: "white", textShadow: "1px 1px 2px black",
				background: "rgba(0,0,0,0.55)", borderRadius: "3px", padding: "2px",
				maxHeight: "calc(100% - 36px)", overflowY: "auto", wordBreak: "break-all",
			});
			for (const skill of skills) {
				const line = ui.create.div(caption);
				line.style.position = "relative";
				line.textContent = "【" + get.translation(skill) + "】";
			}
			if (!skills.length) caption.textContent = "无可选技能";
			node._customintro = function (dialog) {
				dialog.add(get.translation(name));
				for (const skill of skills) {
					dialog.addText("【" + get.translation(skill) + "】：" + get.skillInfoTranslation(skill, null, false), false);
				}
				if (!skills.length) dialog.addText("无可选技能");
			};
			return node;
		},
		async chooseSkill(player, characters, used) {
			const info = lib.skill.yzs_chaorenshushi;
			const data = characters.map(name => [name, info.getSkills([name], player, used)]);
			const cards = data.flatMap(([name, skills]) => skills.map(skill => [skill, name]));
			if (!player.isIn() || !cards.length) return null;

			// 角色牌和技能牌共用一次选择与倒计时，取消已选角色即可重新选将。
			const result = await player.chooseButton([
				"超人术式：选将后选择技能，再点已选武将可重选",
				[data, info.$createButton],
				[cards, "skill"],
			], true, 2, "complexSelect")
				.set("characterSkills", Object.fromEntries(data))
				.set("filterButton", button => {
					const chosen = ui.selected.buttons[0]?.link;
					if (!button.owner) return !chosen && get.event().characterSkills[button.link]?.length > 0;
					// 原生技能牌的 owner 是所属武将，保留右键/长按查看说明。
					const visible = button.owner === chosen;
					button.style.display = visible ? "" : "none";
					return visible;
				})
				.set("ai", button => {
					const type = get.player() === _status.currentPhase ? "in" : "out";
					if (button.owner) return get.skillRank(button.link, type);
					return Math.max(...get.event().characterSkills[button.link].map(skill => get.skillRank(skill, type)));
				})
				.forResult();
			const [character, skill] = result.links || [];
			if (!result.bool || !player.isIn() || !characters.includes(character)) return null;
			if (!info.getSkills([character], player, used).includes(skill)) return null;
			return { character, skill };
		},
		async content(event, trigger, player) {
			const skill = "yzs_chaorenshushi";
			const info = lib.skill.yzs_chaorenshushi;
			const drawn = info.getCharacters(player).randomGets(1);
			if (drawn.length) {
				player.markAuto(skill, drawn);
				player.syncStorage(skill);
				game.log(player, "明置了角色牌", "#y" + get.translation(drawn));
				game.broadcastAll(function (player, characters) {
					const cards = characters.map(name => {
						const cardname = "yzs_chaorenshushi_card_" + name;
						lib.card[cardname] = { fullimage: true, image: "character:" + name };
						lib.translate[cardname] = get.rawName2(name);
						return game.createCard(cardname, "", "");
					});
					game.addVideo("gainCard", player, get.cardsInfo(cards));
					player.$gain(cards, false, false);
				}, player, drawn);
			}
			const pool = player.getStorage(skill).slice();
			if (!pool.length || !player.isIn()) return;
			const result = await player.chooseButton([
				"超人术式：移去至多两张角色牌，或取消并保留将池",
				[pool.map(name => [name, info.getSkills([name])]), info.$createButton],
			], [1, Math.min(2, pool.length)])
				.set("ai", button => {
					const player = get.player(), current = _status.currentPhase;
					const info = lib.skill.yzs_chaorenshushi;
					const selected = ui.selected.buttons.map(b => b.link);
					const evaluate = names => {
						const all = info.getSkills(names, player);
						const own = current === player ? "in" : "out";
						const best = all.sort((a, b) => get.skillRank(b, own) - get.skillRank(a, own))[0];
						if (!best) return 0;
						const second = current ? info.getSkills(names, current, [best]) : [];
						const benefit = Math.max(0, ...second.map(s => get.skillRank(s, "in")));
						const weight = current === player ? 1 : current ? Math.sign(get.attitude(player, current)) : 0;
						return get.skillRank(best, own) + weight * benefit;
					};
					return evaluate([...selected, button.link]) - evaluate(selected);
				})
				.forResult();
			const removed = result.bool ? [...new Set(result.links || [])].filter(name => player.getStorage(skill).includes(name)).slice(0, 2) : [];
			if (removed.length) {
				player.unmarkAuto(skill, removed);
				player.syncStorage(skill);
				game.log(player, "移去了", get.cnNumber(removed.length), "张角色牌");
				const used = [];
				// 自己的回合也依次结算两次选技；第二次不能选择第一次获得的技能。
				for (const target of [player, trigger.player]) {
					if (!target?.isIn()) continue;
					const result = await info.chooseSkill(target, removed, used);
					if (!result) continue;
					const chosen = result.skill;
					used.push(chosen);
					// 仅交给原生临时技能机制回收所选技能，不额外清理其衍生技能。
					target.addTempSkill(chosen, { global: "phaseAfter" });
					target.flashAvatar(skill, result.character);
					target.popup(chosen);
					game.log(target, "获得了技能", "#g【" + get.translation(chosen) + "】");
				}
			}
			// 先完成移牌选技，再按实际剩余数量检查上限；取消选技也要执行。
			const remaining = player.getStorage(skill).slice();
			const excess = remaining.length - 12;
			if (excess <= 0 || !player.isIn()) return;
			const overflow = await player.chooseButton([
				"超人术式：将池上限为12张，请移去" + get.cnNumber(excess) + "张角色牌",
				[remaining.map(name => [name, info.getSkills([name])]), info.$createButton],
			], true, excess)
				.set("ai", button => {
					const skills = lib.skill.yzs_chaorenshushi.getSkills([button.link], get.player());
					return 1 / (1 + Math.max(0, ...skills.map(skill => Math.max(get.skillRank(skill, "in"), get.skillRank(skill, "out")))));
				})
				.forResult();
			if (overflow.bool && overflow.links?.length) {
				player.unmarkAuto(skill, overflow.links);
				player.syncStorage(skill);
				game.log(player, "因将池超限移去了", get.cnNumber(overflow.links.length), "张角色牌");
			}
		},
	},
	//阳·比斯莫克
	yzs_chuanling: {
		subSkill: {
			command: {
				priority: -9,
				forced: true,
				nopop:true,
				locked: false,
				charlotte: true,
				trigger: {
					player: ["useCard", "phaseJieshuBegin"],
					global:"roundEnd"
				},
				filter(event, player) {
					if (!player.countExpansions("yzs_chuanling")) return false;
					if (event.name == "useCard") {
						const cards = player.getExpansions("yzs_chuanling");
						return cards.some(card => card.name == event.card.name)
					}
					return true;
				},
				async content(event, trigger, player) {
					let cards = player.getExpansions("yzs_chuanling")
					player.setStorage("yzs_chuanling", false)
					if (trigger.name == "useCard") {
						let cardx = cards.filter(card => card.name == trigger.card.name);
						await player.loseToDiscardpile(cardx);
						await player.draw(2);
					} else {
						await player.loseToDiscardpile(cards);
						await player.loseHp(cards.length);
					}
				},
				sub: true,
				sourceSkill: "yzs_chuanling"
			},
		},
		forced: true,
		locked: false,
		priority: -6,
		marktext: "令",
		onremove(player, skill) {
			const cards = player.getExpansions(skill);
			if (cards.length) {
				player.loseToDiscardpile(cards);
			}
		},
		intro: {
			markcount: "expansion",
			mark(dialog, _, player) {
				const cards = player.getExpansions("yzs_chuanling");
				dialog.addAuto(cards);
			},
		},
		trigger: {
			global: "phaseBegin"
		},
		filter(event, player) {
			if (game.hasPlayer(target => target.getStorage("yzs_chuanling") == player && target.countExpansions("yzs_chuanling"))) return false;
			return game.hasPlayer(target => !target.hasSkill("hidden_yzs"));
		},
		async content(event, trigger, player) {
			await player.draw();
			let result = player.countCards("h") > 0 ? await player.chooseCardTarget("h", true)
				.set("filterTarget", (card, player, target) => {
					if (target.hasSkill("hidden_yzs")) return false;
					return true
				})
				.set("ai1", card => {
					const player = get.player(), name = get.name(card, player);
					const rare = ["sha", "tao", "jiu"].includes(name) ? 0 : 2;
					return 8 + rare - get.value(card, player);
				})
				.set("ai2", target => {
					const player = get.player(), card = ui.selected.cards[0];
					if (!card) return 0;
					const known = target === player ? player.getCards("h") : target.getKnownCards(player);
					const matching = known.some(c => c !== card && c.name === card.name);
					const canPlay = target === _status.currentPhase && matching && target.hasUseTarget({ name: card.name });
					if (canPlay) return get.attitude(player, target) * 2;
					const risk = matching || (card.name === "sha" && target.countCards("h") >= 3);
					return -get.attitude(player, target) * (risk ? 0.2 : target.hp <= 1 ? 2 : 1);
				})
				.set("selectCard", 1)
				.set("prompt", "传令")
				.set("prompt2", "将1张手牌正面向上置为任意角色的“令”")
				.forResult() : {
				bool: false
			}
			if (result?.bool && result.cards?.length && result.targets?.length) {
				let target = result.targets[0];
				let cards = result.cards
				target.addSkill("yzs_chuanling_command");
				target.setStorage("yzs_chuanling", player);
				let next = target.addToExpansion(cards, "give", target);
				next.gaintag.add("yzs_chuanling");
				await next;
			}
		}
	},
	yzs_CityWill: {
		derivation: "yzs_zunzhi",
		nobracket: true,
		locked(skill, player) {
			if (!player?.storage?.yzs_CityWill) {
				return false;
			}
			return true;
		},
		qidingSkill(skill, player) {
			if (!player?.storage?.yzs_CityWill) {
				return true;
			}
			return false;
		},
		mark: true,
		intro: {
			content: "qidingSkill",
		},
		trigger: {
			global: "phaseEnd"
		},
		priority: -10,
		filter(event, player) {
			return !player.countCards("h")
		},
		async cost(event, trigger, player) {
			const forced = Boolean(player.storage[event.skill]);
			event.result = forced ? { bool: true } : await player.chooseBool(`都市之意：你可摸4张牌并分配1点伤害，然后你获得${get.poptip("yzs_zunzhi")}`)
				.set("ai", () => {
					const player = get.player();
					return game.hasPlayer(t => !t.hasSkill("hidden_yzs") && get.damageEffect(t, player, player) > 0) ||
						player.hp <= 2 && game.hasPlayer(t => t !== player && !t.hasSkill("hidden_yzs"));
				})
				.forResult();
		},
		async content(event, trigger, player) {
			player.awakenQidingSkill(event.name);
			await player.draw(4);
			if (game.hasPlayer(target => !target.hasSkill("hidden_yzs"))) {
				let result = await player.chooseTarget("都市之意", "选择 1 名角色，对其造成1点伤害", true)
					.set("filterTarget", (card, player, target) => {
						return !(target.hasSkill("hidden_yzs"));
					})
					.set("ai", (target2) => {
						const player2 = get.event().player;
						return get.damageEffect(target2, player2, player2);
					})
					.forResult()
				if (result?.bool && result.targets?.length) {
					await result.targets[0].damage()
				}
			}
			game.broadcastAll(() => {
				_status.tempMusic = `ext:一中杀/audio/Children of the City.mp3`;
				game.yzs_playBackgroundMusic();

				game.yzs_setMusicBackground("/extension/一中杀/image/background/LiberationTide_yzs.jpg");

				game.yzs_onBackgroundMusicEnd(() => {
					delete _status.tempMusic;
					game.yzs_playBackgroundMusic();

				}, { once: true });
			});
			game.log(player, "扭曲化了");
			game.broadcastAll(
				(player, name) => {
					if (player.node.avatar) game.yzs_setBackgroundImage(player.node.avatar, "extension/一中杀/image/Yan_yzs2.png");
					if (player.name == "dc_noname" || player.name1 == "dc_noname") {
						player.node.name.innerHTML = name;
					}
					if (player.name2 == "dc_noname") {
						player.node.name2.innerHTML = name;
					}
				},
				player,
				"扭曲阳"
			);
			player.addSkill("yzs_zunzhi")
		}
	},
	yzs_zunzhi: {
		priority: 4,
		trigger: {
			player: "yzs_chuanlingBegin"
		},
		forced: true,
		async content(event, trigger, player) {
			await player.discard(player.getCards("h"));
		}
	},
	//雷古勒斯
	yzs_LionHeart: {
		audio: "ext:一中杀/audio/skill:7",
		nobracket: true,
		priority: -8,
		trigger: {
			player: "damageBegin4",
			source:"damageBegin2",
		},
		async cost(event, trigger, player) {
			const evt = event.getParent();
		//	game.log(evt.triggername)
			let str = ``;
			if (evt.triggername == "damageBegin2") {
				str += `你即将对${get.translation(trigger.player)}造成${trigger.num}点伤害，你可弃置任意角色1张牌，若为红桃，令之+1，`
			} else {
				if (trigger.source) str += `你即将受到${get.translation(trigger.source)}对你造成的${trigger.num}点伤害，你可弃置任意角色1张牌，若为红桃，令之-1，`
				else str += `你即将受到${trigger.num}点无来源伤害，你可弃置任意角色1张手牌，若为红桃，令之-1，`
			}
			str += `然后你摸1张牌；否则本技能本回合失效。`;
			const ai = target => {
				const { player, targetx, attacking, lethal } = get.event();
				if (attacking && get.attitude(player, targetx) > 0) return 0;
				const seen = target === player || target.hasSkill("yzs_LittleKing_visible") ? target.getCards("h") : target.getKnownCards(player);
				const heart = seen.some(c => get.suit(c, target) === "heart");
				const att = get.attitude(player, target);
				if (heart) return (lethal ? 13 : 8) - att;
				if (seen.length === target.countCards("h") || att >= 0) return 0;
				return -att;
			};
			event.result = await player.chooseTarget("狮子心", str, false)
				.set("filterTarget", (card, player, target) => {
					return !target.hasSkill("hidden_yzs") && target.countDiscardableCards(player, "he");
				})
				.set("attacking", evt.triggername === "damageBegin2")
				.set("lethal", trigger.num >= trigger.player.hp + (trigger.player.hujia || 0) - Number(evt.triggername === "damageBegin2"))
				.set("ai", ai)
				.set("targetx", trigger.player)
				.set("sourcex", trigger.source)
				.forResult();
			event.result.cost_data = evt.triggername;
		},
		async content(event, trigger, player) {
			const target = event.targets[0];
			let result = await player.discardPlayerCard(target, "he", 1, true)
				.set("ai", button => {
					const { player, target } = get.event(), card = button.link;
					if (target !== player && !target.hasSkill("yzs_LittleKing_visible") && !card.isKnownBy?.(player)) return 1;
					return (get.suit(card, target) === "heart" ? 20 : 0) - Math.sign(get.attitude(player, target)) * get.value(card, target);
				}).forResult();
			if (result?.bool && result.cards?.some?.(card => get.suit(card, target) == "heart")) {
				if (event.cost_data == "damageBegin2") {
					trigger.num++;
				} else {
					trigger.num--;
					trigger.forceZero = true;
				}
				await player.draw();
			} else {
				player.tempBanSkill("yzs_LionHeart")
			}
		},
	},
	yzs_LittleKing: {
		subSkill: {
			visible: {
				charlotte: true,
				sub: true,
				sourceSkill:"yzs_LittleKing"
			}
		},
		nobracket: true,
		audio: "ext:一中杀/audio/skill:1",
		priority: -2,
		trigger: {
			global:"roundStart"
		},
		async cost(event, trigger, player) {
			event.result = await player.chooseTarget("小国王", "你可令1名角色摸3张牌，本轮内其手牌对你可见", false)
				.set("filterTarget", (card, player, target) => {
					return !target.hasSkill("hidden_yzs");
				})
				.set("ai", (target) => {
					const player = get.event().player;
					const att = get.attitude(player, target);
					if (att <= 0 || target.hasSkillTag("nogain")) return 0;
					return att * (1 + Math.max(0, 3 - target.countCards("h")) / 3 + (target.hp <= 1 ? 0.5 : 0));
				})
				.forResult()
		},
		async content(event, trigger, player) {
			const target = event.targets[0];
			await target.draw(3);
			target.addTempSkill("yzs_LittleKing_visible", {global:"roundEnd"})
		},
		ai: {
			viewHandcard: true,
			skillTagFilter(player, tag, target) {
				if (tag == "viewHandcard" && (!player.isIn() || target == player || !target.hasSkill("yzs_LittleKing_visible"))) return false;
			},
		},
	},
	//迪奥
	yzs_TheWorld: {
		// 外圈柔光和反色裁剪沿原轨迹往返，扩散与回缩前段呈鱼眼，缩至半径一半时转为向心挤压。
		Effect(player, source = "yzs_TheWorld") {
			if (typeof document === "undefined" || !document.body) return;
			// 三种时停共用视觉层，各自结束只释放自身来源。
			const sources = new Set([...(_status.yzsTheWorldEffect?.sources || [])].filter(key => _status[key]));
			sources.add(source);
			_status.yzsTheWorldEffect?.dispose();
			if (!document.getElementById("yzs-theworld-css")) {
				const style = document.createElement("style");
				style.id = "yzs-theworld-css";
				style.textContent = `
.yzs-theworld-fx { position:fixed; inset:0; z-index:99990; overflow:hidden; background:none; transform:none; filter:none; zoom:1; --tw-radius:0px; }
.yzs-theworld-fx,.yzs-theworld-fx * { box-sizing:border-box; pointer-events:none!important; transition:none; }
.yzs-theworld-fx>.tw-layer { position:absolute; inset:0; }
.yzs-theworld-fx .tw-still { opacity:0; background:rgba(37,30,55,.07); -webkit-backdrop-filter:grayscale(.7); backdrop-filter:grayscale(.7); }
.yzs-theworld-fx .tw-warp {
  clip-path:circle(var(--tw-radius) at var(--tw-x) var(--tw-y));
  --tw-color:invert(1) saturate(0.38) url("#yzs-theworld-colors");
  -webkit-backdrop-filter:var(--tw-color);
  backdrop-filter:var(--tw-color);
}
.yzs-theworld-fx .tw-refraction.tw-lens {
  clip-path:circle(min(var(--tw-radius),var(--tw-limit)) at var(--tw-x) var(--tw-y));
  -webkit-backdrop-filter:url("#yzs-theworld-lens") blur(1px);
  backdrop-filter:url("#yzs-theworld-lens") blur(1px);
}
.yzs-theworld-fx .tw-ring {
  --tw-glow:min(calc(var(--tw-radius) * .18),10vmin);
  background:radial-gradient(circle at var(--tw-x) var(--tw-y),
    #fffce900 calc(var(--tw-radius) - var(--tw-glow) * 1.05),
    #fffce912 calc(var(--tw-radius) - var(--tw-glow) * .73),
    #fffde95c calc(var(--tw-radius) - var(--tw-glow) * .46),
    #fffff4d6 calc(var(--tw-radius) - var(--tw-glow) * .24),
    #fffffcfc calc(var(--tw-radius) - var(--tw-glow) * .1),
    white var(--tw-radius),
    #fff9fbfa calc(var(--tw-radius) + var(--tw-glow) * .13),
    #ffedf5c7 calc(var(--tw-radius) + var(--tw-glow) * .35),
    #ffe5ee75 calc(var(--tw-radius) + var(--tw-glow) * .63),
    #ffcee530 calc(var(--tw-radius) + var(--tw-glow) * .95),
    #ffcee50b calc(var(--tw-radius) + var(--tw-glow) * 1.31),
    #ffcee500 calc(var(--tw-radius) + var(--tw-glow) * 1.75));
}
.yzs-theworld-fx .tw-aura { position:absolute; left:var(--tw-x); top:var(--tw-y); width:var(--tw-aura); height:var(--tw-aura); border-radius:50%; background:radial-gradient(ellipse,#fff9c0 0%,#ffe36b99 16%,#ffcb3538 43%,#ffdb1200 70%); animation:yzs-tw-aura 750ms both; }
.yzs-theworld-fx.tw-frozen .tw-transient { display:none; }
.yzs-theworld-fx.tw-ending { animation:yzs-tw-end 420ms ease-out forwards; }
@keyframes yzs-tw-aura { 0% { transform:translate(-50%,-50%) scale(.2); opacity:0; } 32% { opacity:.9; } 55% { transform:translate(-50%,-50%) scale(1); opacity:1; } 100% { transform:translate(-50%,-50%) scale(1.9); opacity:0; } }
@keyframes yzs-tw-end { to { opacity:0; } }
`;
				document.head.appendChild(style);
			}
			const root = document.createElement("div");
			root.className = "yzs-theworld-fx";
			root.setAttribute("aria-hidden", "true");
			for (const name of ["tw-still tw-layer", "tw-refraction tw-layer tw-transient", "tw-warp tw-layer tw-transient", "tw-ring tw-layer tw-transient", "tw-aura tw-transient"]) {
				const layer = document.createElement("div");
				layer.className = name;
				root.appendChild(layer);
			}
			// 游戏会单独缩放 body，特效与它并列，避免 SVG 采样被游戏缩放裁切。
			document.documentElement.appendChild(root);
			let x = 0, y = 0, reach = 0, lensLimit = 0;
			const locate = () => {
				const bounds = root.getBoundingClientRect();
				if (!bounds.width || !bounds.height) return;
				let rect = player?.node?.avatar?.getBoundingClientRect();
				if (!rect?.width || !rect.height) rect = player?.getBoundingClientRect?.();
				const width = root.clientWidth, height = root.clientHeight;
				x = rect?.width ? (rect.left + rect.width / 2 - bounds.left) * width / bounds.width : width / 2;
				y = rect?.height ? (rect.top + rect.height / 2 - bounds.top) * height / bounds.height : height / 2;
				root.style.setProperty("--tw-x", x + "px");
				root.style.setProperty("--tw-y", y + "px");
				reach = Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) * 1.24;
				// 限制位移贴图的实际像素尺寸，避免大屏全屏滤镜拖慢回缩。
				lensLimit = Math.min(Math.min(width, height) * .8, 512 / (window.devicePixelRatio || 1));
				root.style.setProperty("--tw-limit", lensLimit + "px");
				root.style.setProperty("--tw-aura", Math.max(120, (rect?.width || 100) * width / bounds.width * 2.6) + "px");
			};
			const still = root.querySelector(".tw-still");
			const warp = root.querySelector(".tw-warp"), refraction = root.querySelector(".tw-refraction");
			const ns = "http://www.w3.org/2000/svg";
			const svg = document.createElementNS(ns, "svg");
			svg.setAttribute("width", "0");
			svg.setAttribute("height", "0");
			svg.style.cssText = "position:absolute;pointer-events:none;overflow:hidden";
			svg.innerHTML = `<defs><filter id="yzs-theworld-lens" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
<feFlood flood-color="#808000" result="neutral"/>
<feImage width="1" height="1" preserveAspectRatio="none" result="lens"/>
<feImage width="1" height="1" preserveAspectRatio="none" result="pull"/>
<feComposite in="lens" in2="pull" operator="arithmetic" k2="1" k3="0" result="mixed"/>
<feComposite in="mixed" in2="neutral" operator="over"/><feGaussianBlur stdDeviation="1.5"/>
<feComponentTransfer><feFuncR type="linear" slope="1" intercept="-0.00196078431372549"/><feFuncG type="linear" slope="1" intercept="-0.00196078431372549"/></feComponentTransfer>
<feDisplacementMap in="SourceGraphic" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="yzs-theworld-colors" x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB">
<feComponentTransfer><feFuncR type="table"/><feFuncG type="table"/><feFuncB type="table"/></feComponentTransfer>
</filter></defs>`;
			const lensFilter = svg.querySelector("filter"), images = svg.querySelectorAll("feImage");
			const blend = svg.querySelector('feComposite[result="mixed"]');
			const displacement = svg.querySelector("feDisplacementMap");
			root.appendChild(svg);
			// R/G 记录水平、垂直位移。两种位移图只在初始化及窗口尺寸改变时生成。
			const lensRange = 245, pullRange = 155;
			const prepareMaps = () => {
				const map = document.createElement("canvas");
				map.width = map.height = 256;
				const ctx = map.getContext("2d");
				if (!ctx) return;
				const fishMap = ctx.createImageData(map.width, map.height);
				const pullMap = ctx.createImageData(map.width, map.height);
				const width = root.clientWidth, height = root.clientHeight;
				const half = map.width / 2;
				for (let row = 0; row < pullMap.height; row++) {
					const dy = (row + .5) / half - 1;
					const uy = Math.abs(dy) * lensLimit / Math.max(1, dy < 0 ? y : height - y);
					for (let col = 0; col < pullMap.width; col++) {
						const dx = (col + .5) / half - 1;
						const ux = Math.abs(dx) * lensLimit / Math.max(1, dx < 0 ? x : width - x);
						// u 沿射线在镜头边缘或屏幕边缘达到 1，防止靠边座位采到镜像。
						const r2 = dx * dx + dy * dy;
						const u = Math.max(Math.sqrt(r2), ux, uy);
						// 取样半径从 u 过渡到 1-(1-u)^13，中心压紧，外围沿半径拉长，不翻折。
						const v = Math.max(0, 1 - u);
						const shift = pullRange * (v - v ** 13) / u;
						const i = (row * pullMap.width + col) * 4;
						// 鱼眼向圆心取样，扩大中央画面，靠近镜头边缘时平滑归零。
						const bulge = lensRange * Math.max(0, 1 - r2 * r2) ** 1.3;
						fishMap.data[i] = 128 - dx * bulge;
						fishMap.data[i + 1] = 128 - dy * bulge;
						fishMap.data[i + 3] = 255;
						pullMap.data[i] = 128 + dx * shift;
						pullMap.data[i + 1] = 128 + dy * shift;
						pullMap.data[i + 3] = 255;
					}
				}
				ctx.putImageData(fishMap, 0, 0);
				images[0].setAttribute("href", map.toDataURL());
				ctx.putImageData(pullMap, 0, 0);
				images[1].setAttribute("href", map.toDataURL());
			};
			// 预热时保持静止。两段震动与波纹共用时钟，满屏停顿和收束时归位。
			const halfDuration = 750;
			let shake;
			if (window.KeyframeEffect && window.Animation && !window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
				// 参考时间（毫秒）、横纵偏移（vmin）、放大百分比。轻微放大以免抖动时露出画面边缘。
				const shakeKeys = [
					[0, 0, 0, 0], [45, -.16, .24, .8], [90, .28, -.42, 1.2], [130, -.13, .33, 1.5],
					[175, -.31, -.62, 1.8], [215, .17, .53, 2], [255, .33, -.38, 2.2], [310, -.1, .72, 2.6],
					[355, -.47, -1.14, 3], [395, .31, 1.32, 3.2], [445, .46, -1.36, 3.2],
					[485, -.26, .92, 2.8], [530, .16, -.75, 2], [575, -.11, .31, 1], [630, 0, 0, 0],
					[870, 0, 0, 0], [915, -.18, -.36, 1.2], [960, .33, .79, 2.2], [1000, -.22, -.88, 3.1],
					[1045, .4, 1.53, 3.8], [1085, -.51, -1.24, 4.3], [1125, -.67, 1.94, 4.5],
					[1165, .62, -2.05, 4.6], [1215, .32, 1.43, 3.8], [1255, -.4, -1.18, 3.1],
					[1300, -.15, .78, 2.3], [1340, .21, -.52, 1.6], [1385, -.11, .33, 1], [1430, .06, -.14, .5], [1500, 0, 0, 0],
				];
				const frames = shakeKeys.map(([ms, dx, dy, zoom]) => ({
					offset: ms / shakeKeys.at(-1)[0],
					transform: `translate(${dx}vmin,${dy}vmin) scale(${1 + zoom / 100})`,
				}));
				// 在桌面和光圈的共同根节点叠加位移，保留游戏对 body 的缩放。
				const camera = new window.KeyframeEffect(document.documentElement, frames, { duration: halfDuration * 2, composite: "add" });
				shake = new window.Animation(camera);
			}
			let lensFrame = 0;
			const stopLens = () => {
				cancelAnimationFrame(lensFrame);
				lensFrame = 0;
				shake?.cancel();
				refraction.classList.remove("tw-lens");
				displacement.setAttribute("scale", "0");
			};
			const smoothstep = (a, b, value) => {
				const p = Math.max(0, Math.min(1, (value - a) / (b - a)));
				return p * p * (3 - 2 * p);
			};
			// t 从 0 扩散到 1，再回缩到 2。每行是反色后从暗到亮的九个色阶，灰度底图也能显色。
			const palette = [
				[0, [0x08071a, 0x0e102c, 0x131734, 0x0d3035, 0x1d5733, 0x2c892a, 0x68c21c, 0xb5ee62, 0xf5ffe0]],
				[0.36, [0x03081c, 0x050824, 0x041729, 0x012b30, 0x014a39, 0x006e45, 0x06bc5e, 0x72e88e, 0xedffdd]],
				[0.59, [0x05041c, 0x0b112b, 0x10204b, 0x0b3680, 0x135b9b, 0x0983c8, 0x29b5ec, 0x7fd2ff, 0xccefff]],
				[0.8, [0x06031a, 0x180a35, 0x300b67, 0x421d93, 0x5732c1, 0x7855de, 0x966cf8, 0xb494ff, 0xe3d8ff]],
				// 满屏后由蓝过渡至青紫，收束时落在浅黄绿。
				[1.06, [0x06071d, 0x130c43, 0x162964, 0x1a388b, 0x2d5db9, 0x3b80c8, 0x679de6, 0xa7caff, 0xd4e8ff]],
				[1.22, [0x05091a, 0x060d21, 0x061933, 0x0b2842, 0x034955, 0x016576, 0x0da2a1, 0x74d3d1, 0xc8faf5]],
				[1.42, [0x09071b, 0x12072c, 0x260934, 0x411558, 0x4d146e, 0x713c8d, 0x945bb8, 0xbc91e6, 0xefdfff]],
				[1.54, [0x040317, 0x130a20, 0x221332, 0x301548, 0x193755, 0x065d6e, 0x199584, 0x7cd8b5, 0xf8ffde]],
				[1.69, [0x060515, 0x0d0b14, 0x161123, 0x1b232a, 0x203827, 0x47702a, 0x89b540, 0xc8e383, 0xf8ffec]],
				[2, [0x080915, 0x0f141e, 0x242934, 0x283824, 0x3b5525, 0x809a53, 0xbfd881, 0xe5f8ac, 0xf7ffef]],
			];
			const channels = svg.querySelector("#yzs-theworld-colors feComponentTransfer").children;
			const updateColors = t => {
				const index = palette.findIndex(([time]) => time > t);
				const [from, startColors] = palette[index - 1], [to, endColors] = palette[index];
				const p = smoothstep(from, to, t);
				for (let i = 0; i < 3; i++) {
					const shift = 16 - 8 * i;
					const values = startColors.map((color, j) => {
						const a = (color >> shift) & 255, b = (endColors[j] >> shift) & 255;
						return ((a + (b - a) * p) / 255).toFixed(4);
					});
					channels[i].setAttribute("tableValues", values.join(" "));
				}
			};
			let lastSize = -1, lastScale = -1, mapsDirty = true;
			const setRadius = (fraction, returning) => {
				const radius = reach * fraction;
				root.style.setProperty("--tw-radius", radius + "px");
				// 以半径变化控制过渡。满屏时保留部分鱼眼，回缩约一半后向心压缩占主导。
				const contraction = returning ? 1 - fraction : 0;
				const fish = (1 - .65 * smoothstep(.68, 1, fraction)) * (1 - smoothstep(.32, .55, contraction));
				const pull = smoothstep(.44, .8, contraction) * (.88 + .12 * contraction);
				// 取样范围比光圈收得慢，持续把远处纹理拉向中心。
				const size = Math.min(lensLimit, radius + .6 * pull * (lensLimit - radius));
				const fishWeight = .73 * fish / lensRange, pullWeight = .96 * pull / pullRange;
				const total = fishWeight + pullWeight;
				const scale = size * 255 * total;
				if (size === lastSize && scale === lastScale) return;
				lastScale = scale;
				refraction.classList.toggle("tw-lens", scale > 0);
				if (scale <= 0) return;
				// 混合位移向量，只折射一次画面，交接时不会叠出重影。
				blend.setAttribute("k2", fishWeight / total);
				blend.setAttribute("k3", pullWeight / total);
				if (size !== lastSize) {
					for (const image of images) {
						image.setAttribute("x", x - size);
						image.setAttribute("y", y - size);
						image.setAttribute("width", size * 2);
						image.setAttribute("height", size * 2);
					}
					lastSize = size;
				}
				displacement.setAttribute("scale", scale);
			};
			// 预热后用同一条曲线往返，满屏的短暂停留正好跨过 1.5 秒的停音点。
			const start = performance.now() + 750;
			const updateLens = now => {
				const t = (now - start) / halfDuration;
				if (t >= 2) {
					still.style.opacity = "1";
					root.classList.add("tw-frozen");
					root.style.removeProperty("--tw-radius");
					stopLens();
					return;
				}
				if (mapsDirty) {
					prepareMaps();
					mapsDirty = false;
				}
				if (t >= 0) {
					if (shake) shake.currentTime = now - start;
					// 满屏停顿时半径不变，反色仍随时间过渡。
					updateColors(t);
					// 仅光圈轨迹镜像，满屏后再切换底色，避免出现第二道灰度波纹。
					const travel = Math.min(1, (1 - Math.abs(t - 1)) / .84);
					setRadius(travel * (.45 + .55 * travel), t >= 1);
					still.style.opacity = Math.min(1, Math.max(0, (t - .84) / .32));
				}
				lensFrame = requestAnimationFrame(updateLens);
			};
			const resize = () => {
				locate();
				lastSize = -1;
				mapsDirty = true;
				lensFilter.setAttribute("x", "0");
				lensFilter.setAttribute("y", "0");
				lensFilter.setAttribute("width", root.clientWidth);
				lensFilter.setAttribute("height", root.clientHeight);
			};
			resize();
			lensFrame = requestAnimationFrame(updateLens);
			let disposed = false, ending = false;
			const timers = [];
			const state = {
				root,
				sources,
				dispose(deferHook = false) {
					if (disposed) return;
					disposed = true;
					timers.forEach(clearTimeout);
					stopLens();
					window.removeEventListener("resize", resize);
					window.removeEventListener("pagehide", onOver);
					const removeHook = () => {
						const index = lib.onover.indexOf(onOver);
						if (index !== -1) lib.onover.splice(index, 1);
					};
					// onover 正按下标遍历，延后一拍移除，不能跳过后面的战绩等回调。
					if (deferHook) setTimeout(removeHook, 0);
					else removeHook();
					root.remove();
					if (_status.yzsTheWorldEffect === state) delete _status.yzsTheWorldEffect;
				},
				finish() {
					if (disposed || ending) return;
					ending = true;
					timers.forEach(clearTimeout);
					stopLens();
					root.classList.add("tw-ending");
					timers.push(setTimeout(() => state.dispose(), 450));
				},
			};
			const onOver = () => {
				if (_status.yzsTheWorldEffect === state) {
					for (const key of sources) _status[key] = false;
				}
				state.dispose(true);
			};
			_status.yzsTheWorldEffect = state;
			window.addEventListener("resize", resize);
			window.addEventListener("pagehide", onOver, { once: true });
			lib.onover.push(onOver);
			timers.push(setTimeout(() => {
				if (_status.yzsTheWorldEffect === state && [...sources].some(key => _status[key]) && !ending) ui.backgroundMusic?.pause();
			}, 1500));
		},
		clearEffect(source = "yzs_TheWorld") {
			const state = _status.yzsTheWorldEffect;
			if (!state?.sources.delete(source)) return;
			if (!state.sources.size) state.finish();
		},
		endTimeStop(player) {
			game.broadcastAll(current => {
				if (_status.yzs_TheWorld !== current) return;
				_status.yzs_TheWorld = false;
				lib.skill.yzs_TheWorld.clearEffect();
				game.yzs_playAudio("ext:一中杀/audio/skill/TheWorldExit.mp3");
				setTimeout(() => {
					if (_status.yzsTheWorldEffect?.sources.size || _status.over) return;
					const music = lib.config.background_music;
					if (music && music !== "music_off") ui.backgroundMusic?.play();
				}, 2000);
			}, player);
		},
		isTimeStopTurn(event, player) {
			const turn = event?.getParent("phase", true, true);
			if (turn) return turn.player === player && turn.skill === "yzs_TheWorld";
			// 联机客机选牌时只收到直接上级阶段，完整回合可能没有传过来。
			if (!game.online) return false;
			const phase = event?.getParent("phaseUse", true, true);
			return phase?.player === player && phase._extraPhaseReason === "yzs_TheWorld";
		},
		group: ["yzs_TheWorld_buff1", "yzs_TheWorld_start", "yzs_TheWorld_kill"],
		subSkill: {
			buff1: {
				priority: 145,
				popup: false,
				forced: true,
				trigger: {
					player: "phaseBegin",
				},
				filter(event, player) {
					return event.skill === "yzs_TheWorld";
				},
				async content(event, trigger, player) {
					player.addSkill("yzs_TheWorld_buff");
					// 被强制结束的回合可能跳过 phaseAfter，回合退出时兜底结算一次。
					trigger.insertAfter(lib.skill.yzs_TheWorld_buff_end.content, { player, forceDie: true, includeOut: true });

					if (trigger.yzsTheWorldPhase === "phaseDraw") {
						game.broadcastAll(() => {
							game.yzs_playAudio("ext:一中杀/audio/skill/yzs_TheWorld.mp3");
						});
						setTimeout(() => {
							if (trigger.finished) return;
							const audio = "ext:一中杀/audio/skill/yzs_TheWorld_buff_start" + Math.ceil(3 * Math.random()) + ".mp3";
							game.broadcastAll(audio => game.yzs_playAudio(audio), audio);
						}, 1500);
						return;
					}
					if (trigger.yzsTheWorldPhase !== "phaseUse") return;
					// 同一个 phaseAfter 可以排入多个【世界】，轮到本人时才启动波纹和灰幕。
					const audio = "ext:一中杀/audio/skill/yzs_TheWorld" + Math.ceil(6 * Math.random()) + ".mp3";
					game.broadcastAll((current, audio) => {
						_status.yzs_TheWorld = current;
						game.yzs_playAudio(audio);
						current.$skill("THE WORLD", "legend", "fire");
						lib.skill.yzs_TheWorld.Effect(current);
					}, player, audio);
					await new Promise(resolve => setTimeout(resolve, 5000));
					const startAudio = "ext:一中杀/audio/skill/yzs_TheWorld_buff_start" + Math.ceil(8 * Math.random()) + ".mp3";
					game.broadcastAll(audio => game.yzs_playAudio(audio), startAudio);
				},
			},
			start: {
				priority: 351,
				trigger: {
					global: "phaseBefore",
					player: "enterGame",
				},
				locked: true,
				popup:false,
				forced: true,
				filter(event, player) {
					return (event.name != "phase" || game.phaseNumber == 0) && game.hasPlayer(target => get.translation(target) =="恩里克 普奇")
				},
				async content(event, trigger, player) {
					let target = game.filterPlayer(target => get.translation(target) == "恩里克 普奇")
					if (target?.length) {
						target = target[0];
						target.chat("你是王中之王，我想要追随你")
						game.broadcastAll(() => {
							game.yzs_playAudio("ext:一中杀/audio/skill/yzs_TheWorld_start.MP3");
						});
					}
				},
			},
			kill: {
				priority: 414,
				forced: true,
				popup:false,
				trigger: {
					source:"dieAfter"
				},
				filter(event, player) {
					return !player.countMark("yzs_TheWorld_kill") && game.hasPlayer(cur => get.translation(cur).includes("承太郎") || cur.name =="HuangJOJO_yzs")
				},
				async content(event, trigger, player) {
					player.addMark("yzs_TheWorld_kill",1,false)
					let audio = "ext:一中杀/audio/skill/yzs_TheWorld_kill.mp3";
					game.broadcastAll((player, audio) => {
						game.yzs_playAudio(audio);
					}, player, audio);
				},
			},
		},
		logTarget: "player",
		round: 1,
		priority: 17,
		trigger: {
			global:"phaseAfter"
		},
		async cost(event, trigger, player) {
			let result = await player.chooseButton([
				get.prompt("yzs_TheWorld"),
				[
					[
						["phaseDraw", "摸牌阶段"],
						["phaseUse", "出牌阶段"],
					],
					"textbutton",
				],
			])
				.set("forced", false)
				.set("selectButton", 1)
				.set("filterButton", function (button) {
					return true;
				})
				.set("ai", (button) => {
					const player = get.player();
					const hand = player.getCards("h");
					if (button.link === "phaseDraw") return Math.max(1, player.maxHp - hand.length / 3);
					const enemies = game.filterPlayer(t => t !== player && get.damageEffect(t, player, player) > 0);
					const attacks = hand.filter(c => get.name(c, player) === "sha" && enemies.some(t => player.canUse(c, t)));
					const kill = enemies.some(t => t.hp + (t.hujia || 0) <= attacks.length && attacks.some(c => player.canUse(c, t)));
					const tricks = hand.filter(c => get.type2(c, player) === "trick" && player.hasValueTarget(c)).length;
					return Math.min(attacks.length, player.maxHp) * 2 + Math.min(3, tricks) + (kill ? 5 : 0);
				})
				.forResult();
			if (result?.bool && result.links?.length) {
				event.result = {
					bool: true,
					cost_data:result.links[0]
				}
			}
		},
		async content(event, trigger, player) {
			const next = player.insertPhase("yzs_TheWorld");
			next.set("yzsTheWorldPhase", event.cost_data);
			next.set("phaseList", [event.cost_data + "|yzs_TheWorld"]);
			if (event.cost_data === "phaseDraw") {
				// 只给本次插入的摸牌阶段加算，后续技能失效也不会影响已经发动的【世界】。
				next.pushHandler("onNextPhaseDraw", (draw, { state }) => {
					// 第 0 步结束于 phaseDrawBegin1 之后，保留其他技能的固定摸牌数和加减值。
					if (state !== "end" || draw.step !== 0 || draw.numFixed) return;
					if (draw.player === player && draw._extraPhaseReason === "yzs_TheWorld") {
						draw.num += player.maxHp-2;
					}
				});
			}
		}
	},
	yzs_TheWorld_buff: {
		group: ["yzs_TheWorld_buff_damage1", "yzs_TheWorld_buff_end", "yzs_TheWorld_buff_dying"],
		subSkill: {
			dying: {
				priority: 51,
				forced: true,
				popup:false,
				trigger: {
					player:"dying"
				},
				async content(event, trigger, player) {
					let audio = "ext:一中杀/audio/skill/yzs_TheWorld_buff_dying.mp3"
					game.broadcastAll((audio) => {
						game.yzs_playAudio(audio);
					}, audio);
				}
			},
			damage1: {
				priority: 72,
				marktext: "时",
				forced: true,
				popup:false,
				intro: {
					name: "时停",
					"name2": "时停",
					content: "时间恢复流动时，将受到$点伤害",
				},
				trigger: {
					source:"damageBefore"
				},
				filter(event, player) {
					return lib.skill.yzs_TheWorld.isTimeStopTurn(event, player);
				},
				async content(event, trigger, player) {
					trigger.cancel();
					if (trigger.num > 0) {
						trigger.player.addMark("yzs_TheWorld_buff_damage1", trigger.num, false);
					}
				}
			},
			end: {
				priority: 4124,
				forced: true,
				forceDie: true,
				forceOut: true,
				popup: false,
				trigger: {
					player: ["phaseAfter", "dieBefore"],
				},
				filter(event, player) {
					if (event.name === "die") return _status.yzs_TheWorld === player;
					return event.skill === "yzs_TheWorld";
				},
				async content(event, trigger, player) {
					if (event.triggername === "dieBefore") {
						lib.skill.yzs_TheWorld.endTimeStop(player);
						return;
					}
					// addSkill 直接写入 skills。暂时失效仍要清理，已移除则跳过重复结算。
					if (!player.skills.includes("yzs_TheWorld_buff")) return;
					player.removeSkill("yzs_TheWorld_buff");
					if (_status.yzs_TheWorld === player) {
						if (!game.hasPlayer(cur => cur.countMark("yzs_TheWorld_buff_damage1") >= cur.hp)) {
							let audio = "ext:一中杀/audio/skill/yzs_TheWorld_buff_end.mp3"
							game.broadcastAll((audio) => {
								game.yzs_playAudio(audio);
							}, audio);
						} else if (game.hasPlayer(cur => get.translation(cur).includes("承太郎") || cur.name == "HuangJOJO_yzs")) {
							let audio = "ext:一中杀/audio/skill/yzs_TheWorld_buff_end_jotaro.mp3"
							game.broadcastAll((audio) => {
								game.yzs_playAudio(audio);
							}, audio);
						} else if (game.hasPlayer(cur => cur.countMark("yzs_TheWorld_buff_damage1") >= 5)) {
							let audio = "ext:一中杀/audio/skill/yzs_TheWorld_buff_end_roadroller.mp3"
							game.broadcastAll((audio) => {
								game.yzs_playAudio(audio);
							}, audio);
						} else {
							let audio = "ext:一中杀/audio/skill/yzs_TheWorld_buff_end" + Math.ceil(3 * Math.random()) + ".mp3"
							game.broadcastAll((audio) => {
								game.yzs_playAudio(audio);
							}, audio);
						}
						await new Promise(r => setTimeout(r, 2000))
					}
					lib.skill.yzs_TheWorld.endTimeStop(player);
					for (let target of game.filterPlayer(cur => cur.countMark("yzs_TheWorld_buff_damage1"))) {
						let num = target.countMark("yzs_TheWorld_buff_damage1");
						target.removeMark("yzs_TheWorld_buff_damage1", num, false);
						await target.damage(num);
					}
				}
			},
		},
		mod: {
			cardUsable: function (card, player, num) {
				if (card.name === "sha" && lib.skill.yzs_TheWorld.isTimeStopTurn(_status.event, player)) {
					return num + player.maxHp-1;
				}
			},
		},
		priority: 14,
		forced: true,
		locked: false,
		popup: false,
		charlotte:true,
		trigger: {
			player: "useCard",
		},
		filter(event, player) {
			return lib.skill.yzs_TheWorld.isTimeStopTurn(event, player);
		},
		async content(event, trigger, player) {
			if (get.tag(trigger.card, "damage")) {
				let audio = "ext:一中杀/audio/skill/yzs_TheWorld_buff" + Math.ceil(6 * Math.random()) + ".mp3"
				game.broadcastAll((audio) => {
					game.yzs_playAudio(audio);
				}, audio);
			}
			trigger.directHit.addArray(game.players.filter(cur => cur != player));
		},
	},
	yzs_qixi: {
		group: ["yzs_qixi_mark"],
		subSkill: {
			mark: {
				popup: false,
				forced: true,
				priority: 145,
				trigger: {
					player:"shaDamage"
				},
				filter(event, player) {
					let evt = event.getParent(3);
				//	game.log(evt.name);
					return evt?.name =="yzs_qixi"
				},
				async content(event, trigger, player) {
					if (!player.getStorage("yzs_qixi_mark").includes(trigger.target)) {
						player.markAuto("yzs_qixi_mark", [trigger.target]);
						let audio = "ext:一中杀/audio/skill/yzs_qixi_mark" + Math.ceil(4 * Math.random()) + ".mp3"
						game.broadcastAll((player, audio) => {
							game.yzs_playAudio(audio);
						}, player, audio);
						player.refreshSkill("yzs_TheWorld")
						await player.gainMaxHp();
						if (player.maxHp >= 6) {
							player.addMark("yzs_qixi", 1, false)
							game.broadcastAll(function (current) {
								if (current.node.avatar) game.yzs_setBackgroundImage(current.node.avatar, "extension/一中杀/image/yzs_Dio2.png");
								_status.tempMusic = `ext:一中杀/audio/VOODOO KINGDOM.mp3`;
								game.yzs_playBackgroundMusic();
								game.yzs_setBackgroundImage(ui.background, 'extension/一中杀/image/background/yzs_qixi.jpg');
							}, player)
						}
					}
					await player.recover();
				}
			}
		},
		usable: 1,
		priority: -9,
		logTarget:"player",
		trigger: {
			global:"dyingAfter"
		},
		filter(event, player) {
			if (event.player == player) return false;
			return event.player.isIn() && lib.filter.targetEnabled({ name: "sha" }, player, event.player) && (player.hasSha() || _status.connectMode && player.countCards("h") > 0);
		},
		check(event, player) {
			return get.effect(event.player, { name: "sha" }, player, player) > 0;
		},
		async content(event, trigger, player) {
			await player.chooseToUse(
				function (card, player2, event2) {
					if (get.name(card) != "sha") {
						return false;
					}
					return lib.filter.filterCard.apply(this, arguments);
				},
				"奇袭：是否对" + get.translation(trigger.player) + "使用一张杀？"
			).set("logSkill", "yzs_qixi").set("complexSelect", true).set("complexTarget", true).set("filterTarget", function (card, player2, target) {
				if (target != _status.event.sourcex && !ui.selected.targets.includes(_status.event.sourcex)) {
					return false;
				}
				return lib.filter.targetEnabled.call(this, card, player2, target) ?? false;
			}).set("sourcex", trigger.player).set("ai2", target => {
				const player = get.player();
				const value = get.cacheEffectUse(target);
				if (value <= 0 || target !== get.event().sourcex || player.getStorage("yzs_qixi_mark").includes(target)) return value;
				return value + (player.isDamaged() ? 4 : 2);
			});
		},
	},
	yzs_EvilKing: {
		global: "yzs_EvilKing_global",
		subSkill: {
			backup2: {
				filterCard: () => false,
				selectCard: -1,
				log: false,
				sub: true,
				sourceSkill: "yzs_EvilKing",
			},
			global: {
				enable:"chooseToUse",
				hiddenCard(player, name) {
					if (!game.zhu?.hasSkill("yzs_EvilKing")) return false;
					if (player.hasSkill("yzs_EvilKing")) return false;
					return !player.countMark("yzs_EvilKing")&&player.countCards("h") > 0&&name=="jiu";
				},
				filter(event, player) {
					if (player.hasSkill("yzs_EvilKing")) return false;
					if (player.countMark("yzs_EvilKing")) return false;
					if (!game.zhu?.hasSkill("yzs_EvilKing")) return false
					if (event.type == "wuxie") return false;
					if (player.countCards("h", {name:"sha"}) < 1) return false;
					const card = { name: "jiu", isCard: true };
					if (event.filterCard(card, player, event)) return true;
					return false;
				},
				filterCard: {name:"sha"},
				filterTarget: function (card, player, target) {
					return player != target && target.hasSkill("yzs_EvilKing")&&target.isZhu2();
				},
				selectTarget: 1,
				selectCard: 1,
				viewAs: {
					name: "jiu",
					suit: "none",
					number: null,
					isCard: true,
				},
				position: "h",
				popname: true,
				ignoreMod: true,
				ai1(card) {
					return 1 / (1.1 + Math.max(-1, get.value(card)));
				},
				ai2(target) {
					const player = get.player();
					if (player.isDying()) return 10;
					return get.attitude(player, target) > 0 && player.countCards("h", "sha") >= 2 ? 1 : 0;
				},
				log: false,
				async precontent(event, trigger, player) {
					const target = event.result.targets[0];
					player.logSkill("yzs_EvilKing_global", target);
					player.addMark("yzs_EvilKing",1,false);
					await player.give(event.result.cards.slice(), target);
					var viewAs = new lib.element.VCard({
						name: event.result.card.name,
						nature: event.result.card.nature,
						isCard: true,
					});
					game.broadcastAll(viewAs => {
						lib.skill.yzs_EvilKing_backup2.viewAs = viewAs;
					}, viewAs);
					var evt = event.getParent();
					evt.set("_backupevent", "yzs_EvilKing_backup2");
					evt.set("openskilldialog", `请选择${get.translation(viewAs.nature)}${get.translation(viewAs.name)}的目标`);
					evt.backup("yzs_EvilKing_backup2");
					evt.set("norestore", true);
					evt.set("custom", {
						add: {},
						replace: { window() { } },
					});
					evt.goto(0);
					await game.delayx();
				},
				ai: {
					order(item, player) {
						if (player.isDying()) return 10;
						return game.zhu && get.attitude(player, game.zhu) > 0 && player.countCards("h", "sha") >= 2 &&
							player.hasValueTarget({ name: "sha" }) ? 3.5 : 0;
					},
					result: {
						player: 1,
					},
				},
			},
		},
		nobracket: true,
		zhuSkill: true,
		priority: 35,
		trigger: {
			global: "phaseBefore",
			player: "enterGame",
		},
		locked: true,
		forced: true,
		filter(event, player) {
			if (!player.isZhu2()) return false;
			return (event.name != "phase" || game.phaseNumber == 0)
		},
		async content(event, trigger, player) {
			game.broadcastAll(function (current) {
				_status.tempMusic = `ext:一中杀/audio/VOODOO KINGDOM.mp3`;
				game.yzs_playBackgroundMusic();
				game.yzs_setBackgroundImage(ui.background, 'extension/一中杀/image/background/yzs_EvilKing.jpg');
			}, player)
			/*
			await player.loseMaxHp();
			let targets = game.filterPlayer();
			await Promise.all(targets.map((target) => target.draw()));*/
		},
	},
	//利威尔
	yzs_xuanren: {
		DodgeEffect: player => lib.skill.yzs_xuanren.playBlades(player, false, []),
		StrikeEffect: (player, ...targets) => lib.skill.yzs_xuanren.playBlades(player, true, targets),
		playBlades(player, attack, targets) {
			lib.skill.MasterSpark_yzs.playSpellEffect(player, targets, attack ? 1040 : 910, ({ ctx, ends, tau, ease, glow, star }, t) => {
				const travel = attack ? ease((t - 0.12) / 0.36) : 0;
				const tint = attack ? "#ffa341" : "#5bffd0";
				// 双刃沿倾斜的两条弧线掠过。闪时贴身回旋，杀时整道旋风扑向目标。
				for (const { x, y } of ends.length ? ends : [{ x: 0, y: 0 }]) {
					ctx.save();
					ctx.translate(x * travel, y * travel - Math.sin(travel * Math.PI) * 40);
					const radius = 42 + 40 * ease(t / 0.19) + (attack ? 18 : 34) * ease((t - 0.6) / 0.4);
					for (let i = 0; i < 2; i++) {
						ctx.save();
						ctx.rotate(i ? 0.65 : -0.65);
						ctx.scale(1.15, attack ? 0.54 : 0.72);
						ctx.rotate((i ? -1 : 1) * (t * 1.65 + 0.08) * tau + i * Math.PI);
						const r = radius + i * 7;
						const steel = ctx.createLinearGradient(-r, 0, r, 0);
						steel.addColorStop(0, "#2f567000");
						steel.addColorStop(0.46, "#7d9ca8ba");
						steel.addColorStop(0.84, "#faffff");
						steel.addColorStop(1, tint);
						ctx.beginPath();
						ctx.arc(0, 0, r, -3.13, 0);
						ctx.bezierCurveTo(r * 0.48, -r * 1.08, -r * 0.56, -r * 1.32, -r, 0);
						ctx.fillStyle = steel;
						ctx.fill();
						for (let j = 0; j < 4; j++) {
							ctx.beginPath();
							ctx.arc(0, 0, r + [0, 6, -22, 13][j], -2.8 + j * 0.44, -0.12 * j);
							ctx.lineWidth = j ? 1.2 : 2.6;
							ctx.strokeStyle = ["#ffffff", tint, "#a8e9ffb0", "#f4fbff96"][j];
							ctx.stroke();
						}
						glow(r, 0, 29, tint);
						star(r, 0, 15, 0, "#ffffff", 4, 0.14);
						ctx.restore();
					}
					const cut = ease((t - 0.39) / 0.17);
					if (attack && cut > 0) {
						glow(0, 0, 85 * cut, "#ff6422c9");
						for (const side of [-1, 1]) {
							ctx.save();
							ctx.rotate(0.82 * side);
							ctx.scale(ease((t - (side > 0 ? 0.48 : 0.39)) / 0.13), 1 - ease((t - 0.64) / 0.35));
							ctx.beginPath();
							ctx.moveTo(-110, 0);
							ctx.lineTo(9, -5);
							ctx.lineTo(112, 0);
							ctx.lineTo(-8, 5);
							ctx.closePath();
							ctx.strokeStyle = "#ff9847";
							ctx.lineWidth = 2;
							ctx.stroke();
							ctx.fillStyle = "#fffdea";
							ctx.fill();
							ctx.restore();
						}
					}
					for (let j = 0; j < 26; j++) {
						const u = (t * 1.65 + j * 0.381) % 1, d = 14 + u * 114;
						ctx.save();
						ctx.rotate(j * 2.4 + t * 2);
						ctx.translate(d, 0);
						ctx.rotate(attack ? 0.12 : -1.04);
						ctx.fillStyle = j % 3 ? tint : "#f4feff";
						ctx.globalAlpha *= Math.sin(u * Math.PI);
						ctx.fillRect(0, 0, 4 + j % 10, j % 4 ? 1.5 : 3);
						ctx.restore();
					}
					ctx.restore();
				}
			});
		},
		locked: false,
		// 与动态描述一致：false 为①闪，true 为②杀。状态只决定哪种转化能摸牌。
		init(player) {
			player.storage.yzs_xuanren ??= false;
		},
		drawName(player) {
			return player.storage.yzs_xuanren ? "sha" : "shan";
		},
		zhuanhuanji(player, skill) {
			const attack = player.storage[skill] = !player.storage[skill];
			player.markSkill(skill, true);
			game.broadcastAll((current, flipped) => {
				lib.skill.yzs_xuanren.setPortrait(current, flipped);
			}, player, attack);
			game.log(player, "将", "#g【旋刃】", "的摸牌条件切换为", attack ? "#y【杀】" : "#y【闪】");
			if (!_status.connectMode) return;
			const key = "yzs_xuanren_" + player.playerid;
			if (!attack) delete _status.postReconnect[key];
			else {
				// 重连回调执行后，引擎才会创建各玩家节点。
				_status.postReconnect[key] = [id => {
					queueMicrotask(() => {
						const current = lib.playerOL?.[id];
						if (!current) return;
						current.storage.yzs_xuanren = true;
						current.markSkill("yzs_xuanren", null, null, true);
						const icon = current.marks.yzs_xuanren?.firstChild;
						if (icon && !(icon.reversed % 360)) current.$changeZhuanhuanji("yzs_xuanren");
						lib.skill.yzs_xuanren.setPortrait(current, true);
					});
				}, player.playerid];
			}
		},
		setPortrait(player, attack) {
			const deputy = player.name2 === "yzs_Levi";
			if (!deputy && player.name1 !== "yzs_Levi" && player.name !== "yzs_Levi") return;
			const avatar = deputy ? player.node.avatar2 : player.node.avatar;
			if (avatar) game.yzs_setBackgroundImage(avatar, "extension/一中杀/image/" + (attack ? "yzs_Levi2.png" : "yzs_Levi.png"));
		},
		onremove(player) {
			delete _status.postReconnect["yzs_xuanren_" + player.playerid];
			game.broadcastAll(current => {
				if (current.storage.yzs_xuanren) lib.skill.yzs_xuanren.setPortrait(current, false);
				delete current.storage.yzs_xuanren;
			}, player);
		},
		group: ["yzs_xuanren_shan", "yzs_xuanren_sha"],
		subSkill: {
			shan: {
				audio: "ext:一中杀/audio/skill:4",
				enable: ["chooseToUse", "chooseToRespond"],
				position: "hs",
				filterCard: { name: "sha" },
				viewAs: { name: "shan" },
				viewAsFilter(player) {
					return player.countCards("hs", "sha") > 0;
				},
				prompt: "将一张【杀】（含属性杀）当【闪】使用或打出",
				check(card) {
					return Math.max(1, 9 - get.value(card));
				},
				ai: {
					order: 4,
					respondShan: true,
					skillTagFilter(player) {
						return lib.skill.yzs_xuanren_shan.viewAsFilter(player);
					},
				},
			},
			sha: {
				audio: "ext:一中杀/audio/skill:3",
				enable: ["chooseToUse", "chooseToRespond"],
				position: "hs",
				filterCard: { name: "shan" },
				// 仅提供普通杀，不继承底牌属性，也不标记为实体牌。
				viewAs: { name: "sha" },
				viewAsFilter(player) {
					return player.countCards("hs", "shan") > 0;
				},
				prompt: "将一张【闪】当普通【杀】使用或打出",
				check(card) {
					const player = get.player();
					if (get.event().type === "phase" && player.hp <= 2 && player.countCards("hs", "shan") === 1 &&
						!player.countCards("hs", "sha") && !game.hasPlayer(target => target.hp === 1 &&
							player.canUse({ name: "sha" }, target) && get.effect(target, { name: "sha" }, player, player) > 0)) return 0;
					return Math.max(1, 9 - get.value(card, player));
				},
				ai: {
					order(item, player) {
						return get.order({ name: "sha" }) + (player?.storage.yzs_xuanren ? 0.3 : -0.3);
					},
					respondSha: true,
					skillTagFilter(player) {
						return lib.skill.yzs_xuanren_sha.viewAsFilter(player);
					},
				},
			},
		},
		trigger: { player: ["useCard", "respond"] },
		forced: true,
		popup: false,
		filter(event) {
			return event.skill === "yzs_xuanren_shan" || event.skill === "yzs_xuanren_sha";
		},
		shouldSwitch(player) {
			// 出牌阶段有机会用闪转杀时偏向②杀，否则留杀作闪时偏向①闪。
			const canAttack = player.isPhaseUsing() && player.countCards("hs", "shan") > 0 && player.hasValueTarget({ name: "sha" });
			if (lib.skill.yzs_xuanren.drawName(player) === "shan") return canAttack;
			return !canAttack && player.countCards("hs", "sha") > 0;
		},
		discardScore(card, player) {
			const skill = lib.skill.yzs_xuanren;
			const name = get.name(card, player);
			if (name === "tao" || (name === "jiu" && player.hp <= 1)) return 0;
			// 切回后，当前的生效牌名恰好是下一次转化所需的原料。
			if ((name === "shan" || name === skill.drawName(player)) && player.countCards("hs", name) === 1) return 0;
			return skill.shouldSwitch(player) ? 5.5 - get.value(card, player) : 0;
		},
		async content(event, trigger, player) {
			const skill = lib.skill.yzs_xuanren;
			const attack = trigger.card.name === "sha";
			const canDraw = trigger.card.name === skill.drawName(player);
			player.playEffectOL(attack ? skill.StrikeEffect : skill.DodgeEffect, ...(trigger.targets || []));
			// 先按发动前的状态判定摸牌。即使未命中，每次使用或打出也要转换一次。
			player.changeZhuanhuanji("yzs_xuanren");
			if (!canDraw) return;
			await player.draw(2);
			if (!player.isIn() || !player.hasSkill("yzs_xuanren")) return;
			if (!player.hasCard(card => get.type(card) === "basic" && lib.filter.cardDiscardable(card, player, "yzs_xuanren"), "h")) return;
			const result = await player.chooseToDiscard("h", 1, false, card => get.type(card) === "basic", "旋刃：是否弃置一张基本牌，再转换一次？")
				.set("prompt2", skill.switchPrompt(player))
				.set("ai", card => lib.skill.yzs_xuanren.discardScore(card, get.player()))
				.forResult();
			if (result.bool && result.cards?.length && player.isIn() && player.hasSkill("yzs_xuanren")) {
				player.changeZhuanhuanji("yzs_xuanren");
			}
		},
		switchPrompt(player) {
			const shan = lib.skill.yzs_xuanren.drawName(player) === "shan";
			return shan ? "当前转成【闪】时摸牌，转换后改为【杀】。" : "当前转成【杀】时摸牌，转换后改为【闪】。";
		},
		mark: true,
		marktext: "☯",
		intro: {
			content(storage) {
				return `当前转成【${storage ? "杀" : "闪"}】时摸2张牌，然后可弃置1张基本牌再转换一次。你可将【杀】（含属性杀）当【闪】、【闪】当普通【杀】使用或打出。每次转化后切换摸牌条件。`;
			},
		},
	},
	yzs_litijidong: {
		ReloadEffect: player => lib.skill.yzs_litijidong.playReload(player),
		GrappleEffect: (player, target) => lib.skill.yzs_litijidong.playGrapple(player, target),
		// 局部坐标向右是前进方向。两侧短促喷出高亮气芯，外层白雾展开后消散。
		drawJets({ ctx, glow, ease }, t) {
			if (t <= 0 || t >= 1) return;
			const power = ease(t / 0.14) * ease((1 - t) / 0.38);
			for (const side of [-1, 1]) {
				ctx.save();
				ctx.translate(-19, side * 39);
				ctx.rotate(-0.32 * side);
				const length = (86 + 9 * Math.sin(t * 57)) * power;
				for (let j = 0; j < 22; j++) {
					const u = (2.7 * t + 0.618 * j) % 1;
					const y = (Math.sin(3.8 * j) * 19 + Math.cos(j + t * 9) * 8) * u;
					glow(-u * 125 * power, y, (8 + u * 22) * power, j % 3 ? "#ffffff64" : "#ffffff48");
				}
				const jet = ctx.createLinearGradient(0, 0, -length, 0);
				jet.addColorStop(0, "#ffffff");
				jet.addColorStop(0.42, "#ffffffe0");
				jet.addColorStop(1, "#ffffff00");
				ctx.fillStyle = jet;
				ctx.beginPath();
				ctx.moveTo(0, -4);
				ctx.lineTo(-length, -18);
				ctx.lineTo(-length * 0.63, 0);
				ctx.lineTo(-length, 18);
				ctx.lineTo(0, 4);
				ctx.fill();
				glow(0, 0, power * 29, "#ffffff");
				ctx.restore();
			}
		},
		playReload(player) {
			lib.skill.MasterSpark_yzs.playSpellEffect(player, [], 1070, (fx, t) => {
				const { ctx, tau, ease, glow, ring } = fx;
				ctx.save();
				ctx.rotate(-tau / 4);
				lib.skill.yzs_litijidong.drawJets(fx, t);
				ctx.restore();
				// 刻度依次点亮，两枚追逐的银色箭头扣合，表示出杀次数刷新。
				const turn = ease(t / 0.74);
				const r = 91 - 24 * turn + 22 * ease((t - 0.77) / 0.23);
				ring(0, 0, r + 8, "#bdfae99a");
				for (let i = 0; i < 32; i++) {
					ctx.save();
					ctx.rotate(tau * (i / 32 - 0.25));
					ctx.fillStyle = i / 32 < turn ? "#dffff1" : "#a2b7c98a";
					ctx.fillRect(r + 9, -1.3, i % 4 ? 4 : 10, 2.6);
					ctx.restore();
				}
				for (const side of [-1, 1]) {
					ctx.save();
					ctx.rotate(tau * (turn + side / 4) + 0.32);
					ctx.beginPath();
					ctx.arc(0, 0, r, -2.62, -0.12);
					ctx.lineTo(r + 11, -11);
					ctx.lineTo(r - 2, 10);
					ctx.lineTo(r - 15, -11);
					ctx.arc(0, 0, r - 6, -0.12, -2.62, true);
					ctx.closePath();
					ctx.fillStyle = "#42d7b4";
					ctx.strokeStyle = "#ebffff";
					ctx.lineWidth = 2;
					ctx.fill();
					ctx.stroke();
					glow(r, 0, 32, "#89ffda");
					ctx.restore();
				}
			});
		},
		playGrapple(player, target) {
			lib.skill.MasterSpark_yzs.playSpellEffect(player, [target], 1100, (fx, t) => {
				const { ctx, ends, ease, glow, ring, star } = fx;
				if (!ends.length) return;
				const { x, y } = ends[0], distance = Math.hypot(x, y);
				const reach = ease(t / 0.22), pull = ease((t - 0.25) / 0.42);
				const tip = Math.max(32, distance - 36) * reach;
				ctx.rotate(Math.atan2(y, x));
				for (const side of [-1, 1]) {
					ctx.save();
					ctx.scale(1, side);
					ctx.globalAlpha *= 1 - ease((t - 0.55) / 0.18);
					// 钢索先弯曲，咬合后绷紧、收回。每端按本地座位计算方向和长度。
					const start = tip * pull, bend = 40 * Math.sin(reach * Math.PI);
					ctx.beginPath();
					ctx.moveTo(start, 29);
					ctx.quadraticCurveTo((start + tip) / 2, 30 + bend, tip, 36);
					ctx.lineWidth = 4.5;
					ctx.strokeStyle = "#10212b";
					ctx.stroke();
					ctx.lineWidth = 1.8;
					ctx.strokeStyle = "#dcf9ff";
					ctx.stroke();
					ctx.translate(tip, 36);
					const lock = ease((t - 0.2) / 0.08);
					ctx.rotate(0.44 - lock * 0.64);
					ctx.beginPath();
					ctx.moveTo(-18, -3);
					ctx.lineTo(9, -5);
					ctx.lineTo(19, 0);
					ctx.lineTo(8, 14);
					ctx.lineTo(-4, 15);
					ctx.lineTo(7, 4);
					ctx.lineTo(-18, 3);
					ctx.closePath();
					ctx.lineWidth = 2;
					ctx.strokeStyle = "#132e42";
					ctx.fillStyle = "#ddf4ff";
					ctx.fill();
					ctx.stroke();
					ring(0, 0, 3.6, "#456671", 2);
					if (lock > 0) {
						const hit = ease((t - 0.2) / 0.34);
						ctx.globalAlpha *= 1 - hit;
						glow(12, 0, 42, "#ffaf3c");
						star(12, 0, 26 * lock, 0.36, "#fff5c9", 4, 0.21);
						ring(12, 0, 32 * hit, "#ffedb2", 2);
						for (let i = 0; i < 9; i++) {
							ctx.rotate(2.4);
							ctx.fillStyle = i % 2 ? "#ffe9ad" : "#ffac41";
							ctx.fillRect((32 + i * 4) * hit, 0, 13, 2);
						}
					}
					ctx.restore();
				}
				ctx.translate(distance * pull, 0);
				lib.skill.yzs_litijidong.drawJets(fx, (t - 0.16) / 0.84);
				for (let j = 0; j < 14; j++) {
					const u = (t * 2 + j * 0.39) % 1;
					ctx.fillStyle = j % 3 ? "#ffffff9e" : "#ffffff70";
					ctx.fillRect(-u * 143, (j % 2 ? 1 : -1) * (48 + j * 2), -pull * 54 * (1 - u), 1.6);
				}
			});
		},
		audio: "ext:一中杀/audio/skill:1",
		trigger: { player: ["useCardAfter", "respondAfter"] },
		nobracket: true,
		getTargets(player) {
			if (player === _status.currentPhase) return [player];
			return [player.getPrevious(), player.getNext()].filter((target, index, list) =>
				target?.isIn() && target !== player && list.indexOf(target) === index
			);
		},
		filter(event, player) {
			return lib.skill.yzs_litijidong.getTargets(player).length > 0;
		},
		async cost(event, trigger, player) {
			const targets = lib.skill.yzs_litijidong.getTargets(player);
			const current = _status.currentPhase;
			const converted = get.is.convertedCard(trigger.card);
			let prompt, detail = converted ? "此牌为转化牌，本回合仍可发动。" : "发动后本技能本回合失效。";
			let prefer = null, avoid = null;
			if (current === player) {
				prompt = "立体机动：选择自己，刷新出【杀】数";
				detail = "当前计入次数的【杀】有" + player.countUsed("sha") + "张。" + detail;
			} else {
				prompt = "立体机动：选择上家或下家，与其交换座次并弃置其一张牌";
				const previous = player.getPrevious(), next = player.getNext();
				// 回合结束时按行动者的新座次顺延。单挑时交换座次不改变行动顺序。
				if (previous !== next && targets.includes(current)) {
					if (current === next) {
						prefer = next;
						detail += "下家正在行动，与其换位后你可紧接着行动。";
					} else {
						avoid = previous;
						detail += "上家正在行动，与其换位可能错过接下来的回合。";
					}
				}
			}
			event.result = await player.chooseTarget(prompt)
				.set("prompt2", detail)
				.set("candidates", targets)
				.set("filterTarget", (card, current, target) => get.event().candidates.includes(target))
				.set("converted", converted)
				.set("prefer", prefer)
				.set("avoid", avoid)
				.set("ai", target => {
					const { player, converted, prefer, avoid } = get.event();
					if (target === player) return converted || player.countUsed("sha") > 0 ? 1 : 0;
					if (prefer) return target === prefer ? 10 : 0;
					if (target === avoid || !target.countDiscardableCards(player, "he")) return 0;
					return get.effect(target, { name: "guohe_copy2" }, player, player);
				})
				.forResult();
		},
		async content(event, trigger, player) {
			const skill = lib.skill.yzs_litijidong;
			const target = event.targets[0];
			const converted = get.is.convertedCard(trigger.card);
			if (!converted) player.tempBanSkill("yzs_litijidong");
			if (target === player) {
				player.getStat("card").sha = 0;
				player.playEffectOL(skill.ReloadEffect);
				game.log(player, "刷新了出【杀】数");
			} else if (player.isIn() && target?.isIn()) {
				// 先在各客户端记录换位前的两个坐标，钩爪抵达后再交换座次。
				player.playEffectOL(skill.GrappleEffect, target);
				await game.delay(0, 260);
				game.broadcastAll((current, neighbor) => game.swapSeat(current, neighbor), player, target);
				if (target.countDiscardableCards(player, "he") > 0) await player.discardPlayerCard(target, "he", 1, true);
			}
			if (!converted && player.isIn() && player.hasSkill("yzs_xuanren")) {
				const result = await player.chooseTarget(`立体机动：你可选择自己转换${get.poptip("yzs_xuanren")}`)
					.set("prompt2", lib.skill.yzs_xuanren.switchPrompt(player))
					.set("filterTarget", (card, current, target) => target === current)
					.set("ai", target => lib.skill.yzs_xuanren.shouldSwitch(target) ? 4 : 0)
					.forResult();
				if (result?.bool) {
					player.changeZhuanhuanji("yzs_xuanren");
					game.trySkillAudio("yzs_xuanren_" + lib.skill.yzs_xuanren.drawName(player), player);
				}
			}
		},
		group: ["yzs_litijidong_effect"],
		subSkill: {
			effect: {
				forced: true,
				popup: false,
				priority: 23,
				trigger: {
					player: "phaseBegin",
				},
				filter(event, player) {
					return get.translation(player) == "利威尔" && _status.tempMusic != `ext:一中杀/audio/The Reluctant Heroes.mp3`;
				},
				async content(event, trigger, player) {
					game.broadcastAll(function (current) {
						_status.tempMusic = `ext:一中杀/audio/The Reluctant Heroes.mp3`;
						game.yzs_playBackgroundMusic();

						game.yzs_setMusicBackground("/extension/一中杀/image/background/yzs_litijidong_effect.jpg");

						game.yzs_onBackgroundMusicEnd(() => {
							delete _status.tempMusic;
							game.yzs_playBackgroundMusic();

						}, { once: true });
					}, player);
				},
				sub: true,
				sourceSkill: "yzs_litijidong",
			},
		}
	},
	//小花
	yzs_weixin: {
		Effect: (player, target) => lib.skill.yzs_weixin.playPellets(player, target),
		playPellets(player, target) {
			// 展开后保持扇形悬停，再由中间向两侧依次发射。下列时间均为毫秒。
			const expand = 300, hover = 600, flight = 540, stagger = 60;
			const firstHit = expand + hover + flight;
			const duration = firstHit + 2 * stagger + 240;
			lib.skill.yzs_weixin.playPixels(player, target, duration, ({ ctx, from, to, rect, ease, star, burst }) => {
				const angle = Math.atan2(ctx.canvas.height / 2 - from.y, ctx.canvas.width / 2 - from.x);
				const seeds = [-2, -1, 0, 1, 2].map(i => {
					const dir = angle + i * 0.54, radius = 34 - Math.abs(i) * 2;
					const x = Math.cos(dir) * radius, y = Math.sin(dir) * radius;
					const launchAt = expand + hover + Math.abs(i) * stagger;
					const path = ms => {
						const launch = ease((ms - launchAt) / flight);
						const spread = ease(ms / expand) * (1 - launch);
						return [from.x + x * spread + (to.x - from.x) * launch, from.y + y * spread + (to.y - from.y) * launch];
					};
					return { path, hitAt: launchAt + flight };
				});
				return t => {
					const ms = t * duration;
					star(from.x, from.y, 8 * (1 - ms / expand), "#ffdf48");
					seeds.forEach(({ path, hitAt }) => {
						if (ms > hitAt) return;
						for (let j = 1; j <= 4; j++) {
							const [x, y] = path(ms - j * 18);
							rect(x - 1, y - 1, j < 3 ? 3 : 1, j < 3 ? 3 : 1, j < 3 ? "#fff9c6aa" : "#fff9c680");
						}
						// 黑色阶梯轮廓和白色高光，亮色卡图上也能分辨颗粒。
						const [x, y] = path(ms);
						rect(x - 2, y - 4, 5, 9, "#100e16");
						rect(x - 3, y - 2, 7, 5, "#100e16");
						rect(x - 1, y - 3, 3, 7, "#fff");
						rect(x - 2, y - 1, 5, 3, "#fff");
						rect(x - 1, y + 3, 3, 1, "#bebcd2");
					});
					star(to.x, to.y, 9 * (1 - Math.abs(ms - firstHit - stagger) / 140), "#fff494");
					burst(to.x, to.y, (ms - firstHit) / (duration - firstHit), "#ffe04a");
				};
			});
		},
		// 三个技能共用低分辨率画布。广播只传角色，各端按自己的座位和缩放定位。
		playPixels(player, target, duration, setup) {
			if (typeof document === "undefined" || !player?.isConnected || !target?.isConnected) return;
			const avatar = player.name2 === "yzs_Flowey" ? player.node.avatar2 : player.node.avatar;
			const bounds = (node, owner) => {
				const r = node?.getBoundingClientRect();
				return r?.width && r.height ? r : owner.getBoundingClientRect();
			};
			const a = bounds(avatar, player);
			const b = target === player ? a : bounds(target.node.avatar, target);
			if (!a.width || !a.height || !b.width || !b.height) return;
			const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d");
			if (!ctx) return;
			canvas.className = "yzs-flowey-fx";
			canvas.setAttribute("aria-hidden", "true");
			canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;image-rendering:pixelated;pointer-events:none;z-index:99999;background:transparent";
			// body 会被游戏缩放，死亡和调离还会给角色添加灰度、透明度。
			document.documentElement.appendChild(canvas);
			const box = canvas.getBoundingClientRect();
			if (!box.width || !box.height) return canvas.remove();
			const unit = Math.max(2, Math.round(Math.min(a.width, a.height) / 40));
			canvas.width = Math.ceil(box.width / unit);
			canvas.height = Math.ceil(box.height / unit);
			ctx.imageSmoothingEnabled = false;
			const point = r => ({
				x: (r.left + r.width / 2 - box.left) * canvas.width / box.width,
				y: (r.top + r.height / 2 - box.top) * canvas.height / box.height,
				w: r.width / unit, h: r.height / unit,
			});
			const ease = v => {
				v = Math.max(0, Math.min(1, v));
				return v * v * (3 - 2 * v);
			};
			const rect = (x, y, w, h, color) => {
				ctx.fillStyle = color;
				ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
			};
			const star = (x, y, r, color) => {
				r = Math.round(r);
				if (r < 1) return;
				rect(x - r, y, 2 * r + 1, 1, color);
				rect(x, y - r, 1, 2 * r + 1, color);
				if (r > 2) rect(x - 1, y - 1, 3, 3, color);
				rect(x, y, 1, 1, "#fff");
			};
			const burst = (x, y, t, color) => {
				if (t < 0 || t >= 1) return;
				for (let i = 0; i < 16; i++) {
					const angle = i * Math.PI / 8, r = (1 - (1 - t) ** 3) * (i % 2 ? 16 : 25);
					star(x + Math.cos(angle) * r, y + Math.sin(angle) * r, (1 - t) * (i % 2 ? 2 : 4), i % 3 ? color : "#fff");
				}
			};
			const start = performance.now();
			let frame;
			const finish = () => {
				clearTimeout(timer);
				cancelAnimationFrame(frame);
				canvas.remove();
			};
			const timer = setTimeout(finish, duration + 300);
			const draw = setup({ ctx, avatar, from: point(a), to: point(b), rect, ease, star, burst });
			const tick = now => {
				const t = Math.max(0, (now - start) / duration);
				if (t >= 1 || !canvas.isConnected || !player.isConnected) return finish();
				ctx.clearRect(0, 0, canvas.width, canvas.height);
				ctx.globalAlpha = ease((1 - t) / 0.13);
				draw(t);
				frame = requestAnimationFrame(tick);
			};
			frame = requestAnimationFrame(tick);
		},
		usable:1,
		enable: "chooseToUse",
		position: "h",
		filterCard(card, player) {
			return get.name(card, player) === "sha";
		},
		viewAs: { name: "tao", storage: { yzs_weixin: true } },
		viewAsFilter(player) {
			return player.countCards("h", "sha") > 0;
		},
		popname: true,
		prompt: "将一张【杀】当【桃】使用，结算时可改为对目标造成伤害",
		check(card) {
			return 15 - get.value(card);
		},
		group: ["yzs_weixin_record", "yzs_weixin_tao"],
		subSkill: {
			record: {
				trigger: { player: "useCardToPlayered" },
				forced: true,
				popup: false,
				filter(event, player) {
					return event.card.name === "tao" && event.card.storage?.yzs_weixin && !!event.target;
				},
				async content(event, trigger, player) {
					// 按实际成为目标的次数记录，每个发动者独立计数。
					const counts = player.storage.yzs_weixin_counts ??= {};
					const id = trigger.target.playerid;
					counts[id] = (counts[id] || 0) + 1;
					player.playEffectOL(lib.skill.yzs_weixin.Effect, trigger.target);
				},
			},
			tao: {
				priority: 14,
				trigger: { player: "taoAfter" },
				filter(event, player) {
					return event.card.storage?.yzs_weixin && event.target?.isIn() &&
						!player.getStorage("yzs_weixin_tao").includes(event.target.playerid) &&
						player.storage.yzs_weixin_counts?.[event.target.playerid] > 0;
				},
				async cost(event, trigger, player) {
					const target = trigger.target;
					const num = player.storage.yzs_weixin_counts[target.playerid];
					const result = await player.chooseBool(
						`伪心：是否将此【桃】改为对${get.translation(target)}造成${num+1}点伤害？此后不能再对其发动【伪心】。`
					).set("choice", target !== player && get.attitude(player, target) < 0 && get.damageEffect(target, player, player) > 0)
						.forResult();
					event.result = { bool: result.bool, targets: [target], cost_data: num+1 };
				},
				async content(event, trigger, player) {
					player.markAuto("yzs_weixin_tao", trigger.target.playerid);
					player.syncStorage("yzs_weixin_tao");
					await trigger.target.damage(event.cost_data, player);
				},
			},
		},
		mod: {
			playerEnabled(card, player, target) {
				if (card?.storage?.yzs_weixin && player.getStorage("yzs_weixin_tao").includes(target?.playerid)) return false;
			},
			cardSavable(card, player, target) {
				if (card?.storage?.yzs_weixin && player.getStorage("yzs_weixin_tao").includes(target?.playerid)) return false;
			},
			aiValue(player, card, num) {
				if (!["tao", "sha"].includes(get.name(card, player))) return;
				const cards = player.getCards("h", c => ["tao", "sha"].includes(get.name(c, player)));
				cards.sort((a, b) => Number(get.name(b, player) === "tao") - Number(get.name(a, player) === "tao"));
				const index = cards.indexOf(card);
				return Math.max(num, [6.5, 4, 3, 2][Math.min(index < 0 ? cards.length : index, 3)]);
			},
			aiUseful(...args) {
				return lib.skill.yzs_weixin.mod.aiValue(...args);
			},
		},
		// 静态 viewAs 由本体继承【桃】的使用与救援估值。
		ai: {
			threaten: 1.5,
			save: true,
			skillTagFilter(player, tag, target) {
				if (tag === "save") return player.countCards("h", "sha") > 0 && !player.getStorage("yzs_weixin_tao").includes(target?.playerid);
			},
		},
	},
	yzs_qiandun: {
		Effect: player => lib.skill.yzs_qiandun.playBurrow(player),
		playBurrow(player) {
			const duration = 840;
			lib.skill.yzs_weixin.playPixels(player, player, duration, ({ avatar, from, rect, ease, star }) => {
				const x = from.x, y = from.y + from.h / 2 - 3;
				// 只临时移动头像，并从底部同步裁掉沉入地面的部分。结束时交还给调离样式。
				avatar?.animate?.([
					{ offset: 0.15, translate: "0 0", clipPath: "inset(0)", opacity: 1 },
					{ offset: 0.61, translate: "0 100%", clipPath: "inset(0 0 100%)", opacity: 1 },
					{ offset: 0.62, translate: "0 0", clipPath: "inset(0)", opacity: 0 },
					{ offset: 0.8, opacity: 0 },
					{ offset: 1, opacity: 1 },
				], { duration, easing: "steps(24)" });
				return t => {
					const open = ease(t / 0.22) * ease((1 - t) / 0.36);
					const width = (from.w / 2 + 4) * open;
					const oval = (dy, rx, ry, color) => {
						for (let row = -ry; row <= ry; row++) {
							const r = Math.round(rx * Math.sqrt(1 - (row / (ry + 0.5)) ** 2));
							rect(x - r, y + dy + row, 2 * r + 1, 1, color);
						}
					};
					oval(1, width + 1, 6, "#190f1e");
					oval(1, width, 5, "#834227");
					oval(-1, width, 4, "#e7a139");
					oval(-1, width * 0.89, 3, "#100b15");
					for (let i = 0; i < 15; i++) {
						const p = (t - (i % 5) * 0.065) / 0.64;
						if (p <= 0 || p >= 1) continue;
						const dx = (i % 2 ? -1 : 1) * (width * 0.45 + p * (12 + i % 4 * 5));
						const dy = -4 * p * (1 - p) * (7 + i % 6 * 3);
						rect(x + dx - 1, y + dy - 1, 4, 3, "#36192a");
						rect(x + dx, y + dy - 2, 2, 2, i % 3 ? "#e89938" : "#84d437");
					}
					// 两片叶子随残留的金色光点一起缩入洞口。
					const sink = ease((t - 0.2) / 0.48);
					for (const side of [-1, 1]) {
						for (let j = 0; j < 6; j++) {
							const h = (j < 3 ? j + 1 : 6 - j) * (1 - sink);
							const dx = side * (2 + j * 2) * (1 - sink);
							rect(x + dx - 1, y - (3 + j) * (1 - sink) - h, 2, 2 * h, j < 3 ? "#48952c" : "#a3eb45");
						}
						star(x + side * 11 * (1 - sink), y - (from.h * 0.43 + 4 * side) * (1 - sink), 3 * open, "#ffe45a");
					}
				};
			});
		},
		priority: -4,
		trigger: {
			player: "loseAfter",
			global: ["loseAsyncAfter", "cardsDiscardAfter", "equipAfter", "gainAfter", "addJudgeAfter", "addToExpansionAfter"],
		},
		getIndex(event, player) {
			// 入堆时一次性判定，避免同一时机的其他技能改变结果。多人同时弃牌由父事件统一处理。
			if (!player.isIn() || !event.getd || (event.name === "lose" && event.getParent().name === "loseAsync")) return 0;
			// 无上层结算的公共弃牌没有原持有人，也不能让 getd 去回溯不存在的子事件。
			if (event.name === "cardsDiscard" && !event.getParent(2).childEvents) return 0;
			// 按实体牌归属判定，包括使用、打出后从处理区进入弃牌堆的底牌。
			const suits = new Set();
			for (const card of event.getd(player, "cards2").filterInD("d")) {
				const suit = get.suit(card, false);
				if (lib.suit.includes(suit)) suits.add(suit);
			}
			if (!suits.size) return 0;

			// 排除本批所有实体牌，防止同批互相匹配，或收回重弃的牌与自己的旧记录匹配。
			const batch = new Set(event.getd());
			for (const move of game.getGlobalHistory("cardMove")) {
				if (move.name !== "cardsDiscard" && !(move.name === "lose" && move.position === ui.discardPile)) continue;
				if (move === event || move.getParent() === event) break;
				if (move.cards.some(card => !batch.has(card) && get.position(card, true) === "d" && suits.has(get.suit(card, false)))) return 1;
			}
			return 0;
		},
		check(event, player) {
			if (player.hp <= 0) return false;
			// 还有机会继续救援时，不因调离中断救人。
			if (_status.dying.some(target => target.hp <= 0 && get.attitude(player, target) > 0 && player.canSave(target))) return false;
			if (_status.currentPhase !== player) return true;
			const hand = player.getCards("h");
			let attacks = player.getCardUsable("sha");
			if (player.hasSkill("SixSouls_yzs_courage") && !player.getStat("triggerSkill").SixSouls_yzs_courage) attacks++;
			let plays = 0;
			for (const card of hand) {
				const name = get.name(card, player);
				const sha = name === "sha";
				// 残血时保留【伪心】自救的机会，优先使用能击杀敌人的【杀】。
				if (player.hp <= 2 && player.isDamaged()) {
					if (name === "tao" && player.canUse(card, player)) return false;
					if (sha && player.hasSkill("yzs_weixin") && player.canUse(lib.skill.yzs_weixin.viewAs, player)) return false;
				}
				if ((sha && attacks <= 0) || !player.hasValueTarget(card, true, true)) continue;
				if (sha) {
					if (game.hasPlayer(target => target.hp + target.hujia <= 1 && get.attitude(player, target) < 0 &&
						player.canUse(card, target, true, true) && get.damageEffect(target, player, player, get.nature(card)) > 0)) return false;
					attacks--;
				}
				plays++;
			}
			// 有多次有效出牌机会时继续出牌，否则摸两张牌并避开弃牌。
			return plays < 2;
		},
		prompt2: "你可摸1张牌，然后调离至本回合结束",
		async content(event, trigger, player) {
			await player.draw();
			if (!player.isIn()) return;
			player.playEffectOL(lib.skill.yzs_qiandun.Effect);
			await game.delay(0, 540);
			if (player.isIn()) player.addTempSkill("diaohulishan");
		},
	},
	yzs_qiehun: {
		// playEffectOL 只转发角色，六个入口把选定的技能名一同带到各客户端。
		SoulEffects: {
			SixSouls_yzs_patience: (p, dead) => lib.skill.yzs_qiehun.playSoul(p, dead, "SixSouls_yzs_patience"),
			SixSouls_yzs_courage: (p, dead) => lib.skill.yzs_qiehun.playSoul(p, dead, "SixSouls_yzs_courage"),
			SixSouls_yzs_honesty: (p, dead) => lib.skill.yzs_qiehun.playSoul(p, dead, "SixSouls_yzs_honesty"),
			SixSouls_yzs_perseverance: (p, dead) => lib.skill.yzs_qiehun.playSoul(p, dead, "SixSouls_yzs_perseverance"),
			SixSouls_yzs_kindness: (p, dead) => lib.skill.yzs_qiehun.playSoul(p, dead, "SixSouls_yzs_kindness"),
			SixSouls_yzs_justice: (p, dead) => lib.skill.yzs_qiehun.playSoul(p, dead, "SixSouls_yzs_justice"),
		},
		soulSprite(skill, color) {
			const sprite = document.createElement("canvas");
			sprite.width = sprite.height = 35;
			const ctx = sprite.getContext("2d");
			if (!ctx) return;
			// 等待图片时先显示同色像素心，缺图或本地资源不允许读取像素时也能完整播放。
			ctx.fillStyle = color;
			ctx.fillRect(10, 7, 6, 4);
			ctx.fillRect(19, 7, 6, 4);
			for (let i = 0; i < 5; i++) ctx.fillRect(7 + i * 2, 11 + i * 3, 21 - i * 4, 4);
			const img = game.yzs_createEffectMedia("img");
			img.onload = () => {
				// 六张原图均为不透明黑底，只在载入时采样一次，保留一格黑色轮廓。
				const sample = document.createElement("canvas");
				sample.width = sample.height = 35;
				const g = sample.getContext("2d");
				if (!g) return;
				g.imageSmoothingEnabled = false;
				g.drawImage(img, 0, 0, 35, 35);
				let data;
				try { data = g.getImageData(0, 0, 35, 35); } catch { return; }
				const pixels = data.data;
				const lit = i => pixels[i] > 96 || pixels[i + 1] > 96 || pixels[i + 2] > 96;
				for (let i = 0; i < pixels.length; i += 4) {
					if (!lit(i) && !lit(i - 4) && !lit(i + 4) && !lit(i - 140) && !lit(i + 140)) pixels[i + 3] = 0;
				}
				ctx.putImageData(data, 0, 0);
			};
			img.src = lib.assetURL + "extension/一中杀/image/" + skill + "_test.png";
			return sprite;
		},
		playSoul(player, dead, skill) {
			lib.skill.yzs_weixin.playPixels(player, dead, 1200, ({ ctx, from, to, ease, star, burst }) => {
				const color = lib.skill.yzs_qiehun.colors[skill];
				const sprite = lib.skill.yzs_qiehun.soulSprite(skill, color);
				// 死者处浮现，沿向场内弯曲的弧线飞向获得技能的小花。
				const dx = from.x - to.x, dy = from.y - to.y, len = Math.hypot(dx, dy) || 1;
				const side = dx * (ctx.canvas.height / 2 - to.y) - dy * (ctx.canvas.width / 2 - to.x) > 0 ? 1 : -1;
				const position = t => {
					const u = ease((t - 0.18) / 0.6);
					const arc = side * Math.min(38, len * 0.28) * Math.sin(Math.PI * u) / len;
					return [to.x + dx * u - dy * arc, to.y + dy * u + dx * arc];
				};
				return t => {
					burst(to.x, to.y, t / 0.32, color);
					burst(from.x, from.y, (t - 0.76) / 0.24, color);
					const scale = ease(t / 0.15) * ease((0.92 - t) / 0.11);
					if (!scale || !sprite) return;
					ctx.save();
					for (let i = 4; i >= 0; i--) {
						const [x, y] = position(t - i * 0.034);
						const size = Math.round((i ? 30 - i * 4 : 35 + 4 * Math.cos(t * 30)) * scale);
						ctx.globalAlpha = i ? (5 - i) * 0.11 * Math.sin(Math.PI * ease((t - 0.18) / 0.6)) : 1;
						if (size) ctx.drawImage(sprite, Math.round(x - size / 2), Math.round(y - size / 2), size, size);
					}
					ctx.restore();
					const [x, y] = position(t);
					for (let i = 0; i < 6; i++) {
						const angle = i * Math.PI / 3 + t * 6, r = 16 * scale;
						star(x + r * Math.cos(angle), y + r * Math.sin(angle), (2 + Math.sin(angle * 2 + t * 22)) * scale, i % 2 ? color : "#fff");
					}
				};
			});
			if (lib.config.background_audio) {
				game.yzs_playAudio("effect", "recover");
			}
		},
		locked: true,
		derivation: ["SixSouls_yzs_patience", "SixSouls_yzs_courage", "SixSouls_yzs_honesty", "SixSouls_yzs_perseverance", "SixSouls_yzs_kindness", "SixSouls_yzs_justice"],
		colors: {
			SixSouls_yzs_patience: "#32d9c7",
			SixSouls_yzs_courage: "#ffac4c",
			SixSouls_yzs_honesty: "#2145ff",
			SixSouls_yzs_perseverance: "#b621ff",
			SixSouls_yzs_kindness: "#63e838",
			SixSouls_yzs_justice: "#fff821",
		},
		getAvailableSouls(player) {
			return lib.skill.yzs_qiehun.derivation.filter(skill => !player.hasSkill(skill, "invisible", true, false));
		},
		$createButton(skill, type, position, noclick) {
			const node = ui.create.div(".button.card.yzs-soul", position);
			node.link = skill;
			const color = lib.skill.yzs_qiehun.colors[skill];
			node.setBackgroundImage("extension/一中杀/image/" + skill + "_test.png");
			Object.assign(node.style, {
				width: "84px", height: "119px", backgroundColor: "#050505", backgroundSize: "contain",
				backgroundPosition: "center top", backgroundRepeat: "no-repeat", borderRadius: "8px",
				outline: "1px solid " + color, outlineOffset: "-2px",
			});
			const label = ui.create.div(node);
			label.textContent = get.translation(skill);
			Object.assign(label.style, {
				position: "absolute", left: "6px", right: "6px", bottom: "5px", textAlign: "center",
				color, fontFamily: "xinwei, serif", fontSize: "22px", fontWeight: "bold", lineHeight: "30px",
				letterSpacing: "3px", webkitTextStroke: "0.3px #ffffff80", textShadow: "0 0 8px " + color, borderTop: "1px solid " + color + "80",
				pointerEvents: "none",
			});
			if (!noclick) {
				lib.setIntro(node, dialog => {
					dialog.add(get.translation(skill));
					dialog.addText(get.skillInfoTranslation(skill, null, false), false);
				});
			}
			return node;
		},
		score(skill, player) {
			const hand = player.countCards("h");
			switch (skill) {
				case "SixSouls_yzs_perseverance":
					return player.hp <= 2 ? 10 : 6;
				case "SixSouls_yzs_patience":
					return hand <= 2 ? 8 : 5;
				case "SixSouls_yzs_courage": {
					const attacks = player.countCards("h", "sha");
					const finisher = attacks && game.hasPlayer(target => target.hp + target.hujia <= 1 &&
						get.attitude(player, target) < 0 && player.canUse("sha", target) && get.damageEffect(target, player, player) > 0);
					return finisher ? 11 : attacks >= 2 ? 8 : attacks ? 5 : 3;
				}
				case "SixSouls_yzs_honesty":
					return 2 + Math.min(4, Math.max(0, hand - player.getHandcardLimit())) * 1.6;
				case "SixSouls_yzs_kindness":
					if (player.hp <= 2) return 0.5;
					return Math.max(1, ...game.filterPlayer(target => target !== player && target.isDamaged() &&
						get.attitude(player, target) > 0).map(target => target.hp <= 1 ? 7 : 3));
				case "SixSouls_yzs_justice": {
					const cost = Math.min(4, player.hp);
					if (hand < cost || !game.hasPlayer(target => get.attitude(player, target) < 0)) return 1;
					return 8 - cost + Math.min(2, hand - cost);
				}
			}
			return 0;
		},
		priority: 6,
		trigger: { global: "dieAfter" },
		forced: true,
		filter(event, player) {
			return event.player !== player && event.player.isDead() && !event.reserveOut && lib.skill.yzs_qiehun.getAvailableSouls(player).length > 0;
		},
		async content(event, trigger, player) {
			const info = lib.skill.yzs_qiehun;
			const list = info.getAvailableSouls(player);
			if (!list.length) return;
			const result = await player.chooseButton([
				"窃魂：选择并获得一个六魂技能",
				[list, info.$createButton],
			], true)
				.set("ai", button => lib.skill.yzs_qiehun.score(button.link, get.player()))
				.forResult();
			const skill = result.links?.[0];
			if (!result.bool || !list.includes(skill) || !player.isIn() || !info.getAvailableSouls(player).includes(skill)) return;
			player.addSkill(skill);
			player.playEffectOL(info.SoulEffects[skill], trigger.player);
			player.popup(skill);
			game.log(player, "获得了技能", "#g【" + get.translation(skill) + "】");

			if (info.getAvailableSouls(player).length || game.players.length !== 2) return;
			await game.delay(0, 960); // 最后一颗灵魂飞抵后再切换武将。
			// 集齐六魂的彩蛋只替换小花所在的武将位，保留另一张武将牌。
			const from = player.name2 === "yzs_Flowey" ? player.name2 : player.name1;
			player.removeSkills(lib.skill.yzs_qiehun.derivation)
			player.maxHp = 6666;
			player.hp = 6666;
			player.update();
			await player.reinitCharacter(from, "SixSoulsFlowey_yzs");

			await player.useSkill("SSF_Nightmare_yzs_start");
		},
	},
	//校园众人
	yzs_zhapi: {
		derivation: ["yzs_jinmang", "yzs_xiaoshi", "yzs_zhanjia", "yzs_canting", "yzs_lvju", "yzs_xiangzhi"],
		locked: true,
		forced: true,
		trigger: { global: "roundStart" },
		getChoices(player) {
			// 限定技发动后会失效，仍计入收集进度。集齐后的下一轮才轮到【响指】。
			const list = lib.skill.yzs_zhapi.derivation;
			const owned = player.getSkills(null, false, false);
			const obtained = skill => player.getStorage("yzs_zhapi").includes(skill) || owned.includes(skill) || player.awakenedSkills.includes(skill);
			const choices = list.slice(0, -1).filter(skill => !obtained(skill));
			if (choices.length) return choices;
			return obtained("yzs_xiangzhi") ? [] : ["yzs_xiangzhi"];
		},
		filter(event, player) {
			return lib.skill.yzs_zhapi.getChoices(player).length > 0;
		},
		async content(event, trigger, player) {
			const skill = lib.skill.yzs_zhapi;
			const list = skill.getChoices(player);
			if (!list.length) return;
			let chosen = list[0];
			if (list.length > 1) {
				const result = await player.chooseControl(list)
					.set("prompt", "扎啤：选择获得一个限定技")
					.set("choiceList", list.map(name => "【" + get.translation(name) + "】" + get.skillInfoTranslation(name, player)))
					.set("displayIndex", false)
					.set("ai", () => {
						const { controls, player } = get.event();
						const score = lib.skill.yzs_zhapi.score;
						return controls.reduce((a, b) => score(b, player) > score(a, player) ? b : a);
					})
					.forResult();
				if (list.includes(result.control)) chosen = result.control;
			}
			if (!player.isIn()) return;
			player.markAuto("yzs_zhapi", [chosen]);
			await player.addSkills(chosen);
		},
		intro: {
			content(storage) {
				if (!storage?.length) return "尚未获得衍生技能";
				return "已获得：" + storage.map(name => "【" + get.translation(name) + "】").join("、");
			},
		},
		score(name, player) {
			switch (name) {
				case "yzs_zhanjia": return 9 - player.countCards("e") * 1.5;
				case "yzs_lvju": return 3 + player.getDamagedHp() * 2 + Math.min(3, player.countCards("h", "sha"));
				case "yzs_xiaoshi": return 2 + Math.min(6, game.filterPlayer(t => get.attitude(player, t) < 0)
					.reduce((max, t) => Math.max(max, t.countCards("h")), 0));
				case "yzs_jinmang": return 2 + Math.min(6, player.countCards("h"));
				case "yzs_canting": return lib.skill.yzs_canting.score(player);
			}
			return 0;
		},
		async replaceHand(target, name) {
			const cards = target.getCards("h");
			if (!cards.length) return;
			// 按本次实际失去的手牌数补牌，失去牌时额外获得的手牌不参与替换。
			let num = Math.ceil(cards.length / 2);
		//	game.log(cards.length,num)
			const move = target.loseToDiscardpile(cards.randomGets(num));
			await move;
			const count = move.done?.hs?.length;
			if (!count || !target.isAlive()) return;
			const replacements = Array.from({ length: count }, () => game.createCard(name, lib.suit.randomGets(), get.rand(1, 13)));
			// 已经交出手牌的角色即使在 loseAfter 触发【潜遁】，也应收到对应的新牌。
			await target.gain(replacements, "draw").set("includeOut", true);
		},
	},
	yzs_jinmang: {
		playGoldenCoil,
		limited: true,
		audio: "ext:一中杀/audio/skill:1",
		enable: "phaseUse",
		filterTarget: true,
		canSteal(card, player, target) {
			if (game.checkMod(card, player, "unchanged", "cardEnabled2", player) === false) return false;
			// 全场依次参与，只忽略距离，照常检查禁用和目标合法性。
			return player.canUse(get.autoViewAs({ name: "shunshou" }, [card]), target, false);
		},
		async content(event, trigger, player) {
			player.awakenSkill("yzs_jinmang");
			const target = event.target;
			target.playEffectOL(current => lib.skill.yzs_jinmang?.playGoldenCoil?.(current));
			await lib.skill.yzs_zhapi.replaceHand(target, "wuzhong");
			const canSteal = lib.skill.yzs_jinmang.canSteal;
			for (const current of game.filterPlayer(t => t !== target).sortBySeat(player)) {
				if (!target.isIn()) break;
				if (!current.isIn() || !current.hasCard(card => canSteal(card, current, target), "h")) continue;
				const result = await current.chooseCard("h", "金蟒：你可将一张手牌当【顺手牵羊】对" + get.translation(target) + "使用（无距离限制）")
					.set("targetx", target)
					.set("filterCard", (card, player) => lib.skill.yzs_jinmang.canSteal(card, player, get.event().targetx))
					.set("ai", card => {
						const { player, targetx } = get.event();
						const viewAs = get.autoViewAs({ name: "shunshou" }, [card]);
						if (get.effect(targetx, viewAs, player, player) <= 0) return 0;
						return 8 - get.value(card, player);
					})
					.forResult();
				if (!result.bool || !target.isIn() || !current.isIn()) continue;
				const card = result.cards?.[0];
				if (current.getCards("h").includes(card) && canSteal(card, current, target)) {
					await current.useCard({ name: "shunshou" }, [card], target);
				}
			}
		},
		ai: {
			order: 8,
			result: {
				target(player, target) {
					const hand = target.countCards("h");
					if (!hand) return 0;
					const threats = game.countPlayer(t => t !== target && t.countCards("h") > 0 &&
						get.attitude(t, target) < 0 && t.canUse({ name: "shunshou" }, target, false));
					// 优先给自己或队友留下足够的【无中生有】，避免让敌人保留大量过牌。
					if (get.attitude(player, target) < 0) return threats >= hand ? -1 : 0;
					if (target.hp <= 1 && target !== player && !target.hasSkill("yzs_canting_lock")) return 0;
					return Math.max(0, hand - threats) * (target === player ? 1.5 : 1);
				},
			},
		},
	},
	yzs_xiaoshi: {
		playDigestCircle,
		playBrownSpray,
		limited: true,
		audio: "ext:一中杀/audio/skill:1",
		enable: "phaseUse",
		filterTarget: lib.filter.notMe,
		async content(event, trigger, player) {
			player.awakenSkill("yzs_xiaoshi");
			player.playEffectOL((caster, target) => lib.skill.yzs_xiaoshi?.playDigestCircle?.(caster, target), event.target);
			event.target.addTempSkill("yzs_xiaoshi_discard", { player: "phaseAfter" });
		},
		subSkill: {
			discard: {
				charlotte: true,
				mark: true,
				marktext: "食",
				audio: "ext:一中杀/audio/skill:1",
				intro: { content: "直到你的下一个回合结束，每使用一张牌时随机弃置一张手牌或装备牌。" },
				trigger: { player: "useCard" },
				forced: true,
				filter(event, player) {
					return player.countDiscardableCards(player, "he") > 0;
				},
				async content(event, trigger, player) {
					const card = player.getDiscardableCards(player, "he").randomGet();
					if (!card) return;
					game.broadcastAll((current, side) => lib.skill.yzs_xiaoshi?.playBrownSpray?.(current, side), player, get.rand(-1, 1));
					await player.discard(card);
				},
				ai: {
					effect: {
						player(card, player) {
							if (typeof card === "string" || player.countCards("he") < 2) return;
							if (card.name !== "tao" && !get.tag(card, "save")) return [1, -0.7];
						},
					},
				},
			},
		},
		ai: {
			order: 10,
			result: {
				target(player, target) {
					if (target.hasSkill("yzs_xiaoshi_discard") || target.isTurnedOver()) return 0;
					return -1 - Math.min(5, target.countCards("h")) - target.countCards("e") * 0.5;
				},
			},
		},
	},
	yzs_zhanjia: {
		subSkill: {
			backup: {
				sub: true,
				sourceSkill:"yzs_zhanjia",
			}
		},
		playArmor,
		limited: true,
		audio: "ext:一中杀/audio/skill:1",
		enable: "phaseUse",
		equipment() {
			// findCards 默认按本局牌名表 lib.inpile 筛选，已被摸走的装备仍可选。
			return game.findCards((name, info) => info.type === "equip" && !name.startsWith("feichu_equip") &&
				get.subtypes(name).length > 0);
		},
		slots(name) {
			const combined = get.is.mountCombined();
			return [...new Set(get.subtypes(name).map(type => combined && (type === "equip3" || type === "equip4") ? "equip3_4" : type))];
		},
		onChooseToUse(event) {
			if (game.online || event.type !== "phase" || event.yzs_zhanjia) return;
			const names = lib.skill.yzs_zhanjia.equipment().filter(name => event.player.canEquip(name, true));
			event.set("yzs_zhanjia", names);
		},
		filter(event) {
			return event.yzs_zhanjia?.length > 0;
		},
		chooseButton: {
			dialog(event, player) {
				const dialog = ui.create.dialog("战甲：每种可用装备栏各选择一张装备牌", "hidden");
				const groups = new Map();
				for (const name of event.yzs_zhanjia) {
					const type = lib.skill.yzs_zhanjia.slots(name)[0];
					if (!groups.has(type)) groups.set(type, []);
					groups.get(type).push(name);
				}
				for (const type of [...groups.keys()].sort()) {
					dialog.addText(type === "equip3_4" ? "坐骑" : get.translation(type), true);
					dialog.add([groups.get(type), "vcard"]);
				}
				return dialog;
			},
			select: [1, Infinity],
			filter(button) {
				const { slots } = lib.skill.yzs_zhanjia;
				const types = slots(button.link[2]);
				return !ui.selected.buttons.some(other => slots(other.link[2]).some(type => types.includes(type)));
			},
			filterOk() {
				// 多栏装备一次占用多个栏位，选到没有可补充的装备为止。
				return ui.selected.buttons.length > 0 && !get.event().dialog.buttons.some(lib.skill.yzs_zhanjia.chooseButton.filter);
			},
			check(button) {
				return Math.max(0.1, get.equipValue({ name: button.link[2] }, get.player()) || 0);
			},
			backup(links) {
				return {
					audio:"yzs_zhanjia",
					names: links.map(link => link[2]),
					filterCard: () => false,
					selectCard: -1,
					async content(event, trigger, player) {
						const { names } = get.info(event.name);
						player.awakenSkill("yzs_zhanjia");
						player.playEffectOL(current => lib.skill.yzs_zhanjia?.playArmor?.(current));
						for (const name of names) {
							if (!player.isIn()) break;
							if (player.canEquip(name, true)) await player.equip(game.createCard(name));
						}
					},
				};
			},
			prompt(links) {
				return "战甲：装备" + links.map(link => "【" + get.translation(link[2]) + "】").join("、");
			},
		},
		ai: { order: 11, result: { player: 3 } },
	},
	yzs_canting: {
		limited: true,
		enable: ["chooseToUse", "chooseToRespond"],
		filter(event, player) {
			let evt = event.getParent();
			if (evt.name != "phaseUse" && evt.name != "_save") return false;
			if (event.responded) return false;
			return lib.skill.yzs_canting.clickableFilter(player);
		},
		init(player, skill) {
			player.storage[skill] ??= false;
			game.broadcastAll(current => current.yzs_InitShunfaji("yzs_canting"), player);
		},
		onremove(player) {
			game.broadcastAll(current => {
				for (const button of current.node.yzs_shunfajiButtons || []) {
					if (button.innerHTML === get.translation("yzs_canting")) button.delete();
				}
			}, player);
		},
		clickable(player) {
			player.yzs_UseShunfaji("yzs_canting");
		},
		clickableFilter(player) {
			return player.isIn() && !player.awakenedSkills.includes("yzs_canting") &&
				game.hasPlayer(t => t.countCards("h") > 0);
		},
		async clickableContent(event, trigger, player) {
			const result = await player.chooseBool(get.prompt2("yzs_canting"))
				.set("ai", () => lib.skill.yzs_canting.score(get.player()) > 0)
				.forResult();
			if (result.bool && lib.skill.yzs_canting.clickableFilter(player)) await player.useSkill("yzs_canting");
		},
		async content(event, trigger, player) {
			player.awakenSkill("yzs_canting");
			game.broadcastAll(
				() => {
					game.yzs_playAudio("ext:一中杀/audio/skill/yzs_canting1.mp3");
				},
			);
			player.$fullscreenpop("领域展开", "fire")
			setTimeout(() => {
				player.$fullscreenpop("6 7 餐厅", "fire")
			}, 1500)
			game.broadcastAll(function (current) {
				_status.tempMusic = `ext:一中杀/audio/FUNK MANDALA.mp3`;
				game.yzs_playBackgroundMusic();

				game.yzs_setMusicBackground("/extension/一中杀/image/background/yzs_canting.jpg");

				game.yzs_onBackgroundMusicEnd(() => {
					delete _status.tempMusic;
					game.yzs_playBackgroundMusic();

				}, { once: true });
			}, player);
			await new Promise(r => setTimeout(r, 4000))
			game.broadcastAll(
				() => {
					game.yzs_playAudio("ext:一中杀/audio/skill/yzs_canting2.mp3");
				},
			);
			player.$fullscreenpop("欢迎来到 6 7 餐厅", "fire")
			setTimeout(() => {
				player.$fullscreenpop("你必须吃完这些东西", "fire")
				game.broadcastAll(
					() => {
						game.yzs_playAudio("ext:一中杀/audio/skill/yzs_canting3.mp3");
					},
				);
			}, 2000)
			const targets = game.filterPlayer().sortBySeat(player);
			for (const target of targets) {
				if (target.isIn()) await lib.skill.yzs_zhapi.replaceHand(target, "yzs_shit");
			}
			for (const target of targets) {
				if (target.isAlive() && lib.skill.yzs_canting_lock.hasShit(target)) target.addSkill("yzs_canting_lock");
			}
		},
		score(player) {
			let score = 0;
			for (const target of game.filterPlayer()) {
				const count = target.countCards("h", card => card.name !== "yzs_shit");
				if (!count) continue;
				const value = count + (target.hp <= 1 ? 2 : 0);
				score -= (target === player ? 1.5 : Math.sign(get.attitude(player, target))) * value;
			}
			return score;
		},
		ai: { order: 1, result: { player: player => lib.skill.yzs_canting.score(player) } },
		subSkill: {
			lock: {
				charlotte: true,
				mark: true,
				marktext: "翔",
				intro: { content: "手牌中仍有【翔】时，只能使用【翔】，不能使用或打出其他牌。" },
				init() {
					// 【翔】原本没有用牌 AI。被封锁时优先使用它，以便尽快恢复行动。
					lib.card.yzs_shit.ai ??= {
						order: 12, value: -1, useful: -1,
						result: { target: (player, target) => target.hasSkill("yzs_canting_lock") ? 2 : 0 },
					};
				},
				hasShit(player) {
					return player.hasCard(card => card.name === "yzs_shit", "h");
				},
				mod: {
					cardEnabled(card, player) {
						if (card.name !== "yzs_shit" && lib.skill.yzs_canting_lock.hasShit(player)) return false;
					},
					cardEnabled2(card, player) {
						if (card.name !== "yzs_shit" && lib.skill.yzs_canting_lock.hasShit(player)) return false;
					},
					cardRespondable(card, player) {
						if (card.name !== "yzs_shit" && lib.skill.yzs_canting_lock.hasShit(player)) return false;
					},
					cardSavable(card, player) {
						if (lib.skill.yzs_canting_lock.hasShit(player)) return false;
					},
				},
				trigger: {
					player: "loseAfter",
					global: ["equipAfter", "addJudgeAfter", "gainAfter", "loseAsyncAfter", "addToExpansionAfter"],
				},
				forced: true,
				popup: false,
				firstDo: true,
				filter(event, player) {
					return !lib.skill.yzs_canting_lock.hasShit(player);
				},
				async content(event, trigger, player) {
					player.removeSkill("yzs_canting_lock");
				},
			},
		},
	},
	yzs_lvju: {
		playGreenRoar,
		limited: true,
		enable: "phaseUse",
		async content(event, trigger, player) {
			player.awakenSkill("yzs_lvju");
			player.playEffectOL(current => lib.skill.yzs_lvju?.playGreenRoar?.(current));
			const num = player.getDamagedHp();
			player.addTempSkill("yzs_lvju_buff");
			if (num > 0) {
				player.addMark("yzs_lvju_buff", num, false);
				await player.draw(num);
			}
		},
		subSkill: {
			buff: {
				charlotte: true,
				mark: true,
				marktext: "巨",
				onremove: true,
				intro: {
					content(storage, player) {
						return "本回合造成的伤害+1，出【杀】次数+" + player.countMark("yzs_lvju_buff");
					},
				},
				mod: {
					cardUsable(card, player, num) {
						if (card.name === "sha") return num + player.countMark("yzs_lvju_buff");
					},
				},
				trigger: { source: "damageBegin1" },
				forced: true,
				popup: false,
				async content(event, trigger, player) {
					trigger.num++;
				},
			},
		},
		ai: {
			order: 10,
			result: {
				player(player) {
					const lost = player.getDamagedHp();
					const damage = player.countCards("hs", card => get.tag(card, "damage") && player.hasValueTarget(card));
					return lost >= 2 || damage ? lost + damage : 0;
				},
			},
		},
	},
	yzs_xiangzhi: {
		playSnap, snapDelay,
		audio: "ext:一中杀/audio/skill:1",
		limited: true,
		enable: "phaseUse",
		forceDie: true,
		async content(event, trigger, player) {
			player.awakenSkill("yzs_xiangzhi");
			// 每名其他角色独立判定，先确定名单，逐个结算死亡后再处理自己。
			const victims = game.filterPlayer(t => t !== player).sortBySeat(player).filter(() => get.rand(2) === 0);
			// 受影响的角色按座次逐一灰化，最后是发动者。死亡结算沿用同一份名单。
			player.playEffectOL((caster, ...targets) => lib.skill.yzs_xiangzhi?.playSnap?.(caster, targets), ...victims);
			await new Promise(resolve => setTimeout(resolve, lib.skill.yzs_xiangzhi.snapDelay(victims.length + 1)));
			for (const target of victims) {
				if (target.isIn()) await target.die();
			}
			if (player.isAlive()) await player.die();
		},
		ai: {
			order: 0.5,
			result: {
				player(player) {
					// 自己必死。保住主公，避免赔上优势局，只在己方形势危急时尝试。
					if (player.hp > 1 || player === game.zhu || player.identity === "nei") return 0;
					if (game.zhu?.isIn() && get.attitude(player, game.zhu) > 0) return 0;
					const enemies = game.countPlayer(t => t !== player && get.attitude(player, t) < 0);
					const allies = game.countPlayer(t => t !== player && get.attitude(player, t) > 0);
					if (get.mode() === "identity" && player.identity === "fan" && game.zhu?.isIn()) {
						return enemies >= allies + 1 ? 1 : 0;
					}
					return allies && enemies > allies + 2 ? 1 : 0;
				},
			},
		},
	},
}
export default skills;
