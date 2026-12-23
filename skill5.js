import {
	lib,
	game,
	ui,
	get,
	ai,
	_status
} from "../../noname.js";
/** @type { importCharacterConfig['skill'] } */
const skills = {
	//愚人节希儿
	Foolshuangsheng_yzs: {
		mark: true,
		marktext: "<span style=\"text-decoration: line-through;\">双生</span>",
		markimage: 'extension/一中杀/image/shuangsheng_yzs.png',
		intro: {
			name: "双生",
			content: function (storage, player) {
				let str = ``;
				if (player.countMark("Foolshuangsheng_yzs_shengling") < 2) str += `当前有${2 - player.countMark("Foolshuangsheng_yzs_shengling")}个生灵处于“量子态”<br>`
				if (player.storage.twins.life.dead) str += `“生”形态处于“量子态”<br>`;
				if (player.storage.twins.death.dead) str += `“死”形态处于“量子态”<br>`;
				str += `当前sp值：` + player.countMark("Foolshuangsheng_yzs");
				return str
			},
		},
		derivation: ["Foolyanmie_yzs"],
		group: ["Foolshuangsheng_yzs_damage", "Foolshuangsheng_yzs_change", "Foolshuangsheng_yzs_cost"],
		subSkill: {
			damage: {
				forced: true,
				priority: -2,
				trigger: {
					player: "damageBegin2"
				},
				async content(event, trigger, player) {
					let ask = player.countMark("Foolshuangsheng_yzs_shengling") > 0 ? await player.chooseBool(`当你受到伤害时，你可改为令一个未进入[量子态]的生灵进入[量子态]并摸一张牌且回复一点sp<br>否则使当前人物进入[量子态]然后摸一张牌并切换至另一人物`)
						.set("ai", () => {
							return _status.event.bool;
						})
						.set(
							"bool",
							(function () {
								return true;
							})()
						)
						.forResult() : { bool: false };
					if (ask.bool) {
						trigger.cancel()
						player.removeMark("Foolshuangsheng_yzs_shengling", 1, false);
						await player.draw();
						if (player.countMark("Foolshuangsheng_yzs") < 7) player.addMark("Foolshuangsheng_yzs", 1, false)
					} else {
						trigger.cancel()
						await player.draw();
						player.storage.status_avatar.dead = true;
						if (player.storage.twins.life.dead && player.storage.twins.death.dead) await player.die(trigger.reason);
						player.markSkill("twins")
						await player.turnOver();
					}
				},
			},
			change: {
				popup: false,
				firstDo: true,
				locked: true,
				forced: true,
				forceunique: true,
				audio: "Undying_yzs",
				charlotte: true,
				trigger: {
					player: "turnOverBefore",
				},
				filter: function (event, player) {
					return !player.isTurnedOver();
				},
				async content(event, trigger, player) {
					trigger.cancel();
					if (player.storage.status_avatar == player.storage.twins.life) {
						player.storage.status_avatar = player.storage.twins.death;
						player.markSkill("status_avatar");
						player.markSkill("Foolshuangsheng_yzs")
						player.removeTip("Foolchuangsheng_yzs");
						await player.removeSkill("Foolchuangsheng_yzs");
						await player.addSkill("Foolyanmie_yzs");
						if (player.storage.xierlast_used) {
							player.addTip("Foolyanmie_yzs", "湮灭 ≤" + player.storage.xierlast_used, false);
						}
						game.broadcastAll(function (current) {
							if (current.node.avatar) game.yzs_setBackgroundImage(current.node.avatar, "extension/一中杀/image/Seele_Vollerei2_yzs.png");
						}, player)
					} else {
						player.storage.status_avatar = player.storage.twins.life;
						player.markSkill("status_avatar");
						player.removeTip("Foolyanmie_yzs");
						await player.removeSkill("Foolyanmie_yzs");
						await player.addSkill("Foolchuangsheng_yzs");
						if (player.storage.xierlast_used) {
							player.addTip("Foolchuangsheng_yzs", "创生 ≥" + player.storage.xierlast_used, false);
						}
						game.broadcastAll(function (current) {
							if (current.node.avatar) game.yzs_setBackgroundImage(current.node.avatar, "extension/一中杀/image/Seele_Vollerei_yzs.png");
						}, player)
					}
					game.broadcastAll(function (current) {
						//旋转函数
						var playerNode = current.style;
						if (playerNode) {

							playerNode.transition = 'transform 0.8s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
							playerNode.transform = 'rotateY(720deg) rotateX(15deg) scale(1.15)';
							playerNode.transformStyle = 'preserve-3d';

							setTimeout(function () {
								playerNode.transition = 'transform 1s ease';
								playerNode.transform = '';
							}, 800);
						}
					}, player)
				},
				sub: true,
				sourceSkill: "Foolshuangsheng_yzs",
			},
			cost: {
				charlotte: true,
				forced: true,
				trigger: { player: "phaseBegin" },
				priority: 114,
				filter(event, player) {
					return player.storage.status_avatar.dead;
				},
				async content(event, trigger, player) {
					player.setMark("Foolshuangsheng_yzs", 3, false)
					const evt = event.getParent("phase", true);
					if (evt?.player == player) {
						game.log(player, "结束了回合");
						evt.num = evt.phaseList.length;
						evt.goto(11);
					}
				}
			},
		},
		locked: true,
		charlotte: true,
		unique: true,
		init: function (player, skill) {
			if (!player.storage.twins) {
				player.storage.twins = {
					life: {
						dead: false,
					},
					death: {
						dead: false,
					}
				};
				player.markSkill("twins");
			}
			if (!player.storage.xierlast_used) {
				player.storage.xierlast_used = 0;
				player.markSkill("xierlast_used");
			}
			if (!player.storage.status_avatar) {
				player.storage.status_avatar = player.storage.twins.life;
				player.markSkill("status_avatar");
			}
			player.markSkill("Foolshuangsheng_yzs")
		},
		trigger: {
			global: "phaseBefore",
			player: "enterGame",
		},
		forced: true,
		filter(event, player) {
			return (event.name != "phase" || game.phaseNumber == 0);
		},
		async content(event, trigger, player) {
			player.setMark("Foolshuangsheng_yzs", 3, false)
			player.setMark("Foolshuangsheng_yzs_shengling", 2, false)
		},
		mod: {
			aiValue(player, card, num) {
				if (card.name === "tao") {
					return num / 10;
				}
			},
		}
	},
	Foolchuangsheng_yzs: {
		group: ["Foolchuangsheng_yzs_change"],
		subSkill: {
			used: {
				charlotte: true,
				onremove: true,
				"skill_id": "Foolchuangsheng_yzs_used",
				sub: true,
				sourceSkill: "Foolchuangsheng_yzs",
				"_priority": 0,
			},
			change: {
				enable: "phaseUse",
				filter(event, player) {
					if (player.countMark("Foolchuangsheng_yzs_used") + player.countMark("Foolyanmie_yzs_used") >= 2) return false;
					return player.getCards("h", { name: "shan" }).length
				},
				filterCard: {
					name: "shan",
				},
				check(card) {
					return 9 - get.value(card);
				},
				ai: {
					order: 5,
					result: {
						player(player) {
							const last = player.storage.xierlast_used;
							if (!last || player.storage.twins.death.dead) return 0;
							if (!player.countMark("Foolshuangsheng_yzs_shengling") && player.countCards("h", "shan") <= 1) return 0;
							const cards = player.getCards("h", card => get.name(card, player) != "shan" && player.hasValueTarget(card));
							return cards.reduce((sum, card) => sum + Math.sign(last - get.number(card, player) || 0), 0) - 0.5;
						},
					},
				},
				async content(event, trigger, player) {
					player.addTempSkill("Foolchuangsheng_yzs_used", { player: "phaseUseAfter" })
					player.addMark("Foolchuangsheng_yzs_used", 1, false)
					await player.turnOver();
				},
			}
		},
		direct: true,
		popup: true,
		trigger: {
			player: "useCard",
		},
		getLastUsed(player, event) {
			var history = player.getAllHistory("useCard");
			var index;
			if (event) {
				index = history.indexOf(event) - 1;
			} else {
				index = history.length - 1;
			}
			if (index >= 0) {
				return history[index];
			}
			return false;
		},
		filter(event, player) {
			player.addTip("Foolchuangsheng_yzs", "创生 ≥" + get.number(event.card), false);
			player.storage.xierlast_used = get.number(event.card);
			player.markSkill("xierlast_used");
			var evt = lib.skill.chuangsheng_yzs.getLastUsed(player, event);
			if (!evt || !evt.card) {
				return false;
			}
			return event.card && event.card.number >= evt.card.number;
		},
		async content(event, trigger, player) {
			if (trigger.addCount !== false) {
				trigger.addCount = false;
				trigger.player.getStat("card")[trigger.card.name]--;
			}
			await player.draw();
			await player.chooseToDiscard("h", 1, true)
		},
		mod: {
			aiOrder(player, card, num) {
				if (typeof card == "object") {
					const last = player.storage.xierlast_used;
					const next = get.number(card, player);
					if (last && next >= last) return num + 5 - (next - last) / 4;
				}
			},
			targetInRange: function (card) {
				const player = get.player();
				if (card && card.number >= player.storage.xierlast_used) return true;
			},
			cardUsable: function (card, num) {
				const player = get.player();
				if (card && card.number >= player.storage.xierlast_used) return Infinity;
			},
		},
	},
	Foolyanmie_yzs: {
		group: ["Foolyanmie_yzs_change"],
		subSkill: {
			used: {
				charlotte: true,
				onremove: true,
				"skill_id": "Foolyanmie_yzs_used",
				sub: true,
				sourceSkill: "Foolyanmie_yzs",
				"_priority": 0,
			},
			change: {
				enable: "phaseUse",
				filter(event, player) {
					if (player.countMark("Foolchuangsheng_yzs_used") + player.countMark("Foolyanmie_yzs_used") >= 2) return false;
					return player.getCards("h", { name: "shan" }).length
				},
				filterCard: {
					name: "shan",
				},
				check(card) {
					return 9 - get.value(card);
				},
				ai: {
					order: 5,
					result: {
						player(player) {
							const last = player.storage.xierlast_used;
							if (!last || player.storage.twins.life.dead) return 0;
							if (!player.countMark("Foolshuangsheng_yzs_shengling") && player.countCards("h", "shan") <= 1) return 0;
							const cards = player.getCards("h", card => get.name(card, player) != "shan" && player.hasValueTarget(card));
							return cards.reduce((sum, card) => sum + Math.sign(get.number(card, player) - last || 0), 0) - 0.5;
						},
					},
				},
				async content(event, trigger, player) {
					player.addTempSkill("Foolyanmie_yzs_used", { player: "phaseUseAfter" })
					player.addMark("Foolyanmie_yzs", 1, false)
					await player.turnOver();
				},
			}
		},
		direct: true,
		popup: true,
		trigger: {
			player: "useCard",
		},
		filter(event, player) {
			player.addTip("Foolyanmie_yzs", "湮灭 ≤" + get.number(event.card), false);
			player.storage.xierlast_used = get.number(event.card);
			player.markSkill("xierlast_used");
			var evt = lib.skill.chuangsheng_yzs.getLastUsed(player, event);
			if (!evt || !evt.card) {
				return false;
			}
			return event.card && event.card.number <= evt.card.number;
		},
		async content(event, trigger, player) {
			if (trigger.addCount !== false) {
				trigger.addCount = false;
				trigger.player.getStat("card")[trigger.card.name]--;
			}
			await player.draw();
			await player.chooseToDiscard("h", 1, true)
		},
		mod: {
			aiOrder(player, card, num) {
				if (typeof card == "object") {
					const last = player.storage.xierlast_used;
					const next = get.number(card, player);
					if (last && next && next <= last) return num + 5 - (last - next) / 4;
				}
			},
			targetInRange: function (card) {
				const player = get.player();
				if (card && card.number <= player.storage.xierlast_used) return true;
			},
			cardUsable: function (card, num) {
				const player = get.player();
				if (card && card.number <= player.storage.xierlast_used) return Infinity;
			},
		},
	},
	Foolxieshengzhijing_yzs: {
		nobracket: true,
		locked: true,
		group: ["Foolxieshengzhijing_yzs_damage", "Foolxieshengzhijing_yzs_sp"],
		subSkill: {
			damage: {
				priority: -1,
				trigger: {
					player: "damageBegin2"
				},
				filter(event, player) {
					return player.countCards("h") >= 2;
				},
				async cost(event, trigger, player) {
					event.result = player.countCards("h") >= 2 ? await player.chooseToDiscard(2, false, "h")
						.set("prompt", `是否发动【撷生之境】`)
						.set("prompt2", `你可在受到伤害时弃置两张手牌抵挡之，若弃置手牌中有[闪]，则恢复一点sp`)
						.set("incoming", trigger.num)
						.set("ai", card => {
							const player = get.player();
							const strong = get.event().incoming > 1 || !player.countMark("Foolshuangsheng_yzs_shengling");
							const sp = get.name(card, player) == "shan" && !ui.selected.cards.some(c => get.name(c, player) == "shan");
							return (strong ? 12 : 5) + (sp ? 2 : 0) - get.value(card, player);
						})
						.set("chooseonly", true)
						.forResult() : { bool: false };
				},
				async content(event, trigger, player) {
					let bool = event.cards.some(card => get.name(card, player) == "shan");
					await player.modedDiscard(event.cards);
					trigger.cancel();
					if (bool && player.countMark("Foolshuangsheng_yzs") < 7) {
						player.addMark("Foolshuangsheng_yzs", 1, false)
					}
				},
			},
			sp: {
				locked: true,
				forced: true,
				trigger: {
					source: ["damageSource", "dying"]
				},
				filter(event, player) { return player.countMark("Foolshuangsheng_yzs") < 7 },
				async content(event, trigger, player) {
					if (player.countMark("Foolshuangsheng_yzs") < 7) player.addMark("Foolshuangsheng_yzs", 1, false)
				}
			},
		},
	},
	Foolniworuyi_yzs: {
		nobracket: true,
		locked: true,
		group: ["Foolniworuyi_yzs_renew", "Foolniworuyi_yzs_hujia", "Foolniworuyi_yzs_use"],
		subSkill: {
			backup: {
				audio: "Foolniworuyi_yzs",
				sub: true,
				sourceSkill: "Foolniworuyi_yzs",
			},
			use: {
				name: `你我如一(印牌)`,
				enable: "chooseToUse",
				filter(event, player) {
					if (_status.currentPhase != player) return false;
					if (!player.countCards("h", card => card.hasGaintag("visible_Foolniworuyi_yzs_hujia"))) {
						return false;
					}
					return get
						.inpileVCardList(info => {
							return true
						})
						.some(card => event.filterCard(get.autoViewAs({ name: card[2], nature: card[3] }, "unsure"), player, event));
				},
				chooseButton: {
					dialog(event, player) {
						const list = get
							.inpileVCardList(info => {
								return true
							})
							.filter(card => event.filterCard(get.autoViewAs({ name: card[2], nature: card[3] }, "unsure"), player, event));
						return ui.create.dialog("你我如一", [list, "vcard"]);
					},
					check(button) {
						if (get.event().getParent().type != "phase") {
							return 1;
						}
						return get.event().player.getUseValue({
							name: button.link[2],
							nature: button.link[3],
						});
					},
					backup(links, player) {
						return {
							filterCard(card, player) {
								return card.hasGaintag("visible_Foolniworuyi_yzs_hujia")
							},
							selectCard: 1,
							popname: true,
							viewAs: {
								name: links[0][2],
								nature: links[0][3],
							},
							check(card) {
								return 12 - get.value(card, get.player());
							},
							log: false,
							position: "h",
						};
					},
					prompt(links, player) {
						//花色各不相同的
						let prompt = `将1张手牌当作${get.translation(links[0][3] || "")}【${get.translation(links[0][2])}】使用`
						return `###${prompt}<br>`;
					},
				},
				hiddenCard(player, name) {
					if (_status.currentPhase != player) return false;
					if (!player.countCards("h", card => card.hasGaintag("visible_Foolniworuyi_yzs_hujia"))) {
						return false;
					}
					return lib.inpile.includes(name);
				},
				ai: {
					save: true,
					respondSha: true,
					respondShan: true,
					skillTagFilter(player, tag, arg) {
						if (!player.countCards("h", card => card.hasGaintag("visible_Foolniworuyi_yzs_hujia")) || player.isTempBanned("Foolniworuyi_yzs")) {
							return false;
						}
						return true;
					},
					order: 4,
					result: {
						player(player) {
							return 2
						},
					},
					threaten: 1.9,
				},
			},
			renew: {
				trigger: {
					global: "phaseAfter",
				},
				filter(event, player) {
					//	if (event.skill) return false;
					return player.countMark("Foolniworuyi_yzs_used");
				},
				locked: true,
				forced: true,
				popup: false,
				firstDo: true,
				async content(event, trigger, player) {
					player.clearMark("Foolniworuyi_yzs_used", false);
				}
			},
			hujia: {
				enable: "phaseUse",
				filter(event, player) {
					return player.countMark("Foolshuangsheng_yzs") >= 6;
				},
				async content(event, trigger, player) {
					player.removeMark("Foolshuangsheng_yzs", 6, false)
					if (lib.config.background_audio) {
						game.yzs_playAudio("effect", "recover");
					}
					game.broadcast(function () {
						if (lib.config.background_audio) {
							game.yzs_playAudio("effect", "recover");
						}
					});
					player.setMark("Foolshuangsheng_yzs_shengling", 2, false)
					player.storage.twins.life.dead = false;
					player.storage.twins.death.dead = false;
					player.markSkill("twins");
					await player.draw().gaintag.add("visible_Foolniworuyi_yzs_hujia");

				},
				mod: {
					cardname(card, player, name) {
						if (card.hasGaintag("visible_Foolniworuyi_yzs_hujia")) return "shan"
					},
				},
				ai: {
					order: 4,
					result: {
						player(player) {
							let v = 0;
							if (player.storage.twins.life.dead) v++;
							if (player.storage.twins.death.dead) v++;
							v += 2 - player.countMark("Foolshuangsheng_yzs_shengling");
							return v >= 2 || player.storage.twins.life.dead || player.storage.twins.death.dead ? v : 0;
						}
					}
				}
			}
		},
		prompt2: "消耗三点sp，切换当前人物，并将手牌补充至4。每回合限一次",
		init: function (player, skill) {
			player.yzs_InitShunfaji(skill);
		},
		onremove(player, skill) {
			if (player.node.yzs_shunfajiButtons) {
				player.node.yzs_shunfajiButtons.forEach(btn => { if (btn.innerHTML == get.translation(skill)) btn.delete() });
			}
		},
		clickable: function (player) {
			player.yzs_UseShunfaji("Foolniworuyi_yzs");
		},
		clickableFilter: function (player) {
			return player.countMark("Foolshuangsheng_yzs") > 2 && !player.countMark("Foolniworuyi_yzs_used");
		},
		clickableContent: async function (event, trigger, player) {
			let result = await player.chooseBool(`是否发动【你我如一】?<br>消耗三点sp，切换当前人物，并将手牌补充至4。每回合限一次`)
				.set("ai", () => lib.skill.Foolniworuyi_yzs.ai.result.player(get.player()) > 0)
				.forResult();
			if (!result.bool) return;
			await player.useSkill("Foolniworuyi_yzs")
		},
		hiddenCard: function (player, name) {
			return name == 'jiu' || name == "tao" || name == "sha" || name == "shan";
		},
		enable: ["chooseToUse", "chooseToRespond"],
		filter(event, player) {
			let evt = event.getParent();
			if (evt.name != "phaseUse" && evt.name != "_save") return false;
			if (event.responded) return false;
			return player.countMark("Foolshuangsheng_yzs") > 2 && !player.countMark("Foolniworuyi_yzs_used");
		},
		async content(event, trigger, player) {
			player.removeMark("Foolshuangsheng_yzs", 3, false)
			player.addMark("Foolniworuyi_yzs_used", 1, false)
			await player.turnOver();
			if (player.countCards("h") < 4) await player.draw(4 - player.countCards("h"))
			const evt = event.getParent(2);
			if (evt.name == "chooseToUse") {
				evt.goto(0);
				delete evt.openskilldialog;
			}
		},
		ai: {
			order: 2,
			result: {
				player(player) {
					const { twins, status_avatar } = player.storage;
					if ((status_avatar == twins.life ? twins.death : twins.life).dead) return 0;
					if (player.countMark("Foolshuangsheng_yzs") >= 6 && !player.countMark("Foolshuangsheng_yzs_shengling")) return 0;
					return 4 - player.countCards("h");
				}
			}
		}
	},
	//贪欲
	InvisibleHand_yzs: {
		change(num) {
			if (typeof num != "number") return;
			if (typeof _status.LilyPrice != "number") _status.LilyPrice = 2;
			let price = _status.LilyPrice;
			if (price + num > 5) num = 5 - price;
			if (price + num < 0) num = -price;
			price += num;
			game.broadcastAll((price, change) => {
				_status.LilyPrice = price;
				_status.LilyPrice_change = change;
			}, price, num)
			for (let player of game.filterPlayer()) {
				player.markSkill("InvisibleHand_yzs")
			}
		},
		group: ["InvisibleHand_yzs_start", "InvisibleHand_yzs_discard", "InvisibleHand_yzs_use"],
		subSkill: {
			start: {
				trigger: {
					global: "phaseBefore",
					player: "enterGame",
				},
				popup: false,
				forced: true,
				filter(event, player) {
					return (event.name != "phase" || game.phaseNumber == 0);
				},
				async content(event, trigger, player) {
					lib.skill.InvisibleHand_yzs.change(0);
				}
			},
			discard: {
				trigger: {
					player: "loseAfter",
					global: "loseAsyncAfter",
				},
				filter(event, player) {
					return true;
				},
				async cost(event, trigger, player) {
					if (!trigger.cards || !trigger.cards.length) return false;
					if (trigger.type != "discard" || trigger.player.isDead()) return false;
					if ((trigger.discarder && trigger.discarder != player) || trigger.getParent(2).player != trigger.player) return false;
					if (!trigger.getl(trigger.player).hs.length) return false;
					let cards = trigger.cards.filter(card => trigger.getl(trigger.player).hs.includes(card));
					let change = 0;
					for (let card of cards) {
						if (get.color(card, player) == "red") change++;
						else if (get.color(card, player) == "black") change--;
					}
					event.result = {
						bool: change != 0,
						cost_data: change,
					}
				},
				async content(event, trigger, player) {
					lib.skill.InvisibleHand_yzs.change(event.cost_data);
				},
			},
			use: {
				forced: true,
				trigger: {
					player: "useCard2",
				},
				filter(event, player) {
					if (!event.card) return false;
					if (!["red", "black"].includes(get.color(event.card, player))) return false;
					if (!event.getParent()) return false;
					return event.getParent().name == "chooseToUse";
				},
				async content(event, trigger, player) {
					let change = 0;
					if (get.color(trigger.card, player) == "red") {
						change = 1;
					} else if (get.color(trigger.card, player) == "black") {
						change = -1;
					}
					lib.skill.InvisibleHand_yzs.change(change);
				},
			},
		},
		mark: true,
		marktext: "市",
		intro: {
			markcount(storage) {
				let price = typeof _status.LilyPrice == "number" ? _status.LilyPrice : 2
				return price
			},
			mark(dialog, content, player) {
				let price = typeof _status.LilyPrice == "number" ? _status.LilyPrice : 2
				let str = `当前市价为：${price} `
				if (_status.LilyPrice_change) {
					if (_status.LilyPrice_change > 0) {
						str += `<font color="#f93838">+${_status.LilyPrice_change}</font>`;
					} else if (_status.LilyPrice_change < 0) {
						str += `<font color="#bef750">-${-_status.LilyPrice_change}</font>`;
					}
				}
				dialog.addText(str);
			},
		},
		nobracket: true,
		locked: true,
		trigger: {
			player: "phaseDrawBegin"
		},
		prompt2: `摸牌阶段，你可改为摸5张牌并弃4张手牌`,
		check(event, player) {
			const cheap = player.countCards("h", card => get.value(card, player) < 5);
			return event.num <= 1 || cheap >= 2 * (event.num - 1);
		},
		async content(event, trigger, player) {
			trigger.cancel();
			await player.draw(5);
			await player.chooseToDiscard(4, true)
				.set("ReminderNotice_yzs", true);
		}
	},
	FreeMarket_yzs: {
		BuyIn(player, isTemp) {
			if (lib.skill.FreeMarket_yzs.getGoods(player).length >= 3) return;
			let id = Math.random().toString(36).slice(-8);
			player.markAuto("FreeMarket_yzs", id)
			if (isTemp) {
				player.addTempSkill("FreeMarket_yzs_temp")
				player.markAuto("FreeMarket_yzs_temp", id)
			}
		},
		getGoods(player) {
			if (!player.storage.FreeMarket_yzs) player.storage.FreeMarket_yzs = [];
			return player.storage.FreeMarket_yzs;
		},
		getAvailableGoods(player) {
			if (!player.storage.FreeMarket_yzs) player.storage.FreeMarket_yzs = [];
			let goods = player.storage.FreeMarket_yzs.filter(i => !player.storage.FreeMarket_yzs.FreeMarket_yzs_temp || !player.storage.FreeMarket_yzs.FreeMarket_yzs_temp.includes(i));
			return goods;
		},
		async sell(player, event) {
			let goods = lib.skill.FreeMarket_yzs.getAvailableGoods(player);
			if (!goods) return false;
			let sell = goods.randomGet();
			player.storage.FreeMarket_yzs.remove(sell);
			if (player.storage.FreeMarket_yzs.length) player.markSkill("FreeMarket_yzs");
			else player.unmarkSkill("FreeMarket_yzs");
			return true;
		},
		marktext: `<font color="#f9be4d">货</font>`,
		intro: {
			markcount: "storage",
			mark(dialog, content, player) {
				let num = lib.skill.FreeMarket_yzs.getGoods(player).length
				dialog.addText(`当前有${num}/3枚【货】`);
			},
		},
		init(player, skill) {
			game.addGlobalSkill("FreeMarket_yzs_sell", player)
		},
		group: ["FreeMarket_yzs_buy"],
		subSkill: {
			temp: {
				charlotte: true,
				onremove: true,
				"skill_id": "FreeMarket_yzs_temp",
				sub: true,
				sourceSkill: "FreeMarket_yzs",
				"_priority": 0,
			},
			buy: {
				name: "买入",
				enable: "phaseUse",
				usable: 1,
				filter(event, player) {
					let price = typeof _status.LilyPrice == "number" ? _status.LilyPrice : 2;
					if (player.countCards("h") < price) return false;
					if (player.storage.FreeMarket_yzs?.length && player.storage.FreeMarket_yzs.length >= 3) return false;
					return true;
				},
				prompt(event, player) {
					let num = player.storage.FreeMarket_yzs ? player.storage.FreeMarket_yzs.length : 0;
					let price = typeof _status.LilyPrice == "number" ? _status.LilyPrice : 2;
					return `出牌阶段限1次：你弃<font color="#f9be4d">${price}</font>张手牌并获得1枚<font color="#f9be4d">【货】</font>，上限为3<br>当前有${num}枚`
				},
				check(card) {
					return 7 - get.value(card, get.player());
				},
				filterCard(card) {
					return true
				},
				position: "h",
				selectCard() {
					let price = typeof _status.LilyPrice == "number" ? _status.LilyPrice : 2;
					return price
				},
				discard: false,
				lose: false,
				delay: false,
				async content(event, trigger, player) {
					await player.modedDiscard(event.cards);
					game.broadcastAll(function (damageAudioInfo) {
						if (lib.config.background_audio) {
							game.yzs_playAudio(damageAudioInfo);
						}
					}, "effect/coin_cost.mp3");
					lib.skill.FreeMarket_yzs.BuyIn(player);
				},
				ai: {
					order(item, player) {
						let price = typeof _status.LilyPrice == "number" ? _status.LilyPrice : 2;
						if (price == 0) return 114;
						return get.order({ name: "sha" }) - 0.1;
					},
					result: {
						player(player) {
							let price = typeof _status.LilyPrice == "number" ? _status.LilyPrice : 2;
							const cheap = player.countCards("h", c => get.value(c, player) < 4);
							return price <= 1 ? 2 - price : price == 2 && cheap >= 2 ? 0.5 : 0;
						},
					},
				},
			},
			sell: {
				name: "售出",
				enable: "phaseUse",
				usable: 1,
				filter(event, player) {
					if (_status.FinancialWaltz_yzs) return false;
					if (!lib.skill.FreeMarket_yzs.getAvailableGoods(player).length) return false;
					return true;
				},
				prompt(event, player) {
					let num = player.storage.FreeMarket_yzs ? player.storage.FreeMarket_yzs.length : 0;
					let price = typeof _status.LilyPrice == "number" ? _status.LilyPrice : 2;
					let unable = num - lib.skill.FreeMarket_yzs.getAvailableGoods(player).length;
					if (!player.hasSkill("FreeMarket_yzs")) price -= 2;
					if (price < 0) price = 0;
					let str = `售出自己的1枚【货】并摸<font color="#f9be4d">${price}</font>张牌<br>当前有${num}枚【货】`;
					if (unable) {
						str += `<br>当前有${unable}枚【货】本回合不可售出`
					}
					return str
				},
				filterTarget(card, player, target) {
					return target == player;
				},
				async content(event, trigger, player) {
					let price = typeof _status.LilyPrice == "number" ? _status.LilyPrice : 2;
					if (!player.hasSkill("FreeMarket_yzs")) price -= 2;
					let bool = await lib.skill.FreeMarket_yzs.sell(player, event)
					game.broadcastAll(function (damageAudioInfo) {
						if (lib.config.background_audio) {
							game.yzs_playAudio(damageAudioInfo);
						}
					}, "effect/coin.mp3");
					if (bool && price > 0) await player.draw(price)
					await event.trigger("yzsSell")
				},
				ai: {
					order(item, player) {
						let price = typeof _status.LilyPrice == "number" ? _status.LilyPrice : 2;
						if (price == 5) return 114;
						return get.order({ name: "sha" }) + 0.1;
					},
					result: {
						player(player) {
							let price = typeof _status.LilyPrice == "number" ? _status.LilyPrice : 2;
							if (!player.hasSkill("FreeMarket_yzs")) price -= 2;
							return price - 1;
						},
					},
				},
			}
		},
		nobracket: true,
		locked: true,
		priority: 4,
		trigger: {
			player: "damageBegin4"
		},
		filter(event, player) {
			if (!event.source) return false;
			if (lib.skill.FreeMarket_yzs.getGoods(event.source).length >= 3) return false;
			if (!lib.skill.FreeMarket_yzs.getGoods(player).length) return false;
			return true;
		},
		prompt2(event, player) {
			let price = Math.max((typeof _status.LilyPrice == "number" ? _status.LilyPrice : 2) - 2, 0);
			return `无效 你 受到的` + event.num + `点伤害，然后给予 ${get.translation(event.source)} 1枚<font color="#f9be4d">【货】</font>，然后其弃<font color="#f9be4d">${price}</font>张手牌。（其依此法获得的<font color="#f9be4d">【货】</font>其本回合内不可主动售出）`;
		},
		check(event, player) {
			return event.num >= player.hp || get.damageEffect(player, event.source, player, event.nature) < 0;
		},
		async content(event, trigger, player) {
			let goods = lib.skill.FreeMarket_yzs.getGoods(player);
			if (!goods.length) return;
			let sell = goods.randomGet();
			player.storage.FreeMarket_yzs.remove(sell);
			if (player.storage.FreeMarket_yzs.length) player.markSkill("FreeMarket_yzs");
			else player.unmarkSkill("FreeMarket_yzs");
			trigger.cancel();
			if (trigger.source) lib.skill.FreeMarket_yzs.BuyIn(trigger.source, true);
			let price = (typeof _status.LilyPrice == "number" ? _status.LilyPrice : 2) - 2;
			if (price > 0) {
				await trigger.source.chooseToDiscard(price, true)
					.set("ReminderNotice_yzs", true);
			}
		},
	},
	AnchoringEffect_yzs: {
		group: ["AnchoringEffect_yzs_skip"],
		subSkill: {
			skip: {
				priority: 4,
				trigger: {
					player: "phaseDiscardBefore",
				},
				forced: true,
				popup: false,
				async content(event, trigger, player) {
					trigger.cancel();
				},
				"skill_id": "AnchoringEffect_yzs_skip",
				sub: true,
				sourceSkill: "AnchoringEffect_yzs",
				"_priority": 300,
			},
		},
		nobracket: true,
		locked: true,
		forced: true,
		trigger: {
			global: ["yzsSell"],
		},
		filter(event, player) {
			return true;
		},
		async content(event, trigger, player) {
			await player.draw(3);
			await player.chooseToDiscard(3, true)
				.set("ReminderNotice_yzs", true);
		}
	},
	ReminderNotice_yzs: {
		nobracket: true,
		locked: true,
		marktext: `<font color="#f93838">赤</font>`,
		intro: {
			content: "当前有#/6点【赤字】",
		},
		subSkill: {
			draw: {
				name: "赤字",
				popup: false,
				forced: true,
				priority: 2,
				trigger: {
					player: "drawBegin"
				},
				filter(event, player) {
					let evt = event.getParent();
					if (evt?.skill && player.hasSkill(evt.skill)) return false;
					return event.num > 0 && player.countMark("ReminderNotice_yzs");
				},
				async content(event, trigger, player) {
					let num = Math.min(trigger.num, player.countMark("ReminderNotice_yzs"));
					player.removeMark("ReminderNotice_yzs", num, false);
					game.log(player, `减少了${num}点【赤字】`)
					trigger.num -= num;
				}
			},
		},
		trigger: {
			global: "chooseToDiscardAfter",
		},
		forced: true,
		filter(event, player) {
			if (event.player.countMark("ReminderNotice_yzs") >= 6) return false;
			if (!event.ReminderNotice_yzs) return false;
			let request = Array.isArray(event.selectCard) ? event.selectCard[0] : event.selectCard
			let num = 0;
			if (event.result?.cards?.length) num = event.result.cards.length;
			return num < request;
		},
		async content(event, trigger, player) {
			let request = Array.isArray(trigger.selectCard) ? trigger.selectCard[0] : trigger.selectCard
			let num = 0;
			if (trigger.result?.cards?.length) num = trigger.result.cards.length;
			num = request - num;
			if (num > 0) {
				trigger.player.addSkill("ReminderNotice_yzs_draw")
				let add = Math.min(num, 6 - trigger.player.countMark("ReminderNotice_yzs"))
				trigger.player.addMark("ReminderNotice_yzs", add, false);
				game.log(player, `增加了${add}点【赤字】`)
			}
		}
	},
	PonziScheme_yzs: {
		group: ["PonziScheme_yzs_cai"],
		subSkill: {
			cai: {
				priority: -2,
				forced: true,
				trigger: {
					global: "phaseBegin"
				},
				filter(event, player) {
					if (!event.player.countMark("PonziScheme_yzs")) return false;
					return player.storage.PonziScheme_yzs_mark?.includes(event.player);
				},
				async content(event, trigger, player) {
					player.storage.PonziScheme_yzs_mark.remove(trigger.player);
					player.markSkill("PonziScheme_yzs_mark");
					trigger.player.removeMark("PonziScheme_yzs");
					if (!lib.skill.FreeMarket_yzs.getGoods(player).length) {
						let result = game.hasPlayer(target => {
							if (target.hasSkill("hidden_yzs")) return false;
							if (target.storage.isSub) return false;
							return target != player;
						}) ? await player.chooseTarget(true)
							.set("filterTarget", (card, player, target) => {
								//	if (target.countMark("PonziScheme_yzs")) return false;
								if (target.hasSkill("hidden_yzs")) return false;
								if (target.storage.isSub) return false;
								return target != player;
							})
							.set("ai", target => {
								const player = get.player();
								return get.attitude(player, target) * lib.skill.PonziScheme_yzs.ai.result.target(player, target);
							})
							.forResult() : { bool: false }
						if (result.bool) {
							let next = player.useSkill("PonziScheme_yzs");
							next.targets = result.targets;
							await next;
						}
					}
					if (lib.skill.FreeMarket_yzs.getGoods(player).length) {
						let goods = lib.skill.FreeMarket_yzs.getGoods(player);
						if (!goods.length) return;
						let sell = goods.randomGet();
						player.storage.FreeMarket_yzs.remove(sell);
						if (player.storage.FreeMarket_yzs.length) player.markSkill("FreeMarket_yzs");
						else player.unmarkSkill("FreeMarket_yzs");
						if (trigger.player) lib.skill.FreeMarket_yzs.BuyIn(trigger.player);
					}
				}
			}
		},
		nobracket: true,
		locked: true,
		marktext: `<font color="#bef750">菜</font>`,
		intro: {
			content: "当前有#/1枚【菜】",
		},
		enable: "phaseUse",
		usable: 1,
		filter(event, player) {
			if (player.storage.FreeMarket_yzs?.length && player.storage.FreeMarket_yzs.length >= 3) return false;
			let cais = 0;
			for (let cur of game.filterPlayer()) {
				cais += cur.countMark("PonziScheme_yzs")
			}
			if (cais >= 2) return false;
			return true;
		},
		selectTarget: 1,
		filterTarget(card, player, target) {
			//	if (target.countMark("PonziScheme_yzs")) return false;
			if (target.hasSkill("hidden_yzs")) return false;
			if (target.storage.isSub) return false;
			return target != player;
		},
		async content(event, trigger, player) {
			let price = (typeof _status.LilyPrice == "number" ? _status.LilyPrice : 2) - 2;
			if (price > 0) {
				await event.target.chooseToDiscard(price, true)
					.set("ReminderNotice_yzs", true);
			}
			game.broadcastAll(function (damageAudioInfo) {
				if (lib.config.background_audio) {
					game.yzs_playAudio(damageAudioInfo);
				}
			}, "effect/coin_cost.mp3");
			lib.skill.FreeMarket_yzs.BuyIn(player);
			if (!event.target.countMark("PonziScheme_yzs")) event.target.addMark("PonziScheme_yzs");
			player.markAuto("PonziScheme_yzs_mark", event.target)
		},
		ai: {
			order: 5,
			result: {
				player: 1,
				target(player, target) {
					let price = typeof _status.LilyPrice == "number" ? _status.LilyPrice : 2;
					const loss = Math.min(Math.max(price - 2, 0), target.countCards("h"));
					return -loss - (target.countMark("PonziScheme_yzs") ? 0 : 0.25);
				}
			}
		}
	},
	FinancialWaltz_yzs: {
		nobracket: true,
		locked: true,
		limited: true,
		skillAnimation: true,
		animationColor: "fire",
		init: function (player, skill) {
			player.yzs_InitShunfaji(skill);
		},
		onremove(player, skill) {
			if (player.node.yzs_shunfajiButtons) {
				player.node.yzs_shunfajiButtons.forEach(btn => { if (btn.innerHTML == get.translation(skill)) btn.delete() });
			}
		},
		clickable: function (player) {
			player.yzs_UseShunfaji("FinancialWaltz_yzs");
		},
		clickableFilter: function (player) {
			if (_status.FinancialWaltz_yzs) return false;
			return true
		},
		clickableContent: async function (event, trigger, player) {
			let ask = await player.chooseBool(`是否发动【金融华尔兹】?`)
				.set("ai", () => lib.skill.FinancialWaltz_yzs.ai.result.player(get.player()) > 0)
				.forResult();
			if (!ask.bool) return;
			let next = player.useSkill("FinancialWaltz_yzs")
			await next;
		},
		hiddenCard: function (player, name) {
			return name == 'jiu' || name == "tao" || name == "sha" || name == "shan";
		},
		enable: ["chooseToUse", "chooseToRespond"],
		filter(event, player) {
			if (_status.FinancialWaltz_yzs) return false;
			let evt = event.getParent();
			if (evt.name != "phaseUse" && evt.name != "_save") return false;
			if (event.responded) return false;
			return true
		},
		async content(event, trigger, player) {
			player.awakenSkill("FinancialWaltz_yzs");
			const evt = event.getParent(2);
			if (evt.name == "chooseToUse") {
				evt.goto(0);
				delete evt.openskilldialog;
			}
			game.broadcastAll(function (current) {
				_status.tempMusic = `ext:一中杀/audio/今宵は飄逸なエゴイスト.mp3`;
				game.yzs_playBackgroundMusic();

				game.yzs_setMusicBackground("/extension/一中杀/image/background/FinancialWaltz_yzs.png");

				game.yzs_onBackgroundMusicEnd(() => {
					delete _status.tempMusic;
					game.yzs_playBackgroundMusic();

				}, { once: true });
			}, player);
			game.log("金融风暴开始了")
			game.broadcastAll((player) => {
				_status.FinancialWaltz_yzs = player;
			}, player)
			game.addGlobalSkill("FinancialWaltz_yzs_effect", player)
			game.addGlobalSkill("FinancialWaltz_yzs_effect_buy", player)
			game.addGlobalSkill("FinancialWaltz_yzs_effect_sell", player)
			await player.loseHp();
			for (let target of game.filterPlayer(cur => !cur.storage.isSub)) {
				target.addSkill("InvisibleHand_yzs")
			}
			player.removeSkill("PonziScheme_yzs")
			for (let target of game.filterPlayer()) {
				target.removeMark("PonziScheme_yzs")
			}
		},
		mark: true,
		intro: {
			content: "limited",
		},
		ai: {
			order: 4,
			result: {
				player(player) {
					let price = typeof _status.LilyPrice == "number" ? _status.LilyPrice : 2;
					if (player.hp <= 1) return 0;
					return price - (player.hp == 2 ? 4 : 3);
				}
			}
		}
	},
	FinancialWaltz_yzs_effect: {
		group: ["FinancialWaltz_yzs_effect_buy", "FinancialWaltz_yzs_effect_sell"],
		subSkill: {
			buy: {
				name: "买入",
				priority: 2,
				trigger: {
					player: "phaseBegin"
				},
				forced: true,
				filter(event, player) {
					if (!_status.FinancialWaltz_yzs) return false;
					return true;
				},
				async content(event, trigger, player) {
					let price = (typeof _status.LilyPrice == "number" ? _status.LilyPrice : 2);
					if (price > 0) {
						await player.chooseToDiscard(price, true)
							.set("ReminderNotice_yzs", true);
					}
					lib.skill.FreeMarket_yzs.BuyIn(player);
					if (!player.countCards("h") && _status.FinancialWaltz_yzs?.isIn()) {
						let target = _status.FinancialWaltz_yzs
						let goods = lib.skill.FreeMarket_yzs.getGoods(player);
						if (!goods.length) return;
						let sell = goods.randomGet();
						player.storage.FreeMarket_yzs.remove(sell);
						game.broadcastAll(function (damageAudioInfo) {
							if (lib.config.background_audio) {
								game.yzs_playAudio(damageAudioInfo);
							}
						}, "effect/coin_cost.mp3");
						if (player.storage.FreeMarket_yzs.length) player.markSkill("FreeMarket_yzs");
						else player.unmarkSkill("FreeMarket_yzs");
						if (target.isIn()) lib.skill.FreeMarket_yzs.BuyIn(target);
					}
				}
			},
			sell: {
				name: "售出",
				priority: -2,
				forced: true,
				trigger: { player: "phaseBefore" },
				filter(event, player) {
					if (!_status.FinancialWaltz_yzs) return false;
					if (!lib.skill.FreeMarket_yzs.getAvailableGoods(player).length) return false;
					return true;
				},
				async content(event, trigger, player) {
					let price = typeof _status.LilyPrice == "number" ? _status.LilyPrice : 2;
					if (!player.hasSkill("FreeMarket_yzs")) price -= 2;
					let bool = await lib.skill.FreeMarket_yzs.sell(player, event)
					game.broadcastAll(function (damageAudioInfo) {
						if (lib.config.background_audio) {
							game.yzs_playAudio(damageAudioInfo);
						}
					}, "effect/coi.mp3");
					if (bool && price > 0) await player.draw(price)
					await event.trigger("yzsSell")
				}
			}
		},
		charlotte: true,
		forced: true,
		priority: 22,
		trigger: {
			player: "phaseZhunbeiBegin"
		},
		filter(event, player) {
			if (!_status.FinancialWaltz_yzs) return false;
			return player.countMark("ReminderNotice_yzs") >= 6;
		},
		async content(event, trigger, player) {
			game.log("金融风暴结束了")
			game.removeGlobalSkill("FinancialWaltz_yzs_effect", _status.FinancialWaltz_yzs)
			game.removeGlobalSkill("FinancialWaltz_yzs_effect_buy", _status.FinancialWaltz_yzs)
			game.removeGlobalSkill("FinancialWaltz_yzs_effect_sell", _status.FinancialWaltz_yzs)
			game.broadcastAll(() => {
				delete _status.FinancialWaltz_yzs;
			})
			let max = 0;
			let players = [];
			for (let target of game.filterPlayer()) {
				if (!target.countMark("ReminderNotice_yzs")) continue;
				if (target.countMark("ReminderNotice_yzs") > max) {
					players.length = 0;
					players = [target];
				} else if (target.countMark("ReminderNotice_yzs") == max) {
					players.push(target);
				}
			}
			let targets = game.filterPlayer(cur => cur.countMark("ReminderNotice_yzs")).sortBySeat()
			for (let target of targets) {
				let num = players.includes(target) ? 2 : 1;
				await target.loseHp(num);
			}
		},
	},
	//SCP-939
	qiehou_yzs: {
		group: ["qiehou_yzs_show"],
		subSkill: {
			paoxiao: {
				name: "咆哮",
				priority: 96,
				mod: {
					cardUsable(card, player, num) {
						if (card.name == "sha") {
							return Infinity;
						}
					},
				},
				ai: {
					unequip: true,
					skillTagFilter(player, tag, arg) {
						if (!get.zhu(player, "shouyue")) {
							return false;
						}
						if (arg && arg.name == "sha") {
							return true;
						}
						return false;
					},
				},
			},
			show: {
				locked: true,
				popup: false,
				forced: true,
				priority: -939,
				trigger: {
					player: "showCharacterAfter",
				},
				hiddenSkill: true,
				filter(event, player) {
					var target = _status.currentPhase;
					return event.toShow.includes('SCP939_yzs') && target && target !== player
				},
				async content(event, trigger, player) {
					let next = player.useSkill("qiehou_yzs");
					next.targets = [_status.currentPhase];
					await next;
				},
			},
		},
		preHidden: true,
		hiddenSkill: true,
		trigger: {
			source: "dieAfter",
		},
		logTarget: "player",
		forced: true,
		bannedType: ["Charlotte", "主公技", "觉醒技", "限定技", "隐匿技", "使命技", "锁定技", "转换技", "蓄力技", "蓄能技", "连招技"],
		async content(event, trigger, player) {
			if (!event.target) event.target = trigger.player;
			const skills = event.target.getSkills(null, false, false).filter(skill => {
				let info = get.info(skill);
				if (!info || info.charlotte || get.skillInfoTranslation(skill, player).length == 0) {
					return false;
				}
				const categories = get.skillCategoriesOf(skill, player);
				return !categories.some(type => lib.skill.qiehou_yzs.bannedType.includes(type)) && !player.hasSkill(skill);
			});
			if (!skills.length && player.hasSkill("qiehou_yzs_paoxiao")) return;
			var result2 = skills.length ? await player
				.chooseButton(["窃喉：复制其中一个技能，否则获得【咆哮】", [skills, "skill"]])
				.set("displayIndex", false)
				.set("ai", button => {
					const player = get.player();
					const fallback = !player.hasSkill("qiehou_yzs_paoxiao") && player.countCards("h", "sha") >= 2;
					return get.skillRank(button.link, "in") - (fallback ? get.skillRank("paoxiao", "in") : 0);
				})
				.set("listx", skills)
				.forResult() : { bool: false };
			if (result2?.bool && result2?.links?.length) {
				await player.addSkills(result2.links)
			} else {
				await player.addSkills("qiehou_yzs_paoxiao")
			}
		},
	},
	xunsheng_yzs: {
		priority: -2,
		trigger: {
			global: "phaseEnd"
		},
		filter(event, player) {
			if (!player.inRange(event.player)) return false;
			return event.player.hasHistory("sourceDamage")
		},
		frequent: true,
		async content(event, trigger, player) {
			let damage = 0;
			trigger.player.getHistory("sourceDamage", evt => {
				damage += evt.num;
			});
			let i = 0;
			while (i < damage&&trigger.player.isIn()) {
				const result = await player
					.chooseToUse(
						`循声：对 ${get.translation(trigger.player)} 使用1张牌(${i}/${damage})`,
						function (card) {
							return lib.filter.filterCard.apply(this, arguments);
						},
						function (card, player, target) {
							if (target != get.event().targetx) return false;
							return lib.filter.filterTarget.apply(this, arguments);
						}
					)
					.set("targetx", trigger.player)
					.set("addCount", false)
					.forResult();
				if (!result?.bool) {
					break;
				}
				i++;
			}
			await player.draw(i);
		},
	},
	qianfu_yzs: {
		priority: -9,
		trigger: {
			player: "phaseJieshuBegin"
		},
		check(event, player) {
			return player.isTurnedOver() || player.hp <= 2 && (player.isDamaged() || player.countCards("h") <= 2);
		},
		async content(event, trigger, player) {
			await player.turnOver();
			await player.draw(3);
			await player.recover();
		},
		mod: {
			attackRange(player, num) {
				if (player.isTurnedOver()) return num + 1;
			},
		},
	},
	//天气预报
	WeatherReport_yzs: {
		group: ["WeatherReport_yzs_remove"],
		subSkill: {
			remove: {
				forceOut: true,
				priority: 66,
				forceDie: true,
				popup: false,
				forced: true,
				trigger: {
					global: ["yzs_cancelStormBegin", "yzs_SummonStormBegin", "yzs_changeStormBegin"],
				},
				async content(event, trigger, player) {
					delete _status.WeatherReport_yzs_effect
					game.removeGlobalSkill("WeatherReport_yzs_effect")
				}
			},
			effect: {
				priority: -2,
				forced: true,
				filter(event, player) {
					if (!_status.WeatherReport_yzs_effect) return false;
					return player.hasUseTarget(_status.WeatherReport_yzs_effect, true, false)
				},
				async content(event, trigger, player) {
					await player.chooseUseTarget(_status.WeatherReport_yzs_effect, true, false)
						.set("ai", target => {
							const player = get.player(), card = get.event()._get_card;
							const value = get.effect_use(target, card, player, player);
							if (value <= 0 || !target) return value;
							if (get.tag(card, "damage") && target.hp + target.hujia <= 1) return value * 1.5;
							if (get.tag(card, "draw") && !target.countCards("h")) return value * 1.25;
							return value;
						});
				}
			}
		},
		nobracket: true,
		locked: true,
		priority: -2,
		popup: false,
		log: false,
		trigger: {
			global: ["phaseZhunbeiBegin", "phaseJieshuBegin"],
			player: "phaseUseBegin"
		},
		filter(event, player) {
			const names = ["phaseZhunbei", "phaseUse", "phaseJieshu"];
			if (event.name != names[player.countMark("WeatherReport_yzs")]) return false;
			return true;
		},
		frequent: true,
		async content(event, trigger, player) {
			let str = player.countMark("StormRain_yzs") ? `天气预报：你可使用1张即时牌，然后召引任意 ${get.poptip("storm_yzs")}，此风暴持续效果增加“当前回合角色于此时机视为使用此牌`
				: `天气预报：你可使用1张单目标即时锦囊牌，然后召引任意 ${get.poptip("storm_yzs")}，此风暴持续效果增加“当前回合角色于此时机视为使用此牌”`
			let filterCard = player.countMark("StormRain_yzs") ? function (card) {
				const info = get.info({ name: card.name });
				return (
					info &&
					(info.type === "basic" || info.type === "trick")
				) && lib.filter.filterCard.apply(this, arguments);
			} : function (card) {
				const info = get.info({ name: card.name });
				return (
					info &&
					info.type === "trick" &&
					!info.notarget &&
					(info.toself || info.singleCard || !info.selectTarget || info.selectTarget === 1)
				) && lib.filter.filterCard.apply(this, arguments);
			}
			let result = await player
				.chooseToUse(
					str,
					filterCard,
				)
				.set("ai1", item => {
					const player = get.player();
					const order = get.order(item, player);
					if (typeof item == "string") return order;
					if (!player.hasValueTarget(item, true, false)) return 0;
					// 风暴会让后续角色重复使用这张牌，敌人即将摸牌时少给其补牌机会。
					const next = _status.currentPhase?.next;
					const repeat = next && get.attitude(player, next) < 0 && get.tag(item, "draw");
					return order + Math.min(4, player.getUseValue(item, true, false) / 3) - (repeat ? 3 : 0);
				})
				.set("logSkill", event.name)
				.set("addCount", false)
				.forResult();
			if (!result.bool) return;
			let card = result.card;
			if (!card || !card.name) return;
			player.setMark("WeatherReport_yzs", (player.countMark("WeatherReport_yzs") + 1) % 3, false);
			let possible = player.getPossibleStorm();
			for (let i = 0; i < possible.length; i++) {
				possible[i] = [possible[i], get.translation(possible[i]) + "：" + get.translation(possible[i] + "_skill_info")]
			}
			possible.flat()
			if (!possible.length) return;
			result = await player.chooseButton([
				"选择要召引的风暴",
				[
					possible
					, "textbutton",
				],
			])
				.set("filterButton", (button, player) => {
					if (button.link == _status._yzsStorm) return false;
					return true
				})
				.set("selectButton", 1)
				.set("ai", button => {
					const player = get.player();
					let v = 0;
					if (button.link == "FireStorm") {
						v += game.filterPlayer(cur => cur.isLinked()).reduce((sum, cur) => sum - Math.sign(get.attitude(player, cur)), 0);
						if (player.hasSha()) v += 1.5;
						let usable = player.getCardUsable("sha");
						if (usable > 0) v += 1.5;
					} else if (button.link == "ThunderStorm") {
						if (game.countPlayer(cur => cur.isLinked()) < 2) v += 1;
						let curs = game.filterPlayer(current => {
							if (get.attitude(player, current) >= 0) return false;
							if (current.hasSkillTag("noLink") || current.hasSkillTag("nodamage")) {
								return false;
							}
							return !current.hasSkillTag("nofire") || !current.hasSkillTag("nothunder");
						});
						if (curs.length < 2) {
							return 0;
						}
						v += curs.length * 1.2;
					} else if (button.link == "WaterStorm") {
						for (const cur of game.filterPlayer(t => t.isDamaged())) {
							v += Math.sign(get.attitude(player, cur)) * (cur.hp <= 1 ? 4 : 2);
						}
					} else if (button.link == "IceStorm") {
						v += 2;
						if (player.countCards("h") > 3) v += 2;
					} else if (button.link == "BulletStorm") {
						let usable = player.getCardUsable("sha");
						if (usable < 1) v += 1.5;
						if (player.hasSha()) v += 1.5;
						for (const cur of game.filterPlayer()) {
							v -= Math.sign(get.attitude(player, cur)) * (cur.hp + cur.hujia <= 1 ? 5 : 0.5);
						}
					} else if (button.link == "WindStorm") {
						if (player.countCards("h") < 3 && player.hp >= player.maxHp / 2) v += 2;
						v += 0.2 * player.countCards("h")
					} else if (button.link == "FinancialStorm") {
						v += player.countMark("yzs_PP") < 2 ? 3 : 1;
					} else if (button.link == "SmokeStorm") {
						v += player.isDamaged() ? 2 : 0;
					}
					return v;
				})
				.set("forced", true)
				.forResult();
			if (result.bool && result.links?.length) {
				await player.yzs_SummonStorm(result.links[0]);
				lib.skill.WeatherReport_yzs_effect.trigger = {
					player: trigger.name + "Begin"
				};
				game.addGlobalSkill("WeatherReport_yzs_effect");
				_status.WeatherReport_yzs_effect = card;
			}
		}
	},
	StormRain_yzs: {
		group: ["StormRain_yzs_awake", "StormRain_yzs_record"],
		subSkill: {
			awake: {
				priority: 4,
				forced: true,
				popup: false,
				trigger: {
					player: "phaseUseEnd"
				},
				filter(event, player) {
					return player.countMark("StormRain_yzs_awake") && !player.countMark("StormRain_yzs")
				},
				async content(event, trigger, player) {
					player.unmarkSkill("StormRain_yzs_record")
					await player.useSkill("StormRain_yzs_awaken");
				},
			},
			record: {
				marktext: "风",
				intro: {
					markcount: "storage",
					mark(dialog, content, player) {
						let storms = player.getAllStorm();
						const storage = player.getStorage("StormRain_yzs_record")
						dialog.addText(`需要召引的风暴：`);
						let str = ``;
						for (let i of storms) {
							if (storage.includes(i)) {
								str += `${get.translation(i)} `
							} else {
								str += `<span class="bluetext">${get.translation(i)}</span> `
							}
						}
						dialog.addText(str);
					},
				},
				priority: 3,
				popup: false,
				forced: true,
				trigger: {
					player: "dyingBegin",
					global: ["yzs_SummonStormBegin"],
				},
				filter(event, player) {
					if (player.countMark("StormRain_yzs_awake")) return false;
					if (event.name == "dying") {
						return true;
					} else {
						return event.player == player;
					}
				},
				async content(event, trigger, player) {
					if (trigger.name == "dying") {
						player.addMark("StormRain_yzs_awake", 1, false)
					} else {
						player.markAuto("StormRain_yzs_record", trigger.storm)
						if (player.storage.StormRain_yzs_record.length >= player.getAllStorm().length) {
							player.addMark("StormRain_yzs_awake", 1, false)
						}
					}
				},
			},
		},
		nobracket: true,
		priority: 3,
		locked: true,
		trigger: {
			target: "useCardToTargeted",
		},
		filter(event, player) {
			if (!player.countCards("h")) return false;
			if (event.player.isPhaseUsing()) return false;
			return true;
		},
		async cost(event, trigger, player) {
			event.result = await player.chooseCardTarget()
				.set("prompt", `【狂风暴雨】：场上角色于其出牌阶段外对你使用牌时，你可弃置1张基本牌以取消其中一个目标`)
				.set("prompt2", `弃置1张基本牌，然后为${get.translation(trigger.card)}减少一个目标`)
				.set("filterCard", (card, player2) => lib.filter.canBeDiscarded(card, player2, player2) && get.type(card, player2) == "basic")
				.set("filterTarget", (_, player, target) => {
					const { card, targets } = get.event();
					if (targets.includes(target)) {
						return true;
					}
					return false;
				})
				.set("position", "h")
				.set("card", trigger.card)
				.set("targets", trigger.targets)
				.set("actor", trigger.player)
				.set("ai1", cost => {
					const { targets, card, actor, player } = get.event();
					const benefit = Math.max(0, ...targets.map(t => -get.effect(t, card, actor, player)));
					return benefit > 0 ? Math.min(10, 3 + benefit) - get.value(cost, player) : 0;
				})
				.set("ai2", target => {
					const { card, actor, player } = get.event();
					return -get.effect(target, card, actor, player);
				})
				.forResult();
		},
		async content(event, trigger, player) {
			await player.modedDiscard(event.cards);
			let target = event.targets[0];
			if (trigger.targets.includes(target)) {
				trigger.targets.remove(target);
				game.log(target, "从", trigger.card, "的目标中移除");
			}
		},
	},
	StormRain_yzs_awaken: {
		nobracket: true,
		locked: true,
		popup: false,
		unique: true,
		juexingji: true,
		skillAnimation: "epic",
		animationColor: "thunder",
		async content(event, trigger, player) {
			player.awakenSkill(event.name);
			player.addMark("StormRain_yzs", 1, false);
		},
		sub: true,
		sourceSkill: "StormRain_yzs",
		"_priority": 0,
		"skill_id": "StormRain_yzs_awaken",
	},
	//灵乌路空
	NuclearHeat_yzs: {
		ResetEffect: player => lib.skill.NuclearHeat_yzs.playHeat?.(player, null, "reset"),
		DrawEffect: (player, target) => lib.skill.NuclearHeat_yzs.playHeat?.(player, target, "draw"),
		RecoverEffect: player => lib.skill.NuclearHeat_yzs.playHeat?.(player, null, "recover"),
		// 三叶核印与白热焰舌，供环流器和地底太阳共用。
		nucleus({ ctx, tau, ring }, x, y, r, angle) {
			ctx.save();
			ctx.translate(x, y);
			ctx.rotate(angle);
			ctx.fillStyle = "#ffe86b";
			ctx.beginPath();
			ctx.arc(0, 0, r, 0, tau);
			ctx.fill();
			ring(0, 0, r, "#fffed3", 1.6);
			ctx.fillStyle = "#42121e";
			ctx.beginPath();
			ctx.arc(0, 0, r * 0.17, 0, tau);
			ctx.fill();
			for (let i = 0; i < 3; i++) {
				ctx.rotate(tau / 3);
				ctx.beginPath();
				ctx.arc(0, 0, r * 0.86, 0, tau / 6);
				ctx.arc(0, 0, r * 0.29, tau / 6, 0, true);
				ctx.closePath();
				ctx.fill();
			}
			ctx.restore();
		},
		flame({ ctx }, x, y, angle, length, width, bend) {
			ctx.save();
			ctx.translate(x, y);
			ctx.rotate(angle);
			ctx.scale(width, length);
			for (const color of ["#ff3212", "#ffae18", "#fff8af"]) {
				ctx.fillStyle = color;
				ctx.beginPath();
				ctx.moveTo(-0.49, 0);
				ctx.bezierCurveTo(-0.78, -0.43, bend - 0.12, -0.5, bend, -1);
				ctx.quadraticCurveTo(bend + 0.3, -0.66, 0.23, -0.31);
				ctx.lineTo(0.52, -0.46);
				ctx.quadraticCurveTo(0.8, 0.37, -0.49, 0);
				ctx.fill();
				ctx.scale(0.63, 0.72);
			}
			ctx.restore();
		},
		coreCard(fx, x, y, angle, size) {
			const { ctx, glow } = fx;
			ctx.save();
			ctx.translate(x, y);
			ctx.rotate(angle);
			ctx.scale(size, size);
			glow(0, 0, 44, "#ff5a08bf");
			ctx.fillStyle = "#641026";
			ctx.fillRect(-17, -25, 34, 50);
			ctx.lineWidth = 2.3;
			ctx.strokeStyle = "#ffab24";
			ctx.strokeRect(-17, -25, 34, 50);
			ctx.lineWidth = 1;
			ctx.strokeStyle = "#ffe486";
			ctx.strokeRect(-14, -22, 28, 44);
			lib.skill.NuclearHeat_yzs.nucleus(fx, 0, 0, 10, 0);
			ctx.restore();
		},
		playHeat(player, target, mode) {
			const { nucleus, coreCard, flame } = lib.skill.NuclearHeat_yzs;
			lib.skill.MasterSpark_yzs.playSpellEffect(player, [target], 1420, (fx, t) => {
				const { ctx, ends, tau, ease, glow, ring, star } = fx;
				const open = ease(t / 0.26), end = ends[0] || { x: 0, y: 0 };
				// 可能同时触发三项，循环箭头在外圈，补牌向上，回复在下方。
				if (mode === "reset") {
					const r = 83 * open;
					ring(0, 0, r * 0.9, "#ff892479", 1);
					ctx.rotate(t * tau * 0.8);
					for (let i = 0; i < 2; i++) {
						ctx.rotate(Math.PI);
						ctx.beginPath();
						ctx.arc(0, 0, r, -2.56, 0);
						ctx.lineWidth = 11;
						ctx.strokeStyle = "#ff4a11d9";
						ctx.stroke();
						ctx.lineWidth = 4;
						ctx.strokeStyle = "#fff57f";
						ctx.stroke();
						ctx.fillStyle = "#fff9b3";
						ctx.beginPath();
						ctx.moveTo(r - 14, -5);
						ctx.lineTo(r + 14, -5);
						ctx.lineTo(r, 19);
						ctx.fill();
						nucleus(fx, 0, -r, 15 * open, t * 5);
					}
				} else if (mode === "draw") {
					const u = ease(t / 0.38);
					ctx.translate(end.x * u, end.y * u + 29 - 63 * u);
					for (let i = -1; i <= 1; i++) {
						const x = i * 31 * open, y = i * i * 9;
						flame(fx, x, y + 15, i * 0.27, 57 + 7 * Math.cos(18 * t + i), 21, i * 0.3);
						coreCard(fx, x, y, i * 0.29, open);
					}
				} else {
					ctx.translate(0, 44 - 21 * open);
					ctx.scale(open, open);
					glow(0, 0, 90, "#ffae0dca");
					for (let i = -2; i <= 2; i++) {
						flame(fx, i * 14, 16, i * 0.25, 56 - Math.abs(i) * 10 + 7 * Math.sin(17 * t + i), 24, Math.sin(t * 12 + i) * 0.4);
					}
					for (let i = 0; i < 10; i++) {
						const u = (i / 10 + t) % 1;
						star(Math.sin(i * 4.2) * 54, 35 - 102 * u, 7 * (1 - u), t, "#ffe854", 4, 0.2);
					}
					ctx.fillStyle = "#fffce2";
					ctx.shadowColor = "#b02908";
					ctx.shadowBlur = 5;
					ctx.fillRect(-21, -6, 42, 12);
					ctx.fillRect(-6, -21, 12, 42);
				}
			});
		},
		locked: true,
		forced: true,
		priority: -2,
		trigger: {
			global: ["damageEnd", "damageZero"]
		},
		filter(event, player) {
			if (!event.nature || event.nature !== 'fire') return false;
			if (!event.player.countCards("h")) return true;
			if (event.source && event.source == player && event.player.countCards("h") < 3) return true;
			if (event.player == player && event.num > 0) return true;
			return false;
		},
		async content(event, trigger, player) {
			if (!trigger.player.countCards("h")) {
				var stat = player.getStat().skill;
				delete stat.Tokamak_yzs;
				player.playEffectOL(lib.skill.NuclearHeat_yzs.ResetEffect);
			}
			if (trigger.source && trigger.source == player && trigger.player.countCards("h") < 3) {
				player.playEffectOL(lib.skill.NuclearHeat_yzs.DrawEffect, trigger.player);
				await trigger.player.draw(3 - trigger.player.countCards("h"))
			}
			if (trigger.player == player && trigger.num > 0) {
				player.playEffectOL(lib.skill.NuclearHeat_yzs.RecoverEffect);
				await player.recover(trigger.num)
			}
		},
		ai: {
			nofire: true,
		}
	},
	Tokamak_yzs: {
		AttackEffect: (player, target) => lib.skill.Tokamak_yzs.playOrbit?.(player, target, true),
		DiscardEffect: player => lib.skill.Tokamak_yzs.playOrbit?.(player, null, false),
		playOrbit(player, target, attack) {
			const { coreCard, flame, nucleus } = lib.skill.NuclearHeat_yzs;
			lib.skill.MasterSpark_yzs.playSpellEffect(player, [target], attack ? 1420 : 1220, (fx, t) => {
				const { ctx, ends, tau, ease, glow, ring, star } = fx;
				const u = ease((t - 0.13) / 0.53), open = ease(t / 0.21);
				const end = ends[0] || { x: 0, y: 0 };
				const arc = (v) => ({ x: end.x * v, y: end.y * v - (ends.length ? 55 : 24) * Math.sin(Math.PI * v) });
				const center = arc(u);
				if (attack) {
					for (let i = 14; i > 0; i--) {
						const v = ease((t - 0.13 - i * 0.015) / 0.53);
						const { x, y } = arc(v);
						glow(x, y, (35 - 1.8 * i) * open, "#ff4b10cb");
						star(x, y + 8 * Math.sin(16 * t + i), 11 - i * 0.7, t, "#ffda40", 4, 0.4);
					}
					ctx.translate(center.x, center.y);
				}
				const r = (attack ? 49 + 24 * u : 83 - 40 * u) * open;
				glow(0, 0, r * 1.65, attack ? "#ff5d08cf" : "#ff7c00c9");
				// 交叉磁环围绕等离子体高速转动。弃牌时磁环收束成一枚核印。
				for (let i = 0; i < 3; i++) {
					ctx.save();
					ctx.rotate(i * tau / 3 + t * 1.84);
					const a = t * 11 + i * 0.7;
					ring(0, 0, r, attack ? "#ff9928" : "#80f9f7", 2, r * 0.37);
					const x = r * Math.cos(a), y = 0.37 * r * Math.sin(a);
					glow(x, y, 17, "#ffeb67");
					star(x, y, 10, a, "#fffbc2", 4, 0.4);
					ctx.restore();
				}
				if (attack) {
					for (let i = -1; i <= 1; i++) {
						flame(fx, 12 * i, 13, i * 0.35, open * (60 - Math.abs(i) * 16 + 7 * Math.cos(19 * t)), 25, Math.sin(15 * t + i) * 0.4);
					}
					nucleus(fx, 0, 2, 14 * open, t * 8);
				} else {
					const compress = ease((t - 0.5) / 0.26);
					coreCard(fx, 0, (open - 1) * 77, t * 1.9 - 1, open * (1 - compress));
					nucleus(fx, 0, 0, 26 * compress, t * 5);
				}
			});
		},
		group: ["Tokamak_yzs_add"],
		subSkill: {
			add: {
				name: `「地狱的托卡马克装置」`,
				forced: true,
				priority: 2,
				trigger: {
					global: ["showCardsAfter", "chooseToDiscardAfter"]
				},
				filter(event, player) {
					let evt = event.getParent();
					if (evt && evt?.name == "huogong" && evt?.player == player) {
						let cards = event.name == "chooseToDiscard" ? event.result.cards : event.cards;
						return cards?.length;
					}
					return false;
				},
				async content(event, trigger, player) {
					event.cards = trigger.name == "chooseToDiscard" ? trigger.result.cards : trigger.cards;
					if (!event.cards || !event.cards.length) return;
					if (trigger.name === "chooseToDiscard") player.playEffectOL(lib.skill.Tokamak_yzs.DiscardEffect);
					let next = player.addToExpansion(event.cards, player, "giveAuto", false)
					next.gaintag.add("Tokamak_yzs")
					await next
				}
			}
		},
		markimage: 'extension/一中杀/image/Tokamak_yzs.png',
		intro: {
			markcount: "expansion",
			mark(dialog, _, player) {
				const cards = player.getExpansions("Tokamak_yzs");
				if (cards.length) dialog.addAuto(cards);
			},
		},
		nobracket: true,
		locked: true,
		enable: "phaseUse",
		usable: 1,
		filter(event, player) {
			return (game.hasPlayer(function (target) {
				return player.canUse({
					name: "huogong",
					isCard: true,
				}, target)
			}))
		},
		viewAs: {
			name: "huogong",
			isCard: true,
		},
		onuse(result, player) {
			player.playEffectOL(lib.skill.Tokamak_yzs.AttackEffect, result.targets?.[0]);
		},
		viewAsFilter(player) {
			return true
		},
		filterCard: () => false,
		selectCard: -1,
		prompt: `出牌阶段限1次：你视为使用【火攻】`,
		ai: {
			order(item, player) {
				return 8;
			},
			basic: {
				order: 9.2,
				value: [3, 1],
				useful: 0.6,
			},
			wuxie(target, card, player, viewer, status) {
				if (get.attitude(viewer, player._trueMe || player) > 0) {
					return 0;
				}
				if (status * get.attitude(viewer, target) * get.effect(target, card, player, target) >= 0) {
					return 0;
				}
				if (_status.event.getRand("huogong_wuxie") * 4 > player.countCards("h")) {
					return 0;
				}
			},
			result: {
				player(player) {
					var nh = player.countCards("h");
					if (nh <= player.hp && nh <= 4 && _status.event.name == "chooseToUse") {
						if (typeof _status.event.filterCard == "function" && _status.event.filterCard(new lib.element.VCard({ name: "huogong" }), player, _status.event)) {
							return -10;
						}
						if (_status.event.skill) {
							var viewAs = get.info(_status.event.skill).viewAs;
							if (viewAs == "huogong") {
								return -10;
							}
							if (viewAs && viewAs.name == "huogong") {
								return -10;
							}
						}
					}
					return 0;
				},
				target(player, target) {
					if (target.hasSkill("huogong2") || target.countCards("h") == 0) {
						return 0;
					}
					if (player.countCards("h") <= 1) {
						return 0;
					}
					if (_status.event.player == player) {
						if (target.isAllCardsKnown(player)) {
							if (
								!target.countCards("h", card => {
									return player.countCards("h", card2 => {
										return get.suit(card2) == get.suit(card);
									});
								})
							) {
								return 0;
							}
						}
					}
					if (target == player) {
						if (typeof _status.event.filterCard == "function" && _status.event.filterCard(new lib.element.VCard({ name: "huogong" }), player, _status.event)) {
							return -1.15;
						}
						if (_status.event.skill) {
							var viewAs = get.info(_status.event.skill).viewAs;
							if (viewAs == "huogong") {
								return -1.15;
							}
							if (viewAs && viewAs.name == "huogong") {
								return -1.15;
							}
						}
						return 0;
					}
					return -1.15;
				},
			},
			tag: {
				damage: 1,
				fireDamage: 1,
				natureDamage: 1,
				norepeat: 1,
			},
		},
	},
	SubterraneanSun_yzs: {
		DiscardEffect: (player, target) => lib.skill.SubterraneanSun_yzs.playSun?.(player, target, "discard"),
		FuelEffect: player => lib.skill.SubterraneanSun_yzs.playSun?.(player, null, "fuel"),
		DamageEffect: (player, target) => lib.skill.SubterraneanSun_yzs.playSun?.(player, target, "burst"),
		playSun(player, target, mode) {
			const burst = mode === "burst", fuel = mode === "fuel";
			const { coreCard, flame, nucleus } = lib.skill.NuclearHeat_yzs;
			lib.skill.MasterSpark_yzs.playSpellEffect(player, [target], burst ? 1710 : 1180, (fx, t) => {
				const { ctx, ends, tau, ease, glow, ring, star } = fx;
				const end = ends[0] || { x: 0, y: 0 };
				const open = ease(t / 0.24), consume = ease((t - 0.19) / 0.56);
				ctx.translate(end.x, end.y);
				if (!burst) {
					// 拖入一张牌或投入三枚【核】，以不同的轨迹落入日冕。
					const r = (fuel ? 36 : 52) * open;
					const y = fuel ? 0 : 34;
					glow(0, y, 105 * open, "#ff4705bf");
					ctx.beginPath();
					ctx.ellipse(0, y, r, r * (fuel ? 1 : 0.38), 0, 0, tau);
					ctx.fillStyle = "#290a15";
					ctx.fill();
					for (let i = 0; i < 12; i++) {
						const a = i * tau / 12 + t * 5;
						const x = Math.cos(a) * r, h = Math.sin(a) * r * (fuel ? 1 : 0.38);
						flame(fx, x, y + h, fuel ? a + tau / 4 : x * 0.008, (21 + 10 * Math.cos(17 * t + i)) * open, 15 * open, 0.59);
					}
					ring(0, y, r, "#fff27d", 2.5, r * (fuel ? 1 : 0.38));
					if (fuel) {
						for (let i = 0; i < 3; i++) {
							const a = i * tau / 3 + consume * 2.3 - tau / 4;
							const distance = 111 - 98 * consume;
							const x = distance * Math.cos(a), y = distance * Math.sin(a);
							glow(x, y, 34, "#ffe568e8");
							nucleus(fx, x, y, 16 * open, a);
						}
					} else coreCard(fx, 0, -60 + 94 * consume, t - 0.51, open * (1.3 - 1.24 * consume * consume));
					const heat = ease((t - 0.56) / 0.22);
					glow(0, y, heat * 80, "#ff6900");
					star(0, y, heat * 40, t, "#fff5b2", 8, 0.23);
					return;
				}
				// 四花色齐备后，暗日坍缩，日珥爆发，炽白日核在实际分配伤害的角色处亮起。
				const ignite = ease((t - 0.2) / 0.28), wave = ease((t - 0.3) / 0.52);
				const r = (27 + 23 * ignite + 3 * Math.sin(22 * t)) * open;
				glow(0, 0, 153 * open, "#ff2300d9");
				ctx.save();
				ctx.globalAlpha *= 1 - wave;
				ring(0, 0, 40 + wave * 110, "#ffea9b", 8 - 6 * wave);
				ctx.restore();
				for (let i = 0; i < 22; i++) {
					const a = i * tau / 22 + 0.71 * t;
					const size = (23 + i % 4 * 7 + 14 * Math.sin(t * 18 + i)) * open;
					flame(fx, r * Math.cos(a), r * Math.sin(a), a + tau / 4, size, 20, 0.54 + 0.37 * Math.sin(i * 4 + 11 * t));
					const eject = 42 + (52 + i % 4 * 12) * wave;
					star(eject * Math.cos(a), eject * Math.sin(a), (4 + i % 6) * ignite, a, i % 2 ? "#ffa530" : "#fff8ab", 4, 0.28);
				}
				ctx.beginPath();
				ctx.arc(0, 0, r, 0, tau);
				ctx.fillStyle = "#370914";
				ctx.fill();
				ring(0, 0, r, "#ffe666", 3.5);
				glow(0, 0, ignite * 103, "#ff4711");
				glow(0, 0, ignite * 65, "#ffc12c");
				star(0, 0, 52 * ignite, t * 1.33, "#fffbdf", 8, 0.36);
				nucleus(fx, 0, 0, 20 * open, t * 3.5);
			});
		},
		canMatch(player, suit) {
			const suits = player.getExpansions("Tokamak_yzs").map(c => c.suit).filter(s => s != suit);
			return new Set(suits).size >= 3;
		},
		aiTarget(target) {
			const { player, repeat } = get.event();
			const att = get.attitude(player, target);
			if (att >= 0 || !lib.skill.SubterraneanSun_yzs.canMatch(player)) return 0;
			const known = target.getCards("e").some(c => lib.skill.SubterraneanSun_yzs.canMatch(player, c.suit));
			if (!known && !target.countCards("h")) return 0;
			if (!repeat && !known && player.hp > 2 && player.countExpansions("Tokamak_yzs") < 6) return 0;
			return -att * (known ? 2 : 1);
		},
		aiPick(button) {
			const { player, target } = get.event(), card = button.link;
			if (!card || typeof card != "object" || get.position(card) == "h" && !card.isKnownBy?.(player)) return 1;
			if (!lib.skill.SubterraneanSun_yzs.canMatch(player, card.suit)) return 0;
			return Math.max(2, 5 + get.value(card, target));
		},
		aiNucleus(button) {
			const { player, card } = get.event();
			const suit = button.link.suit;
			if (suit == card.suit || ui.selected.buttons.some(btn => btn.link.suit == suit)) return 0;
			return Math.max(1, 12 - get.value(button.link, player));
		},
		//group:"SubterraneanSun_yzs_start",
		subSkill: {
			start: {
				locked: true,
				forced: true,
				trigger: {
					global: "phaseBefore",
					player: "enterGame",
				},
				filter(event, player) {
					return (event.name != "phase" || game.phaseNumber == 0);
				},
				async content(event, trigger, player) {
					const cards = get.cards(10);
					let next = player.addToExpansion(cards, "gain2", player)
					next.gaintag.add("Tokamak_yzs");
					await next;
				}
			},

		},
		nobracket: true,
		limited: true,
		skillAnimation: true,
		animationColor: "fire",
		priority: -3,
		trigger: {
			player: "phaseJieshuBegin"
		},
		filter(event, player) {
			if (player.countExpansions("Tokamak_yzs") < 3) return false;
			return game.hasPlayer(cur => cur.countCards("he"))
		},
		async cost(event, trigger, player) {
			event.result = {
				bool: false,
			}
			let result = await player.chooseTarget("限定技：结束阶段，你可：依次将任意角色1张牌和3张【核】置入弃牌堆", "若这四张牌花色各不相同，你分配1点火焰伤害并重复此流程")
				.set("ai", lib.skill.SubterraneanSun_yzs.aiTarget)
				.set("filterTarget", (card, player, target) => {
					if (!target.countCards("he")) return false;
					if (target.hasSkill("hidden_yzs")) return false;
					return true;
				})
				.forResult()
			if (!result.bool) return;
			var next = await player.choosePlayerCard(result.targets[0], "he",
				1,
				"地底太阳：将" + get.translation(result.targets[0]) + "的1张牌置入弃牌堆",
			)
				.set("ai", lib.skill.SubterraneanSun_yzs.aiPick)
				.forResult();
			if (!next.bool) return;
			event.result = {
				bool: true,
				targets: result.targets,
				cost_data: next.cards,
			}
		},
		async content(event, trigger, player) {
			player.awakenSkill("SubterraneanSun_yzs")
			game.broadcastAll(function (current) {
				_status.tempMusic = `ext:一中杀/audio/灵知的太阳信仰 ～ Nuclear Fusion.mp3`;
				game.yzs_playBackgroundMusic();

				game.yzs_setMusicBackground("/extension/一中杀/image/background/SubterraneanSun_yzs.png");

				game.yzs_onBackgroundMusicEnd(() => {
					delete _status.tempMusic;
					game.yzs_playBackgroundMusic();

				}, { once: true });
			}, player);
			game.trySkillAudio("rw_bagua_skill");
			const sun = lib.skill.SubterraneanSun_yzs;
			player.playEffectOL(sun.DiscardEffect, event.targets[0]);
			await event.targets[0].loseToDiscardpile(event.cost_data);
			let cardx = player.getExpansions("Tokamak_yzs")
			let result2 = await player.chooseButton(["你可：依次将任意角色1张牌和3张【核】置入弃牌堆", `${get.translation(get.suit(event.cost_data[0]))}若这四张牌花色各不相同，你分配1点火焰伤害并重复此流程`, cardx])
				.set("selectButton", 3)
				.set("ai", lib.skill.SubterraneanSun_yzs.aiNucleus)
				.set("card", event.cost_data[0])
				.forResult()
			if (!result2.bool) return;
			player.playEffectOL(sun.FuelEffect);
			await player.loseToDiscardpile(result2.links);
			let cards = event.cost_data.concat(result2.links);
			if (cards.length != 4) return;
			let suits = [];
			for (let card of cards) {
				if (!suits.includes(card.suit)) {
					suits.push(card.suit);
				} else return;
			}
			let target2 = await player.chooseTarget("地底太阳", "选择 1 名角色，对其造成1点火焰伤害", true)
				.set("filterTarget", (card, player, target) => {
					return !(target.hasSkill("hidden_yzs"));
				})
				.set("ai", (target2) => {
					const player2 = get.event().player;
					return get.damageEffect(target2, player2, player2, "fire");
				})
				.forResult()
			if (!target2.bool) {
				return;
			}
			player.playEffectOL(sun.DamageEffect, target2.targets[0]);
			await target2.targets[0].damage("fire")
			while (true) {
				event.result = {
					bool: false,
				}
				let result = await player.chooseTarget("你可：依次将任意角色1张牌和3张【核】置入弃牌堆", "若这四张牌花色各不相同，你分配1点火焰伤害并重复此流程")
					.set("repeat", true)
					.set("ai", lib.skill.SubterraneanSun_yzs.aiTarget)
					.set("filterTarget", (card, player, target) => {
						if (!target.countCards("he")) return false;
						if (target.hasSkill("hidden_yzs")) return false;
						return true;
					})
					.forResult()
				if (!result.bool) return;
				var next = await player.choosePlayerCard(result.targets[0], "he",
					1,
					"地底太阳：将" + get.translation(result.targets[0]) + "的1张牌置入弃牌堆",
				)
					.set("ai", lib.skill.SubterraneanSun_yzs.aiPick)
					.forResult();
				if (!next.bool) return;
				event.result = {
					bool: true,
					targets: result.targets,
					cost_data: next.cards,
				}
				if (!event.result.bool) return;

				game.trySkillAudio("rw_bagua_skill");
				player.playEffectOL(sun.DiscardEffect, event.result.targets[0]);
				await event.result.targets[0].loseToDiscardpile(event.result.cost_data);
				let cardx = player.getExpansions("Tokamak_yzs")
				let result2 = await player.chooseButton(["将3张【核】置入弃牌堆", `${get.translation(get.suit(event.result.cost_data[0]))}若这四张牌花色各不相同，你分配1点火焰伤害并重复此流程`, cardx])
					.set("selectButton", 3)
					.set("ai", lib.skill.SubterraneanSun_yzs.aiNucleus)
					.set("card", next.cards[0])
					.forResult()
				if (!result2.bool) return;
				player.playEffectOL(sun.FuelEffect);
				await player.loseToDiscardpile(result2.links);
				let cards = event.result.cost_data.concat(result2.links);
				if (cards.length != 4) return;
				let suits = [];
				for (let card of cards) {
					if (!suits.includes(card.suit)) {
						suits.push(card.suit);
					} else return;
				}

				let target = await player.chooseTarget("地底太阳", "选择 1 名角色，对其造成1点火焰伤害", true)
					.set("filterTarget", (card, player, target) => {
						return !(target.hasSkill("hidden_yzs"));
					})
					.set("ai", (target2) => {
						const player2 = get.event().player;
						return get.damageEffect(target2, player2, player2, "fire");
					})
					.forResult()
				if (!target.bool) {
					return;
				}
				player.playEffectOL(sun.DamageEffect, target.targets[0]);
				await target.targets[0].damage("fire")
			}
		},
		ai: {
			fireAttack: true,
			threaten: 3.2,
			combo: "Tokamak_yzs"
		}
	},
	//拉法尔
	guanxing_yzs: {
		group: ["guanxing_yzs_die"],
		subSkill: {
			die: {
				forceDie: true,
				audio: "ext:一中杀/audio/skill:2",
				priority: 2,
				trigger: {
					player: "dieBefore"
				},
				async cost(event, trigger, player) {
					event.result = await player.chooseTarget(`你即将死亡时，可将本技能及你的记录给予1名其他角色`)
						.set("filterTarget", (card, player, target) => {
							return target != player;
						})
						.set("ai", target => {
							const player = get.player();
							if (target.hasSkill("guanxing_yzs")) return 0;
							return get.attitude(player, target) * (1 + Math.min(target.hp, 4) / 4);
						})
						.forResult()
				},
				async content(event, trigger, player) {
					game.broadcastAll((name) => {
						if (get.character(name).img) lib.card["guanxing_yzs"].image = get.character(name).img
						else {
							let type = "character";
							let src, noskin = false;
							let ext = ".jpg";
							let subfolder = "default";
							if (type) {
								let dbimage = null, extimage = null, modeimage = null, nameinfo, gzbool = false;
								const mode = get.mode();
								if (type === "character") {
									nameinfo = get.character(name);
									if (lib.characterPack[`mode_${mode}`] && lib.characterPack[`mode_${mode}`][name]) {
										if (mode === "guozhan") {
											if (name.startsWith("gz_shibing")) {
												name = name.slice(3, 11);
											} else {
												if (lib.config.mode_config.guozhan.guozhanSkin && nameinfo && nameinfo.hasSkinInGuozhan) {
													gzbool = true;
												}
												name = name.slice(3);
											}
										} else {
											modeimage = mode;
										}
									} else if (name.includes("::")) {
										name = name.split("::");
										modeimage = name[0];
										name = name[1];
									}
								}
								let imgPrefixUrl;
								if (!modeimage && nameinfo) {
									if (nameinfo.img) {
										imgPrefixUrl = nameinfo.img;
									} else if (nameinfo.trashBin) {
										for (const value of nameinfo.trashBin) {
											if (value.startsWith("img:")) {
												imgPrefixUrl = value.slice(4);
												break;
											} else if (value.startsWith("ext:")) {
												extimage = value;
												break;
											} else if (value.startsWith("db:")) {
												dbimage = value;
												break;
											} else if (value.startsWith("mode:")) {
												modeimage = value.slice(5);
												break;
											} else if (value.startsWith("character:")) {
												name = value.slice(10);
												break;
											}
										}
									}
								}
								if (type === "character" && lib.config.skin[name] && !noskin) {
									src = lib.config.skin[name][1];
								} else if (imgPrefixUrl) {
									src = imgPrefixUrl;
								} else if (extimage) {
									src = extimage.replace(/^ext:/, "extension/");
								} else if (dbimage) {
									this.setBackgroundDB(dbimage.slice(3)).then(lib.filter.none);
									return this;
								} else if (modeimage) {
									src = `image/mode/${modeimage}/character/${name}${ext}`;
								} else if (type === "character") {
									src = `image/character/${gzbool ? "gz_" : ""}${name}${ext}`;
								} else {
									src = `image/${type}/${subfolder}/${name}${ext}`;
								}
							} else {
								src = `image/${name}${ext}`;
							}
							lib.card["guanxing_yzs"].image = src
						}
						if (_status.tempMusic == `ext:一中杀/audio/怪獣2.mp3`) return false;
						_status.tempMusic = `ext:一中杀/audio/怪獣1.mp3`;
						game.yzs_playBackgroundMusic();
						game.yzs_onBackgroundMusicEnd(() => {
							delete _status.tempMusic;
							game.yzs_playBackgroundMusic();
						}, { once: true });
					}, player.name);
					player.addMark("guanxing_yzs_awake", 1, false)
					let target = event.targets[0];
					let storage = player.getStorage("guanxing_yzs")
					player.storage.guanxing_yzs = [];
					player.markSkill("guanxing_yzs")
					player.removeSkill("guanxing_yzs")
					player.unmarkSkill("guanxing_yzs")
					let vcards = [game.createCard("guanxing_yzs", "", "")];
					player.$give(vcards, target);
					target.addSkill("guanxing_yzs")
					target.markAuto("guanxing_yzs", storage)
				}
			},
			awake: {
				name: `地球在运动`,
				audio: "ext:一中杀/audio/skill:1",
				locked: true,
				unique: true,
				skillAnimation: true,
				animationColor: "thunder",
				async content(event, trigger, player) {
					if (_status.guanxing_yzs_awake) return;
					_status.guanxing_yzs_awake = true;
					game.broadcastAll(() => {
						if (_status.tempMusic == `ext:一中杀/audio/怪獣2.mp3`) return false;
						_status.tempMusic = `ext:一中杀/audio/怪獣2.mp3`;
						game.yzs_playBackgroundMusic();
						game.yzs_onBackgroundMusicEnd(() => {
							delete _status.tempMusic;
							game.yzs_playBackgroundMusic();
						}, { once: true });
					});
					player.addMark("guanxing_yzs_awake", 1, false)
				},
			},
		},
		marktext: "地",
		intro: {
			markcount: "storage",
			mark(dialog, content, player) {
				if (player.countMark("guanxing_yzs_awake")) {
					dialog.addText(`地动说已被证明`);
					return;
				} else {
					dialog.addText(`地动说尚未被证明`);
				}
				const storage = player.getStorage("guanxing_yzs").sort(function (a, b) {
					return a - b;
				});
				if (storage.length) {
					dialog.addText(`已记录的点数：`);
					let str = ``;
					for (let num of storage) {
						str += num + ' ';
					}
					dialog.addText(str);
				} else {
					dialog.addText(`当前未有记录`);
				}
			},
		},
		audio: "ext:一中杀/audio/skill:5",
		priority: -2,
		trigger: {
			global: "phaseBegin"
		},
		frequent: true,
		filter(event, player) {
			if ((!player.storage.guanxing_yzs || player.storage.guanxing_yzs.length < 13) && event.player != player) return false;
			return true;
		},
		async content(event, trigger, player) {
			const cards = get.cards(5);
			await game.cardsGotoOrdering(cards);
			let numbers = [];
			let map = {};
			while (cards.length > 0) {
				if (numbers.length >= 2 && !cards.some(card => numbers.includes(card.number))) break;
				let result = await player.chooseButtonTarget()
					.set("createDialog", ["记录并分配其中至多2种点数的牌，然后将剩余牌任意置顶或置底", cards])
					.set("selectButton", [1, Infinity])
					.set("filterButton", function (button) {
						if (!ui.selected.buttons.length) {
							return true
						} else {
							const numbers = get.event().numbers.slice(0);
							for (let card of ui.selected.buttons) {
								if (!numbers.includes(card.number)) {
									numbers.push(card.number);
								}
							}
							if (numbers.length >= 2) return numbers.includes(button.number)
							return true;
						}
					})
					.set("numbers", numbers)
					.set("complexSelect", true)
					.set("filterTarget", (card, player, target) => {
						if (target.hasSkill("hidden_yzs")) return false;
						return true;
					})
					.set("ai1", button => {
						const player = get.player();
						const number = button.link.number, ranks = new Set(get.event().numbers);
						for (const selected of ui.selected.buttons) ranks.add(selected.link.number);
						if (ranks.size >= 2 && !ranks.has(number)) return 0;
						const fresh = !ranks.has(number) && !player.getStorage("guanxing_yzs").includes(number);
						return get.value(button.link, player) + (fresh ? 3 : 0);
					})
					.set("ai2", target => {
						const player = get.player();
						return get.attitude(player, target) * (1 + Math.max(0, 3 - target.countCards("h")) / 3);
					})
					.forResult();
				if (!result.bool) break;
				if (result.links?.length) {
					cards.removeArray(result.links);
					for (let card of result.links) {
						if (!numbers.includes(card.number)) {
							numbers.push(card.number);
						}
					}
					if (!map[result.targets[0].playerid]) map[result.targets[0].playerid] = [];
					map[result.targets[0].playerid].addArray(result.links);
				}
			}
			player.markAuto("guanxing_yzs", numbers);
			if (player.storage.guanxing_yzs.length >= 13 && player.hasSkill("guanxing_yzs") && !player.countMark("guanxing_yzs_awake")) {
				await player.useSkill("guanxing_yzs_awake")
			}
			if (Object.keys(map).length) {
				for (const target of game.filterPlayer()) {
					if (map[target.playerid]) {
						await target.gain(map[target.playerid], "draw");
					}
				}
			}
			if (cards.length) {
				const result = await player.chooseToMove("观星：点击或拖动将牌置于牌堆顶或牌堆底", true)
					.set("list", [["牌堆顶", cards], ["牌堆底"]])
					.set("recipient", _status.currentPhase || player)
					.set("processAI", function (list) {
						const { player, recipient } = get.event();
						const ally = get.attitude(player, recipient) > 0;
						const cards = list[0][1].slice().sort((a, b) => (ally ? 1 : -1) * (get.value(b, recipient) - get.value(a, recipient)));
						const top = [];
						for (const delayed of recipient.getCards("j")) {
							if (!cards.length) break;
							const judge = get.judge(delayed);
							let pick = 0;
							for (let i = 1; i < cards.length; i++) {
								if ((judge(cards[i]) - judge(cards[pick])) * (ally ? 1 : -1) > 0) pick = i;
							}
							top.push(cards.splice(pick, 1)[0]);
						}
						const bottom = [];
						for (const card of cards) {
							if ((get.value(card, recipient) >= 5) == ally) top.push(card);
							else bottom.push(card);
						}
						return [top, bottom];
					})
					.forResult();
				if (result?.bool) {
					const top = result.moved[0],
						bottom = result.moved[1];
					top.reverse();
					for (var i = 0; i < top.length; i++) {
						ui.cardPile.insertBefore(top[i], ui.cardPile.firstChild);
					}
					for (i = 0; i < bottom.length; i++) {
						ui.cardPile.appendChild(bottom[i]);
					}
					game.updateRoundNumber();
					await game.delayx();
				}
			}
		},
		ai: {
			threaten: 1.2,
			guanxing: true,
		},
	},
	chushi_yzs: {
		group: ["chushi_yzs_dying"],
		subSkill: {
			dying: {
				audio: "chushi_yzs",
				priority: 1,
				trigger: {
					player: "dying"
				},
				filter(event, player) {
					return player.hasSkill("guanxing_yzs")
				},
				prompt2: `你濒死时可失去${get.poptip("guanxing_yzs")}，然后恢复全部体力并令${get.poptip("cesuan_yzs")}次数上限+1。`,
				check(event, player) {
					return player.countCards("h", card => ["tao", "jiu"].includes(get.name(card, player))) < 1 - player.hp;
				},
				async content(event, trigger, player) {
					player.removeSkill("guanxing_yzs");
					await player.recoverTo(player.maxHp);
					player.addMark("cesuan_yzs", 1, false)
				}
			}
		},
		locked: true,
		priority: -3,
		trigger: {
			target: "useCardToTarget",
		},
		forced: true,
		audio: "ext:一中杀/audio/skill:2",
		preHidden: true,
		filter(event, player) {
			return false;
			if (event.player == player) return false;
			if (!get.tag(event.card, "damage")) return false;
			return event.player && !player.isMaxCard() && !player.isMinCard();
		},
		async content(event, trigger, player) {
			trigger.getParent().excluded.add(player);
			let result = await trigger.player
				.chooseButton([`令 ${get.translation(player)} 摸或弃1张牌`, [["摸牌", "弃牌"], "tdnodes"]], true)
				.set("filterButton", button => {
					const target = get.event().target;
					if (button.link == "弃牌") return target.countCards("he");
					return true;
				})
				.set("target", player)
				.set("ai", button => {
					const player = get.event().player;
					const target = get.event().target;
					if (button.link == "摸牌") return get.attitude(player, target) > 0;
					return get.attitude(player, target) <= 0
				})
				.forResult();
			if (!result.bool) return;
			if (result.links?.length) {
				if (result.links[0] == "摸牌") {
					await player.draw();
				} else {
					await player.chooseToDiscard("he", true)
				}
			}
		},
		ai: {
			threaten: 1.1
		}
	},
	cesuan_yzs: {
		enable: 'phaseUse',
		usable(skill, player) {
			return player.countMark("cesuan_yzs") + 1;
		},
		filter(event, player) {
			return player.countCards("he") >= 2;
		},
		selectCard: 2,
		filterCard: true,
		position: "he",
		check(card) {
			const first = ui.selected.cards[0];
			const bonus = first && card.number != first.number && card.number + first.number <= 13 ? 1.5 : 0;
			return 6 + bonus - get.value(card, get.player());
		},
		async content(event, trigger, player) {
			await player.useSkill("guanxing_yzs");
			const cards = await game.cardsGotoOrdering(get.bottomCards()).cards,
				number = cards.length ? get.number(cards[0]) : 0;
			await player.showCards(cards, `${get.translation(player)}发动了【测算】`, true);
			if (event.cards.length != 2) return;
			let sum = event.cards[0].number + event.cards[1].number;
			let sub = [event.cards[0].number - event.cards[1].number, event.cards[1].number - event.cards[0].number]
			let ai = function (target) { };
			let prompt = ``;
			if (number == sum) {
				ai = function (target) {
					const player = get.player();
					return get.recoverEffect(target, player, player)
				}
				prompt = `你令任意角色恢复1点体力`
			} else if (sub.includes(number)) {
				ai = function (target) {
					const player = get.player();
					return get.damageEffect(target, player, player)
				}
				prompt = `你对任意角色造成1点伤害`
			}
			if (!prompt) return;
			let result = await player.chooseTarget(prompt)
				.set("filterTarget", (card, player, target) => {
					if (target.hasSkill("hidden_yzs")) return false;
					return true;
				})
				.set("ai", ai)
				.forResult();
			if (result?.bool && result?.targets?.length) {
				let target = result.targets[0];
				if (prompt == `你令任意角色恢复1点体力`) {
					await target.recover();
				} else {
					await target.damage();
				}
			}
		},
		ai: {
			order: 6,
			result: {
				player: 2
			}
		}
	},
	//葛天
	shigu_yzs: {
		group: ["shigu_yzs_buff", "shigu_yzs_change"],
		subSkill: {
			buff: {
				mark: true,
				marktext: "骨",
				intro: {
					mark(dialog, _, player) {
						dialog.addText(`【骨相】角色不可成为【桃】的目标且对 葛天 使用【杀】无次数限制`);
					},
				},
				nopop: true,
				charlotte: true,
				mod: {
					targetEnabled(card, player, target, now) {
						if (card.name == "tao") {
							return false;
						}
					},
					cardUsableTarget(card, player, target) {
						if (card?.name == "sha" && target.hasSkill("shigu_yzs")) return true;
					},
				},
			},
			change: {
				audio: "shigu_yzs",
				trigger: {
					global: ["loseAfter", "equipAfter", "addJudgeAfter", "gainAfter", "loseAsyncAfter", "addToExpansionAfter"],
				},
				priority: 2,
				filter(event, player) {
					if (!event.player) return false;
					if (event.player == player) return false;
					if (event.player.hasSkill("shigu_yzs_buff")) return false;
					if (event.player.countCards("h") != player.countCards("h")) {
						return false;
					}
					let gain = 0,
						lose = 0;
					if (event.getg) {
						gain = event.getg(event.player).length;
					}
					if (event.getl) {
						lose = event.getl(event.player).hs.length;
					}
					return gain != lose;
				},
				async cost(event, trigger, player) {
					event.result = await player
						.chooseTarget(`你可令其他角色退出${get.poptip("shigu_yzs_buff")}，然后其进入【骨相】`, `【骨相】角色不可成为【桃】的目标且对 你 使用【杀】无次数限制`, function (card, player, target) {
							return !target.hasSkill("shigu_yzs_buff") && target == get.event().target
						})
						.set("ai", function (target) {
							const player = get.player();
							if (target.hp > 2 && target.countCards("h") >= 4 && player.hp <= 2) return 0;
							return -get.attitude(player, target);
						})
						.set("onChooseTarget", function () {
							const event = get.event();
							event.targetprompt2.add(target => {
								if (target.hasSkill("shigu_yzs_buff")) return `骨相`
							});
						})
						.set("target", trigger.player)
						.set("animate", false)
						.forResult();
				},
				async content(event, trigger, player) {
					const target = event.targets[0];
					for (let cur of game.filterPlayer()) {
						if (cur == player) continue;
						if (cur == target) continue;
						cur.removeTip("shigu_yzs_buff");
						cur.removeSkill("shigu_yzs_buff")
					}
					target.addTip("shigu_yzs_buff", "骨相", false);
					target.addSkill("shigu_yzs_buff")
				},
			}
		},
		audio: "ext:一中杀/audio/skill:2",
		locked: true,
		mod: {
			ignoredHandcard(card, player) {
				if (get.name(card) == "sha") {
					return true;
				}
			},
			cardDiscardable(card, player, name) {
				if (name === "phaseDiscard" && get.name(card) == "sha") {
					return false;
				}
			},
			cardEnabled(card, player) {
				if (get.name(card) != "sha") return;
				if (!card.isCard) return;
				if (!card.cards || !card.cards.length) return;
				if (card.cards.some(c => !player.getCards("h").includes(c))) return;
				return false;
			},
			cardRespondable(card, player) {
				if (get.name(card) != "sha") return;
				if (!card.isCard) return;
				if (!card.cards || !card.cards.length) return;
				if (card.cards.some(c => !player.getCards("h").includes(c))) return;
				return false;
			},
			cardUsable(card, player) {
				if (get.name(card) != "sha") return;
				if (!card.isCard) return;
				if (!card.cards || !card.cards.length) return;
				if (card.cards.some(c => !player.getCards("h").includes(c))) return;
				return false;
			},
		},
		enable: ["chooseToRespond", "chooseToUse"],
		filterCard: {
			name: "sha",
		},
		viewAs: {
			name: "shan",
		},
		prompt: "将一张杀当闪使用或打出",
		check(card) {
			return 12 - get.value(card, get.player());
		},
		position: "hs",
		viewAsFilter(player) {
			if (!player.countCards("hs", "sha")) {
				return false;
			}
		},
		ai: {
			respondShan: true,
			skillTagFilter(player) {
				if (!player.countCards("hs", "sha")) {
					return false;
				}
			},
			effect: {
				target(card, player, target, current) {
					if (get.tag(card, "respondShan") && current < 0) {
						return 0.6;
					}
				},
			},
			order: 4,
			useful: -1,
			value: -1,
			basic: {
				useful: (card, i) => {
					let player = _status.event.player,
						basic = [7, 5.1, 2],
						num = basic[Math.min(2, i)];
					if (player.hp > 2 && player.hasSkillTag("maixie")) {
						num *= 0.57;
					}
					if (player.hasSkillTag("freeShan", false, null, true) || player.getEquip("rewrite_renwang")) {
						num *= 0.8;
					}
					return num;
				},
				value: [7, 5.1, 2],
			},
			result: {
				player: 1,
			},
		},
	},
	lingleidegu_yzs: {
		subSkill: {
			1: {
				persevereSkill: true,
				audio: "ext:一中杀/audio/skill:2",
				async content(event, trigger, player) {
					await player.draw(3);
					if (player.countCards("h") > 0) await player.chooseToDiscard([1, Infinity], true)
						.set("prompt", `另类的骨`)
						.set("prompt2", `弃至少2张牌或1张【杀】`)
						.set("ai", card => {
							if (ui.selected.cards.length >= 2 || ui.selected.cards.some(c => c.name == "sha")) return 0;
							return (card.name == "sha" ? 16 : 12) - get.value(card, get.player());
						})
						.set("filterOk", () => {
							if (ui.selected.cards?.some(card => card.name == "sha")) return true;
							return ui.selected.cards?.length >= 2;
						})
				},
				ai: {
					order: 2,
					result: {
						player(player, target) {
							return 1
						},
					},
				},
			},
			2: {
				audio: "lingleidegu_yzs_1",
				persevereSkill: true,
				filterX(player) {
					return player.countCards("h") > 0;
				},
				async content(event, trigger, player) {
					if (player.countCards("h") <= 0) return;
					const cards = await game.cardsGotoOrdering(get.cards(player.countCards("h"))).cards;
					let cardx = cards.sort();
					await player.showCards(cards, `${get.translation(player)}发动了【另类的骨】`, true);
					let result = await player
						.chooseButton(["获得其中一种牌名的牌", cardx], 1, true)
						.set("selectButton", () => {
							if (ui.selected?.buttons?.length) return -1;
							return 1;
						})
						.set("filterButton", (button) => {
							if (ui.selected?.buttons?.length) {
								const btn = ui.selected.buttons[0];
								return get.name(button.link) == get.name(btn.link);
							}
							return true;
						})
						.set("ai", button => {
							let cards = get.event().cards.slice(0)
							cards = cards.filter(i => get.name(i) == get.name(button.link))
							return cards.reduce((total, card) => total + get.value(card, get.player()), 0);
						})
						.set("cards", cards)
						.forResult();
					await player.gain(result.links, "gain2")
				},
				ai: {
					order: 2,
					result: {
						player(player, target) {
							return 1
						},
					},
				},
			},
			3: {
				audio: "lingleidegu_yzs_1",
				persevereSkill: true,
				filterX(player) {
					return game.countPlayer(function (target) {
						return lib.skill.lingleidegu_yzs_3.filterTarget(null, player, target)
					}) > 0
				},
				filterTarget(card, player, target) {
					if (target == player) return false;
					if (target.hasSkill("hidden_yzs")) return false;
					return target.hasSkill("shigu_yzs_buff")
				},
				async content(event, trigger, player) {
					const target = event.target;
					await player.swapHandcards(target);
				},
				ai: {
					order: 1,
					result: {
						player(player, target) {
							const gain = target.countCards("h") - player.countCards("h");
							return get.attitude(player, target) < 0 ? gain * 2 : 0;
						},
					},
				},
			},
		},
		locked: true,
		nobracket: true,
	},
	duyidexiang_yzs: {
		subSkill: {
			1: {
				persevereSkill: true,
				audio: "ext:一中杀/audio/skill:2",
				async content(event, trigger, player) {
					player.addSkill("duyidexiang_yzs_buff1")
				},
				ai: {
					order: 2,
					result: {
						player(player, target) {
							return 1
						},
					},
				},
			},
			buff1: {
				audio: "duyidexiang_yzs_1",
				mark: false,
				limited: true,
				skillAnimation: false,
				init: function (player, skill) {
					player.yzs_InitShunfaji(skill);
				},
				onremove(player, skill) {
					if (player.node.yzs_shunfajiButtons) {
						player.node.yzs_shunfajiButtons.forEach(btn => { if (btn.innerHTML == get.translation(skill)) btn.delete() });
					}
				},
				clickable: function (player) {
					player.yzs_UseShunfaji("duyidexiang_yzs_buff1");
				},
				hiddenCard: function (player, name) {
					return name == 'jiu' || name == "tao" || name == "sha" || name == "shan"
				},
				clickableFilter: function (player) {
					return true
				},
				clickableContent: async function (event, trigger, player) {
					let ask = await player.chooseBool(`是否发动【独一的相·Ⅰ】?<br>你摸或弃至多2张牌`)
						.set("ai", () => true)
						.forResult();
					if (!ask.bool) return;
					let next = player.useSkill("duyidexiang_yzs_buff1")
					await next;
				},
				enable: ["chooseToUse", "chooseToRespond"],
				filter(event, player) {
					let evt = event.getParent();
					if (evt.name != "phaseUse" && evt.name != "_save") return false;
					if (event.responded) return false;
					return true
				},
				async content(event, trigger, player) {
					player.removeSkill("duyidexiang_yzs_buff1")
					let result = await player.chooseToDiscard([1, 2], `弃至多2张牌，否则摸至多2张牌`)
						.set("ai", card => -get.value(card, get.player()) - 3)
						.forResult();
					if (!result || !result.bool) {
						result = await player.chooseButton([
							"摸1~2张牌",
							[
								[
									[1, "1"],
									[2, "2"],
								],
								"tdnodes",
							],
						])
							.set("forced", true)
							.set("selectButton", 1)
							.set("filterButton", function (button) {
								return true
							})
							.set("ai", (button) => {
								return button.link
							})
							.forResult();
						if (result?.bool) {
							await player.draw(result?.links[0])
						}
					}
					const evt = event.getParent(2);
					if (evt.name == "chooseToUse") {
						evt.goto(0);
						delete evt.openskilldialog;
					}
				},
				ai: {
					order: 10,
					result: {
						player: 1,
					},
				},
			},
			2: {
				persevereSkill: true,
				audio: "duyidexiang_yzs_1",
				async content(event, trigger, player) {
					player.addSkill("duyidexiang_yzs_buff2")
				},
				ai: {
					order: 2,
					result: {
						player(player, target) {
							return 1
						},
					},
				},
			},
			buff2: {
				audio: "duyidexiang_yzs_1",
				mark: false,
				limited: true,
				skillAnimation: false,
				init: function (player, skill) {
					player.yzs_InitShunfaji(skill);
				},
				onremove(player, skill) {
					if (player.node.yzs_shunfajiButtons) {
						player.node.yzs_shunfajiButtons.forEach(btn => { if (btn.innerHTML == get.translation(skill)) btn.delete() });
					}
				},
				clickable: function (player) {
					player.yzs_UseShunfaji("duyidexiang_yzs_buff2");
				},
				hiddenCard: function (player, name) {
					return name == 'jiu' || name == "tao" || name == "sha" || name == "shan"
				},
				clickableFilter: function (player) {
					if (!game.hasPlayer(function (target) {
						return (!target.hasSkill("hidden_yzs"))
					})) return false;
					return true
				},
				clickableContent: async function (event, trigger, player) {
					let target = await player.chooseTarget("独一的相·Ⅱ", "你令任意角色摸或弃至多2张牌", false)
						.set("filterTarget", (card, player, target) => {
							return !(target.hasSkill("hidden_yzs"));
						})
						.set("ai", target => {
							const player = get.player();
							return get.attitude(player, target) * lib.skill.duyidexiang_yzs_buff2.ai.result.target(player, target);
						})
						.forResult()
					if (!target.bool) {
						return;
					}
					let next = player.useSkill("duyidexiang_yzs_buff2")
					next.targets = target.targets;
					await next;
				},
				enable: ["chooseToUse", "chooseToRespond"],
				filter(event, player) {
					let evt = event.getParent();
					if (evt.name != "phaseUse" && evt.name != "_save") return false;
					if (event.responded) return false;
					return true
				},
				filterTarget: function (card, player, target) {
					return !(target.hasSkill("hidden_yzs"));
				},
				selectTarget: 1,
				async content(event, trigger, player) {
					player.removeSkill("duyidexiang_yzs_buff2")
					let target = event.targets[0];
					let result = await player.chooseButton([
						`令 ${get.translation(target)} 摸或弃至多2张牌`,
						[
							[
								["draw", "摸"],
								["discard", "弃"],
							],
							"tdnodes",
						],
						[
							[
								[1, "1"],
								[2, "2"],
							],
							"tdnodes",
						],
					])
						.set("forced", true)
						.set("selectButton", 2)
						.set("filterButton", function (button) {
							if (!ui.selected.buttons || !ui.selected.buttons.length) return true;
							let btn = ui.selected.buttons[0];
							if (typeof btn.link == "string") {
								return typeof button.link !== "string"
							} else {
								return typeof button.link === "string"
							}
						})
						.set("target", target)
						.set("ai", (button) => {
							if (typeof button.link != "string") return button.link;
							const { player, target } = get.event();
							return (get.attitude(player, target) < 0 ? "discard" : "draw") == button.link ? 3 : 0;
						})
						.forResult();
					if (result?.bool) {
						let methods = result.links?.filter(i => typeof i == "string");
						let num = (result.links?.filter(i => typeof i !== "string"))[0] || 2;
						if (methods && methods[0] == "draw") {
							await target.draw(num)
						} else {
							await target.chooseToDiscard(num, true)
						}
					}
					const evt = event.getParent(2);
					if (evt.name == "chooseToUse") {
						evt.goto(0);
						delete evt.openskilldialog;
					}
				},
				ai: {
					order: 8,
					result: {
						target(player, target) {
							if (get.attitude(player, target) < 0) return -Math.min(2, target.countCards("h"));
							return target.countCards("h") < 3 ? 2 : 1;
						},
					},
				},
			},
			3: {
				persevereSkill: true,
				audio: "duyidexiang_yzs_1",
				async content(event, trigger, player) {
					player.addSkill("duyidexiang_yzs_buff3")
				},
				ai: {
					order: 2,
					result: {
						player(player, target) {
							return 1
						},
					},
				},
			},
			buff3: {
				audio: "duyidexiang_yzs_1",
				mark: false,
				limited: true,
				skillAnimation: false,
				init: function (player, skill) {
					player.yzs_InitShunfaji(skill);
				},
				onremove(player, skill) {
					if (player.node.yzs_shunfajiButtons) {
						player.node.yzs_shunfajiButtons.forEach(btn => { if (btn.innerHTML == get.translation(skill)) btn.delete() });
					}
				},
				clickable: function (player) {
					player.yzs_UseShunfaji("duyidexiang_yzs_buff3");
				},
				hiddenCard: function (player, name) {
					return name == 'jiu' || name == "tao" || name == "sha" || name == "shan"
				},
				clickableFilter: function (player) {
					if (!game.hasPlayer(function (target) {
						return (!target.hasSkill("hidden_yzs"))
					})) return false;
					return true
				},
				clickableContent: async function (event, trigger, player) {
					let target = await player.chooseTarget("独一的相·Ⅲ", "你视为使用无距离限制且不可响应的普通【杀】", false)
						.set("filterTarget", (card, player, target) => {
							return !(target.hasSkill("hidden_yzs")) && player.canUse({ name: "sha", isCard: true }, target, false)
						})
						.set("ai", target => {
							const player = get.player();
							return get.effect(target, { name: "sha", isCard: true }, player, player)
						})
						.forResult()
					if (!target.bool) {
						return;
					}
					let next = player.useSkill("duyidexiang_yzs_buff3")
					next.targets = target.targets;
					await next;
				},
				enable: ["chooseToUse", "chooseToRespond"],
				filter(event, player) {
					let evt = event.getParent();
					if (evt.name != "phaseUse" && evt.name != "_save") return false;
					if (event.responded) return false;
					return game.hasPlayer(function (target) {
						return player.canUse({ name: "sha", isCard: true }, target, false)
					})
				},
				filterTarget: function (card, player, target) {
					return !(target.hasSkill("hidden_yzs")) && player.canUse({ name: "sha", isCard: true }, target, false)
				},
				selectTarget: 1,
				multitarget: true,
				async content(event, trigger, player) {
					player.removeSkill("duyidexiang_yzs_buff3")
					let next = player.useCard({ name: "sha", isCard: true }, event.targets);
					next.directHit = event.targets;
					await next;
				},
				ai: {
					order: 8,
					result: {
						target(player, target) {
							return get.effect(target, { name: "sha", isCard: true }, player, target);
						}
					},
				},
			},
		},
		locked: true,
		nobracket: true,
	},
	wosiguwozai_yzs: {
		group: ["wosiguwozai_yzs_sha", "wosiguwozai_yzs_damage", "wosiguwozai_yzs_storm", "wosiguwozai_yzs_summon"],
		subSkill: {
			sha: {
				audio: "ext:一中杀/audio/skill:2",
				forced: true,
				priority: 6,
				trigger: {
					player: "loseAfter",
					global: ["equipAfter", "addJudgeAfter", "gainAfter", "loseAsyncAfter", "addToExpansionAfter"],
				},
				filter(event2, player2) {
					const evt = event2.getl(player2);
					if (!evt?.hs?.length) {
						return false;
					}
					const hs = evt.hs;
					if (!hs.some((card) => get.name(card) == "sha")) {
						return false;
					}
					return true;
				},
				async content(event, trigger, player) {
					await player.yzs_addPassion();
				},
			},
			damage: {
				forced: true,
				popup: false,
				priority: -13,
				trigger: {
					global: "damageBegin3"
				},
				filter(event, player) {
					return player.yzs_hasCountDown(i => i.name == "wosiguwozai_yzs")
				},
				async content(event, trigger, player) {
					await player.yzs_updateCountDown(player.yzs_getCountDown(i => i.name == "wosiguwozai_yzs"));
				},
			},
			storm: {
				priority: 6,
				popup: false,
				forced: true,
				trigger: {
					global: ["yzs_cancelStormEnd", "yzs_SummonStormEnd", "yzs_changeStormEnd"],
				},
				filter(event, player) {
					if (event.before != "chenyuStorm") return false;
					if (event.storm == "chenyuStorm") return false;
					return player.yzs_hasCountDown(i => i.name == "wosiguwozai_yzs")
				},
				async content(event, trigger, player) {
					let cds = player.yzs_getCountDown(i => i.name == "wosiguwozai_yzs")
					for (let cd of cds) {
						await player.yzs_clearCountDown(cd);
						if (cd.num > 0) await player.yzs_addPassion(cd.num)
					}
				},
			},
			summon: {
				priority: 5,
				popup: false,
				forced: true,
				trigger: {
					player: ["yzs_SummonStormEnd"],
				},
				filter(event, player) {
					return event.storm == "chenyuStorm"
				},
				async content(event, trigger, player) {
					game.broadcastAll((player) => {
						_status.chenyuStorm = player;
					})
				},
			},
		},
		locked: true,
		nobracket: true,
		forced: true,
		priority: 4,
		//	skillAnimation: "legend",
		//	animationColor: "fire",
		//	audio: "ext:一中杀/audio/skill:1",
		trigger: {
			player: "yzs_addPassionAfter",
		},
		filter(event, player) {
			return player.countMark("Passion_yzs") >= 5;
		},
		async content(event, trigger, player) {
			player.clearMark("Passion_yzs", false);
			game.broadcastAll(() => {
				var video = game.yzs_createEffectMedia("VIDEO");
				video.className = "anime";

				Object.assign(video, {
					src: lib.assetURL + "/extension/一中杀/image/background/wosiguwozai_yzs.MP4",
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
			if (_status._yzsStorm == "chenyuStorm") {
				await player.yzs_clearCountDown(player.yzs_getCountDown(i => i.name == "wosiguwozai_yzs"));
				if (!player.yzs_hasCountDown(i => i.name == "wosiguwozai_yzs")) player.yzs_setCountDown({
					num: 5,
					once: true,
					repeatNum: 5,
					command: {
						async todo(player) {
							if (_status._yzsStorm == "chenyuStorm") await player.yzs_cancelStorm();
						},
						list: [player],
					},
					value(item, player) {
						return 3;
					},
					name: "wosiguwozai_yzs",
					prompt: `失去本吟唱并终止【谶语风暴】。场上角色受到伤害时，本吟唱-1。【谶语风暴】结束时，失去本吟唱并获得剩余吟唱数点激情`,
					skill: "wosiguwozai_yzs"
				});
				const players = game.filterPlayer(cur => cur.hasSkill("shigu_yzs_buff") && !cur.hasSkill("hidden_yzs"));
				for (let p of players) {
					let result = await player.chooseButton([
						`选择令 ${get.translation(p)} 恢复或失去1点体力`,
						[
							[
								["recover", "恢复"],
								["losehp", "失去"],
							],
							"tdnodes",
						],
					])
						.set("forced", true)
						.set("selectButton", 1)
						.set("filterButton", function (button) {
							return true
						})
						.set("ai", (button) => {
							const player = get.player();
							const target = get.event().target;
							return button.link == "recover" ? get.recoverEffect(target, target, player) : get.effect(target, { name: "losehp" }, target, player);
						})
						.set("target", p)
						.forResult();
					if (result?.bool && result?.links[0] == "recover") {
						await p.recover();
					} else {
						await p.loseHp();
					}
				}
			} else {
				await player.yzs_SummonStorm("chenyuStorm");
				if (!player.yzs_hasCountDown(i => i.name == "wosiguwozai_yzs")) player.yzs_setCountDown({
					num: 5,
					once: true,
					repeatNum: 5,
					command: {
						async todo(player) {
							if (_status._yzsStorm == "chenyuStorm") await player.yzs_cancelStorm();
						},
						list: [player],
					},
					value(item, player) {
						return 3;
					},
					name: "wosiguwozai_yzs",
					prompt: `终止【谶语风暴】。场上角色受到伤害时，本吟唱-1。【谶语风暴】结束时，失去本吟唱并获得剩余吟唱数点激情`,
					skill: "wosiguwozai_yzs"
				});
			}
		},
	},
	chenyuStorm_skill: {
		group: "chenyuStorm_skill_instant",
		subSkill: {
			instant: {
				name: "谶语风暴",
				popup: false,
				locked: true,
				log: false,
				stormskill: true,
				async content(event, trigger, player) {
					let result = _status.currentPhase == player ? await player.chooseButton([
						`选择令你本回合或下回合${get.poptip("RE_AP")}+2`,
						[
							[
								["now", "本回合"],
								["after", "下回合"],
							],
							"tdnodes",
						],
					])
						.set("forced", true)
						.set("selectButton", 1)
						.set("filterButton", function (button) {
							return true
						})
						.set("ai", (button) => {
							const player = get.player();
							return button.link == "now" ? Number(player.isPhaseUsing() && player.countMark("RE_AP") < 2) : 0.5;
						})
						.forResult() : { bool: false };
					if (result?.bool && result?.links[0] == "now") {
						await player.addMark("RE_AP", 2, false);
					} else {
						player.addSkill("chenyuStorm_skill_buff")
					}
				}
			},
			buff: {
				priority: 199,
				trigger: {
					player: "phaseBegin",
				},
				charlotte: true,
				forced: true,
				filter(event, player) {
					return true;
				},
				async content(event, trigger, player) {
					player.addMark("RE_AP", 2, false)
				},
			},
		},
		locked: true,
		popup: false,
		stormskill: true,
		trigger: {
			player: "phaseBegin",
		},
		filter(event, player) {
			return _status.chenyuStorm
		},
		forced: true,
		async content(event, trigger, player) {
			let result = await _status.chenyuStorm.chooseButton([
				`选择令 ${get.translation(player)} 恢复或失去1点体力`,
				[
					[
						["recover", "恢复"],
						["losehp", "失去"],
					],
					"tdnodes",
				],
			])
				.set("forced", true)
				.set("selectButton", 1)
				.set("filterButton", function (button) {
					return true
				})
				.set("ai", (button) => {
					const player = get.player();
					const target = get.event().target;
					return button.link == "recover" ? get.recoverEffect(target, target, player) : get.effect(target, { name: "losehp" }, target, player);
				})
				.set("target", player)
				.forResult();
			if (result?.bool && result?.links[0] == "recover") {
				await player.recover();
			} else {
				await player.loseHp();
			}
		},
		priority: -25,
	},
	//双面国王
	KingsTrove_yzs: {
		group: ["KingsTrove_yzs_use", "KingsTrove_yzs_use2"],
		subSkill: {
			use2: {
				priority: 5,
				direct: true,
				trigger: {
					player: ["useCard", "respond"],
				},
				filter(event, player) {
					return event.card?.storage?.KingsTrove_yzs
				},
				async content(event, trigger, player) {
					if (trigger.addCount !== false) {
						trigger.addCount = false;
						trigger.player.getStat("card")[trigger.card.name]--;
					}
				},
			},
			use: {
				locked: true,
				name: "国库",
				enable: ["chooseToUse", "chooseToRespond"],
				hiddenCard(player, name) {
					if (player.getExpansions("KingsTrove_yzs").some(card => card.name == name)) {
						return true;
					}
				},
				filter(event, player) {
					if (player.hasSkill("KingsTrove_yzs_ban")) return false;
					if (event.responded) {
						return false;
					}
					return player.getExpansions("KingsTrove_yzs").some(card => event.filterCard(card, player, event));
				},
				chooseButton: {
					dialog(event, player) {
						return ui.create.dialog("国库", player.getExpansions("KingsTrove_yzs"), "hidden");
					},
					filter(button, player) {
						const evt = _status.event.getParent();
						return evt.filterCard(button.link, player, evt);
					},
					check(button) {
						const card = button.link,
							player = get.player();
						return get.event().getParent().type == "phase" ? player.getUseValue(card) : 12 - get.value(card, player);
					},
					backup(links, player) {
						return {
							audio: "KingsTrove_yzs",
							filterCard(card) {
								return card === lib.skill.KingsTrove_yzs_use_backup.card;
							},
							selectCard: -1,
							viewAs: links[0],
							card: links[0],
							async precontent(event, trigger, player) {
								if (!event.result.card.storage) event.result.card.storage = {};
								event.result.card.storage.KingsTrove_yzs = true;
								if (get.color(event.result.card) == "black") {
									player.addTempSkill("KingsTrove_yzs_ban")
								}
							},
							position: "x",
						};
					},
					prompt(links, player) {
						return "王之宝库：请选择" + get.translation(links[0]) + "的目标";
					},
				},
				ai: {
					effect: {
						target(card, player, target, effect) {
							if (get.tag(card, "respondShan")) {
								return 0.7;
							}
							if (get.tag(card, "respondSha")) {
								return 0.7;
							}
						},
					},
					order: 9,
					respondShan: true,
					respondSha: true,
					result: {
						player(player) {
							if (_status.event.dying) {
								return get.attitude(player, _status.event.dying);
							}
							return 1;
						},
					},
				},
				mod: {
					cardUsable(card, player, num) {
						if (card.cards && card.cards.some(c => c.hasGaintag("KingsTrove_yzs"))) return Infinity;
					},
				},
			}
		},
		marktext: "国",
		intro: {
			markcount: "expansion",
			mark(dialog, _, player) {
				const cards = player.getExpansions("KingsTrove_yzs");
				if (player.isUnderControl(true) && cards.length) dialog.addAuto(cards);
				else return "共有" + get.cnNumber(cards.length) + "张“国库”";
			},
		},
		locked: true,
		nobracket: true,
		priority: -3,
		trigger: {
			global: "useCard",
		},
		forced: true,
		filter(event, player) {
			return event.card.name == "guowangmiling_yzs"
		},
		async content(event, trigger, player) {
			await player.draw();
			if (!player.countCards("h")) return
			const result = await player.chooseCard("王之宝库", "将1张手牌扣置为【国库】", "h", 1, true)
				.set("ai", (card) => {
					if (get.name(card) == "sha" && get.color(card) == "red") return 8;
					return 8 - get.value(card)
				})
				.forResult()
			if (result.bool && result.cards?.length) {
				let next = player.addToExpansion(result.cards, player, "giveAuto", false)
				next.gaintag.add("KingsTrove_yzs")
				await next
			}
		},
	},
	zhengling_yzs: {
		derivation: "zhengpan_yzs",
		group: ["zhengling_yzs_mark"],
		global: "zhengling_yzs_tag",
		subSkill: {
			tag: {
				forceDie: true,
				trigger: {
					global: "phaseAfter",
				},
				priority: -4224,
				forced: true,
				popup: false,
				async content(event, trigger, player) {
					player.removeGaintag("visible_zhengling_yzs", player.getCards("h"))
				},
				mod: {
					cardname(card, player) {
						if (card.hasGaintag("visible_zhengling_yzs")) {
							if (get.suit(card) == "spade") {
								return "guowangmiling_yzs"
							} else if (get.suit(card) == "heart") {
								return "wuzhong"
							}
						}
					},
				},
			},
			mark: {
				audio: "ext:一中杀/audio/skill:3",
				priority: 11,
				mark: true,
				nopop: true,
				marktext: "<span style=\"text-decoration: line-through;\">叛</span>",
				intro: {
					nocount: true,
					content: "你被双面国王指定为了叛军",
				},
				trigger: {
					global: "roundStart",
				},
				filter(event, player) {
					return game.hasPlayer(current => current != player);
				},
				async cost(event, trigger, player) {
					event.result = await player
						.chooseTarget("每公轮开始时，你可重新标记1名其他角色为【叛军】", `有【征叛】的角色使用【杀】需优先指定【叛军】`, false, function (card, player, target) {
							return player != target
						})
						.set("ai", function (target) {
							let att = get.attitude(_status.event.player, target);
							return -att * (target.hp <= 2 ? 1.6 : 1) * (target.countCards("h") < 2 ? 1.3 : 1);
						})
						.set("onChooseTarget", function () {
							const event = get.event();
							event.targetprompt2.add(target => {
								if (target.hasMark("zhengling_yzs_mark")) return `叛军`
							});
						})
						.set("animate", false)
						.forResult();
				},
				async content(event, trigger, player) {
					for (let cur of game.filterPlayer()) {
						cur.clearMark("zhengling_yzs_mark", false)
					}
					const target = event.targets[0];
					target.addMark("zhengling_yzs_mark", 1, false);
				},
			}
		},
		locked: true,
		usable: 1,
		priority: -3,
		trigger: {
			global: "drawBegin"
		},
		filter(event, player) {
			return event.num <= 3;
		},
		prompt2(event) {
			return `${get.translation(event.player)} 即将摸${event.num}张牌。你可改为令你摸2张牌扣置为【国库】，然后给予其2张【国库】`
		},
		check(event, player) {
			if (event.num <= 2) return get.attitude(player, event.player) >= 0;
			else return get.attitude(player, event.player) < 0;
		},
		async content(event, trigger, player) {
			const cards = get.cards(2);
			let next = player.addToExpansion(cards, "gain2", player)
			next.gaintag.add("KingsTrove_yzs");
			await next;
			let cardx = player.getExpansions("KingsTrove_yzs");
			if (!cardx.length) return;
			let result = cardx.length > 2 ? await player.chooseButton(["政令", `给予 ${get.translation(trigger.player)} 2张【国库】`, cardx], 2, true)
				.set("ai", (button) => {
					const player = get.event().player;
					const target = get.event().target;
					if (get.attitude(player, target) > 0) return get.value(button.link, target);
					return 6 - get.value(button.link, player);
				})
				.set("target", trigger.player)
				.forResult() : { bool: true, links: cardx }
			if (result?.bool && result?.links?.length) {
				await player.give(result.links, trigger.player, true);
				trigger.player.addGaintag(result.links, "visible_zhengling_yzs");
				player.addSkill("zhengpan_yzs")
			}
		},
	},
	zhengpan_yzs: {
		priority: 23,
		trigger: {
			player: "useCardAfter"
		},
		filter(event, player) {
			return event.card.name == "sha" || event.card.name == "guowangmiling_yzs";
		},
		direct: true,
		popup: false,
		async content(event, trigger, player) {
			player.removeSkill("zhengpan_yzs")
		},
		mod: {
			inRange(from, to) {
				if (from == to) return;
				if (to.hasMark("zhengling_yzs_mark")) {
					return true;
				}
			},
			playerEnabled(card, player, target) {
				if (card.name != "sha" || target.hasMark("zhengling_yzs_mark")) {
					return;
				}
				if (game.hasPlayer(current => current.hasMark("zhengling_yzs_mark") && player.canUse(card, current))) {
					return false;
				}
			},
		},
	},
	//伽菈波那
	yixingzhixue_yzs: {
		async gain(player, name, num = 1) {
			let cards = [];
			while (num > 0) {
				cards.push(game.createCard(name, "none", 1));
				num--;
			}
			let next = player.addToExpansion(cards, player, "gain2", false)
			next.gaintag.add("yixingzhixue_yzs_mark")
			await next
			game.log(player, `获得了${num}张${get.translation(name)}`)
			while (player.countExpansions("yixingzhixue_yzs_mark") > 3) {
				await lib.skill.yixingzhixue_yzs.remove(player, player.getExpansions("yixingzhixue_yzs_mark").pop());
			}
		},
		async remove(player, card, plus = 0) {
			let num = 0;
			if (card.name == "FullMoon_yzs" && card.storage?.yixingzhixue_yzs?.length) num += card.storage.yixingzhixue_yzs.length;
			await player.loseToDiscardpile(card);
			if (!player.hasSkill("yixingzhixue_yzs")) return;
			if (card.name == "FullMoon_yzs") {
				num = Math.floor(num / (plus + 2));
				let maps = {};
				while (num > 0) {
					const result = await player.chooseTarget(`###盈月###请选择分配${plus}点伤害的目标（剩余${num}次）`, 1)
						.set("assigned", maps)
						.set("amount", plus)
						.set("ai", target => {
							const { player, assigned, amount } = get.event();
							const hp = target.hp + target.hujia - (assigned[target.playerid] || 0) * amount;
							if (!amount || hp <= 0) return 0;
							return get.damageEffect(target, player, player) * (hp <= amount ? 1.5 : 1);
						}).forResult();
					if (result.bool) {
						const next2 =
							num == 1
								? {
									bool: true,
									numbers: [1],
								}
								: await player
									.chooseNumbers('盈月', [{ prompt: `请选择你要对${get.translation(result.targets[0])}分配${plus}点伤害的次数`, min: 1, max: num }], true)
									.set('processAI', () => {
										return [Math.max(1, Math.min(get.event().numz, get.event().needed))];
									})
									.set('numz', num)
									.set("needed", Math.ceil((result.targets[0].hp + result.targets[0].hujia) / Math.max(1, plus)) - (maps[result.targets[0].playerid] || 0))
									.forResult();
						if (next2.bool) {
							const num2 = next2.numbers?.[0];
							maps[result.targets[0].playerid] = (maps[result.targets[0].playerid] || 0) + num2;
							num -= num2;
						}
					} else {
						break;
					}
				};
				if (Object.keys(maps).length) {
					for (const target of game.filterPlayer()) {
						if (maps[target.playerid]) {
							for (let i = 0; i < maps[target.playerid]; i++) {
								await target.damage(plus + 0);
							}
						}
					}
				}
			}
			else if (card.name == "Mars_yzs") {
				if (player.countMark("RE_AP") < get.character(player.name).RE_AP) await player.addMark("RE_AP", Math.min(plus + 1, get.character(player.name).RE_AP - player.countMark("RE_AP")), false);
				await player.chooseToDiscard("he", [1, plus + 2]).set("ai", card => -get.value(card, get.player()));
			} else if (card.name == "Saturn_yzs") {
				await player.draw(plus + 2)
			}
		},
		group: ["yixingzhixue_yzs_discard", "yixingzhixue_yzs_mark"],
		global: "yixingzhixue_yzs_moon",
		subSkill: {
			discard: {
				audio: "yixingzhixue_yzs",
				priority: -1,
				trigger: {
					global: ["loseAfter", "loseAsyncAfter", "cardsDiscardAfter"],
				},
				filter(event, player) {
					if (_status.currentPhase != player) return false;
					let cards = event.getd();
					cards = cards.filter(c => get.type(c) != "planet_yzs");
					if (!cards.length) return false;
					let ex = player.getExpansions("yixingzhixue_yzs_mark");
					ex = ex.filter(c => get.name(c) == "FullMoon_yzs");
					if (!ex.length) return false;
					for (let card of ex) {
						if (card.storage?.yixingzhixue_yzs?.length) {
							if (cards.some(c => get.suit(c) === get.suit(card.storage.yixingzhixue_yzs[0]))) return true;
						} else { return true; }
					}
					return false;
				},
				async cost(event, trigger, player) {
					event.result = { bool: false };
					let cards = trigger.getd();
					cards = cards.filter(c => get.type(c) != "planet_yzs");
					// 第一行：进入弃牌堆的牌（索引 0）
					let list = [["进入弃牌堆的牌", cards]];
					let ex = player.getExpansions("yixingzhixue_yzs_mark").filter(c => get.name(c) == "FullMoon_yzs");

					if (!ex.length) return;

					// 构建后续的可移入行
					for (let card of ex) {
						let list2 = [];
						// 盈月下的牌（注意：盈月本身 [card] 应该作为标识符，不参与移动）
						if (card.storage?.yixingzhixue_yzs?.length) {
							list2 = card.storage.yixingzhixue_yzs.slice();
						}
						// 格式：[描述图标/牌, 初始容器牌]
						list.splice(1, 0, [card, list2]);
					}

					let result = await player.chooseToMove_new(`移星之学：你可将牌叠置于【盈月】下（每张【盈月】仅可叠置同花色的牌，靠上的【盈月】先被移除）`)
						.set("list", list)
						.set("filterMove", function (from, to, moved) {

							let targetIndex = typeof to == 'number' ? to : moved.findIndex(l => l.includes(to.link));
							let fromIndex = typeof from == 'number' ? from : moved.findIndex(l => l.includes(from.link));

							if (targetIndex === 0) return false;
							if (fromIndex !== 0) return false;

							let targetList = moved[targetIndex];

							let cardSuit = get.suit(from.link);

							if (targetList?.length > 0) {

								return targetList.every(c => get.suit(c) === cardSuit);

							}

							return true; // 目标为空，可以移入

						})
						.set("processAI", function (list) {
							// 1. 获取源牌（第一行：进入弃牌堆的牌）
							// list[0][1] 对应的是你的 cards 数组
							let sourceCards = (list[0] && list[0][1]) ? list[0][1].slice() : [];

							// 2. 初始化结果数组（深度拷贝 list 每一行的初始牌数组）
							// resultMoved[0] 是弃牌堆，resultMoved[1...n] 是各个盈月行
							let resultMoved = list.map(item => (Array.isArray(item[1]) ? item[1].slice() : []));

							// 如果没有待分配的牌，直接返回原始结构
							if (!sourceCards.length) return resultMoved;

							// 3. AI 分配策略
							for (let i = sourceCards.length - 1; i >= 0; i--) {
								let card = sourceCards[i];
								let cardSuit = get.suit(card);
								let hasMoved = false;

								// 优先分配：寻找已经有相同花色牌的“盈月”行（从索引 1 开始）
								for (let j = 1; j < resultMoved.length; j++) {
									let targetRow = resultMoved[j];
									// 只要目标行不为空，且第一张牌花色一致（filterMove 保证了行内花色统一）
									if (targetRow.length > 0 && get.suit(targetRow[0]) === cardSuit) {
										targetRow.push(card);
										sourceCards.splice(i, 1);
										hasMoved = true;
										break;
									}
								}

								if (hasMoved) continue;

								// 次选分配：寻找第一个空置的“盈月”行
								for (let j = 1; j < resultMoved.length; j++) {
									let targetRow = resultMoved[j];
									if (targetRow.length === 0) {
										targetRow.push(card);
										sourceCards.splice(i, 1);
										hasMoved = true;
										break;
									}
								}
							}

							// 4. 将分配后剩余的弃牌堆存回索引 0
							resultMoved[0] = sourceCards;

							// 返回最终的二维数组结构
							return resultMoved;
						})
						.forResult();

					// 结果处理
					if (result && result.bool) {
						let moved = result.moved;
						// moved[0] 是最终留在弃牌堆的牌
						// moved[1]...[n] 是移动到对应盈月下的牌
						let data = {
							moons: [],
							storages: [],
						};
						let reversedEx = ex.slice().reverse(); // 修正 ex 的顺序以对应 list[1...n]
						for (let i = 1; i < moved.length; i++) {
							let moonCard = reversedEx[i - 1];
							let newStorage = moved[i];
							data.moons.push(moonCard)
							data.storages.push(newStorage)
						}
						event.result = {
							bool: true,
							cost_data: data,
						}
					}
				},
				async content(event, trigger, player) {
					let data = event.cost_data;
					let cards = trigger.getd();
					for (let i = 0; i < data.moons.length; i++) {
						let moonCard = data.moons[i];
						let newStorage = data.storages[i];
						let gains = newStorage.filter(c => cards.includes(c));
						player.$gain2(gains);
						await game.cardsGotoSpecial(gains);
						moonCard.storage.yixingzhixue_yzs = newStorage;
						game.broadcast(
							(card, newStorage) => {
								card.storage.yixingzhixue_yzs = newStorage;
							},
							moonCard,
							moonCard.storage.yixingzhixue_yzs
						);
					}
				},
			},
			mark: {
				marktext: "星",
				intro: {
					markcount: "expansion",
					mark(dialog, _, player) {
						dialog.addText(`星环(上方的行星先被移除，新加入的行星位于下方)`);
						let cards = player.getExpansions("yixingzhixue_yzs_mark").slice();
						cards = cards.reverse();
						for (let card of cards) {
							let list = [card];
							if (card.storage?.yixingzhixue_yzs?.length) {
								list = list.concat(card.storage.yixingzhixue_yzs);
							}
							dialog.addAuto(list);
						}
					},
				},
				audio: "ext:一中杀/audio/skill:1",
				priority: 32,
				locked: true,
				trigger: {
					global: "phaseBefore",
					player: "enterGame",
				},
				forced: true,
				filter(event, player) {
					return (event.name != "phase" || game.phaseNumber == 0);
				},
				async content(event, trigger, player) {
					//仅播放语音
				},
			},
			moon: {
				forceDie: true,
				charlotte: true,
				forced: true,
				priority: 20,
				popup: false,
				trigger: {
					player: ["loseBefore"]
				},
				filter(event, player) {
					return true;
				},
				async content(event, trigger, player) {
					let extra = [];
					for (var i = 0; i < trigger.cards.length; i++) {
						if (trigger.cards[i][trigger.cards[i].cardSymbol]?.cards?.length) {
							for (let card of trigger.cards[i][trigger.cards[i].cardSymbol].cards) {
								if (card.storage?.yixingzhixue_yzs?.length) {
									extra.addArray(card.storage.yixingzhixue_yzs);
									card.storage.yixingzhixue_yzs = [];
									game.broadcast(
										(card) => {
											card.storage.yixingzhixue_yzs = [];
										},
										card
									);
								}
							}
						}
						if (trigger.cards[i].storage?.yixingzhixue_yzs?.length) {
							extra.addArray(trigger.cards[i].storage?.yixingzhixue_yzs);
							trigger.cards[i].storage.yixingzhixue_yzs = [];
							game.broadcast(
								(card) => {
									card.storage.yixingzhixue_yzs = [];
								},
								trigger.cards[i]
							);
						}
					}
					if (!extra.length) return;
					trigger.cards = trigger.cards.concat(extra);
				}
			},
		},
		audio: "ext:一中杀/audio/skill:2",
		nobracket: true,
		locked: true,
		priority: -3,
		trigger: {
			player: "phaseBegin"
		},
		async cost(event, trigger, player) {
			event.result = {
				bool: false,
			}
			if (!player.countExpansions("yixingzhixue_yzs_mark")) return;
			const cards = player.getExpansions("yixingzhixue_yzs_mark");
			let map = { Saturn_yzs: 0, Mars_yzs: 0, FullMoon_yzs: 0 }
			for (let card of cards) {
				if (typeof map[card.name] == "number") map[card.name]++;
			}
			let max = Math.max(map.Saturn_yzs, map.Mars_yzs, map.FullMoon_yzs);
			let maxs = [];
			if (map.Saturn_yzs == max) maxs.push("Saturn_yzs")
			if (map.Mars_yzs == max) maxs.push("Mars_yzs")
			if (map.FullMoon_yzs == max) maxs.push("FullMoon_yzs");
			if (maxs.length == 1) {
				event.result = {
					bool: true,
					cost_data: maxs[0]
				}
			}
		},
		async content(event, trigger, player) {
			const name = event.cost_data;
			if (name == "Saturn_yzs") {
				await player.draw(3);
			} else if (name == "Mars_yzs") {
				if (player.countMark("RE_AP") < get.character(player.name).RE_AP) await player.addMark("RE_AP", Math.min(2, get.character(player.name).RE_AP - player.countMark("RE_AP")), false);
				await player.chooseToDiscard("he", [1, 3]).set("ai", card => -get.value(card, get.player()));
			} else if (name == "FullMoon_yzs") {
				if (!trigger.skill) player.insertPhase().skill = "yixingzhixue_yzs";
			}
		}
	},
	tishuyinyong_yzs: {
		nobracket: true,
		locked: true,
		persevereSkill: true,
		subSkill: {
			1: {
				persevereSkill: true,
				audio: "ext:一中杀/audio/skill:2",
				async content(event, trigger, player) {
					await lib.skill.yixingzhixue_yzs.gain(player, "Saturn_yzs");
				},
				ai: {
					order: 2,
					result: {
						player(player) {
							return player.countCards("h") < 3 ? 2 : 1;
						},
					},
				},
			},
			2: {
				persevereSkill: true,
				audio: "tishuyinyong_yzs_1",
				async content(event, trigger, player) {
					await lib.skill.yixingzhixue_yzs.gain(player, "Saturn_yzs", 2);
				},
				ai: {
					order: 2,
					result: {
						player(player) {
							return player.countCards("h") < 3 ? 2 : 1;
						},
					},
				},
			},
			3: {
				persevereSkill: true,
				audio: "tishuyinyong_yzs_1",
				async content(event, trigger, player) {
					await lib.skill.yixingzhixue_yzs.gain(player, "Saturn_yzs", 3);
				},
				ai: {
					order: 2,
					result: {
						player(player) {
							return player.countCards("h") < 3 ? 2 : 1;
						},
					},
				},
			}
		}
	},
	gufaguanxing_yzs: {
		nobracket: true,
		locked: true,
		persevereSkill: true,
		subSkill: {
			1: {
				persevereSkill: true,
				audio: "ext:一中杀/audio/skill:2",
				async content(event, trigger, player) {
					await lib.skill.yixingzhixue_yzs.gain(player, "Mars_yzs");
				},
				ai: {
					order: 2,
					result: {
						player(player) {
							return player.countMark("RE_AP") <= 1 ? 1.5 : 0.5;
						},
					},
				},
			},
			2: {
				persevereSkill: true,
				audio: "gufaguanxing_yzs_1",
				async content(event, trigger, player) {
					await lib.skill.yixingzhixue_yzs.gain(player, "Mars_yzs", 2);
				},
				ai: {
					order: 2,
					result: {
						player(player) {
							return player.countMark("RE_AP") <= 1 ? 1.5 : 0.5;
						},
					},
				},
			},
			3: {
				persevereSkill: true,
				audio: "gufaguanxing_yzs_1",
				async content(event, trigger, player) {
					await lib.skill.yixingzhixue_yzs.gain(player, "Mars_yzs", 3);
				},
				ai: {
					order: 2,
					result: {
						player(player) {
							return player.countMark("RE_AP") <= 1 ? 1.5 : 0.5;
						},
					},
				},
			}
		}
	},
	duyideyuanman_yzs: {
		group: ["duyideyuanman_yzs_use1", "duyideyuanman_yzs_use2"],
		subSkill: {
			use1: {
				locked: true,
				priority: -3,
				forced: true,
				audio: "ext:一中杀/audio/skill:2",
				trigger: {
					player: ["useCard"],
				},
				filter(event, player) {
					return true
				},
				async content(event, trigger, player) {
					await player.yzs_addPassion();
				},
			},
			use2: {
				locked: true,
				forced: true,
				popup: false,
				trigger: {
					player: "yzs_RE_Mystic_UseAfter",
				},
				filter(event, player) {
					return player.countMark("duyideyuanman_yzs") < 4;
				},
				async content(event, trigger, player) {
					player.addMark("duyideyuanman_yzs", 1, false);
				},
			}
		},
		nobracket: true,
		locked: true,
		forced: true,
		trigger: {
			player: "yzs_addPassionAfter",
		},
		filter(event, player) {
			return player.countMark("Passion_yzs") >= player.countMark("duyideyuanman_yzs") + 1;
		},
		async content(event, trigger, player) {
			player.clearMark("Passion_yzs", false);
			if (player.countMark("duyideyuanman_yzs") + 1 < 5) {
				await lib.skill.yixingzhixue_yzs.gain(player, "FullMoon_yzs");
				return;
			}
			game.broadcastAll(() => {
				var video = game.yzs_createEffectMedia("VIDEO");
				video.className = "anime";

				Object.assign(video, {
					src: lib.assetURL + "/extension/一中杀/image/background/duyideyuanman_yzs.MP4",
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
			const cards = player.getExpansions("yixingzhixue_yzs_mark");
			for (let i = cards.length - 1; i >= 0; i--) {
				await lib.skill.yixingzhixue_yzs.remove(player, cards[i], 1);
			}
			await lib.skill.yixingzhixue_yzs.gain(player, "FullMoon_yzs", 2);
			player.clearMark("duyideyuanman_yzs", false);
		}
	},
	//仆人
	sishengzhijian_yzs: {
		group: ["sishengzhijian_yzs_recover", "sishengzhijian_yzs_damage"],
		subSkill: {
			recover: {
				locked: true,
				forced: true,
				priority: 6,
				trigger: {
					player: ["recoverEnd"],
				},
				filter(event, player) {
					return event.overflow > 0;
				},
				async content(event, trigger, player) {
					await player.draw(Math.min(trigger.overflow, 5));
				},
			},
			damage: {
				forced: true,
				priority: 2,
				trigger: {
					player: "damageAfter"
				},
				filter(event, player) {
					return event.num > 0;
				},
				async content(event, trigger, player) {
					let next = player.addToExpansion(get.cards(Math.min(trigger.num, 5)), "gain2", player)
					next.gaintag.add("_sishengzhijian_yzs_cards");
					await next;
				},
			}
		},
		mod: {
			targetEnabled(card, player, target, now) {
				if (player == target) return;
				if (card.name == "tao") return false;
			},
		},
		nobracket: true,
		forced: true,
		trigger: {
			source: "damageBegin2",
		},
		filter(event, player) {
			if (event.player == player) return false;
			return player.countGainableCards(event.player, "he") > 0 || player.countExpansions("_sishengzhijian_yzs_cards") > 0;
		},
		async content(event, trigger, player) {
			const target = trigger.player;
			if (target == player) return;
			if (player.countGainableCards(target, "h") < 1 && player.countExpansions("_sishengzhijian_yzs_cards") < 1) return;
			let args1 = [`观看并获得${get.translation(player)}1张手牌，或转移${get.translation(player)}1张【生命之契】给你<br>然后你给予${get.translation(player)}1张手牌，或转移你1张【生命之契】给${get.translation(player)}`];
			if (player.countGainableCards(target, "h") > 0) {
				args1.push(`${get.translation(player)}的手牌`)
				args1.push(player.getGainableCards(target, "h"))
			}
			if (player.countExpansions("_sishengzhijian_yzs_cards")) {
				args1.push(`${get.translation(player)}的【生命之契】`)
				args1.push(player.getExpansions("_sishengzhijian_yzs_cards"))
			}
			args1.push("hidden")
			let result1 = await target.chooseButton(args1, true)
				.set("selectButton", 1)
				.set("ai", (button) => {
					const player = get.event().player;
					const card = button.link;
					const target = get.event().target;
					const contract = card.hasGaintag("_sishengzhijian_yzs_cards");
					const asSha = contract && get.type2(card) == "trick";
					const name = asSha ? "sha" : get.name(card);
					let score = get.value(asSha ? { name } : card, player);
					if (contract) {
						if (player.isDamaged() || get.event().incoming > player.hujia) score += 3;
						if (target.countExpansions("_sishengzhijian_yzs_cards") == 3 && get.attitude(player, target) < 0) score += 3;
					}
					if (player.hp + player.hujia <= get.event().incoming && ["tao", "jiu"].includes(name)) score += 10;
					if (_status.currentPhase == target && name == "shan" && !player.countCards("h", "shan")) score += 2;
					return score;
				})
				.set("incoming", trigger.num)
				.set("target", player)
				.forResult();
			if (!result1 || !result1.bool || !result1.links || !result1.links.length) return;
			if (result1.links[0].hasGaintag("_sishengzhijian_yzs_cards")) {
				let next = target.addToExpansion(result1.links, "gain2", player)
				next.gaintag.add("_sishengzhijian_yzs_cards");
				await next;
			} else {
				await target.gain(result1.links);
			}

			if (target.countCards("h") < 1 && target.countExpansions("_sishengzhijian_yzs_cards") < 1) return;
			let args2 = [`给予${get.translation(player)}1张手牌，或转移你1张【生命之契】给${get.translation(player)}`];
			if (target.countCards("h") > 0) {
				args2.push(`你的手牌`)
				args2.push(target.getGainableCards(target, "h"))
			}
			if (target.countExpansions("_sishengzhijian_yzs_cards")) {
				args2.push(`你的【生命之契】`)
				args2.push(target.getExpansions("_sishengzhijian_yzs_cards"))
			}
			args2.push("hidden")
			let result2 = await target.chooseButton(args2, true)
				.set("selectButton", 1)
				.set("ai", (button) => {
					const player = get.event().player;
					const card = button.link;
					const target = get.event().target;
					const contract = card.hasGaintag("_sishengzhijian_yzs_cards");
					const asSha = contract && get.type2(card) == "trick";
					const face = asSha ? { name: "sha" } : card;
					const theirValue = get.value(face, target) + (contract ? 3 : 0);
					const keep = get.value(face, player) + (contract && player.isDamaged() ? 3 : 0);
					const save = ["tao", "jiu"].includes(get.name(face)) && player.hp + player.hujia <= get.event().incoming;
					if (save) return -20;
					if (get.attitude(player, target) > 0) return theirValue - keep / 2;
					return 15 - theirValue - keep / 2;
				})
				.set("incoming", trigger.num)
				.set("target", player)
				.forResult();
			if (!result2 || !result2.bool || !result2.links || !result2.links.length) return;
			if (result2.links[0].hasGaintag("_sishengzhijian_yzs_cards")) {
				let next = player.addToExpansion(result2.links, "gain2", target)
				next.gaintag.add("_sishengzhijian_yzs_cards");
				await next;
			} else {
				await target.give(result2.links, player);
			}
		},
	},
	_sishengzhijian_yzs_cards: {
		marktext: `契`,
		intro: {
			markcount: "expansion",
			mark(dialog, _, player) {
				const cards = player.getExpansions("_sishengzhijian_yzs_cards");
				dialog.addAuto(cards);
			},
		},
		locked: true,
		enable: ["chooseToUse", "chooseToRespond"],
		hiddenCard(player, name) {
			if (player.getExpansions("_sishengzhijian_yzs_cards").some(card => {
				if (get.type2(card) == "trick") return card.name == "sha";
				return card.name == name
			})) {
				return true;
			}
		},
		filter(event, player) {
			if (event.responded) {
				return false;
			}
			return player.getExpansions("_sishengzhijian_yzs_cards").some(card => {
				let vcard = card;
				if (get.type2(card) == "trick") {
					vcard = get.autoViewAs({ name: "sha" }, [card], player)
				}
				return event.filterCard(vcard, player, event)
			});
		},
		chooseButton: {
			dialog(event, player) {
				return ui.create.dialog("生命之契", player.getExpansions("_sishengzhijian_yzs_cards"), "hidden");
			},
			filter(button, player) {
				const evt = _status.event.getParent();
				let card = button.link;
				if (get.type2(card) == "trick") card = get.autoViewAs({ name: "sha" }, [card], player);
				return evt.filterCard(card, player, evt);
			},
			check(button) {
				const player = get.player();
				let card = button.link;
				if (get.type2(card) == "trick") card = get.autoViewAs({ name: "sha" }, [card], player);
				const active = get.event().getParent().type == "phase";
				if (!active) return Math.max(1, 12 - get.value(card, player));
				const benefit = player.getUseValue(card, true, true);
				const heal = player.isDamaged() ? get.recoverEffect(player, player, player) : player.hasSkill("sishengzhijian_yzs") ? 2 : 0;
				return benefit > 0 ? benefit + heal : 0;
			},
			backup(links, player) {
				let card = links[0];
				if (get.type2(card) == "trick") card = get.autoViewAs({ name: "sha" }, [card], player);
				return {
					filterCard(card) {
						return card === lib.skill._sishengzhijian_yzs_cards_backup.card;
					},
					selectCard: -1,
					viewAs: card,
					card: links[0],
					position: "x",
					async precontent(event, trigger, player) {
						if (!event.result.card.storage) event.result.card.storage = {};
						event.result.card.storage._sishengzhijian_yzs_cards = true;
					},
				};
			},
			prompt(links, player) {
				let card = links[0];
				if (get.type2(card) == "trick") card = get.autoViewAs({ name: "sha" }, [card], player);
				return "生命之契：请选择" + get.translation(card) + "的目标";
			},
		},
		ai: {
			effect: {
				target(card, player, target, effect) {
					if (!target) return;
					const info = lib.skill._sishengzhijian_yzs_cards.ai;
					if (get.tag(card, "respondShan") && info.skillTagFilter(target, "respondShan")) return 0.7;
					if (get.tag(card, "respondSha") && info.skillTagFilter(target, "respondSha")) return 0.7;
				},
			},
			order(item, player) {
				return player.isDamaged() ? 9 : 5;
			},
			skillTagFilter(player, tag) {
				return player.getExpansions("_sishengzhijian_yzs_cards").some(c => {
					const name = get.type2(c) == "trick" ? "sha" : get.name(c);
					return name == (tag == "respondSha" ? "sha" : "shan");
				});
			},
			respondShan: true,
			respondSha: true,
			result: {
				player(player) {
					if (_status.event.dying) {
						return get.attitude(player, _status.event.dying);
					}
					return 1;
				},
			},
		},
	},
	_sishengzhijian_yzs_use: {
		priority: 12,
		forced: true,
		trigger: {
			player: ["useCard", "respond"],
		},
		filter(event, player) {
			return event.card?.storage?._sishengzhijian_yzs_cards;
		},
		async content(event, trigger, player) {
			await player.recover();
		}
	},
	chijingzhiyi_yzs: {
		aiStore(card) {
			const player = get.player(), name = get.name(card, player);
			// 契中的闪仍可用于防御并回血，锦囊只能当杀用。凑足三张时优先保留手中的杀触发浴火之歌。
			if (name == "shan") return player.isDamaged() ? 11 : 9;
			if (name == "tao" || name == "jiu" && player.hp <= 1) return 0;
			const value = get.value(card, player);
			if (get.type2(card) == "trick") return (player.hasValueTarget(card) ? 6 : 10) - value;
			if (name == "sha" && player.countExpansions("_sishengzhijian_yzs_cards") + ui.selected.cards.length >= 2) return 2;
			return 8 - value;
		},
		group: ["chijingzhiyi_yzs_start", "chijingzhiyi_yzs_renew"],
		subSkill: {
			renew: {
				trigger: {
					player: "phaseBegin",
				},
				filter: function (event, trigger, player) {
					if (trigger.skill) return false;
					return true;
				},
				locked: true,
				forced: true,
				popup: false,
				firstDo: true,
				content() {
					player.removeMark("chijingzhiyi_yzs_used", player.countMark("chijingzhiyi_yzs_used"), false);
				},
			},
			start: {
				priority: 1,
				trigger: {
					global: "phaseBefore",
					player: "enterGame",
				},
				forced: true,
				locked: true,
				filter(event, player) {
					return game.hasPlayer(current => current !== player) && (event.name != "phase" || game.phaseNumber == 0);
				},
				async content(event, trigger, player) {
					await player.draw();
					let max = Math.min(player.countMark("chijingzhiyi_yzs_used") + 1, 3)
					const result = player.countCards("h") > max ? await player.chooseCard("赤荆之翼", `尽可能将至多<font color="#fd5656">${Math.min(player.countMark("chijingzhiyi_yzs_used") + 1, 3)}</font>张手牌加入你的【生命之契】`, "h", max, true)
						.set("ai", lib.skill.chijingzhiyi_yzs.aiStore).forResult() : { bool: true, cards: player.getCards("h") }
					if (result?.bool && result?.cards?.length) {
						let next = player.addToExpansion(result.cards, player, "give")
						next.gaintag.add("_sishengzhijian_yzs_cards")
						await next
					}
					player.addMark("chijingzhiyi_yzs_used", 1, false);
				},
			},
		},
		init(player, skill) {
			const countDowns = [{
				num: 1,
				repeatNum: 1,
				command: {
					async todo(player) {
						await player.draw();
						let max = Math.min(player.countMark("chijingzhiyi_yzs_used") + 1, 3)
						const result = player.countCards("h") > max ? await player.chooseCard("赤荆之翼", `尽可能将至多<font color="#fd5656">${Math.min(player.countMark("chijingzhiyi_yzs_used") + 1, 3)}</font>张手牌加入你的【生命之契】`, "h", max, true)
							.set("ai", lib.skill.chijingzhiyi_yzs.aiStore).forResult() : { bool: true, cards: player.getCards("h") }
						if (result?.bool && result?.cards?.length) {
							let next = player.addToExpansion(result.cards, player, "give")
							next.gaintag.add("_sishengzhijian_yzs_cards")
							await next
						}
						player.addMark("chijingzhiyi_yzs_used", 1, false);
					},
					list: [player],
				},
				value(item, player) {
					return 2;
				},
				name: "chijingzhiyi_yzs",
				prompt: `你摸1张牌，然后尽可能将至多<font color="#fd5656">1</font>张手牌加入你的【生命之契】。你失去最后的${get.poptip("_sishengzhijian_yzs_cards")}时本${get.poptip("sing_yzs_count")}-1。`,
				skill: "chijingzhiyi_yzs"
			}]
			for (let item of countDowns) {
				if (!player.yzs_hasCountDown(i => i.name == item.name)) player.yzs_setCountDown(item);
			}
		},
		onremove(player, skill) {
			const countDowns = [{
				num: 1,
				repeatNum: 1,
				command: {
					async todo(player) {
						await player.draw();
						let max = Math.min(player.countMark("chijingzhiyi_yzs_used") + 1, 3)
						const result = player.countCards("h") > max ? await player.chooseCard("赤荆之翼", `尽可能将至多<font color="#fd5656">${Math.min(player.countMark("chijingzhiyi_yzs_used") + 1, 3)}</font>张手牌加入你的【生命之契】`, "h", max, true)
							.set("ai", lib.skill.chijingzhiyi_yzs.aiStore).forResult() : { bool: true, cards: player.getCards("h") }
						if (result?.bool && result?.cards?.length) {
							let next = player.addToExpansion(result.cards, player, "give")
							next.gaintag.add("_sishengzhijian_yzs_cards")
							await next
						}
						player.addMark("chijingzhiyi_yzs_used", 1, false);
					},
					list: [player],
				},
				value(item, player) {
					return 2;
				},
				name: "chijingzhiyi_yzs",
				prompt: `你摸1张牌，然后尽可能将至多<font color="#fd5656">1</font>张手牌加入你的【生命之契】。你失去最后的${get.poptip("_sishengzhijian_yzs_cards")}时本${get.poptip("sing_yzs_count")}-1。`,
				skill: "chijingzhiyi_yzs"
			}]
			for (let item of countDowns) {
				if (player.yzs_hasCountDown(i => i.name == item.name)) player.yzs_clearCountDown(player.yzs_getCountDown(i => i.name == item.name));
			}
		},

		nobracket: true,
		locked: true,
		forced: true,
		priority: -4,
		trigger: {
			player: ["loseBegin", "loseAfter"]
		},
		filter(event, player) {
			if (event.chijingzhiyi_yzs) {
				return !player.countExpansions("_sishengzhijian_yzs_cards");
			}
			let cards = event.cards.filter(card => card.gaintag.includes("_sishengzhijian_yzs_cards"));
			if (!cards.length) return false;
			let cardx = player.getExpansions("_sishengzhijian_yzs_cards");
			if (!cardx.length) return false;
			cardx = cardx.filter(c => !cards.includes(c));
			return !cardx.length;
		},
		async content(event, trigger, player) {
			if (trigger.chijingzhiyi_yzs) {
				await player.yzs_updateCountDown(player.yzs_getCountDown(i => i.name == "chijingzhiyi_yzs"));
			} else {
				trigger.chijingzhiyi_yzs = true;
			}
		},
	},
	yuhuozhige_yzs: {
		group: ["yuhuozhige_yzs_sha"],
		subSkill: {
			sha: {
				priority: 3,
				trigger: {
					player: "useCard",
				},
				filter: function (event, player) {
					return player.countExpansions("_sishengzhijian_yzs_cards") >= 3 && event.card.name == "sha";
				},
				forced: true,
				async content(event, trigger, player) {
					if (trigger.card.nature) {
						if (!trigger.card.storage.yzsNature) trigger.card.storage.yzsNature = [trigger.card.nature];
						else trigger.card.storage.yzsNature.push(trigger.card.nature);
					}
					if (!trigger.card.storage.yzsNature) trigger.card.storage.yzsNature = ["fire"];
					else trigger.card.storage.yzsNature.unshift("fire");
					game.log(trigger.card, "被赋予了火属性")

					trigger.directHit.addArray(game.filterPlayer())

					if (!trigger.baseDamage) trigger.baseDamage = 0;
					trigger.baseDamage++;
				},
			},
		},
		nobracket: true,
		popup: false,
		locked: true,
		forced: true,
		priority: 2,
		trigger: {
			source: "damageBegin2",
		},
		async content(event, trigger, player) {
			if (trigger.nature == "fire") {
				player.getStat().card.sha = 0;
			} else {
				trigger.num--;
				trigger.forceZero = true;
			}
		}
	},
	//领域
	_yzsDomainCount: {
		subSkill: {
			die: {
				forced: true,
				forceDie: true,
				popup: false,
				trigger: {
					player: "die"
				},
				priority: 3124,
				filter(event, player) {
					return _status._yzsDomain && _status._yzsDomainPlayer == event.player;
				},
				async content(event, trigger, player) {
					game.broadcastAll(() => {
						if (ui.domain) {
							ui.domain.destroy();
						} else {
							node.classList.add("hidden");
							document.body.insertBefore(node, ui.window);
							ui.refresh(node);
							node.classList.remove("hidden");
						}
						delete ui.domain
						_status._yzsDomainCount = 0;
						delete _status._yzsDomain;
						delete _status._yzsDomainPlayer;
					});
				}
			},
		},
		ruleSkill: true,
		popup: false,
		locked: true,
		forced: true,
		charlotte: true,
		trigger: {
			player: "phaseAfter"
		},
		priority: -114,
		filter(event, player) {
			return _status._yzsDomain || _status._yzsDomainCount > 0
		},
		async content(event, trigger, player) {
			let target = _status._yzsDomainPlayer;
			if (target) {
				let skills = lib.character[target.name][3].filter(skill => {
					const categories = get.skillCategoriesOf(skill, target);
					return (!categories.some(type => lib.skill.AiSi_yzs.bannedType.includes(type)) || lib.skill[skill].domain) && target.hasSkill(skill);
				});
				target.tempBanSkill(skills, { player: "phaseEnd" })
				game.log(target,"陷入了术式熔断")
			}
			game.broadcastAll(() => {
				_status._yzsDomainCount--;
				if (_status._yzsDomainCount > 0) return;
				if (ui.domain) {
					ui.domain.destroy();
				} else {
					node.classList.add("hidden");
					document.body.insertBefore(node, ui.window);
					ui.refresh(node);
					node.classList.remove("hidden");
				}
				delete ui.domain
				_status._yzsDomainCount = 0;
				delete _status._yzsDomain;
				delete _status._yzsDomainPlayer;
			});
		}
	},
	//宿傩(伏黑惠)
	/*_SimpleDomain_yzs: {
		priority: -11,
		trigger: {
			global: "yzs_ExpandDomainEnd",
			player: "phaseBegin",
		},
		filter(event, player) {
			if (player.hasSkill("SimpleDomain_yzs_buff")) return false;
			if (player.countCards("h") < 2) return false;
			return _status._yzsDomain && _status._yzsDomainPlayer && _status._yzsDomainPlayer != player;
		},
		async cost(event, trigger, player) {
			let str = `锁定技：你可弃置2张手牌，本回合抵消领域对你的效果，且本回合你不可对其他角色使用牌<br>(当前为 ${get.translation(_status.currentPhase)} 的回合)`
			let next = player.chooseToDiscard(player, "h");
			next.set("filterCard", (card) => true)
			next.set("selectCard", 2)
			next.set("prompt", str)
			next.set("wuliangkongchu_yzs_ban", true)
			next.set("ai", card => {
				if (!_status._yzsDomain || !_status._yzsDomainPlayer || _status._yzsDomainPlayer == player) return 0;
				return 6 - get.value(card);
			})
			next.set("chooseonly", true)
			event.result = await next.forResult();
		},
		async content(event, trigger, player) {
			await player.modedDiscard(event.cards)
			player.addTempSkill("SimpleDomain_yzs_buff")
		},
	},*/
	SimpleDomain_yzs_buff: {
		charlotte: true,
		mark: true,
		marktext: "简",
		intro: {
			markcount: "storage",
			mark(dialog, content, player) {
				dialog.addText(`已开启简易领域，本回合你无视其他角色的领域效果，且你仅能对自己使用牌`);
			},
		},
		mod: {
			playerEnabled(card, player, target) {
				if (player !== target) {
					return false;
				}
			},
		},
	},
	zuzhouzhiwang_yzs: {
		group: [ "zuzhouzhiwang_yzs_die"],
		subSkill: {
			die: {
				priority: 23,
				forced: true,
				trigger: {
					player: ["dieBefore", "dyingBefore"]
				},
				filter(event, player) {
					return player.hp > 3;
				},
				async content(event, trigger, player) {
					trigger.cancel();
					player.chat("小伎俩在绝对力量面前是无用的")
				},
			},
			summon: {
				forced: true,
				popup: false,
				priority: 3214,
				trigger: {
					global: ["dieAfter","dieBefore"],
				},
				filter(event, player, name) {
					if (name == "dieBefore") {
						if (event.player.storage?.isSub) return false;
						if (event.player == player) return false;
						if (game.players.some(cur => cur.name == "GojoSatoru_yzs")) return false;
						return !_status.zuzhouzhiwang_yzs_kill;
					}
					return event.zuzhouzhiwang_yzs_summon
				},
				async content(event, trigger, player) {
					if (!trigger.zuzhouzhiwang_yzs_summon) {
						trigger.noDieAfter = true;
						trigger.zuzhouzhiwang_yzs_summon = true;
						return;
					}
					_status.zuzhouzhiwang_yzs_kill = true;
					const pos = trigger.player;
				//	game.addGlobalSkill("wtw_auto")

					game.broadcastAll(() => {
						ui.backgroundMusic.pause();
						var video = game.yzs_createEffectMedia("VIDEO");
						video.className = "anime";

						Object.assign(video, {
							src: lib.assetURL + "/extension/一中杀/image/background/zuzhouzhiwang_yzs_summon.MP4",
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
							//			pointerEvents: "none",//不阻挡点击事件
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
					});
					await new Promise(r => setTimeout(r, 14000))
					game.broadcastAll((die) => {
						if (game.me.playerid != die.playerid) return;
						let evt = _status.event && _status.event.getParent ? _status.event.getParent("chooseToUse") : null;
						if (evt) {
							evt.endButton?.close();
							delete evt.endButton;
							evt.fakeforce = false;
						}
						ui.exit?.close();
						delete ui.exit;
						ui.continue_game?.close();
						delete ui.continue_game;
						ui.restart?.close();
						delete ui.restart;
						ui.revive?.close();
						delete ui.revive;
						ui.swap?.close();
						delete ui.swap;
					}, pos)
					const callback = async function (event, player) {
						player.addSkill("rg_treasure_ban")
						const wtw = player;
						game.broadcastAll((player) => {
							_status.tempMusic = `ext:一中杀/audio/虚式茈.mp3`;
							game.yzs_playBackgroundMusic();
							//	var music = lib.config.background_music;
							//	if (music && music != "music_off") ui.backgroundMusic.play();
							game.yzs_onBackgroundMusicEnd(() => {
								delete _status.tempMusic;
								game.yzs_playBackgroundMusic();
							}, { once: true });
							var video = game.yzs_createEffectMedia("VIDEO");
							video.className = "anime";

							Object.assign(video, {
								src: lib.assetURL + "/extension/一中杀/image/background/zuzhouzhiwang_yzs_summon2.MP4",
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
							setTimeout(() => {
								player.$fullscreenpop("九纲", "thunder", false, false)
							}, 1000)
							setTimeout(() => {
								player.$fullscreenpop("偏光", "thunder", false, false)
							}, 2000)
							setTimeout(() => {
								player.$fullscreenpop("乌与声明", "thunder", false, false)
							}, 3000)
							setTimeout(() => {
								player.$fullscreenpop("表里之间", "thunder", false, false)
							}, 5500)
							setTimeout(() => {
								player.$fullscreenpop("虚式", "thunder", false, false)
							}, 16000)
							setTimeout(() => {
								player.$fullscreenpop("茈", "thunder", false, false)
							}, 17500)
						}, wtw);
						await new Promise(r => setTimeout(r, 16000))
						wtw.playEffectOL(lib.skill.xushici_yzs.Effect, event.targetx);
						await new Promise(r => setTimeout(r, 2000))
						await event.targetx.damage(10, wtw)
						await new Promise(r => setTimeout(r, 2000))
						event.targetx.$fullscreenpop("史上最强 VS 现代最强")
						await new Promise(r => setTimeout(r, 2000))
						wtw.chat("会赢的")
						game.broadcastAll(() => {
							game.yzs_playAudio("ext:一中杀/audio/skill/wuxiaxianshushi_yzs2.MP3");
						});
					}
					await pos.yzs_addPlayerOL(pos, "GojoSatoru_yzs", null, true, { isControl:true,targetx: player, startCards: 4, dieRemove: false, noDieAfter: false, noDieAfter2: false, callback,log:false })
				}
			}
		},
		audio: "ext:一中杀/audio/skill:5",
		locked: true,
		forced: true,
		nobracket: true,
		priority: 3,
		trigger: {
			global: "phaseBegin"
		},
		filter(event, player) {
			if (_status.currentPhase == player) return true;
			return player.countCards("h") < game.countPlayer();
		},
		async content(event, trigger, player) {
			player.ai.modAttitudeTo = function (from, to, att) {
				//其他角色对你的态度
				return -999999;
			};
			player.ai.modAttitudeFrom = function (from, to, att) {
				//你对其他角色的态度
				return -999;
			};
			if (player.countCards("h") < game.countPlayer()) await player.drawTo(game.countPlayer());
			if (_status.currentPhase != player) return;
			let result = game.countPlayer(target => !target.hasSkill("hidden_yzs") && player != target) > 1 ? await player.chooseTarget(`诅咒之王：请选择1名其他角色`, `除其以外的其他角色依次可调离并摸1张牌`, true)
				.set("filterTarget", (card, player, target) => {
					return !(target.hasSkill("hidden_yzs")) && player != target;
				})
				.set("ai", (target2) => {
					const player2 = get.event().player;
					return -get.attitude(player2, target2) * (target2.hp <= 2 ? 1.5 : 1) * (target2.countCards("h") < 2 ? 1.2 : 1);
				}).forResult() : { bool: true, targets: game.filterPlayer(target => !target.hasSkill("hidden_yzs") && player != target) }
			if (result?.bool && result?.targets?.length) {
				let targets = game.filterPlayer(target => player != target && !result.targets.includes(target));
				for (let target of targets) {
					let result2 = await target.chooseBool(`是否调离至本回合结束并摸1张牌？<br>(我打宿傩？真的假的)`)
						.set("king", player)
						.set("ai", () => {
							const { player, king } = get.event();
							return get.attitude(player, king) < 0 || player.hp <= 2 || !player.countCards("h", "tao");
						})
						.forResult();
					if (result2?.bool) {
						await target.draw();
						await target.addTempSkill("diaohulishan");
					}
				}
			}
		}
	},
	shizhongyingfashu_yzs: {
		// 保留旧式神名单供魔虚罗排除适应对象，十种影法术本身只转化【魔虚罗】。
		cards: ["yuquan_yzs", "ye_yzs", "dashe_yzs", "hama_yzs", "manxiang_yzs", "tuotu_yzs", "guanniu_yzs", "yuanlu_yzs", "huzang_yzs", "moxuluo_yzs"],
		group: ["shizhongyingfashu_yzs_start", "shizhongyingfashu_yzs_targeted", "shizhongyingfashu_yzs_record", "zuzhouzhiwang_yzs_summon"],
		subSkill: {
			start: {
			    firstDo:true,
				locked: true,
				trigger: {
					global: "phaseBefore",
					player: "enterGame",
				},
				popup: false,
				forced: true,
				filter(event, player) {
					//		return false;
					return (event.name != "phase" || game.phaseNumber == 0);
				},
				async content(event, trigger, player) {
					for (let target of game.filterPlayer()) {
						if (target.hasSkill("yzs_suzhou")) target.removeSkill("yzs_suzhou");
						if (target.hasSkill("yzs_chuilian")) {
							target.addMark("yzs_chuilian_awake", 1, false);
							target.markAuto("yzs_chuilian", [1, 2, 3, 4, 5, 6])
						}
					}
					game.broadcastAll(() => {
						// 1. 设置音频路径
						_status.tempMusic = `ext:一中杀/audio/Malevolent Shrine.mp3`;

						// 2. 调用播放逻辑
						game.yzs_playBackgroundMusic();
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

					});
					await new Promise(r => setTimeout(r, 8000))
				},
			},
			revive: {
				priority: 2131,
				popup: false,
				forced: true,
				trigger: {
					player: "dieBefore"
				},
				filter(event, player) {
					if (player.countMark("shizhongyingfashu_yzs_revive")) return false;
					return player.name == "MegumiSukuna_yzs";
				},
				async content(event, trigger, player) {
					player.addMark("shizhongyingfashu_yzs_revive", 1, false)
					trigger.cancel();
					if (trigger.source && trigger.source.name == "GojoSatoru_yzs") {
						player.$fullscreenpop("最强的战绩，铭刻于新宿！", "thunder")
						await new Promise(r => setTimeout(r, 2000))
						player.$fullscreenpop("也就是说，", "thunder")
						await new Promise(r => setTimeout(r, 1000))
						player.$fullscreenpop("是五条悟赢了！", "thunder")
					}
					if (player.hasSkill("wuxiaxianshushi_yzs_ban")) {
						let result = await player.chooseButtonTarget()
							.set("createDialog", [
								`通过魔虚罗对无下限的适应，你已习得空间斩<br>你可立下束缚，立即发动一次【捌】。若全选，本次直接击杀目标`,
								[
									[
										[1, "此后【解】仅能指定距离1的角色-》本次造成伤害翻倍"],
										[2, "此后【捌】有距离限制-》本次【捌】不可响应"],
									],
									"textbutton",
								],
							])
							.set("selectButton", [1, Infinity])
							.set("filterButton", function (button) {
								return true;
							})
							.set("complexSelect", true)
							.set("filterTarget", (card, player, target) => {
								if (player == target) return false;
								if (target.hasSkill("hidden_yzs")) return false;
								return player.canUse({ name: "sha", isCard: true, storage: { ba_yzs: 1 } }, target, false);
							})
							.set("ai1", button => {
								const player = get.player();
								const tough = game.hasPlayer(t => t != player && get.attitude(player, t) < 0 && !t.hasSkill("hidden_yzs") &&
									(t.hp + t.hujia > 2 || t.name == "GojoSatoru_yzs") && player.canUse({ name: "sha", isCard: true, storage: { ba_yzs: 1 } }, t, false));
								if (tough) return 2;
								return button.link == 1 ? 1 : 0;
							})
							.set("ai2", target => {
								const player = get.player();
								const att = get.attitude(player, target);
								if (att >= 0) return 0;
								if (ui.selected.buttons.length == 2) return -att * (target.hp + target.hujia + (target.name == "GojoSatoru_yzs" ? 5 : 0));
								return get.damageEffect(target, player, player) * (target.hp <= 2 ? 1.5 : 1);
							})
							.forResult();
						if (result?.bool && result.targets?.length && result.links?.length) {
							let target = result.targets[0];
							let jie = result.links.includes(1);
							let ba = result.links.includes(2);
							if (jie) {
								player.addMark("jie_yzs_weaken", 1, false)
							}
							if (ba) {
								player.addMark("ba_yzs_weaken", 1, false)
							}
							if (jie && ba) {
								game.trySkillAudio("ba_yzs")
								target.playEffectOL(lib.skill.ba_yzs.Effect);
								await new Promise(r => setTimeout(r, 3000))
								await target.die({ source: player });
							} else {
								const card = new lib.element.VCard({
									name: "sha",
									isCard: true,
									storage: {
										ba_yzs: jie ? 2 : 1,
									}
								});
								let next = player.useCard(card, target, false);
								next.directHit = [target];
								await next;
							}
						}
					}

					for (let target of game.filterPlayer(cur => cur.name == "Makora_yzs" && lib.card.moxuluo_yzs.getOwner(cur) == player, null, true)) {
						if (_status.roundStart == target) _status.roundStart = target.next;
						if (lib.playerOL) delete lib.playerOL[target.playerid];
						game.broadcastAll(player => {
							if (game.players.includes(player)) {
								player.previous.next = player.next;
								player.next.previous = player.previous;
							}
							game.players.remove(player);
							game.dead.remove(player);
							if (player.seatNum == 1) player.nextSeat.setSeatNum(1);
							player.nextSeat.previousSeat = player.previousSeat;
							player.previousSeat.nextSeat = player.nextSeat;
							player.delete();
							player.removed = true;
							setTimeout(() => player.removeAttribute("style"), 500);
						}, target);
						game.broadcastAll(() => {
							ui.arena.setNumber(game.players.concat(game.dead).length);
							let SeatNumStart = game.players.concat(game.dead).find(current => current.seatNum == 1);
							let pos = 0,
								target = game.me.nextSeat;
							for (let x = 0; x < game.countPlayer2(null, true); x++) {
								if (target == game.me) break;
								pos++;
								target.dataset.position = pos;
								target = target.nextSeat;
							}
							if (SeatNumStart) {
								let SeatNum = 1,
									Seat = SeatNumStart;
								for (let i = 0; i < game.countPlayer2(null, true); i++) {
									SeatNum++;
									Seat = Seat.nextSeat;
									if (Seat == SeatNumStart) break;
									Seat.setSeatNum(SeatNum);
								}
							}
						});
					}
					await player.changeCharacter(["RyomenSukuna_yzs"])
					player.hp = 30;
					player.maxHp = 30;
					player.update();
				}
			},
			record: {
				// 只读取适应完成事件，摸牌、手牌上限和对角色的伤害成长不算牌名或技能。
				trigger: {
					global: ["hundunyutiaohe_yzsAfter", "hundunyutiaohe_yzs_skill1After", "hundunyutiaohe_yzs_skill2After",
						"hundunyutiaohe_yzs_skill3After", "wuliangkongchu_yzs_skillAfter"],
				},
				forced: true,
				popup: false,
				filter(event, player) {
					return event.yzsAdapted && event.player.storage.moxuluo_yzs_source === player;
				},
				async content(event, trigger, player) {
					const record = { ...trigger.yzsAdapted };
					if (record.skill) {
						record.skill = lib.skill.hundunyutiaohe_yzs.getAdaptationKey(record.skill);
						// 同一技能既可能指定魔虚罗又可能对其造成伤害，只在首次完成时询问。
						const seen = player.initStorage("shizhongyingfashu_yzs_seen", []);
						if (seen.includes(record.skill)) return;
						seen.push(record.skill);
					}
					if (!player.hasCard(card => player.canRecast(card), "h")) return;
					const expansion = lib.skill.shushikuozhang_yzs;
					const label = expansion.describe(record);
					const used = player.getStorage("shushikuozhang_yzs").map(item => item.number).sort((a, b) => a - b);
					const result = await player.chooseCard("h", 1, (card, player) => player.canRecast(card),
						`十种影法术：魔虚罗已适应${label}，是否重铸1张手牌？`)
						.set("prompt2", `重铸未记录的2～10点手牌可记录该点数和${label}，并获得【术式扩张】。<br>已记录点数：${used.join("、") || "无"}`)
						.set("ai", card => {
							const player = get.player();
							const number = get.number(card, player);
							const valid = lib.skill.shushikuozhang_yzs.canRecord(player, number);
							return (valid ? 12 : 4) - get.value(card, player);
						})
						.forResult();
					if (!result.bool) return;
					// 手牌离开后点数修正可能消失。重复点数和字母牌仍可重铸。
					record.number = get.number(result.cards[0], player);
					await player.recast(result.cards);
					if (!expansion.canRecord(player, record.number)) return;
					if (!player.hasSkill("shushikuozhang_yzs", null, false)) player.addSkillLog("shushikuozhang_yzs");
					player.markAuto("shushikuozhang_yzs", record);
					player.syncStorage("shushikuozhang_yzs");
					if (record.skill) expansion.listen(player, record.skill);
					game.log(player, "记录了", `#y${record.number}点`, label);
				},
			},
			targeted: {
				priority: -2,
				locked: true,
				usable: 1,
				trigger: {
					global: "useCardToTarget",
				},
				filter(event, player) {
					if (event.player == player || (event.player._source == player && event.player.name == "Makora_yzs")) return false;
					if (event.target != player && !(event.target._source == player && event.target.name == "Makora_yzs")) {
						return false;
					}
					const evt = event.getParent();
					if (evt?.targets?.length) {
						if (event.target == player) {
							return game.hasPlayer(cur => cur.name == "Makora_yzs" && cur._source == player && !evt.targets.includes(cur))
						}
						return !evt.targets.includes(player)
					}
					return false;
				},
				async cost(event, trigger, player) {
					event.result = { bool: false };
					let other = false;
					if (trigger.target != player && !(trigger.target._source == player && trigger.target.name == "Makora_yzs")) return;
					const evt = trigger.getParent();
					const players = game.filterPlayer();
					if (evt?.targets?.length) {
						if (trigger.target == player) {
							for (let cur of players) {
								if (cur.name == "Makora_yzs" && cur._source == player && !evt.targets.includes(cur)) other = cur;
							}
						}
						if (!evt.targets.includes(player)) other = player;
					}
					if (!other || !other.isIn()) return;
					event.result = await player
						.chooseTarget()
						.set("filterTarget", (card, player, target) => {
							if (get.event().targets.includes(target)) return false;
							return target == get.event().other;
						})
						.set("actor", trigger.player)
						.set("played", trigger.card)
						.set("victim", trigger.target)
						.set("ai", target => {
							const { player, actor, played, victim } = get.event();
							const before = get.effect(victim, played, actor, player);
							const after = get.effect(target, played, actor, player);
							if (get.tag(played, "damage") && target == player && player.hp <= 1) return 0;
							return after - before;
						})
						.set("other", other)
						.set("targets", evt.targets)
						.set("prompt2", `每回合限1次：其他角色使用牌指定你或“${get.poptip("Makora_yzs")}”为目标时，你可将目标转移给未成为目标的一方`)
						.setHiddenSkill(event.name.slice(0, -5))
						.forResult();
				},
				async content(event, trigger, player) {
					const target = event.targets[0];
					const evt = trigger.getParent();
					evt.triggeredTargets2.remove(trigger.target);
					evt.targets.remove(trigger.target);
					evt.targets.push(target);
				},
			},
		},
		nobracket: true,
		locked: true,
		init(player) {
			player.addSkill("shizhongyingfashu_yzs_revive");
		},
		enable: "chooseToUse",
		position: "h",
		selectCard: 1,
		audio: "ext:一中杀/audio/skill:1",
		viewAs: { name: "moxuluo_yzs", isCard: false },
		prompt: "将一张点数为A的手牌当作【魔虚罗】使用",
		filterCard(card, player) {
			return get.number(card, player) === 1;
		},
		viewAsFilter(player) {
			return lib.card.moxuluo_yzs.enable(null, player) && player.hasCard(card => get.number(card, player) === 1, "h");
		},
		hiddenCard(player, name) {
			return name === "moxuluo_yzs" && lib.skill.shizhongyingfashu_yzs.viewAsFilter(player);
		},
		check(card) {
			const player = get.player();
			return 12 - get.value(card, player);
		},
		ai: {
			order: 5,
			result: {
				player(player) {
					const summon = lib.card.moxuluo_yzs.getSummon(player);
					return !summon ? 4 : summon.hp <= 2 ? 2 : 0;
				},
			},
			viewHandcard: true,
			skillTagFilter(player, tag, arg) {
				if (player == arg) {
					return false;
				}
				if (!_status.Makora_auto || !_status.Makora_auto.length) return false;
				if (_status.Makora_auto.includes(player.playerid) && _status.Makora_auto.includes(arg.playerid)) {
					return true;
				};
				return false;
			},
		},
	},
	// 独立获得的技能和记录不依附于十种影法术，换为两面宿傩后继续生效。
	shushikuozhang_yzs: {
		locked: true,
		fixed: true,
		marktext: "扩",
		intro: {
			markcount(storage) {
				return storage?.length || 0;
			},
			content(storage) {
				return (storage || []).slice().sort((a, b) => a.number - b.number)
					.map(item => `${item.number}点　${lib.skill.shushikuozhang_yzs.describe(item)}`).join("<br>");
			},
		},
		describe(record) {
			if (record.card) return `卡牌【${get.translation(record.card)}】`;
			const skill = record.skill;
			const name = skill === "yzs_wuxiaxian_wuxian_skill" ? "无下限" : lib.translate[skill] || get.translation(get.sourceSkillFor(skill));
			return `技能【${name}】`;
		},
		canRecord(player, number) {
			return Number.isInteger(number) && number >= 2 && number <= 10 &&
				!player.getStorage("shushikuozhang_yzs").some(item => item.number === number);
		},
		listen(player, skill) {
			// 与魔虚罗的适应一样，实际防具和视为装备的无下限共用一条记录。
			const skills = skill === "yzs_wuxiaxian_wuxian_skill" ? [skill, "yzs_wuxiaxian_equip"] : [skill];
			game.broadcastAll(function (player, skills) {
				const triggers = lib.skill.shushikuozhang_yzs_block.trigger.global;
				for (const name of skills) triggers.add(name + "Begin");
				player.addSkillTrigger("shushikuozhang_yzs_block", false, true);
			}, player, skills);
		},
		group: "shushikuozhang_yzs_block",
		subSkill: {
			block: {
				trigger: { global: ["useSkillBegin", "useCardBegin", "respondBegin"] },
				firstDo: true,
				forced: true,
				popup: false,
				filter(event, player) {
					if (!event.player || event.player === player || event.type === "card") return false;
					const active = ["useSkill", "useCard", "respond"].includes(event.name);
					const name = active ? event.skill : event.name;
					if (!name || !lib.skill.hundunyutiaohe_yzs.isOwnCardEvent(event, player)) return false;
					const skill = lib.skill.hundunyutiaohe_yzs.getAdaptationKey(name);
					return player.getStorage("shushikuozhang_yzs").some(item => item.skill === skill);
				},
				async content(event, trigger, player) {
					player.popup("术式扩张");
					trigger.cancel();
					// 被取消的转化牌不能让上层事件仍然判定为响应成功。
					const parent = trigger.getParent();
					if (["useSkill", "useCard", "respond"].includes(trigger.name) &&
						["chooseToRespond", "chooseToUse"].includes(parent.name)) parent.result = { bool: false };
				},
			},
		},
		// 判断用牌者而非伤害来源，例如宿傩使用【决斗】也可能由对手造成伤害。
		trigger: { global: "damageBegin1" },
		priority: -10,
		forced: true,
		filter(event, player) {
			if (!event.card || event.num <= 0 || !event.notLink()) return false;
			const use = event.getParent("useCard", true);
			if (use?.player !== player || use.card !== event.card) return false;
			const name = get.name(use.card), number = get.number(use.card);
			return player.getStorage("shushikuozhang_yzs").some(item => item.card === name || item.number === number);
		},
		async content(event, trigger, player) {
			trigger.num *= 2;
		},
	},
	fanzhuanshushi_yzs: {
		// 预估支付最后一点体力时能否自救。只看自己的现有手牌，不预支后续摸牌。
		canSelfSave(player, allowReverse = false) {
			const usable = card => lib.filter.cardSavable(card, player, player) &&
				game.checkMod(card, player, player, "unchanged", "playerEnabled", player) !== false &&
				game.checkMod(card, player, player, "unchanged", "targetEnabled", player) !== false;
			if (player.hasCard(card => {
				const name = get.name(card, player);
				const info = lib.card[name];
				if (!info?.savable || (name === "yzs_gift" && !info.canBenefit(player))) return false;
				return usable(card);
			}, "h")) return true;
			if (!allowReverse || !player.hasSkill("fanzhuanshushi_yzs") || player.isTempBanned("fanzhuanshushi_yzs")) return false;
			const skill = lib.skill.fanzhuanshushi_yzs;
			const cards = player.getCards("h", card => skill.filterCard(card, player) &&
				game.checkMod(card, player, "unchanged", "cardEnabled2", player) !== false);
			return cards.length >= 2 && usable(get.autoViewAs(skill.viewAs, cards.slice(0, 2), player));
		},
		bannedType: ["Charlotte", "主公技", "觉醒技", "限定技", "隐匿技", "使命技", "蓄力技", "蓄能技", "连招技"],
		group: "fanzhuanshushi_yzs_use",
		subSkill: {
			use: {
				popup: false,
				priority: 33,
				trigger: {
					player: "useCardAfter"
				},
				filter(event, player) {
					const skills = player.getSkills(null, false, false).filter(skill => {
						let info = get.info(skill);
						if (!info || info.charlotte || get.skillInfoTranslation(skill, player).length == 0) {
							return false;
						}
						const categories = get.skillCategoriesOf(skill, player);
						return !categories.some(type => lib.skill.fanzhuanshushi_yzs.bannedType.includes(type)) && player.isTempBanned(skill);
					})
					if (!skills.length) return;
					return event.card.storage.fanzhuanshushi_yzs && event.cards?.length == 2 && get.number(event.cards[0]) == get.number(event.cards[1])
				},
				async cost(event, trigger, player) {
					event.result = { bool: false };
					const skills = player.getSkills(null, false, false).filter(skill => {
						let info = get.info(skill);
						if (!info || info.charlotte || get.skillInfoTranslation(skill, player).length == 0) {
							return false;
						}
						const categories = get.skillCategoriesOf(skill, player);
						return !categories.some(type => lib.skill.fanzhuanshushi_yzs.bannedType.includes(type)) && player.isTempBanned(skill);
					})
					let result = await player
						.chooseButton(["反转术式：恢复一个已失效的技能", [skills, "skill"]])
						.set("displayIndex", false)
						.set("listx", skills)
						.set("ai", button => Math.max(0.1, get.skillRank(button.link, "in")))
						.forResult();
					if (result?.bool && result?.links?.length) {
						event.result = { bool: true, cost_data: result.links[0] }
					}
				},
				async content(event, trigger, player) {
					let skill = event.cost_data;
					game.log(player, `使用反转术式修复了熔断的术式：${get.translation(skill)}`)
					delete player.storage[`temp_ban_${skill}`]
				},
			}
		},
		locked: true,
		nobracket: true,
		enable: ["chooseToUse"],
		filterCard(card, player) {
			return get.name(card) !== "ying";
		},
		hiddenCard(player, name) {
			return name == "tao"
		},
		selectCard: 2,
		position: "h",
		viewAs: {
			name: "tao",
			storage: {
				fanzhuanshushi_yzs: true,
			}
		},
		mod: {
			playerEnabled(card, player, target) {
				if (card?.storage?.fanzhuanshushi_yzs && player !== target && card?.name == "tao") {
					return false;
				}
			},
			cardSavable(card, player, target) {
				if (card?.storage?.fanzhuanshushi_yzs && player !== target && card?.name === "tao") {
					return false;
				}
			},
		},
		prompt: "你可将2张非【影】手牌当做【桃】对自己使用，结算后若这两张牌点数相同，你再恢复一个已失效的技能",
		viewAsFilter(player) {
			return player.countCards("h") > 1;
		},
		check(card) {
			const player = get.player();
			const first = ui.selected.cards[0], number = get.number(card);
			const matched = first ? get.number(first) == number : player.hasCard(c => c != card && get.name(c) != "ying" && get.number(c) == number, "h");
			const restore = matched && player.getSkills().some(skill => player.isTempBanned(skill));
			const saving = player.hp <= 0;
			if (get.name(card, player) == "tao" && !saving) return 0;
			return (saving ? 14 : player.hp == 1 ? 8 : 6) + (restore ? 3 : 0) - get.value(card, player);
		},
		ai: {
			threaten: 1.5,
			basic: {
				order(card, player) {
					return player.hp <= 1 || player.hasSkillTag("pretao") ? 9 : 2;
				},
				useful: 5,
				value(card, player) {
					return player.hp <= 1 ? 9 : 5;
				},
			},
			result: {
				target(player, target) {
					if (target != player || !player.isDamaged()) return 0;
					return player.hp <= 1 ? 4 : 2;
				},
			},
			tag: {
				recover: 1,
				save: 1,
			},
		},
	},
	jie_yzs: {
		Effect: function (targetPlayer) {
			const duration = 3000;
			const slashLife = 500;
			const container = document.body;

			// 【核心注入：动态创建极强打击感的受击动画样式】
			// 包括：剧烈多方向抖动、颜色瞬间反转、红光闪烁、以及受击时的剧烈缩放
			if (!document.getElementById('slash-hit-style')) {
				const style = document.createElement('style');
				style.id = 'slash-hit-style';
				style.innerHTML = `
			@keyframes intenseHit {
				0% { transform: scale(1) translate(0, 0); filter: none; }
				10% { transform: scale(1.15) translate(-7px, 5px); filter: invert(1) brightness(1.8) sepia(1) hue-rotate(-50deg); }
				20% { transform: scale(1.1) translate(6px, -6px); filter: brightness(2) drop-shadow(0 0 15px #ff0000); }
				30% { transform: scale(1.15) translate(-5px, -3px); filter: invert(0.8) matrix(1,0,0,1,0,0); }
				40% { transform: scale(1.05) translate(4px, 4px); filter: brightness(1.5) contrast(150%) drop-shadow(0 0 10px #ff3300); }
				50% { transform: scale(1.1) translate(-6px, 2px); filter: invert(1) brightness(1.5); }
				60% { transform: scale(1.05) translate(5px, -4px); filter: contrast(200%) brightness(1.2); }
				70% { transform: scale(1.1) translate(-4px, -5px); filter: drop-shadow(0 0 20px #ff0000) brightness(1.6); }
				80% { transform: scale(1.02) translate(4px, 3px); filter: invert(0.5) sepia(1); }
				90% { transform: scale(1.05) translate(-3px, 2px); filter: brightness(1.4); }
				100% { transform: scale(1) translate(0, 0); filter: none; }
			}
			.slash-hit-effect {
				animation: intenseHit 0.15s infinite !important;
				will-change: transform, filter;
			}
		`;
				document.head.appendChild(style);
			}

			// 【记录原始属性以便恢复】
			const oldZIndex = targetPlayer.style.zIndex;

			// 提升目标头像层级，确保它在最上层受击
			targetPlayer.style.zIndex = "10001";
			// 给目标头像加上剧烈受击的复合动画类名名
			targetPlayer.classList.add('slash-hit-effect');

			const canvas = document.createElement('canvas');
			const vw = window.innerWidth, vh = window.innerHeight;
			canvas.width = vw; canvas.height = vh;

			// Canvas 依旧保持在 10000 层，刚好在受击头像的下方一点点，或等同层
			canvas.style.cssText = 'position:fixed; left:0; top:0; width:100%; height:100%; z-index:10000; pointer-events:none; backface-visibility:hidden;';
			container.appendChild(canvas);

			const ctx = canvas.getContext('2d');
			const diagonal = Math.sqrt(vw * vw + vh * vh);
			let slashes = [];

			const createSlash = (x, y) => {
				const baseWidth = Math.random() < 0.2 ? (Math.random() * 45 + 8) : (Math.random() * 9 + 1);
				slashes.push({
					x, y,
					angle: Math.random() * Math.PI,
					isBlack: Math.random() > 0.2,
					width: baseWidth,
					startTime: Date.now(),
					zIndex: Math.floor(3 * Math.random()),
				});
			};

			// 记录 Canvas 自身的震动位移
			let shakeX = 0;
			let shakeY = 0;

			const applyImpact = (intensity) => {
				// 场景整体的斩击震动由 Canvas 内部的矩阵负责，不对外部 DOM 产生任何副作用
				shakeX = (Math.random() - 0.5) * intensity;
				shakeY = (Math.random() - 0.5) * intensity;
			};

			let effectStart = Date.now();
			const animate = () => {
				const now = Date.now();
				const totalElapsed = now - effectStart;

				// 特效结束或斩击放完
				if (totalElapsed > duration && slashes.length === 0) {
					canvas.remove();
					// 【彻底恢复原始状态】
					targetPlayer.classList.remove('slash-hit-effect');
					targetPlayer.style.zIndex = oldZIndex;
					return;
				}

				// 渐渐减弱受击动画：在特效快要结束时去掉受击动画类，恢复平静
				if (totalElapsed > duration - 200) {
					targetPlayer.classList.remove('slash-hit-effect');
				}

				ctx.clearRect(0, 0, vw, vh);

				if (totalElapsed < duration) {
					if (Math.random() > 0.4) {
						createSlash(Math.random() * vw, Math.random() * vh);
					}
					applyImpact(Math.max(1, 15 * (1 - totalElapsed / duration)));
				} else {
					shakeX = 0;
					shakeY = 0;
				}

				// 绘制 Canvas 部分
				ctx.save();
				ctx.translate(shakeX, shakeY);

				slashes = slashes.filter(s => {
					const age = now - s.startTime;
					if (age > slashLife) return false;
					const lifeRatio = 1 - (age / slashLife);
					const currentWidth = s.width * lifeRatio;

					ctx.save();
					ctx.translate(s.x, s.y);
					ctx.rotate(s.angle);
					ctx.globalAlpha = lifeRatio;

					ctx.beginPath();
					ctx.lineWidth = currentWidth + (s.width * 0.4);
					ctx.strokeStyle = s.isBlack ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.7)';
					ctx.moveTo(-diagonal, 0);
					ctx.lineTo(diagonal, 0);
					ctx.stroke();

					ctx.beginPath();
					ctx.lineWidth = currentWidth;
					ctx.strokeStyle = s.isBlack ? 'black' : 'white';
					ctx.moveTo(-diagonal, 0);
					ctx.lineTo(diagonal, 0);
					ctx.stroke();

					ctx.restore();
					return true;
				});

				ctx.restore();
				requestAnimationFrame(animate);
			};

			requestAnimationFrame(animate);
		},
		audio: "ext:一中杀/audio/skill:4",
		enable: "phaseUse",
		filter(event, player) {
			return game.countPlayer(function (target) {
				return lib.skill.jie_yzs.filterTarget(null, player, target)
			}) > 0
		},
		filterTarget: function (card, player, target) {
			if (player.countMark("jie_yzs_weaken") && get.distance(player, target) > 1) return false;
			return !target.hasSkill("hidden_yzs") && player != target;
		},
		selectTarget: 1,
		async content(event, trigger, player) {
			await player.tempBanSkill(event.name);
			event.target.playEffectOL(lib.skill.jie_yzs.Effect);
			await player.discardPlayerCard(event.target, 'h', true);
			await player.discardPlayerCard(event.target, 'e', true);
			await event.target.damage();
			if (player.hasSkill("liangmianguishen_yzs") && !player.isTempBanned("liangmianguishen_yzs")) {
				await player.discardPlayerCard(event.target, 'h', true);
				await player.discardPlayerCard(event.target, 'e', true);
				await event.target.damage();
			}
		},
		ai: {
			order: 8,
			result: {
				target(player, target) {
					return get.damageEffect(target, player, target);
				},
			},
			expose: 0.3,
			threaten: 1.2,
		},
	},
	ba_yzs: {
		init(player) {
			player.addAdditionalSkill("ba_yzs", [
				"ba_yzs_use",
				"ba_yzs_damage",
			]);
		},
		onremove(player) {
			player.removeAdditionalSkill("ba_yzs");
		},
		Effect: function (target) {
			const duration = 3000;
			const slashLife = 600;
			const container = document.body;
			const gameWindow = document.getElementById('window');

			// 1. 关键修复：防止本体在伤害更新时闪现
			// 给本体打上标记，防止其他函数（如伤害闪烁）在特效期间修改它
			const originalStyle = target.getAttribute('style') || '';
			target.classList.add('in-slash-animation');

			// 使用强制样式遮蔽：无论游戏本体怎么改 visibility，我们通过 style 优先级压死它
			target.style.setProperty('visibility', 'hidden', 'important');
			target.style.setProperty('opacity', '0', 'important');
			target.style.setProperty('pointer-events', 'none', 'important');

			// 2. 画布与位置获取 (同前)
			const canvas = document.createElement('canvas');
			const vw = window.innerWidth, vh = window.innerHeight;
			canvas.width = vw; canvas.height = vh;
			canvas.style.cssText = 'position:fixed; left:0; top:0; width:100%; height:100%; z-index:20000; pointer-events:none;';
			container.appendChild(canvas);
			const ctx = canvas.getContext('2d');
			const rect = target.getBoundingClientRect();
			const centerY = rect.top + rect.height / 2;

			// 3. 创建切片 (同前)
			const createHalf = (isUpper) => {
				const half = target.cloneNode(true);
				// 移除克隆体身上的标记类，确保切片可见
				half.classList.remove('in-slash-animation');
				half.style.position = 'fixed';
				half.style.top = rect.top + 'px';
				half.style.left = rect.left + 'px';
				half.style.width = rect.width + 'px';
				half.style.height = rect.height + 'px';
				half.style.margin = '0';
				half.style.visibility = 'visible';
				half.style.opacity = '1';
				half.style.zIndex = '20001';
				half.style.transition = `transform ${duration / 1000}s cubic-bezier(0.15, 0.85, 0.3, 1)`;
				half.style.clipPath = isUpper ? 'inset(0 0 50% 0)' : 'inset(50% 0 0 0)';
				container.appendChild(half);
				return half;
			};

			const upperPart = createHalf(true);
			const lowerPart = createHalf(false);

			// 4. 执行分离动画
			requestAnimationFrame(() => {
				upperPart.style.transform = `translate(${-rect.width * 0.2}px, -15px) rotate(-10deg)`;
				lowerPart.style.transform = `translate(${rect.width * 0.1}px, 10px) rotate(5deg)`;
			});

			// 5. 渲染循环
			let effectStart = Date.now();
			const animate = () => {
				const now = Date.now();
				const age = now - effectStart;

				if (age > duration) {
					// --- 特效结束逻辑 ---
					canvas.remove();
					upperPart.remove();
					lowerPart.remove();

					// 恢复本体状态
					target.classList.remove('in-slash-animation');
					target.setAttribute('style', originalStyle); // 彻底还原初始样式字符串
					gameWindow.style.transform = '';
					return;
				}

				ctx.clearRect(0, 0, vw, vh);
				// 绘制斩击 (略，保持之前的逻辑)
				if (age < slashLife) {
					const lifeRatio = 1 - (age / slashLife);
					const curW = 25 * lifeRatio;
					ctx.save();
					ctx.globalAlpha = lifeRatio;
					const sx = (Math.random() - 0.5) * 15 * lifeRatio;
					gameWindow.style.transform = `translate(${sx}px, 0)`;
					ctx.beginPath();
					ctx.lineWidth = curW + 10;
					ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
					ctx.moveTo(0, centerY);
					ctx.lineTo(vw, centerY);
					ctx.stroke();
					ctx.beginPath();
					ctx.lineWidth = curW;
					ctx.strokeStyle = 'black';
					ctx.moveTo(0, centerY);
					ctx.lineTo(vw, centerY);
					ctx.stroke();
					ctx.restore();
				}
				requestAnimationFrame(animate);
			};

			animate();
		},
		subSkill: {
			damage: {
				audio: "ba_yzs",
				priority: 321,
				trigger: {
					source: "damageBegin1",
				},
				filter(event, player) {
					return event.card && event.card.storage.ba_yzs && (event.card.name == "sha") && event.notLink();
				},
				forced: true,
				async content(event, trigger, player) {
					trigger.player.playEffectOL(lib.skill.jie_yzs.Effect);
					if (trigger.player.name == "GojoSatoru_yzs" && player.name == "MegumiSukuna_yzs") {
						game.broadcastAll(() => {
							var video = game.yzs_createEffectMedia("VIDEO");
							video.className = "anime";

							Object.assign(video, {
								src: lib.assetURL + "/extension/一中杀/image/background/ba_yzs_damage.MP4",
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
						await new Promise(r => setTimeout(r, 2000))
					}
				},
				ai: {
					damageBonus: true,
				},
			},
			use: {
				priority: 4,
				popup: false,
				direct: true,
				trigger: {
					player: ["useCard"],
				},
				filter(event, player) {
					return event.card?.storage?.ba_yzs
				},
				async content(event, trigger, player) {
					if (trigger.addCount !== false) {
						trigger.addCount = false;
						trigger.player.getStat("card")[trigger.card.name]--;
					}
					if (!trigger.baseDamage) trigger.baseDamage = 1;
					trigger.baseDamage++;
					trigger.baseDamage *= trigger.card.storage.ba_yzs;
					if (player.hasSkill("liangmianguishen_yzs") && !player.isTempBanned("liangmianguishen_yzs")) {
						trigger.baseDamage++;
					}
				},
				mod: {
					targetInRange(card, player) {
						if (player.countMark("ba_yzs_weaken")) return;
						if (card?.storage?.ba_yzs) {
							return true;
						}
					},
					cardUsable(card, player, num) {
						if (card?.storage?.ba_yzs) {
							return Infinity
						}
					},
				},
			}
		},
		audio: "ext:一中杀/audio/skill:1",
		enable: "phaseUse",
		filter(event, player) {
			return (
				event.filterCard &&
				event.filterCard(
					{
						name: "sha",
						isCard: true,
						storage: {
							ba_yzs: 1,
						}
					},
					player,
					event
				)
			);
		},
		viewAs(cards, player) {
			return {
				name: "sha",
				isCard: true,
				storage: {
					ba_yzs: 1,
				}
			};
		},
		filterCard: () => false,
		selectCard: -1,
		prompt: "出牌阶段，你可视为使用无次数距离限制，且伤害为2的【杀】，然后本技能本回合失效",
		log: false,
		check: () => 1,
		precontent() {
			player.tempBanSkill("ba_yzs");
		},
		ai: {
			order(item, player) {
				const lethal = game.hasPlayer(t => get.attitude(player, t) < 0 && t.hp + t.hujia <= 2 && !t.countCards("h"));
				return lethal ? 9 : 3.4;
			},
			effect: {
				player_use(card, player, target) {
					if (!card?.storage?.ba_yzs || !target) return;
					const damage = 2 * card.storage.ba_yzs + Number(player.hasSkill("liangmianguishen_yzs") && !player.isTempBanned("liangmianguishen_yzs"));
					const decisive = target.hp + target.hujia <= damage && !target.countCards("h");
					return [1, 0, damage + (decisive ? 1 : 0), 0];
				},
			},
			tag: { damage: 2, respondShan: 1 },
		},
	},
	zao_yzs: {
		onChooseToUse(event) {
			const player = event.player;
			let base = player.isLinked() ? 2 : 1;
			if (player.hasSkill("liangmianguishen_yzs") && !player.isTempBanned("liangmianguishen_yzs")) {
				base++;
			}
			if (game.filterPlayer(cur => cur != player).every(cur => cur.isLinked())) base++;
			event.targetprompt2.add(target => {
				if (event.skill !== "zao_yzs" || !target.classList.contains("selectable")) {
					return;
				}
				return `${base + (target.isLinked() ? 0 : 1)}`;
			});
		},
		enable: "phaseUse",
		filter(event, player) {
			return game.countPlayer(function (target) {
				return lib.skill.zao_yzs.filterTarget(null, player, target)
			}) > 0
		},
		filterTarget: function (card, player, target) {
			return !target.hasSkill("hidden_yzs") && player != target;
		},
		selectTarget: 1,
		async content(event, trigger, player) {
			await player.tempBanSkill(event.name);
			const target = event.target;
			const request = player.hasSkill("liangmianguishen_yzs") && !player.isTempBanned("liangmianguishen_yzs") ? 3 : 2;
			let base = player.isLinked() ? 2 : 1;
			if (game.filterPlayer(cur => cur != player).every(cur => cur.isLinked())) base++;
			if (!target.isLinked()) base++;
			if (player.hasSkill("liangmianguishen_yzs") && !player.isTempBanned("liangmianguishen_yzs")) {
				base++;
			}
			if (base <= request) {
				game.broadcastAll(
					() => {
						game.yzs_playAudio("ext:一中杀/audio/skill/zao_yzs1.mp3");
					},
				);
			} else {
				game.broadcastAll(() => {
					var video = game.yzs_createEffectMedia("VIDEO");
					video.className = "anime";
					ui.backgroundMusic.pause();
					Object.assign(video, {
						src: lib.assetURL + "/extension/一中杀/image/background/zao_yzs2.MP4",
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
						var music = lib.config.background_music;
						if (music && music != "music_off") ui.backgroundMusic.play();
						setTimeout(() => {
							video.remove();
						}, 1000)//1s后移除视频
					})
					document.body.appendChild(video);
					setTimeout(() => {
						video.style.opacity = "1";
					}, 50)

				});
				await new Promise(r => setTimeout(r, 6000))
			}
			await event.target.damage(base, "fire");
		},
		ai: {
			order: 3,
			result: {
				target(player, target) {
					let base = player.isLinked() ? 2 : 1;
					if (player.hasSkill("liangmianguishen_yzs") && !player.isTempBanned("liangmianguishen_yzs")) base++;
					if (game.filterPlayer(cur => cur != player).every(cur => cur.isLinked())) base++;
					if (!target.isLinked()) base++;
					return base * get.damageEffect(target, player, target, "fire");
				},
			},
			expose: 0.3,
			threaten: 1.2,
		},
	},
	fumoyuchuzi_yzs: {
		// 对拼按最高值结算，平手不产生新领域。只传递评分所需的数据，不传含动画的 Map。
		contestInfo(trigger) {
			const entries = (trigger.ExpandPlayerList || [trigger.player]).map(player => ({
				player, num: trigger.ExpandPlayerMap?.get(player)?.num ?? trigger.num,
			})).sort((a, b) => b.num - a.num);
			const [first, second] = entries;
			return { leader: first.player, required: first.num, previous: second?.num || 0 };
		},
		aiContest(card) {
			const { player, contest } = get.event();
			const { leader, required, previous } = contest;
			const active = _status._yzsDomainCount || 0;
			if (get.attitude(player, leader) >= 0 || previous === required) return 0;
			if (active >= required && _status._yzsDomainPlayer && get.attitude(player, _status._yzsDomainPlayer) > 0) return 0;
			const limit = player.hp <= 2 ? 6 : 7;
			const available = player.countCards("h", c => get.value(c, player) < limit);
			const threshold = Math.max(required, active);
			let bid = 0;
			if (available > threshold) bid = threshold + 1;
			else if (available >= required && required > active) bid = required;
			// 若没有胜算，仅在能削减敌方持续时间且有余牌时垫低价值牌。
			else {
				const surplus = Math.min(available, required, player.needsToDiscard());
				if (surplus > Math.max(previous, active)) bid = surplus;
			}
			if (ui.selected.cards.length >= bid) return 0;
			return limit - get.value(card, player);
		},
		aiDomain(card) {
			const player = get.player();
			if (_status._yzsDomainPlayer && get.attitude(player, _status._yzsDomainPlayer) > 0) return 0;
			const existing = _status._yzsDomainCount || 0;
			const n = ui.selected.cards.length;
			if (n >= existing + Math.min(3, game.countPlayer())) return 0;
			if (n >= existing && player.countCards("h") <= n + 1 && player.hp <= 2) return 0;
			return (n <= existing ? 7 : 5.5) - get.value(card, player);
		},
		group: ["fumoyuchuzi_yzs_fight"],
		subSkill: {
			fight: {
				trigger: {
					global: "yzs_ExpandDomainBegin"
				},
				priority: 98,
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
				//	player.tempBanSkill("fumoyuchuzi_yzs", { global: "roundStart" })
					const animation = () => {
						var video = game.yzs_createEffectMedia("VIDEO");
						video.className = "anime";

						Object.assign(video, {
							src: lib.assetURL + "/extension/一中杀/image/background/fumoyuchuzi_yzs.MP4",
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
						_status.tempMusic = `ext:一中杀/audio/Malevolent Shrine.mp3`;

						// 2. 调用播放逻辑
						game.yzs_playBackgroundMusic();

						// 3. 核心修改：等待音频加载并跳转时间
						if (ui.backgroundMusic) {
							// 资源预检通过、实际音轨就绪后再跳转，避免误跳转旧曲目。
							game.yzs_seekBackgroundMusic(50);
							game.yzs_onBackgroundMusicEnd(() => {
								_status.tempMusic = `ext:一中杀/audio/霹靂.mp3`;
								game.yzs_playBackgroundMusic();
							}, { once: true });
						}
					};
					if (trigger.ExpandPlayerList?.some(target => target.name == "GojoSatoru_yzs")) {
						const index = Math.ceil(2 * Math.random());
						game.broadcastAll((index) => {
							var video = game.yzs_createEffectMedia("VIDEO");
							video.className = "anime";
							Object.assign(video, {
								src: lib.assetURL +	`/extension/一中杀/image/background/五条宿傩领域对拼0${index}.MP4`,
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

						},index);
						if (index == 1) {
							await new Promise(r => setTimeout(r, 7000))
						} else if (index == 2) {
							await new Promise(r => setTimeout(r, 2000))
						}
					}
					trigger.addExpandPlayer(player,"fumoyuchuzi_yzs", "fire", event.cards.length, animation)
				}
			}
		},
		locked: true,
		enable: "phaseUse",
		domain: true,
		nobracket: true,
		position: "h",
		filterCard: true,
		selectCard: [1, Infinity],
		allowChooseAll: true,
		prompt: `${get.poptip("lingyuzhankai_yzs")}：你使用的牌不可响应。其他角色的回合结束时，你对其发动${get.poptip("jie_yzs")}`,
		check(card) {
			return lib.skill.fumoyuchuzi_yzs.aiDomain(card);
		},
		filter(event, player) {
			return _status._yzsDomainPlayer != player && player.countCards("h") > 0;
		},
		async content(event, trigger, player) {
	//		player.tempBanSkill(event.name, { global: "roundStart" })
			const animation = () => {
				var video = game.yzs_createEffectMedia("VIDEO");
				video.className = "anime";

				Object.assign(video, {
					src: lib.assetURL + "/extension/一中杀/image/background/fumoyuchuzi_yzs.MP4",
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
				_status.tempMusic = `ext:一中杀/audio/Malevolent Shrine.mp3`;

				// 2. 调用播放逻辑
				game.yzs_playBackgroundMusic();

				// 3. 核心修改：等待音频加载并跳转时间
				if (ui.backgroundMusic) {
					// 资源预检通过、实际音轨就绪后再跳转，避免误跳转旧曲目。
					game.yzs_seekBackgroundMusic(50);
					game.yzs_onBackgroundMusicEnd(() => {
						_status.tempMusic = `ext:一中杀/audio/霹靂.mp3`;
						game.yzs_playBackgroundMusic();
					}, { once: true });
				}

			}
			let result = await player.yzs_ExpandDomain(event.name, "fire", event.cards.length, animation).forResult();
		},
		ai: {
			order(item, player2) {
				if (player2.hasSkill("liangmianguishen_yzs")||(_status._yzsDomainPlayer != player2 && _status._yzsDomain == "wuliangkongchu_yzs")) return 114514
				return 8;
			},
			result: {
				player: 1,
			},
			threaten: 1.5,
		},
	},
	fumoyuchuzi_yzs_skill: {
		locked: true,
		popup: false,
		domainskill: true,
		forced: true,
		trigger: {
			player: ["phaseEnd", "useCard"],
		},
		filter(event, player) {
			if (event.name == "useCard") {
				return event.player == _status._yzsDomainPlayer && !event.fumoyuchuzi_yzs_skill_buff
			}
			if (player == _status._yzsDomainPlayer) return false;
			if (player.hasSkill("SimpleDomain_yzs_buff")) return false;
			return get.itemtype(_status._yzsDomainPlayer) == "player"
		},
		async content(event, trigger, player) {
			if (trigger.name == "useCard") {
				trigger.fumoyuchuzi_yzs_skill_buff = true;
				trigger.directHit.addArray(game.filterPlayer(cur => !cur.hasSkill("SimpleDomain_yzs_buff")))
				return;
			}
			let next = _status._yzsDomainPlayer.useSkill("jie_yzs")
			next.targets = [player];
			await next;
		},
		priority: -25,
	},
	//魔虚罗
	Makora_auto: {
		trigger: {
			player: ["playercontrol", "chooseToUseBegin", "chooseToRespondBegin", "chooseToDiscardBegin", "chooseToCompareBegin", "chooseButtonBegin", "chooseCardBegin", "chooseTargetBegin", "chooseCardTargetBegin", "chooseControlBegin", "chooseBoolBegin", "choosePlayerCardBegin", "discardPlayerCardBegin", "gainPlayerCardBegin", "dieAfter"],
		},
		firstDo: true,
		forced: true,
		priority: 999,
		forceDie: true,
		charlotte: true,
		popup: false,
		silent: true,
		filter: function (event, player) {
			if (!_status.Makora_auto || !_status.Makora_auto.includes(player.playerid)) return false;
			if (event.autochoose && event.autochoose()) return false;
			//if (lib.filter.wuxieSwap(event)) return false;
			return true;
		},
		async content(event, trigger, player) {
			if (trigger.name == 'die') {
				const map = lib.playerOL ?? game.playerMap;
				for (const id of _status.Makora_auto) {
					const current = map[id];
					if (current.isAlive() && current != player) {
						game.broadcastAll((onion) => {
							if (game.me.playerid != onion.playerid) return;
							let evt = _status.event.getParent("chooseToUse")
							if (!evt) return;
							evt.endButton?.close();
							delete evt.endButton;
							ui.exit?.close();
							delete ui.exit;
							evt.fakeforce = false;
						}, player)
						if (_status.connectMode) {
							await game.yzs_swapPlayerOL(player, current);
						} else {
							if (player == game.me) game.swapPlayerAuto(current);
						};
						break;
					};
				};
				return;
			}
			if (!player.isAlive()) return;
			if (_status.Makora_auto.includes(player.playerid) && (_status.connectMode ? (!player.isOnline2() || player != game.me) : true)) {
				const map = lib.playerOL ?? game.playerMap;
				for (const id of _status.Makora_auto) {
					const current = map[id];
					if (_status.connectMode) {
						if ((current.isOnline2() || current == game.me) && current != player) {
							await game.yzs_swapPlayerOL(current, player);
							break;
						};
					} else if (current == game.me && !_status.auto) {
						game.swapPlayerAuto(player);
					};
				};
			}
		},
	},
	hundunyutiaohe_yzs: {
		// 新版五条悟的继承分支与实际防具共用适应进度，不合并回充 PP 的主技能。
		getAdaptationKey(skill) {
			if (skill == "yzs_wuxiaxian_equip") return "yzs_wuxiaxian_wuxian_skill";
			return skill;
		},
		isOwnCardEvent(event, player) {
			return event.getParent("useCard", true)?.player === player;
		},
		Effect: function (player) {
			// 1. 创建图片元素并设置基础样式
			const img = game.yzs_createEffectMedia('img');
			img.src = lib.assetURL + "/extension/一中杀/image/hundunyutiaohe_yzs.png",
				img.style.position = 'absolute';
			img.style.left = '50%';
			img.style.top = '20%';
			img.style.transform = 'translate(-50%, -50%)'; // 居中
			img.style.width = '120px';  // 根据实际头像大小调整
			img.style.height = '120px';
			img.style.zIndex = '50';
			img.style.pointerEvents = 'none'; // 防止遮挡点击
			img.style.opacity = '0'; // 初始透明

			player.appendChild(img);

			// 2. 定义动画序列
			// 关键帧解释：
			// 0% - 20%: 0s-1s 谈入（平滑生成）
			// 20% - 40%: 1s-2s 停顿展示
			// 40% - 60%: 2s-3s 顺时针旋转90度
			// 60% - 80%: 3s-4s 再次停顿
			// 80% - 100%: 4s-5s 淡出（平滑消失）
			const keyframes = [
				{ opacity: 0, transform: 'translate(-50%, -50%) rotate(0deg)', offset: 0 },
				{ opacity: 1, transform: 'translate(-50%, -50%) rotate(0deg)', offset: 0.1 },
				{ opacity: 1, transform: 'translate(-50%, -50%) rotate(0deg)', offset: 0.2 },
				{ opacity: 1, transform: 'translate(-50%, -50%) rotate(90deg)', offset: 0.4 },
				{ opacity: 1, transform: 'translate(-50%, -50%) rotate(90deg)', offset: 0.8 },
				{ opacity: 0, transform: 'translate(-50%, -50%) rotate(90deg)', offset: 1 }
			];

			const animation = img.animate(keyframes, {
				duration: 2000, // 总时长5秒 (生成1s + 停顿1s + 旋转1s + 停顿1s + 消失1s)
				easing: 'ease-in-out',
				fill: 'forwards'
			});

			// 3. 动画结束后自动销毁 DOM 节点
			animation.onfinish = () => {
				img.remove();
			};
		},
		group: ["hundunyutiaohe_yzs_HandcardLimit", "hundunyutiaohe_yzs_draw", "hundunyutiaohe_yzs_damage", "hundunyutiaohe_yzs_skill1", "hundunyutiaohe_yzs_skill2", "hundunyutiaohe_yzs_skill3", "hundunyutiaohe_yzs_skill4"],
		subSkill: {
			HandcardLimit: {
				trigger: {
					player: "phaseDiscardEnd",
				},
				filter(event, player) {
					return event.cards?.length;
				},
				forced: true,
				async content(event, trigger, player) {
					player.addMark("hundunyutiaohe_yzs_HandcardLimit", 2, false);
					player.playEffectOL(lib.skill.hundunyutiaohe_yzs.Effect);
					player.popup("适应");
					game.trySkillAudio("hundunyutiaohe_yzs");
					game.log(player, `适应了`, "手牌上限不足")

				},
				mod: {
					maxHandcardFinal(player, num) {
						return num += player.countMark("hundunyutiaohe_yzs_HandcardLimit");
					},
				},
			},
			draw: {
				trigger: {
					player: "phaseDrawBegin2",
				},
				forced: true,
				popup:false,
				async content(event, trigger, player) {
					if (player.countCards("h") <= player.getHandcardLimit() / 2) {
						player.addMark("hundunyutiaohe_yzs_draw", 1, false);
						player.playEffectOL(lib.skill.hundunyutiaohe_yzs.Effect);
						player.popup("适应");
						game.trySkillAudio("hundunyutiaohe_yzs");
						game.log(player, `适应了`, "手牌数不足")
					}
					trigger.num += player.countMark("hundunyutiaohe_yzs_draw");
				},
				ai: {
					threaten: 1.3,
				},
			},
			damage: {
				priority: 22,
				trigger: {
					source: "damageBegin1"
				},
				popup: false,
				forced: true,
				filter(event, player) {
					return event.player != player;
				},
				async content(event, trigger, player) {
					const target = trigger.player;
					if (!player.storage.hundunyutiaohe_yzs_damage) player.storage.hundunyutiaohe_yzs_damage = {};
					if (!player.storage.hundunyutiaohe_yzs_damage[target.playerid]) player.storage.hundunyutiaohe_yzs_damage[target.playerid] = 0;
					trigger.num += Math.floor(player.storage.hundunyutiaohe_yzs_damage[target.playerid] / 2);
					player.storage.hundunyutiaohe_yzs_damage[target.playerid]++;
					if (player.storage.hundunyutiaohe_yzs_damage[target.playerid] % 2 == 0) {
						game.trySkillAudio("hundunyutiaohe_yzs")
						player.playEffectOL(lib.skill.hundunyutiaohe_yzs.Effect);
					};
					player.popup("适应")
				},
			},
			skill1: {
				forced: true,
				popup: false,
				locked: true,
				priority: 211,
				trigger: {
					global: "useSkill",
				},
				filter(event, player) {
					if (player == event.player) return false;
					return event.targets.includes(player);
				},
				async content(event, trigger, player) {
					if (!player.storage.hundunyutiaohe_yzs_skill) player.storage.hundunyutiaohe_yzs_skill = {};
					if (!player.storage.hundunyutiaohe_yzs_skill[trigger.skill]) player.storage.hundunyutiaohe_yzs_skill[trigger.skill] = 0;
					if (player.storage.hundunyutiaohe_yzs_skill[trigger.skill] >= 2) {
						player.popup("适应");
						trigger.cancel();
					}
					player.storage.hundunyutiaohe_yzs_skill[trigger.skill]++;
					if (player.storage.hundunyutiaohe_yzs_skill[trigger.skill] == 1) {
						if (Math.random() > 0.2) player.storage.hundunyutiaohe_yzs_skill[trigger.skill]++;
					}
					player.markSkill("hundunyutiaohe_yzs_skill")
					if (player.storage.hundunyutiaohe_yzs_skill[trigger.skill] == 2) {
						player.popup("适应");
						game.trySkillAudio("hundunyutiaohe_yzs");
						player.playEffectOL(lib.skill.hundunyutiaohe_yzs.Effect);
						game.log(player, `适应了`, trigger.skill)
						event.yzsAdapted = { skill: trigger.skill };
					}
				},
			},
			skill2: {
				forced: true,
				popup: false,
				priority: 213,
				trigger: {
					// 技能结算后才累计，保证第二次正常生效，第三次起取消。
					global: "logSkill",
				},
				filter(event, player) {
					if (event.type == "global" || event.player == player) return false;
					const skill = event.skill;
					if (!skill || get.sourceSkillFor(event) == "hundunyutiaohe_yzs") return false;
					const info = get.info(skill);
					// 装备技能也可以适应；以实际发动的子技能判断和记录。
					if (!info || info.charlotte) return false;
					return lib.skill.hundunyutiaohe_yzs.isOwnCardEvent(event, player);
				},
				async content(event, trigger, player) {
					const skill = lib.skill.hundunyutiaohe_yzs.getAdaptationKey(trigger.skill);
					const stored = player.storage.hundunyutiaohe_yzs_skill2?.[skill];
					const count = Number.isFinite(stored) ? stored : 0;
					if (count >= 2) return;
					const nextCount = Math.min(count + 1, 2);
					const skills = skill == "yzs_wuxiaxian_wuxian_skill"
						? ["yzs_wuxiaxian_wuxian_skill", "yzs_wuxiaxian_equip"] : [trigger.skill];
					game.broadcastAll(function (player, skill, count, skills) {
						if (!player.storage.hundunyutiaohe_yzs_skill2) player.storage.hundunyutiaohe_yzs_skill2 = {};
						player.storage.hundunyutiaohe_yzs_skill2[skill] = count;
						if (count == 2) {
							const triggers = lib.skill.hundunyutiaohe_yzs_skill4.trigger.global;
							for (const name of skills) {
								if (!triggers.includes(name + "Begin")) triggers.push(name + "Begin");
							}
							// group 技能已初始化，需显式刷新触发器，不重复初始化技能。
							player.addSkillTrigger("hundunyutiaohe_yzs_skill4", false, true);
						}
					}, player, skill, nextCount, skills);
					player.syncStorage("hundunyutiaohe_yzs_skill2");
					if (nextCount == 2) {
						player.popup("适应");
						game.trySkillAudio("hundunyutiaohe_yzs");
						player.playEffectOL(lib.skill.hundunyutiaohe_yzs.Effect);
						game.log(player, "适应了", skill == "yzs_wuxiaxian_wuxian_skill" ? "#g【无下限】" : skill);
						event.yzsAdapted = { skill };
						if (skill == "yzs_wuxiaxian_wuxian_skill") {
							for (const target of game.filterPlayer(cur => cur.hasSkill("zuzhouzhiwang_yzs"))) {
								target.addSkill("wuxiaxianshushi_yzs_ban");
							}
						}
					}
				},
			},
			skill3: {
				forced: true,
				popup: false,
				locked: true,
				priority: 111,
				trigger: {
					player: ["damageBefore", "loseHpBefore", "loseMaxHpBefore","turnOverBefore"],
				},
				filter(event, player) {
					let evt = event.getParent();
					if (!evt || !evt.name) return false;
					return lib.skill[evt.name] && lib.skill[evt.name].content;
				},
				async content(event, trigger, player) {
					// 伤害、失去体力等事件本身通常没有 skill，和 filter 一样取直接来源技能。
					const skill = trigger.getParent().name;
					const counts = player.storage.hundunyutiaohe_yzs_skill3 ??= {};
					const count = counts[skill] || 0;
					if (count >= 2) {
						if (count == 2) {
							player.playEffectOL(lib.skill.hundunyutiaohe_yzs.Effect);
							game.trySkillAudio("hundunyutiaohe_yzs");
						}
						player.popup("适应");
						trigger.cancel();
					}
					counts[skill] = count === 0 && Math.random() > 0.7 ? 2 : count + 1;
					if (counts[skill] === 2) event.yzsAdapted = { skill };
					player.markSkill("hundunyutiaohe_yzs_skill3");
				}
			},
			skill4: {
				forced: true,
				popup: false,
				locked: true,
				priority: 211,
				trigger: {
					global: [],
				},
				filter(event, player) {
					if (event.player == player) return false;
					const skill = lib.skill.hundunyutiaohe_yzs.getAdaptationKey(event.name);
					// 监听列表由所有角色共享，是否已经适应必须检查当前魔虚罗的记录。
					if (!(player.storage.hundunyutiaohe_yzs_skill2?.[skill] >= 2)) return false;
					return lib.skill.hundunyutiaohe_yzs.isOwnCardEvent(event, player);
				},
				async content(event, trigger, player) {
					player.popup("适应");
					trigger.cancel();
				}
			},
		},
		audio: "ext:一中杀/audio/skill:1",
		locked: true,
		forced: true,
		popup: false,
		persevereSkill: true,
		priority: 21,
		trigger: {
			target: "useCardToBefore",
		},
		filter(event, player) {
			if (get.name(event.card) == "moxuluo_yzs") return false;
			return event.player != player && !lib.skill.shizhongyingfashu_yzs.cards.includes(get.name(event.card))
		},
		async content(event, trigger, player) {
			if (!player.storage.hundunyutiaohe_yzs_card) player.storage.hundunyutiaohe_yzs_card = {};
			if (!player.storage.hundunyutiaohe_yzs_card[get.name(trigger.card)]) player.storage.hundunyutiaohe_yzs_card[get.name(trigger.card)] = 0;
			if (player.storage.hundunyutiaohe_yzs_card[get.name(trigger.card)] >= 2) {
				player.popup("适应");
				trigger.cancel();
			}
			player.storage.hundunyutiaohe_yzs_card[get.name(trigger.card)]++;
			if (player.storage.hundunyutiaohe_yzs_card[get.name(trigger.card)] == 1) {
				if (Math.random() > 0.7) player.storage.hundunyutiaohe_yzs_card[get.name(trigger.card)]++;
			}
			player.markSkill("hundunyutiaohe_yzs_card")
			if (player.storage.hundunyutiaohe_yzs_card[get.name(trigger.card)] == 2) {
				player.playEffectOL(lib.skill.hundunyutiaohe_yzs.Effect);
				player.popup("适应");
				game.trySkillAudio("hundunyutiaohe_yzs");
				game.log(player, `适应了`, trigger.card)
				event.yzsAdapted = { card: get.name(trigger.card) };
			}
		},
	},
	tuimozhijian_yzs: {
		locked: true,
		nobracket: true,
		audio: "qinggang_skill",
		mod: {
			attackRange(player, num) {
				return num + 2;
			},
		},
		priority: 11,
		trigger: {
			player: "useCard",
		},
		filter: function (event, player) {
			return event.card.name == "sha"
		},
		forced: true,
		async content(event, trigger, player) {
			trigger.directHit.addArray(game.filterPlayer())
		},
	},
	//两面宿傩
	liangmianguishen_yzs: {
		group: ["liangmianguishen_yzs_turnOver","liangmianguishen_yzs_draw"],
		subSkill: {
			turnOver: {
				popup: false,
				forced: true,
				priority: 312,
				trigger: {
					player: "turnOverBefore",
				},
				filter: function (event, player) {
					return !player.isTurnedOver();
				},
				async content(event, trigger, player) {
					trigger.cancel();
				}
			},
			draw: {
				trigger: {
					player: "phaseDrawBegin2",
				},
				forced: true,
				filter(event, player) {
					return !event.numFixed;
				},
				async content(event, trigger, player) {
					trigger.num *= 2;
				},
				ai: {
					threaten: 1.3,
				},
			}
		},
		mod: {
			cardUsable: function (card, player, num) {
				if (card.name == 'sha') return num*2;
			},
		},
		audio:`jie_yzs`,
		locked: true,
		nobracket: true,
		priority: 2,
		frequent: true,
		trigger: {
			source: ["damageAfter", "damageZero"]
		},
		filter(event, player) {
			return !event.hasNature() && !event.player.isLinked();
		},
		check(event, player) {
			return get.effect(event.player, { name: "tiesuo" }, event.player, player) > 0;
		},
		async content(event, trigger, player) {
			await trigger.player.link(true);
		},
	},
	//五条悟
	challenger_yzs: {
		audio: "ext:一中杀/audio/skill:1",
		locked: true,
		skillAnimation: true,
		animationColor: "thunder",
		trigger: {
			global: "phaseBefore",
			player: "enterGame",
		},
		forced: true,
		filter(event, player) {
			return true
		},
		async content(event, trigger, player) {
			player.awakenSkill(event.name);
			player.removeSkill(event.name)
			game.broadcastAll(function (current) {
				game.yzs_setBackgroundImage(ui.background, 'extension/一中杀/image/background/challenger_yzs.png');
			}, player)
			if (trigger.name == "phase" && game.phaseNumber !== 0)player.insertPhase();
		},
	},
	wtw_auto: {
		trigger: {
			player: ["playercontrol", "chooseToUseBegin", "chooseToRespondBegin", "chooseToDiscardBegin", "chooseToCompareBegin", "chooseButtonBegin", "chooseCardBegin", "chooseTargetBegin", "chooseCardTargetBegin", "chooseControlBegin", "chooseBoolBegin", "choosePlayerCardBegin", "discardPlayerCardBegin", "gainPlayerCardBegin", "dieAfter"],
		},
		firstDo: true,
		forced: true,
		priority: 999,
		forceDie: true,
		charlotte: true,
		popup: false,
		silent: true,
		filter: function (event, player) {
			if (!_status.wtw_auto || !_status.wtw_auto.includes(player.playerid)) return false;
			if (event.autochoose && event.autochoose()) return false;
			//if (lib.filter.wuxieSwap(event)) return false;
			return true;
		},
		async content(event, trigger, player) {
			if (trigger.name == 'die') {
				const map = lib.playerOL ?? game.playerMap;
				for (const id of _status.wtw_auto) {
					const current = map[id];
					if (current.isAlive() && current != player) {
						game.broadcastAll((onion) => {
							if (game.me.playerid != onion.playerid) return;
							let evt = _status.event.getParent("chooseToUse")
							if (!evt) return;
							evt.endButton?.close();
							delete evt.endButton;
							ui.exit?.close();
							delete ui.exit;
							evt.fakeforce = false;
						}, player)
						if (_status.connectMode) {
							await game.yzs_swapPlayerOL(player, current);
						} else {
							if (player == game.me) game.swapPlayerAuto(current);
						};
						break;
					};
				};
				return;
			}
			if (!player.isAlive()) return;
			if (_status.wtw_auto.includes(player.playerid) && (_status.connectMode ? (!player.isOnline2() || player != game.me) : true)) {
				const map = lib.playerOL ?? game.playerMap;
				for (const id of _status.wtw_auto) {
					const current = map[id];
					if (_status.connectMode) {
						if ((current.isOnline2() || current == game.me) && current != player) {
							await game.yzs_swapPlayerOL(current, player);
							break;
						};
					} else if (current == game.me && !_status.auto) {
						game.swapPlayerAuto(player);
					};
				};
			}
		},
	},
	SixEyes_yzs: {
		group: ["SixEyes_yzs_lose"],
		subSkill: {
			lose: {
				forced: true,
				popup:false,
				priority: 22,
				trigger: {
					global:"phaseBegin"
				},
				async content(event, trigger, player) {
					let result = await player
						.chooseButton([`每回合开始时，你失去1点体力或令【六眼】本回合失效(当前为 ${get.translation(trigger.player)} 的回合)`, [["失效", "扣血"], "tdnodes"]], true)
						.set("filterButton", button => {
							return true;
						})
						.set("target", trigger.player)
						.set("ai", button => {
							const { player, target } = get.event();
							const refill = player.maxHp - player.countCards("h");
							const pay = player === target && (player.hp > 2
								? refill >= 1 || player.countCards("h", "tao")
								: player.hp > 0 && lib.skill.fanzhuanshushi_yzs.canSelfSave(player, true));
							return button.link == (pay ? "扣血" : "失效") ? 1 : 0;
						})
						.forResult();
					if (!result.bool) return;
					if (result.links?.length) {
						if (result.links[0] == "失效") {
							player.tempBanSkill("SixEyes_yzs");
						} else {
							await player.loseHp();
						}
					}
				}
			},
			revive: {
				audio: "ext:一中杀/audio/skill:2",
			},
		},
		init: function (player, skill) {
			if (player.name != "GojoSatoru_yzs") return;
			player.addSkill(["SixEyes_yzs_revive"]);
		},
		locked: true,
		onremove: true,
		mark: true,
		intro: {
			mark(dialog, content, player) {
				if (player.isTempBanned("SixEyes_yzs")) return get.translation(player) + " 未开启【六眼】";
				if (player != game.me) {
					return get.translation(player) + " 观看牌堆中...";
				}
				if (get.itemtype(_status.pileTop) != "card") {
					return "牌堆顶无牌";
				}
				dialog.add([_status.pileTop]);
			},
		},
		audio: "wuxiaxianshushi_yzs",
		forced: true,
		priority: -23,
		trigger: {
			player: ["phaseEnd"]
		},
		filter(event, player) {
			return true;
		},
		async content(event, trigger, player) {
			player.ai.modAttitudeFrom = function (from, to, att) {
				//你对其他角色的态度
				if (to.hasSkill("zuzhouzhiwang_yzs")) return -999
			};
			await player.drawTo(Math.min(player.maxHp,11));
			//		if (player.countCards("h") > 6) await player.chooseToDiscard(player.countCards("h") - 6, true)
		}
	},
	wuxiaxianshushi_yzs: {
		group: ["wuxiaxianshushi_yzs_use"],
		subSkill: {
			ban: {
				charlotte: true,
			},
			revive: {
				audio:"SixEyes_yzs_revive",
				forced: true,
				forceDie: true,
				priority: 13,
				trigger: {
					player: ["reviveEnd","recoverEnd"]
				},
				async content(event, trigger, player) {
					if (player.hp <= 0) return false;
					if (player.name != "GojoSatoru_yzs") return;
					if (!player.countMark("wuxiaxianshushi_yzs_die")) return;
					player.clearMark("wuxiaxianshushi_yzs_die",false)
					game.broadcastAll(function (current) {
						if (current.node.avatar) game.yzs_setBackgroundImage(current.node.avatar, "extension/一中杀/image/GojoSatoru_yzs.png");
					}, player)
					for (let target of game.filterPlayer(cur => cur.hasSkill("zuzhouzhiwang_yzs"))) {
						target.chat("真的假的？")
					}
				}
			},
			die: {
				forceDie: true,
				forced: true,
				popup: false,
				priority: -21314,
				trigger: {
					player: "dieBegin",
				},
				filter(event, player) {
					return player.name == "GojoSatoru_yzs" && event.source && event.source.isAlive()&&event.source!=player;
				},
				async content(event, trigger, player) {
					player.addMark("wuxiaxianshushi_yzs_die",1,false)
					game.broadcastAll(function (current) {
						if (current.node.avatar) game.yzs_setBackgroundImage(current.node.avatar, "extension/一中杀/image/GojoSatoru_yzs_die.png");
					}, player)
					let name = get.translation(trigger.source);
					if (trigger.source.hasSkill("zuzhouzhiwang_yzs")) name = "宿傩"
					player.chat(`没能让${name}大人尽兴，真是抱歉啊`)
					trigger.source.chat("令人愉悦！")
					setTimeout(() => {
						trigger.source.chat(`${get.translation(player)}，我大概这辈子都不会忘了你吧`)
					}, 1500)
				},
			},
			use: {
				priority: 31,
				trigger: {
					player: "useCard1",
				},
				forced: true,
				popup: false,
				filter(event, player) {
					return typeof get.number(event.card) == "number" && !["wtwCang_yzs", "wtwHe_yzs"].includes(get.name(event.card))
				},
				async content(event, trigger, player) {
					if (!player.storage.wuxiaxianshushi_yzs || !player.storage.wuxiaxianshushi_yzs.length) {
						player.markAuto("wuxiaxianshushi_yzs", get.number(trigger.card))
					} else if (player.storage.wuxiaxianshushi_yzs.length == 1) {
						const last = Number(player.storage.wuxiaxianshushi_yzs.slice(-1));
						if (last == get.number(trigger.card)) {
							player.storage.wuxiaxianshushi_yzs = [last];
							player.markSkill("wuxiaxianshushi_yzs")
						} else {
							player.markAuto("wuxiaxianshushi_yzs", get.number(trigger.card))
						}
					} else {
						const last = Number(player.storage.wuxiaxianshushi_yzs.slice(-1));
						const first = Number(player.storage.wuxiaxianshushi_yzs[0]);
						const second = Number(player.storage.wuxiaxianshushi_yzs[1]);
						if (second > first) {
							if (get.number(trigger.card) > last) {
								player.markAuto("wuxiaxianshushi_yzs", get.number(trigger.card))
							} else {
								const num = player.storage.wuxiaxianshushi_yzs.length;
								player.storage.wuxiaxianshushi_yzs = [get.number(trigger.card)];
								player.markSkill("wuxiaxianshushi_yzs")

								game.trySkillAudio("wuxiaxianshushi_yzs");
								player.popup("赫")
								await player.gain(game.createCard("wtwHe_yzs", "red", num), "gain2", "bySelf")
							}
						} else {
							if (get.number(trigger.card) < last) {
								player.markAuto("wuxiaxianshushi_yzs", get.number(trigger.card))
							} else {
								const num = player.storage.wuxiaxianshushi_yzs.length;
								player.storage.wuxiaxianshushi_yzs = [get.number(trigger.card)];
								player.markSkill("wuxiaxianshushi_yzs")

								game.trySkillAudio("wuxiaxianshushi_yzs");
								player.popup("苍")
								await player.gain(game.createCard("wtwCang_yzs", "black", num),"gain2","bySelf")
							}
						}
					}
					player.addTip("wuxiaxianshushi_yzs", `无下限  ${get.number(trigger.card)}`, false);
				},
			},
		},
		mark: true,
		marktext: "无",
		intro: {
			markcount: "storage",
			mark(dialog, content, player) {
				const storage = player.getStorage("wuxiaxianshushi_yzs")
				if (storage.length) {
					dialog.addText(`已连续使用的点数：`);
					let str = ``;
					for (let num of storage) {
						str += num + ' ';
					}
					dialog.addText(str);
				}
			},
		},
		audio: "ext:一中杀/audio/skill:6",
		nobracket: true,
		priority: 12,
		init: function (player, skill) {
			player.addSkill("wuxiaxianshushi_yzs_die","wuxiaxianshushi_yzs_revive");
		},
		trigger: {
			player: "damageBegin3"
		},
		filter(event, player) {
			if (event.source?.hasSkill("wuxiaxianshushi_yzs_ban")) return false;
			if (get.itemtype(_status._yzsDomainPlayer) == "player" && _status._yzsDomainPlayer != player) return false;
			if (player.hasSkillTag("unequip2")) {
				return false;
			}
			if (
				event.source &&
				event.source.hasSkillTag("unequip", false, {
					name: event.card ? event.card.name : null,
					target: player,
					card: event.card,
				})
			) {
				return false;
			}
			return (player.countCards("h") > 0) && event.num > 0
		},
		aiReduce(card) {
			const { player, incoming } = get.event();
			const danger = incoming - ui.selected.cards.length >= player.hp + player.hujia;
			const visible = player.hasSkill("SixEyes_yzs") && !player.isTempBanned("SixEyes_yzs");
			const match = visible && get.itemtype(_status.pileTop) == "card" && get.suit(card, player) == get.suit(_status.pileTop);
			return (danger ? 15 : ui.selected.cards.length ? 6 : 8) + (match ? 3 : 0) - get.value(card, player);
		},
		async cost(event, trigger, player) {
			let str = `你 即将受到${trigger.source ? ` ${get.translation(trigger.source)} 造成的` : ``} ${trigger.num} 点${trigger.source ? `` : `无来源`} 伤害`;
			str += `你可弃置任意张手牌令伤害值减少等量点`
			str += `<br>然后你摸1张牌。若所弃的牌与摸的牌花色有不同，本技能本回合失效`
			let next = player.chooseToDiscard(player, "h");
			next.set("filterCard", (card) => true)
			next.set("selectCard", [1, trigger.num])
			next.set("prompt", str)
			next.set("incoming", trigger.num);
			next.set("ai", lib.skill.wuxiaxianshushi_yzs.aiReduce)
			next.set("chooseonly", true)
			event.result = await next.forResult();
		},
		async content(event, trigger, player) {
			await player.modedDiscard(event.cards)
			trigger.num -= event.cards.length;
			trigger.forceZero = true;
			let result = await player.draw().forResult();
			let cards = event.cards.concat(result.cards)
			let suits = get.suit(cards[0]);
			if (cards.some(card => !suits.includes(get.suit(card)))) await player.tempBanSkill(event.name);
		},
	},
	xushici_yzs: {
		Effect: async function (player, target) {
			const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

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
		aiPair(card, player) {
			const name = get.name(card, player);
			if (!["wtwCang_yzs", "wtwHe_yzs"].includes(name)) return false;
			const other = name == "wtwCang_yzs" ? "wtwHe_yzs" : "wtwCang_yzs";
			return player.hasCard(c => get.name(c, player) == other && get.number(c, player) == get.number(card, player), "h");
		},
		aiChant(card, player) {
			const skill = lib.skill.xushici_yzs;
			if (skill.aiPair(card, player) || player.isTempBanned("xushici_yzs")) return 0;
			const committed = player.getStorage("xushici_yzs_sing").length;
			if (!committed) {
				// 预留同点数的苍赫。只有咏唱能补足斩杀伤害时，才额外花四张同花色的牌。
				const pairs = player.getCards("h", c => skill.aiPair(c, player));
				if (!pairs.length) return 0;
				const base = Math.max(...pairs.map(c => get.number(c)));
				if (!game.hasPlayer(t => skill.filterTarget(null, player, t) && t.hp + t.hujia > base &&
					t.hp + t.hujia <= base * 2 && get.damageEffect(t, player, player) > 0)) return 0;
				const suit = get.suit(card, player);
				if (player.countCards("h", c => get.suit(c, player) == suit && !skill.aiPair(c, player) && get.value(c, player) < 7) < 4) return 0;
			}
			return 7 - get.value(card, player);
		},
		group: ["xushici_yzs_sing1"],
		subSkill: {
			sing: {
				charlotte: true,
				onremove: true,
			},
			sing1: {
				audio: "ext:一中杀/audio/skill:1",
				name: "九纲",
				enable: "phaseUse",
				position: "h",
				filter(event, player) {
					if (player.name != "GojoSatoru_yzs") return false;
					if (player.getStorage("xushici_yzs_sing")?.length) return false;
					return player.countCards("h")
				},
				prompt: `咒词咏唱：你可完整念出咒词，增加【虚式·茈】的伤害。(连续弃置4张相同花色的手牌)`,
				filterCard(card, player) {
					return true;
				},
				selectCard: 1,
				check(card) {
					return lib.skill.xushici_yzs.aiChant(card, get.player());
				},
				ai: {
					order: 9.5,
					result: { player: 1 },
				},
				async content(event, trigger, player) {
					player.addTempSkill("xushici_yzs_sing");
					player.addTempSkill("xushici_yzs_sing2");
					player.setStorage("xushici_yzs_sing", [get.suit(event.cards[0])])
					player.$fullscreenpop("九纲", "thunder");
				}
			},
			sing2: {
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
				prompt: `咒词咏唱：你可完整念出咒词，增加【虚式·茈】的伤害。(连续弃置4张相同花色的手牌)`,
				filterCard(card, player) {
					let suits = player.getStorage("xushici_yzs_sing");
					if (!suits || !suits.length) return false;
					return get.suit(card, player) == suits[0];
				},
				selectCard: 1,
				check(card) {
					return lib.skill.xushici_yzs.aiChant(card, get.player());
				},
				ai: {
					order: 9.5,
					result: { player: 1 },
				},
				async content(event, trigger, player) {
					player.removeSkill("xushici_yzs_sing2")
					player.addTempSkill("xushici_yzs_sing3");
					player.$fullscreenpop("偏光", "thunder");
				},
			},
			sing3: {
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
				prompt: `咒词咏唱：你可完整念出咒词，增加【虚式·茈】的伤害。(连续弃置4张相同花色的手牌)`,
				filterCard(card, player) {
					let suits = player.getStorage("xushici_yzs_sing");
					if (!suits || !suits.length) return false;
					return get.suit(card, player) == suits[0];
				},
				selectCard: 1,
				check(card) {
					return lib.skill.xushici_yzs.aiChant(card, get.player());
				},
				ai: {
					order: 9.5,
					result: { player: 1 },
				},
				async content(event, trigger, player) {
					player.removeSkill("xushici_yzs_sing3")
					player.addTempSkill("xushici_yzs_sing4");
					player.$fullscreenpop("乌与声明", "thunder");
				},
			},
			sing4: {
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
				prompt: `咒词咏唱：你可完整念出咒词，增加【虚式·茈】的伤害。(连续弃置4张相同花色的手牌)`,
				filterCard(card, player) {
					let suits = player.getStorage("xushici_yzs_sing");
					if (!suits || !suits.length) return false;
					return get.suit(card, player) == suits[0];
				},
				selectCard: 1,
				check(card) {
					return lib.skill.xushici_yzs.aiChant(card, get.player());
				},
				ai: {
					order: 9.5,
					result: { player: 1 },
				},
				async content(event, trigger, player) {
					player.removeSkill("xushici_yzs_sing4")
					player.addTempSkill("xushici_yzs_sing5");
					player.$fullscreenpop("表里之间", "thunder");
				},
			},
			sing5: {
				charlotte: true,
				onremove: true,
			}
		},
		audio: "ext:一中杀/audio/skill:1",
		nobracket: true,
		enable: "phaseUse",
		position: "h",
		equal(card1, card2, player) {
			if (get.name(card1, player) == get.name(card2, player)) return false;
			return get.number(card1, player) == get.number(card2, player)
		},
		filter(event, player) {
			let cards = player.getCards("h");
			cards = cards.filter(card => ["wtwCang_yzs", "wtwHe_yzs"].includes(get.name(card, player)));
			if (!cards.length) return false;
			for (let card1 of cards) {
				for (let card2 of cards) {
					if (lib.skill.xushici_yzs.equal(card1, card2, player)) return game.countPlayer(function (target) {
						return lib.skill.xushici_yzs.filterTarget(null, player, target)
					}) > 0
				}
			}
			return false;
		},
		filterCard(card, player) {
			if (!["wtwCang_yzs", "wtwHe_yzs"].includes(get.name(card, player))) return false;
			if (ui.selected.cards.length) {
				return lib.skill.xushici_yzs.equal(ui.selected.cards[0], card, player)
			}
			const cards2 = player.getCards("h");
			for (let i2 = 0; i2 < cards2.length; i2++) {
				if (card != cards2[i2]) {
					if (lib.skill.xushici_yzs.equal(cards2[i2], card, player)) {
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
			if (!lib.skill.xushici_yzs.aiPair(card, player)) return 0;
			return 10 + get.number(card, player) - get.value(card, player) / 3;
		},
		filterTarget: function (card, player, target) {
			return !target.hasSkill("hidden_yzs") && player != target;
		},
		selectTarget: 1,
		async content(event, trigger, player) {
			await player.tempBanSkill(event.name);
			const target = event.target;
			if (typeof event.baseDamage !== "number") {
				event.baseDamage = 0;
			}
			if (event.cards?.length && typeof get.number(event.cards[0]) == "number") event.baseDamage += get.number(event.cards[0]);
			if (player.hasSkill("xushici_yzs_sing5")) {
				player.removeSkill("xushici_yzs_sing5");
				event.baseDamage *= 2;
			}
			if (event.baseDamage >= 3&&player.name!="YoungGojo_yzs") {
				game.broadcastAll(() => {
					var video = game.yzs_createEffectMedia("VIDEO");
					video.className = "anime";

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
			} else {
				game.broadcastAll(() => {
					var video = game.yzs_createEffectMedia("VIDEO");
					video.className = "anime";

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
			}
			if (event.baseDamage >= 3) {
				player.$fullscreenpop("虚式", "thunder")
				setTimeout(() => {
					player.$fullscreenpop("茈", "thunder")
				}, 1500)
			}
			if (event.baseDamage < 3) {
				player.playEffectOL(lib.skill.xushici_yzs.Effect, target);
			}
			await new Promise(r => setTimeout(r, 2000))

			await target.damage();
		},
		ai: {
			basic: {
				order: 8.5,
				useful: 1,
				value: 5,
			},
			result: {
				target(player, target) {
					const card = ui.selected.cards[0];
					const damage = card ? get.number(card) * (player.hasSkill("xushici_yzs_sing5") ? 2 : 1) : 1;
					return get.damageEffect(target, player, target) * (target.hp + target.hujia <= damage ? 2 : 1);
				},
			}
		}
	},
	wuliangkongchu_yzs: {
		group: ["wuliangkongchu_yzs_fight"],
		subSkill: {
			fight: {
				trigger: {
					global: "yzs_ExpandDomainBegin"
				},
				priority: 98,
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
		//			player.tempBanSkill("wuliangkongchu_yzs", { global: "roundStart" })
					const animation = () => {
						var video = game.yzs_createEffectMedia("VIDEO");
						video.className = "anime";

						Object.assign(video, {
							src: lib.assetURL + "/extension/一中杀/image/background/wuliangkongchu_yzs.MP4",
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
						if (_status.tempMusic == `ext:一中杀/audio/雨爱.mp3`) return;
						_status.tempMusic = `ext:一中杀/audio/雨爱.mp3`;
						game.yzs_playBackgroundMusic();
						game.yzs_onBackgroundMusicEnd(() => {
							_status.tempMusic = `ext:一中杀/audio/AIZO.mp3`;
							game.yzs_playBackgroundMusic();
						}, { once: true });
					}
					if (trigger.ExpandPlayerList?.some(target => target.name == "MegumiSukuna_yzs")) {
						const index = Math.ceil(2 * Math.random());
						game.broadcastAll((index) => {
							var video = game.yzs_createEffectMedia("VIDEO");
							video.className = "anime";
							Object.assign(video, {
								src: lib.assetURL + `/extension/一中杀/image/background/五条宿傩领域对拼0${index}.MP4`,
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

						},index);
						if (index == 1) {
							await new Promise(r => setTimeout(r, 7000))
						} else if (index == 2) {
							await new Promise(r => setTimeout(r, 2000))
						}
					}
					trigger.addExpandPlayer(player,"wuliangkongchu_yzs", event.cards.length, animation)
				}
			}
		},
		//	audio: "ext:一中杀/audio/skill:1",
		locked: true,
		nobracket: true,
		enable: "phaseUse",
		domain: true,
		position: "h",
		filterCard: true,
		selectCard: [1, Infinity],
		allowChooseAll: true,
		prompt: `${get.poptip("lingyuzhankai_yzs")}：所有其他角色不可使用或打出牌。其他角色的回合结束时，其领域技失效`,
		check(card) {
			return lib.skill.fumoyuchuzi_yzs.aiDomain(card);
		},
		filter(event, player) {
			return _status._yzsDomainPlayer != player && player.countCards("h") > 0;
		},
		async content(event, trigger, player) {
//			player.tempBanSkill(event.name, { global: "roundStart" })
			const animation = () => {
				var video = game.yzs_createEffectMedia("VIDEO");
				video.className = "anime";

				Object.assign(video, {
					src: lib.assetURL + "/extension/一中杀/image/background/wuliangkongchu_yzs.MP4",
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
				if (_status.tempMusic == `ext:一中杀/audio/雨爱.mp3`) return;
				_status.tempMusic = `ext:一中杀/audio/雨爱.mp3`;
				game.yzs_playBackgroundMusic();
				game.yzs_onBackgroundMusicEnd(() => {
					_status.tempMusic = `ext:一中杀/audio/AIZO.mp3`;
					game.yzs_playBackgroundMusic();
				}, { once: true });
			}
			let result = await player.yzs_ExpandDomain(event.name, "thunder", event.cards.length, animation).forResult();
		},
		ai: {
			order(item, player2) {
				if (_status._yzsDomainPlayer != player2 && _status._yzsDomain == "fumoyuchuzi_yzs") return 10
				return 1;
			},
			result: {
				player: 1,
			},
			threaten: 1.5,
		},
	},
	wuliangkongchu_yzs_skill: {
		locked: true,
		popup: false,
		domainskill: true,
		priority: 312415,
		forced: true,
		trigger: {
			player: "phaseEnd",
		},
		filter(event, player) {
			if (get.itemtype(_status._yzsDomainPlayer) !== "player") return false;
			if (player.hasSkill("SimpleDomain_yzs_buff")) return false;
			if (player == _status._yzsDomainPlayer) return false;
			if (player.hasSkill("hundunyutiaohe_yzs")) return true;
			const skills = player.getSkills(null, false, false).filter(skill => {
				let info = get.info(skill);
				if (!info || info.charlotte || get.skillInfoTranslation(skill, player).length == 0) {
					return false;
				}
				return lib.skill[skill].domain;
			})
			if (!skills.length) return false;
			return true;
		},
		async content(event, trigger, player) {
			if (player.hasSkill("hundunyutiaohe_yzs")) {
				player.addMark("hundunyutiaohe_yzs_wuliangkongchu_yzs_skill", 1, false);
				if (player.countMark("hundunyutiaohe_yzs_wuliangkongchu_yzs_skill") == 2) {
					game.log(player, "适应了", "wuliangkongchu_yzs")
					event.yzsAdapted = { skill: "wuliangkongchu_yzs" };
					game.trySkillAudio("hundunyutiaohe_yzs")
					player.playEffectOL(lib.skill.hundunyutiaohe_yzs.Effect);
				}
			}
			const skills = player.getSkills(null, false, false).filter(skill => {
				let info = get.info(skill);
				if (!info || info.charlotte || get.skillInfoTranslation(skill, player).length == 0) {
					return false;
				}
				return lib.skill[skill].domain;
			})
			if (!skills.length) return;
			player.tempBanSkill(skills, "forever")
		},
		charlotte: true,
		mod: {
			cardEnabled(card, player) {
				if (!_status.auto) return;
				if (get.itemtype(_status._yzsDomainPlayer) !== "player") return;
				if (player == _status._yzsDomainPlayer) return;
				if (player.hasSkill("SimpleDomain_yzs_buff")) return;
				if (player.countMark("hundunyutiaohe_yzs_wuliangkongchu_yzs_skill") >= 2) return false;
				return false;
			},
			cardRespondable(card, player) {
				if (!_status.auto) return;
				if (get.itemtype(_status._yzsDomainPlayer) !== "player") return;
				if (player == _status._yzsDomainPlayer) return;
				if (player.hasSkill("SimpleDomain_yzs_buff")) return;
				if (player.countMark("hundunyutiaohe_yzs_wuliangkongchu_yzs_skill") >= 2) return false;
				return false;
			},
			cardUsable(card, player) {
				if (!_status.auto) return;
				if (get.itemtype(_status._yzsDomainPlayer) !== "player") return;
				if (player == _status._yzsDomainPlayer) return;
				if (player.hasSkill("SimpleDomain_yzs_buff")) return;
				if (player.countMark("hundunyutiaohe_yzs_wuliangkongchu_yzs_skill") >= 2) return false;
				return false;
			},
		},
		priority: -25,
	},
	_wuliangkongchu_yzs_skill: {
		subSkill: {
			discard: {
				forced: true,
				priority: 312415,
				trigger: {
					player: "discardBegin"
				},
				filter(event, player) {
					if (_status._yzsDomain != "wuliangkongchu_yzs") return false;
					let evt = event.getParent();
					if (evt?.name == "chooseToDiscard") {
						if (get.itemtype(_status._yzsDomainPlayer) !== "player") return false;
						if (player == _status._yzsDomainPlayer) return false;
						if (evt.forced) return false
						if (evt.wuliangkongchu_yzs_ban) return false;
						if (player.hasSkill("SimpleDomain_yzs_buff")) return false;
						if (player.countMark("hundunyutiaohe_yzs_wuliangkongchu_yzs_skill") >= 2) return false;
						return true;
					}
					return false;
				},
				async content(event, trigger, player) {
					let evt = trigger.getParent();
					trigger.cancel()
					if (evt?.name == "chooseToDiscard") {
						evt.result = { bool: false }
					}
				}
			},
			respond: {
				forced: true,
				priority: 312415,
				trigger: {
					player: "respondBegin"
				},
				filter(event, player) {
					if (_status._yzsDomain != "wuliangkongchu_yzs") return false;
					let evt = event.getParent();
					if (evt?.name == "chooseToRespond") {
						if (get.itemtype(_status._yzsDomainPlayer) !== "player") return false;
						if (player == _status._yzsDomainPlayer) return false;
						if (evt.forced) return false
						if (evt.wuliangkongchu_yzs_ban) return false;
						if (player.hasSkill("SimpleDomain_yzs_buff")) return false;
						if (player.countMark("hundunyutiaohe_yzs_wuliangkongchu_yzs_skill") >= 2) return false;
						return true;
					}
					return false;
				},
				async content(event, trigger, player) {
					let evt = trigger.getParent();
					trigger.cancel()
					if (evt?.name == "chooseToRespond") {
						evt.result = { bool: false }
					}
				}
			},
			use: {
				forced: true,
				priority: 312415,
				trigger: {
					player: ["useCardBegin"]
				},
				filter(event, player) {
					if (_status._yzsDomain != "wuliangkongchu_yzs") return false;
					let evt = event.getParent();
					if (evt?.name == "chooseToUse") {
						if (get.itemtype(_status._yzsDomainPlayer) !== "player") return false;
						if (player == _status._yzsDomainPlayer) return false;
						if (evt.forced) return false
						if (evt.wuliangkongchu_yzs_ban) return false;
						if (player.hasSkill("SimpleDomain_yzs_buff")) return false;
						if (player.countMark("hundunyutiaohe_yzs_wuliangkongchu_yzs_skill") >= 2) return false;
						return true;
					}
					return false;
				},
				async content(event, trigger, player) {
					let evt = trigger.getParent();
					trigger.cancel()
					if (evt?.name == "chooseToUse") {
						evt.result = { bool: false }
					}
					evt = evt.getParent();
					if (evt?.name == "phaseUse") {
						evt.skipped = true;
					}
				}
			},
			skill: {
				forced: true,
				priority: 312415,
				trigger: {
					player: ["useSkillBegin"]
				},
				filter(event, player) {
					if (_status._yzsDomain != "wuliangkongchu_yzs") return false;
					if (event.name == "useSkill") {
						if (lib.skill[event.skill]?.domain) return false;
					}
					let evt = event.getParent();
					if (["chooseToUse", "chooseToRespond"].includes(evt?.name)) {
						if (get.itemtype(_status._yzsDomainPlayer) !== "player") return false;
						if (player == _status._yzsDomainPlayer) return false;
						if (evt.forced) return false
						if (evt.wuliangkongchu_yzs_ban) return false;
						if (player.hasSkill("SimpleDomain_yzs_buff")) return false;
						if (player.countMark("hundunyutiaohe_yzs_wuliangkongchu_yzs_skill") >= 2) return false;
						return true;
					}
					return false;
				},
				async content(event, trigger, player) {
					let evt = trigger.getParent();
					trigger.cancel()
					if (evt?.name == "chooseToUse") {
						evt.result = { bool: false }
					}
					evt = evt.getParent();
					if (evt?.name == "phaseUse") {
						evt.skipped = true;
					}
				}
			},
		},
		forced: true,
		priority: 312415,
		trigger: {
			player: ["chooseTargetEnd", "chooseCardEnd", "chooseCardOLEnd", "chooseButtonEnd", "chooseButtonOLEnd",
				"chooseControlEnd", "chooseBoolEnd", "chooseCardTargetEnd", "chooseButtonTargetEnd", "chooseControlEnd",
				"chooseNumbersEnd", "choosePlayerCardEnd", "chooseSkillEnd", "rewriteDiscardResult", "rewriteGainResult"]
		},
		filter(event, player) {
			if (_status._yzsDomain != "wuliangkongchu_yzs") return false;
			if (get.itemtype(_status._yzsDomainPlayer) !== "player") return false;
			if (player == _status._yzsDomainPlayer) return false;
			if (event.forced) return false
			if (event.wuliangkongchu_yzs_ban) return false;
			if (player.hasSkill("SimpleDomain_yzs_buff")) return false;
			if (player.countMark("hundunyutiaohe_yzs_wuliangkongchu_yzs_skill") >= 2) return false;
			return true;
		},
		async content(event, trigger, player) {
			if (trigger.forced) return;
			trigger.result = { bool: false };
		}
	},
	//十六夜咲夜
	TheWorld_yzs: {
		getHandcardLimit(player) {
			var num = Math.max(player.hp, 0);
			num = game.checkMod(player, num, "maxHandcardBase", player);
			num = game.checkMod(player, num, "maxHandcard", player);
			num = game.checkMod(player, num, "maxHandcardFinal", player);
			return num;
		},
		group: ["TheWorld_yzs_sha1", "TheWorld_yzs_fuka"],
		subSkill: {
			sha1: {
				forced: true,
				popup: false,
				priority: 16,
				trigger: {
					player: "useCard0"
				},
				filter(event, player) {
					return event.card?.name == "sha" && player.isPhaseUsing() && event.targets?.length;
				},
				async content(event, trigger, player) {
					trigger.all_excluded = true;
					var card = trigger.card;
					let next = player.addToExpansion(card.cards, "gain2", player)
					next.gaintag.add("TheWorld_yzs_sha2");
					await next;
					if (!player.storage.TheWorld_yzs_sha2) {
						player.storage.TheWorld_yzs_sha2 = [[], []];
					}
					player.storage.TheWorld_yzs_sha2[0].push(card);
					player.storage.TheWorld_yzs_sha2[1].push(trigger.targets);
					player.addSkill("TheWorld_yzs_sha2")
				}
			},
			sha2: {
				onremove(player, skill) {
					var cards = player.getExpansions(skill);
					if (cards.length) {
						player.loseToDiscardpile(cards);
					}
					delete player.storage[skill];
				},
				forced: true,
				priority: -3,
				trigger: {
					player: "phaseJieshu"
				},
				filter(event, player) {
					return player.storage.TheWorld_yzs_sha2 && player.storage.TheWorld_yzs_sha2[0].length > 0;
				},
				async content(event, trigger, player) {
					var list = player.storage.TheWorld_yzs_sha2;
					while (list[0].length) {
						let card = list[0].shift();
						let targets = list[1].shift();
						if (!card || !targets) continue;
						if (!card.cards || !card.cards.length) {
							if (player.isIn()) {
								await player.useCard(card, targets, false);
							}
						} else {
							let cards = player.getExpansions("TheWorld_yzs_sha2").filter(c => card.cards.includes(c)).length
							if (cards.length);
							if (player.isIn()) {
								await player.useCard(card, cards, targets, false);
							} else {
								await player.loseToDiscardpile(cards);
							}
						}
					}
					player.removeSkill("TheWorld_yzs_sha2");
				}
			},
			fuka: {
				enable: "phaseUse",
				filter(event, player) {
					return player.countMark("yzs_PP") && player.countCards("h") != player.getHandcardLimit()
				},
				ai: {
					order: 2,
					result: {
						player(player) {
							const missing = player.getHandcardLimit() - player.countCards("h");
							if (missing > 0) return missing;
							if (missing == -1 && player.countMark("yzs_PP") >= 2 && player.hasCard(c => get.value(c, player) < 4, "h")) return 0.5;
							return 0;
						},
					},
				},
				async content(event, trigger, player) {
					player.yzs_removePP()
					if (player.countCards("h") == player.getHandcardLimit()) return;
					if (player.countCards("h") > player.getHandcardLimit()) {
						await player.chooseToDiscard(player.countCards("h") - player.getHandcardLimit(), true);
						player.addMark("TheWorld_yzs_add", 1, false)
					} else {
						await player.drawTo(player.getHandcardLimit())
						player.addMark("TheWorld_yzs_sub", 1, false)
					}
				}
			}
		},
		mark: true,
		marktext: "世",
		intro: {
			nocount: true,
			mark(dialog, content, player) {
				dialog.addText(`当前手牌上限为${lib.skill.TheWorld_yzs.getHandcardLimit(player)}`)
				if (player.storage.TheWorld_yzs_sha2 && player.storage.TheWorld_yzs_sha2[0] && player.storage.TheWorld_yzs_sha2[0].length) {
					dialog.addText(`当前有${player.storage.TheWorld_yzs_sha2[0].length}张【杀】等待结算`)
				}
			},
		},
		audio: "ext:一中杀/audio/skill:1",
		locked: true,
		forced: true,
		priority: -23,
		trigger: {
			player: "phaseUseAfter"
		},
		filter(event, player) {
			if (player.countCards("h") == lib.skill.TheWorld_yzs.getHandcardLimit(player)) return true;
			game.broadcastAll(() => {
				if (!_status.TheWorld_yzs) return;
				_status.TheWorld_yzs = false;
				lib.skill.yzs_TheWorld.clearEffect("TheWorld_yzs");
				// 仅释放本技能的时停特效
				game.yzs_playAudio("ext:一中杀/audio/skill/TheWorldExit.mp3");
				//↑播放时停结束的语音
				game.delay(3);
				var music = lib.config.background_music;
				if (!_status.yzsTheWorldEffect?.sources.size && !_status.over && music && music != "music_off") ui.backgroundMusic.play();
				//↑播放背景音乐
			});
			return false;
		},
		async content(event, trigger, player) {
			const evt = trigger.getParent();
			if (evt?.name == "phase") {
				game.log(player, "结束了回合");
				evt.num = evt.phaseList.length;
				evt.goto(11);
			}
			player.addMark("TheWorld_yzs_sub", 1, false)
			player.insertPhase().skill = event.name;

			if (!_status.TheWorld_yzs) {
				game.broadcastAll((player) => {
					_status.TheWorld_yzs = true;
					game.yzs_playAudio("ext:一中杀/audio/skill/TheWorldEnter.mp3");
					ui.backgroundMusic.pause();
					player.$skill("THE WORLD", "legend", "thunder");
					lib.skill.yzs_TheWorld.Effect(player, "TheWorld_yzs");
				}, player);
				await new Promise(r => setTimeout(r, 4000))
				player
					.when("dieBefore")
					.filter(() => _status.TheWorld_yzs)
					.then((trigger) => {
						game.broadcastAll(() => {
							if (!_status.TheWorld_yzs) return;
							_status.TheWorld_yzs = false;
							lib.skill.yzs_TheWorld.clearEffect("TheWorld_yzs");
							// 仅释放本技能的时停特效
							game.yzs_playAudio("ext:一中杀/audio/skill/TheWorldExit.mp3");
							//↑播放时停结束的语音
							game.delay(3);
							var music = lib.config.background_music;
							if (!_status.yzsTheWorldEffect?.sources.size && !_status.over && music && music != "music_off") ui.backgroundMusic.play();
							//↑播放背景音乐
						});
					});
			}
		},
		mod: {
			maxHandcard(player, num) {
				return num += player.countMark("TheWorld_yzs_add") - player.countMark("TheWorld_yzs_sub");
			},
			aiOrder(player, card, num) {
				if (typeof card == "object") {
					if (player.isPhaseUsing()) {
						if (player.countCards("h") == lib.skill.TheWorld_yzs.getHandcardLimit(player)) return 0;
					}
				}
			},
		},
		ai: {
			order: 4,
			result: {
				player(player, target) {
					return player.getHandcardLimit() - player.countCards("h");
				}
			},
		}
	},
	KillingDoll_yzs: {
		group: ["KillingDoll_yzs_gain", "KillingDoll_yzs_jieshu"],
		subSkill: {
			gain: {
				forced: true,
				priority: 2,
				trigger: {
					player: "phaseBegin"
				},
				filter(event, player) {
					return player.countMark("yzs_PP") < player.yzs_getPPLimit()
				},
				async content(event, trigger, player) {
					player.yzs_addPP();
				}
			},
			jieshu: {
				forced: true,
				popup: false,
				priority: 33,
				trigger: {
					player: "phaseJieshuBegin"
				},
				async content(event, trigger, player) {
					game.broadcastAll(() => {
						if (!_status.TheWorld_yzs) return;
						_status.TheWorld_yzs = false;
						lib.skill.yzs_TheWorld.clearEffect("TheWorld_yzs");
						// 仅释放本技能的时停特效
						game.yzs_playAudio("ext:一中杀/audio/skill/TheWorldExit.mp3");
						//↑播放时停结束的语音
						game.delay(3);
						var music = lib.config.background_music;
						if (!_status.yzsTheWorldEffect?.sources.size && !_status.over && music && music != "music_off") ui.backgroundMusic.play();
						//↑播放背景音乐
					});
					player.clearMark("TheWorld_yzs_sub", false);
					player.clearMark("TheWorld_yzs_add", false);
				}
			}
		},
		locked: true,
		nobracket: true,
		enable: "phaseUse",
		filter(event, player) {
			return player.countMark("yzs_PP");
		},
		async content(event, trigger, player) {
			player.yzs_removePP()
			if (typeof _status._yzsStorm == "string") {
				await player.yzs_cancelStorm();
				await player.draw(2)
			} else {
				let possible = ["WaterStorm", "WindStorm"];
				for (let i = 0; i < possible.length; i++) {
					possible[i] = [possible[i], get.translation(possible[i]) + "：" + get.translation(possible[i] + "_skill_info")]
				}
				possible.flat()
				let result = await player.chooseButton([
					"选择要转换的风暴",
					[
						possible
						, "textbutton",
					],
				])
					.set("forced", true)
					.set("selectButton", 1)
					.set("filterButton", function (button) {
						if (button.link == _status._yzsStorm) return false;
						return true
					})
					.set("ai", button => {
						const player = get.player();
						const healing = game.filterPlayer(t => t.isDamaged()).reduce((score, t) => score + get.recoverEffect(t, t, player), 0);
						return button.link == "WaterStorm" ? healing : 0.5;
					})
					.forResult();
				if (result?.bool && result.links?.length) {
					await player.yzs_changeStorm(result.links[0]);
				}
			}
		},
		ai: {
			order: 4,
			result: {
				player(player) {
					if (player.countCards("h") == lib.skill.TheWorld_yzs.getHandcardLimit(player)) return 0;
					if (_status._yzsStorm) return 2;
					return player.countMark("yzs_PP") > 1 || player.isDamaged() ? 1 : 0;
				},
			},
		}
	},
	//禅院真希
	shuangzizhoufu_yzs: {
		group: ["shuangzizhoufu_yzs_nohujia", "shuangzizhoufu_yzs_recover"],
		subSkill: {
			nohujia: {
				lastDo: true,
				forced: true,
				popup: false,
				priority: -13212551,
				trigger: {
					player: "damageBegin4"
				},
				filter(event, player) {
					return event.num < player.hp;
				},
				async content(event, trigger, player) {
					trigger.nohujia = true;
				},
			},
			recover: {
				priority: 2,
				forced: true,
				trigger: {
					player: "recoverAfter"
				},
				filter(event, player) {
					return player.hujia < player.maxHp;
				},
				async content(event, trigger, player) {
					await player.changeHujia(1, "gain");
				}
			},
			awake: {
				skillAnimation: true,
				forced: true,
				charlotte: true,
				animationColor: "wood",
				audio: "ext:一中杀/audio/skill:1",
				priority: 213,
				trigger: {
					player: "tianyubaojun_yzsAfter"
				},
				async content(event, trigger, player) {
					player.removeSkill("shuangzizhoufu_yzs_awake")
					game.broadcastAll(() => {
						_status.tempMusic = `ext:一中杀/audio/AIZO.mp3`;
						game.yzs_playBackgroundMusic();
					});
				}
			}
		},
		nobracket: true,
		locked: true,
		forced: true,
		priority: 4,
		skillAnimation: true,
		animationColor: "wood",
		audio: "ext:一中杀/audio/skill:1",
		juexingji: true,
		trigger: {
			player: "phaseZhunbeiBegin"
		},
		filter(event, player) {
			return player.hp == 1 && player.hujia > 0;
		},
		async content(event, trigger, player) {
			player.awakenSkill(event.name);
			game.broadcastAll(function (current) {
				if (current.node.avatar) game.yzs_setBackgroundImage(current.node.avatar, "extension/一中杀/image/ZeninMaki_yzs2.png");
			}, player)
			player.addSkill("shuangzizhoufu_yzs_awake")
			const num = player.hujia;
			await player.changeHujia(-num, "lose");
			if (player.maxHp < 6) await player.gainMaxHp(6 - player.maxHp);
			await player.recover(num);
		}
	},
	tianyubaojun_yzs: {
		nobracket: true,
		locked: true,
		priority: 3,
		mod: {
			cardUsable: function (card, player, num) {
				if (card.name == 'sha') return num + player.maxHp - 1;
			},
			maxHandcardBase(player, _num) {
				return player.maxHp;
			},
		},
		trigger: {
			player: "phaseDrawBegin2",
		},
		direct: true,
		popup: true,
		filter(event, player) {
			return !event.numFixed && player.maxHp > 0;
		},
		async content(event, trigger, player) {
			trigger.num += Math.min(10, player.maxHp) - 2;
		},
		ai: {
			threaten: 1.3,
		},
	},
	//禅院直哉
	huizhen_yzs: {
		ShatterEffect: function (player) {
			// 各端在同一次广播中开始碎帧和音效，遵循本机的音效开关。
			lib.skill.huizhen_yzs.playShatter?.(player);
			if (lib.config.background_audio) game.yzs_playAudio("ext:一中杀/audio/skill/huizhen_yzs_shatter.mp3");
		},
		playShatter(player) {
			// 沿画格四边取样。内外两层裂纹共享顶点，飞散前拼成一整块透明玻璃。
			const edge = [
				[-66, -81], [-41, -81], [-16, -81], [33, -81],
				[66, -81], [66, -45], [66, 8], [66, 37],
				[66, 81], [28, 81], [-7, 81], [-52, 81],
				[-66, 81], [-66, 28], [-66, -4], [-66, -57],
			];
			const hit = [-8, -11];
			const contour = (scale, offset) => edge.map(([x, y], i) => {
				const k = scale + offset * Math.sin(23 * i + scale);
				const bend = 0.044 * Math.cos(9 * i + 7 * scale);
				return [hit[0] + (x - hit[0]) * k + y * bend, hit[1] + (y - hit[1]) * k - x * bend];
			});
			const inner = contour(0.24, 0.11), outer = contour(0.61, 0.17), shards = [];
			const piece = (vertices, layer) => {
				const x = vertices.reduce((sum, point) => sum + point[0], 0) / vertices.length;
				const y = vertices.reduce((sum, point) => sum + point[1], 0) / vertices.length;
				const i = shards.length;
				const a = Math.atan2(y - hit[1], x - hit[0]) + 0.26 * Math.sin(5 * i);
				const speed = 76 + 22 * layer + 36 * Math.sin(13 * i);
				shards.push({
					x, y, layer, points: vertices.map(([px, py]) => [px - x, py - y]),
					dx: Math.cos(a) * speed, dy: Math.sin(a) * speed - 36,
					spin: 3.4 * Math.sin(7 * i + 1), tilt: 2.6 + 2 * Math.cos(5 * i),
				});
			};
			for (let i = 0; i < edge.length; i++) {
				const j = (i + 1) % edge.length;
				piece([hit, inner[i], inner[j]], 0);
				piece([inner[i], outer[i], outer[j], inner[j]], 1);
				piece([outer[i], edge[i], edge[j], outer[j]], 2);
			}
			lib.skill.MasterSpark_yzs.playSpellEffect(player, [], 1480, ({ ctx, ease, glow, star }, t) => {
				const flash = 1 - ease(t / 0.28);
				// 一瞬定格，二十四个胶片齿孔随边框一同消隐。
				ctx.globalAlpha = ease((1 - t) / 0.24);
				ctx.save();
				ctx.globalAlpha *= 1 - ease((t - 0.14) / 0.18);
				ctx.fillStyle = "#09223c75";
				ctx.fillRect(-66, -81, 132, 162);
				ctx.strokeStyle = "#dfffff";
				ctx.lineWidth = 2;
				ctx.strokeRect(-66, -81, 132, 162);
				for (const side of [-1, 1]) {
					ctx.fillStyle = "#15233c";
					ctx.fillRect(73 * side - 6, -81, 12, 162);
					ctx.fillStyle = "#ffefb9";
					for (let j = 0; j < 12; j++) ctx.fillRect(73 * side - 3.5, 13 * j - 75, 7, 6);
				}
				ctx.restore();
				glow(...hit, 98 * flash, "#cafaffcf");
				for (const shard of shards) {
					const { x, y, layer, points, dx, dy, spin, tilt } = shard;
					const crack = ease((t - layer * 0.032) / 0.06);
					if (!crack) continue;
					const flight = Math.max(0, (t - 0.135 - layer * 0.027) / 0.81);
					const travel = flight * (1.7 - 0.7 * flight), face = Math.cos(tilt * flight);
					ctx.save();
					ctx.translate(x + dx * travel, y + dy * travel + 142 * flight * flight);
					ctx.rotate(spin * travel);
					ctx.scale(face, 1 - 0.44 * flight);
					ctx.globalAlpha *= crack * (1 - 0.42 * flight);
					ctx.beginPath();
					for (const [px, py] of points) ctx.lineTo(px, py);
					ctx.closePath();
					ctx.fillStyle = face < 0 ? "#aaaafc83" : spin > 0 ? "#58cef564" : "#c6fbff45";
					ctx.fill();
					ctx.strokeStyle = "#abf6ff";
					ctx.lineWidth = 1.3;
					ctx.stroke();
					// 翻转到侧面时高光增强，碎片之间留下深色裂隙。
					ctx.beginPath();
					ctx.moveTo(...points[0]);
					ctx.lineTo(...points[1]);
					ctx.strokeStyle = "#ffffff";
					ctx.lineWidth = 1.3 + 3.5 * (1 - Math.abs(face));
					ctx.stroke();
					if (layer === 1 && Math.abs(face) < 0.48) star(0, 0, 9, spin, "#f5ffff", 4, 0.18);
					ctx.restore();
				}
				star(...hit, 45 * flash, -0.2, "#ffffff", 8, 0.13);
			});
		},
		aiPlan(player) {
			const cards = player.getCards("h", card => get.number(card) > 0 && get.number(card) <= 13);
			const playable = cards.filter(c => player.hasValueTarget(c, true, true))
				.sort((a, b) => get.order(b, player) - get.order(a, player));
			const plan = [];
			let attacks = player.getCardUsable("sha");
			for (const card of playable) {
				if (get.name(card, player) == "sha" && attacks-- <= 0) continue;
				plan.push(get.number(card));
				if (plan.length == 3) break;
			}
			if (plan.length < 3) {
				for (const card of cards) {
					if (!playable.includes(card) && ["shan", "wuxie"].includes(get.name(card, player))) plan.push(get.number(card));
				}
			}
			return plan.slice(0, 3);
		},
		subSkill: {
			use: {
				forced: true,
				popup:false,
				priority: 22,
				trigger: {
					player:["useCard","respond"]
				},
				filter(event, player) {
					if (!player.getStorage("huizhen_yzs")) return false;
					const number = get.number(event.card);
					if (typeof number != "number" || number < 1 || number > 13) return false;
					return true;
				},
				async content(event, trigger, player) {
					const number = get.number(trigger.card);
					if (typeof number != "number" || number < 1 || number > 13) return ;
					let storage = player.getStorage("huizhen_yzs");
					if (!storage || !storage.length) return;
					if (number == storage[0]) {
						storage.shift();
						player.markSkill("huizhen_yzs")
						if (storage.length) {
							let str = "";
							for (let j = 0; j < storage.length; j++) {
								str += storage[j];
								if (j != storage.length - 1) {
									str += "->"
								}
							}
							player.addTip("huizhen_yzs", "绘帧" + str, false);
						} else {
							player.removeTip("huizhen_yzs")
							event.trigger("huizhen_yzs_useOff")
						}
					} else {
						player.storage.huizhen_yzs = [];
						player.markSkill("huizhen_yzs")
						player.unmarkSkill("huizhen_yzs")
						player.removeTip("huizhen_yzs");
						player.addTempSkill("huizhen_yzs_buff")
						player.playEffectOL(lib.skill.huizhen_yzs.ShatterEffect);
					}
				}
			},
			buff: {
				charlotte: true,
				mod: {
					cardEnabled(card, player) {
						return false;
					},
					cardRespondable(card, player) {
						return false;
					},
					cardUsable(card, player) {
						return false;
					},
				},
				"skill_id": "huizhen_yzs_buff",
				sub: true,
				sourceSkill: "huizhen_yzs",
				"_priority": 0,
			},
		},
		marktext: "帧",
		intro: {
			markcount: "storage",
			mark(dialog, content, player) {
				const storage = player.getStorage("huizhen_yzs")
				if (storage.length) {
					let str = "";
					for (let j = 0; j < storage.length; j++) {
						str += storage[j];
						if (j != storage.length - 1) {
							str += "->"
						}
					}
					dialog.addText(`剩余顺序：${str}`);

				} else {
					dialog.addText(`当前未有声明顺序`);
				}
			},
		},
		enable: "phaseUse",
		usable: 1,
		ai: {
			order: 10,
			result: {
				player(player) {
					if (player.getStorage("huizhen_yzs").length) return 0;
					return player.hasSkill("toushezhoufa_yzs") ? 1 : 0;
				},
			},
		},
		async content(event, trigger, player) {
			let choiceList1 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map(i=>i=[i+0.1,i])
			let choiceList2 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map(i => i = [i + 0.2, i])
			let choiceList3 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map(i => i = [i + 0.3, i])
			const result = await player
				.chooseButton(["声明你接下来使用或打出的3张牌的点数顺序", [choiceList1, "tdnodes"], [choiceList2, "tdnodes"], [choiceList3, "tdnodes"]], true)
				.set("filterButton", button => {
					let choiceList1 = get.event().choiceList1;
					let choiceList2 = get.event().choiceList2;
					let choiceList3 = get.event().choiceList3;
					let btns = ui.selected.buttons;
					if (!btns || !btns.length) {
						return choiceList1.includes(button.link)
					} else if (btns.length == 1) {
						return choiceList2.includes(button.link)
					} else {
						return choiceList3.includes(button.link)
					}
				})
				.set("selectButton", 3)
				.set("choiceList1", [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map(i => i = i+0.1))
				.set("choiceList2", [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map(i => i = i + 0.2))
				.set("choiceList3", [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map(i => i = i + 0.3))
				.set("planned", lib.skill.huizhen_yzs.aiPlan(player))
				.set("ai", button => {
					const order = get.event().planned;
					const index = ui.selected.buttons.length;
					return Math.floor(button.link) == (order[index] || 7) ? 2 : 0;
				})
				.forResult();
			if (result?.links?.length) {
				let orders = result.links;
				orders = orders.map(i => i = Math.floor(i));
				player.storage.huizhen_yzs = orders;
				player.markSkill("huizhen_yzs")
				player.addSkill("huizhen_yzs_use")
				let str = "";
				for (let j = 0; j < orders.length; j++) {
					str += orders[j];
					if (j != orders.length - 1) {
						str += "->"
					}
				}
				player.addTip("huizhen_yzs", "绘帧" + str, false);
			}
		},
	},
	toushezhoufa_yzs: {
		group: ["toushezhoufa_yzs_sha", "toushezhoufa_yzs_damage", "toushezhoufa_yzs_draw","toushezhoufa_yzs_die"],
		subSkill: {
			sha: {
				priority: 3,
				forced:true,
				trigger: {
					player: "useCard1",
				},
				audio: "toushezhoufa_yzs_draw",
				filter(event, player) {
					if (event.card.name == "sha") {
						return true;
					}
					return false;
				},
				async content(event, trigger, player) {
					const num = player.countMark("toushezhoufa_yzs_mark");
					if (typeof trigger.baseDamage != "number") trigger.baseDamage = 0;
					trigger.baseDamage += num - 1;
				}
			},
			damage: {
				priority: -2,
				trigger: {
					source:"damageBegin2"
				},
				audio: "toushezhoufa_yzs_draw",
				logTarget:"player",
				prompt2(event, player) {
					return `你可令${get.translation(event.player)}发动【绘帧】`
				},
				check(event, player) {
					return get.attitude(player, event.player) < 0 && !event.player.hasSkill("toushezhoufa_yzs");
				},
				filter(event, player) {
					if (event.player.getStorage("huizhen_yzs")) return false;
					return event.player != player;
				},
				async content(event, trigger, player) {
					if (player.name == "ZeninNaoya_yzs" && trigger.player.name == "ZeninMaki_yzs" && !player.countMark("toushezhoufa_yzs_damage")) {
						player.addMark("toushezhoufa_yzs_damage", 1, false)
						var damageAudioInfo = "ext:一中杀/audio/skill/toushezhoufa_yzs_draw5.mp3";
						game.broadcastAll(function (damageAudioInfo) {
							if (lib.config.background_audio) {
								game.yzs_playAudio(damageAudioInfo);
							}
						}, damageAudioInfo);
						player.chat("你永远都不可能比得过甚尔。能够与甚尔比肩的人是我！")
					}
					await trigger.player.useSkill("huizhen_yzs")
				}
			},
			draw: {
				forced: true,
				locked:false,
				trigger: {
					player: "huizhen_yzsBefore"
				},
				audio: "ext:一中杀/audio/skill:5",
				async content(event, trigger, player) {
					let index=Math.floor(Math.random()*4)+1
					game.broadcastAll((index) => {
						var video = game.yzs_createEffectMedia("VIDEO");
						video.className = "anime";

						Object.assign(video, {
							src: lib.assetURL + `/extension/一中杀/image/background/toushezhoufa_yzs_draw${index}.MP4`,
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

					},index);
					await player.draw(2)
				}
			},
			mark: {
				onremove: true,
				charlotte:true,
			},
			die: {
				forced: true,
				popup: false,
				priority: 31234,
				trigger: {
					global:"dieAfter"
				},
				filter(event, player) {
					return player.name == "ZeninNaoya_yzs" && trigger.source?.name == "ZeninMaki_yzs" && !player.countMark("toushezhoufa_yzs_die")
				},
				async content(event, trigger, player) {
					player.addMark("toushezhoufa_yzs_die", 1, false);
					var damageAudioInfo = "ext:一中杀/audio/skill/toushezhoufa_yzs_die.mp3";
					game.broadcastAll(function (damageAudioInfo) {
						if (lib.config.background_audio) {
							game.yzs_playAudio(damageAudioInfo);
						}
					}, damageAudioInfo);
					player.chat("真残忍啊。你这家伙，难道没有心吗？")
				}
			}
		},
		nobracket: true,
		trigger: {
			player:"huizhen_yzs_useOff"
		},
		frequent: true,
		prompt: `是否再次发动【绘帧】？`,
		check(event, player) {
			return player.isPhaseUsing();
		},
		async content(event, trigger, player) {
			player.addTempSkill("toushezhoufa_yzs_mark")
			player.addMark("toushezhoufa_yzs_mark", 1, false);
			await player.useSkill("huizhen_yzs")
		},
		mod: {
			aiOrder(player, card, num) {
				if (typeof card == "object") {
					const storage = player.getStorage("huizhen_yzs")
					if (storage.length) {
						let number = storage[0];
						if (typeof get.number(card) != "number" || get.number(card) < 1 || get.number(card) > 13) return num;
						if (get.number(card) == number) return num + 10;
						else return num/10
					}
				}
			},
		},
	},
	//阳&曦
	gongming_yzs: {
		group: ["gongming_yzs_phase"],
		subSkill: {
			phase: {
				audio: "gongming_yzs",
				forced: true,
				locked:false,
				priority: 33,
				trigger: {
					player:"phaseEnd"
				},
				filter(event, player) {
					return !event.skill
				},
				async content(event, trigger, player) {
					let next = player.insertPhase();
					next.set("skill", "gongming_yzs")
					next.set("phaseList", player.getStorage("gongming_yzs"))
				}
			},
		},
		marktext: "鸣",
		intro: {
			markcount: "storage",
			mark(dialog, content, player) {
				const storage = player.getStorage("gongming_yzs")
				if (storage.length) {
					let str = "";
					for (let j = 0; j < storage.length; j++) {
						str += get.translation(storage[j]);
						if (j != storage.length - 1) {
							str += "->"
						}
					}
					dialog.addText(`${str}`);

				} else {
					dialog.addText(`当前未有阶段`);
				}
			},
		},
		locked: true,
		init: function (player, skill) {
			if (!player.storage.gongming_yzs) player.storage.gongming_yzs = ["phaseDiscard"];
			player.markSkill("gongming_yzs")
		},
		priority: 4,
		audio: "ext:一中杀/audio/skill:7",
		trigger: {
			player:"phaseBegin"
		},
		filter(event, player) {
			return !event.skill && event.phaseList?.length;
		},
		async cost(event, trigger, player) {
			event.result = { bool: false }
			let phaseList = trigger.phaseList.slice();
			game.broadcastAll((phaseList) => {
				for (let phase of phaseList) {
					lib.card["gongming_yzs_" + phase] = {
						image: "extension/一中杀/image/GunTwins_yzs.png",
						type: "skill",
						fullimage: true,
					}
					lib.translate["gongming_yzs_" + phase]=get.translation(phase)
				}
			}, phaseList)
			let cards = phaseList.map(function (i) {
				return game.createCard("gongming_yzs_" + i,"", "");
			});
			let list = [["首个阶段", []]]
			for (let card of cards) {
				list.push([get.translation(card),[card]])
			}
			let result = await player.chooseToMove_new(`调整本回合1个主要阶段的执行顺序<br>(从上往下，从左往右)`)
				.set("list", list)
				.set("filterMove", function (from, to, moved) {
					if (typeof to !== "number") {
						return false;
					}
					if (from) {
						if (["准备阶段", "结束阶段"].includes(get.translation(from))) {

							return false;
						}
					}
					let card = false;
					if (moved[0].length) {
						card = moved[0][0];
					}
					for (let line of moved) {
						if (line.length > 1) card = line[1];
					}
					if (card) {
						if (from?.link != card) {
							return false;
						}
					}
					return true;
				})
				.set("processAI", function (list) {
					const player = get.player();
					const moved = list.map(row => row[1].slice());
					const find = name => moved.findIndex(row => row[0]?.name == "gongming_yzs_" + name);
					const use = find("phaseUse"), draw = find("phaseDraw");
					const queue = player.getStorage("gongming_yzs");
					const earlyUse = player.countCards("j", "lebu") || player.countCards("h", c => player.hasValueTarget(c)) >= 2;
					// 额外回合按倒序积累阶段。先争取出牌，再在它前面补摸牌。
					let from = earlyUse && queue[0] != "phaseUse" ? use : draw;
					if (from < 1) from = use;
					if (from < 1) return false;
					const prepare = find("phaseZhunbei");
					const to = prepare > 0 && prepare < from ? prepare : 0;
					moved[to].push(moved[from].shift());
					return moved;
				})
				.forResult();
			if (result?.bool&&result?.moved?.length) {
				let moved = result.moved;
				let phase = false;
				if (moved[0].length) {
					phase = moved[0][0];
				}
				for (let line of moved) {
					if (line.length > 1) phase = line[1];
				}
				phase = phase?.name?.substring?.(13)
				if (!phase) return;
				let final_list = [];
				for (let line of moved) {
					for (let card of line) {
						final_list.push(card.name.substring(13))
					}
				}
				event.result = {
					bool: true,
					cost_data: { phase: phase, list:final_list }
				}
			}
		},
		async content(event, trigger, player) {
			let phase = event.cost_data.phase;
			let list = event.cost_data.list;
			if (!player.storage.gongming_yzs) player.storage.gongming_yzs = [];
			player.storage.gongming_yzs.unshift(phase);
			player.popup(get.translation(phase))
			player.markSkill("gongming_yzs")
			trigger.phaseList = list;
		}
	},
	kuangji_yzs: {
		subSkill: {
			record: {
				charlotte: true,
				onremove: true,
				intro: {
					content: "记录过的花色：$",
				},
				sub: true,
				sourceSkill: "kuangji_yzs", 
				audio:"kuangji_yzs",
				priority: 51,
				forced: true,
				locked:false,
				trigger: {
					player: ["useCard"],
				},
				filter(event, player) {
					const suits = player.getStorage("kuangji_yzs_record")
					return suits?.length&&suits.includes(get.suit(event.card,player))
				},
				async content(event, trigger, player) {
					const card = trigger.card;
					const suits = player.getStorage("kuangji_yzs_record");
					if (!suits.includes(get.suit(card, player))) return;
					player.storage.kuangji_yzs_record.remove(get.suit(card, player));
					player.markSkill("kuangji_yzs_record")
					if (trigger.addCount !== false) {
						trigger.addCount = false;
						trigger.player.getStat("card")[trigger.card.name]--;
					}
				},
				mod: {
					cardUsable(card, player, num) {
						const suits = player.getStorage("kuangji_yzs_record")
						if (suits?.length && suits.includes(get.suit(card))) {
							return Infinity;
						}
					},
					targetInRange(card, player) {
						const suits = player.getStorage("kuangji_yzs_record")
						if (suits?.length && suits.includes(get.suit(card))) {
							return true;
						}
					},
				},
			},
			backup: {
				filterCard:{
					suit:"spade"
				},
				position: "h",
				viewAs: {
					name: "kuangchangbaozha_yzs",
				},
				viewAsFilter(player) {
					if (!player.countCards("h")) {
						return false;
					}
				},
				check(card) {
					const player = get.player(), ai = lib.card.kuangchangbaozha_yzs?.ai;
					if (!ai?.getUseScore) return 0;
					const mine = { name: "kuangchangbaozha_yzs", cards: [card] };
					if (ai.getTricks(mine, player).length == 1) return 0;
					return ai.getUseScore(mine, player) + 4;
				},
				ai: {
					wuxie(target, card, player, viewer) {
						if (target.countCards("h") * Math.max(target.hp, 5) > 6) {
							return 0;
						}
					},
					basic: { order: 7.4, useful: 0.6, value: 3 },
					result: {
						ignoreStatus: true,
						target(player, target, card) {
							const ai = lib.card.kuangchangbaozha_yzs?.ai;
							if (!ai?.getUseScore || player != target) return 0;
							const mine = { name: "kuangchangbaozha_yzs", cards: card?.cards?.length ? card.cards : ui.selected.cards };
							if (ai.getTricks(mine, player).length == 1) return 0;
							return (ai.getUseScore(mine, player) + 4) / Math.max(1, get.attitude(player, player));
						},
					},
					tag: {
						recover: 1,
						fireDamage: 1,
					},
					canLink() { return false; },
				},
			},
		},
		forced: true,
		locked: false,
		audio: "ext:一中杀/audio/skill:1",
		trigger: {
			player: "phaseDiscardAfter",
		},
		filter(event, player) {
			return true
		},
		async content(event, trigger, player) {
			const cards = trigger.cards;
			if (cards?.length) {
				let suits = [];
				for (let card of cards) {
					if (!suits.includes(get.suit(card, player))) {
						suits.push(get.suit(card, player));
					}
				}
				player.addTempSkill("kuangji_yzs_record");
				player.markAuto("kuangji_yzs_record", suits);
			} else {
				if (!player.countCards("h")) return ;
				let result = await player.chooseToUse().set("openskilldialog", `###${get.prompt(event.name)}###将1张♠手牌当做${get.poptip("kuangchangbaozha_yzs")}使用，并摸1张牌`)
					.set("norestore", true)
					.set("_backupevent", `${event.name}_backup`)
					.set("custom", {
					add: {},
					replace: {
						window() {
						}
					}
					})
					.backup(`${event.name}_backup`)
					.set("targetRequired", true)
					.set("complexTarget", true)
					.set("complexSelect", true)
					.set("addCount", false)
					.set("logSkill", event.name)
					.forResult();
				if (result?.bool) {
					await player.draw();
				}
			}
		}
	},
	feidan_yzs: {
		group: ["feidan_yzs_judge"],
		subSkill: {
			backup: {
				filterCard:{
					suit:"heart"
				},
				position: "h",
				viewAs: {
					name: "xianzheyuyan_yzs",
				},
				viewAsFilter(player) {
					if (!player.countCards("h")) {
						return false;
					}
				},
				prompt: "将1张♥手牌当【贤者预言】使用",
				check(card) {
					const val = get.value(card);
					return 8 - val;
				},
				ai: {
					wuxie(target, card, player, viewer) {
						if (get.mode() === "guozhan") {
							if (!_status._aozhan) {
								if (!player.isMajor()) {
									if (!viewer.isMajor()) {
										return 0;
									}
								}
							}
						}
						if (target.countCards("h") * Math.max(target.hp, 5) > 6) {
							return 0;
						}
					},
					basic: {
						order: 7,
						useful: 4.5,
						value(card, player) {
							if (player.hp > 2) {
								return 9.2;
							}
							return 9.2 - 0.7 * Math.min(3, player.countCards("hs"));
						},
					},
					result: {
						target(player, target) {
							return target.hasJudge("xianzheyuyan_yzs") ? 0 : target.isDamaged() || target.hp <= 2 ? 3 : 1;
						},
					},
					tag: {
						recover: 0.7,
						draw: 1.4,
					},
				},
			},
			judge: {
				audio: "feidan_yzs",
				priority:2,
				trigger: {
					global: "judge",
				},
				preHidden: true,
				filter(event, player) {
					const target = event.player;
					if (!target.countCards("he")) return false;
					let evt = event.getParent(2);
					if (evt?.name == "feidan_yzs") {
						return true
					}
					return false;
				},
				async cost(event, trigger, player) {
					const target= trigger.player;
					event.result = {bool:false}
					/*let result = await player.yzs_chooseMultiPlayerCard()
						.set("filterCard", (card) => {
							const player2 = get.player();
							const mod2 = game.checkMod(card, player2, "unchanged", "cardEnabled2", player2);
							if (mod2 != "unchanged") {
								return mod2;
							}
							const mod = game.checkMod(card, player2, "unchanged", "cardRespondable", player2);
							if (mod != "unchanged") {
								return mod;
							}
							return true;
						})
						.set("position", "h")
						.set("selectCard",1)
						.set("prompt", `${get.translation(trigger.player)}的${trigger.judgestr || ""}判定为${get.translation(trigger.player.judging[0])}，${get.prompt(event.skill)}`)
						.set("ai", (button) => {
							const card = button.link;
							const trigger2 = get.event().getTrigger();
							const { player: player2, judging } = get.event();
							let result = trigger2.judge(card) - trigger2.judge(judging);
							if (get.owner(card) != player2) result = 1;
							const attitude = get.attitude(player2, trigger2.player);
							let val = get.value(card);
							if (get.subtype(card) == "equip2") {
								val /= 2;
							} else {
								val /= 4;
							}
							if (attitude == 0 || result == 0) {
								return 0;
							}
							if (attitude > 0) {
								return result - val;
							}
							return -result - val;
						}).set("judging", trigger.player.judging[0]).setHiddenSkill(event.skill).forResult();*/
					let result = player == target ? await player.chooseCard(`${get.translation(trigger.player)}的${trigger.judgestr || ""}判定为${get.translation(trigger.player.judging[0])}，你可打出${get.translation(trigger.player)}的1张牌代替`, "he", card => {
						const player = get.player();
						const mod2 = game.checkMod(card, player, "unchanged", "cardEnabled2", player);
						if (mod2 != "unchanged") {
							return mod2;
						}
						const mod = game.checkMod(card, player, "unchanged", "cardRespondable", player);
						if (mod != "unchanged") {
							return mod;
						}
						return true;
					})
						.set("ai", card => {
							const trigger = get.event().getTrigger();
							const { player, judging } = get.event();
							const result = trigger.judge(card) - trigger.judge(judging);
							const attitude = get.attitude(player, trigger.player);
							let val = get.value(card);
							if (get.subtype(card) == "equip2") {
								val /= 2;
							} else {
								val /= 4;
							}
							if (attitude == 0 || result == 0) {
								return 0;
							}
							if (attitude > 0) {
								return result - val;
							}
							return -result - val;
						})
						.set("judging", trigger.player.judging[0])
						.forResult()
						: await player.choosePlayerCard(target, "he", `${get.translation(trigger.player)}的${trigger.judgestr || ""}判定为${get.translation(trigger.player.judging[0])}，${get.prompt(event.skill)}`, "he")
							.set("filterButton", card => {
								const player = get.player();
								const mod2 = game.checkMod(card, player, "unchanged", "cardEnabled2", player);
								if (mod2 != "unchanged") {
									return mod2;
								}
								const mod = game.checkMod(card, player, "unchanged", "cardRespondable", player);
								if (mod != "unchanged") {
									return mod;
								}
								return true;
							})
							.set("ai", button => {
								const card = button.link, event = get.event();
								const trigger = event.getTrigger();
								if (!card || typeof card != "object" || get.position(card) == "h" && !card.isKnownBy?.(event.player)) return 0;
								const attitude = get.attitude(event.player, trigger.player);
								const delta = trigger.judge(card) - trigger.judge(event.judging);
								if (delta * attitude <= 0) return 0;
								const cost = get.value(card, trigger.player) * Math.sign(attitude);
								return Math.abs(delta) - cost / 4;
							})
							.set("judging", trigger.player.judging[0])
							.forResult()
					if (result?.bool&&result?.cards?.length) {
						event.result = {bool:true,cards:result.cards}
					}
				},
				async content(event, trigger, player) {
					const next = player.respond(event.cards, event.name, "highlight", "noOrdering");
					await next;
					const { cards: cards2 } = next;
					if (cards2?.length) {
						if (trigger.player.judging[0].clone) {
							trigger.player.judging[0].clone.classList.remove("thrownhighlight");
							game.broadcast(function (card) {
								if (card.clone) {
									card.clone.classList.remove("thrownhighlight");
								}
							}, trigger.player.judging[0]);
							game.addVideo("deletenode", player, get.cardsInfo([trigger.player.judging[0].clone]));
						}
						await game.cardsDiscard(trigger.player.judging[0]);
						trigger.player.judging[0] = cards2[0];
						trigger.orderingCards.addArray(cards2);
						game.log(trigger.player, "的判定牌改为", cards2);
						await game.delay(2);
					}
				},
				ai: {
					rejudge: true,
					tag: {
						rejudge: 1,
					},
				},
			}
		},
		audio: "ext:一中杀/audio/skill:1",
		priority: -3,
		forced: true,
		locked: false,
		trigger: {
			player: "phaseJudgeBegin",
		},
		filter(event, player) {
			return true
		},
		async content(event, trigger, player) {
			if (player.countCards("j")) {
				let result = await player.chooseTarget("绯弹", "你可令任意角色执行【闪电】判定，判定牌生效前你可选择其1张牌代替", false)
					.set("filterTarget", (card, player, target) => {
						return !target.hasSkill("hidden_yzs");
					})
					.set("ai", (target2) => {
						const player2 = get.event().player;
						const certain = target2.hasCard(c => get.suit(c) == "spade" && get.number(c) >= 2 && get.number(c) <= 9, "e");
						return get.damageEffect(target2, null, player2, "thunder") * (certain ? 3 : 1);
					})
					.forResult()
				if (result?.bool && result.targets?.length) {
					let target = result.targets[0];
					await target.executeDelayCardEffect("shandian");
				}
			} else {
				player.when({ player: "phaseJudgeEnd" }).filter((evt) => trigger == evt).step(async () => {
					if (!player.countCards("h")) return ;
					await player.chooseToUse().set("openskilldialog", `###${get.prompt(event.name)}###可将1张♥手牌当做${get.poptip("xianzheyuyan_yzs")}使用`)
						.set("norestore", true)
						.set("_backupevent", `${event.name}_backup`)
						.set("custom", {
							add: {},
							replace: {
								window() {
								}
							}
						})
						.backup(`${event.name}_backup`)
						.set("targetRequired", true)
						.set("complexTarget", true)
						.set("complexSelect", true)
						.set("addCount", false)
						.set("logSkill", event.name)
				});
			}
		}
	},
	//高专悟
	wuxiaxian_yzs: {
		group: ["wuxiaxian_yzs_use"],
		subSkill: {
			ban: {
				charlotte: true,
			},
			use: {
				priority: 31,
				trigger: {
					player: "useCard1",
				},
				forced: true,
				popup: false,
				filter(event, player) {
					return typeof get.number(event.card) == "number" && !["wtwCang_yzs", "wtwHe_yzs"].includes(get.name(event.card))
				},
				async content(event, trigger, player) {
					if (!player.storage.wuxiaxianshushi_yzs || !player.storage.wuxiaxianshushi_yzs.length) {
						player.markAuto("wuxiaxianshushi_yzs", get.number(trigger.card))
					} else if (player.storage.wuxiaxianshushi_yzs.length == 1) {
						const last = Number(player.storage.wuxiaxianshushi_yzs.slice(-1));
						if (last == get.number(trigger.card)) {
							player.storage.wuxiaxianshushi_yzs = [last];
							player.markSkill("wuxiaxianshushi_yzs")
						} else {
							player.markAuto("wuxiaxianshushi_yzs", get.number(trigger.card))
						}
					} else {
						const last = Number(player.storage.wuxiaxianshushi_yzs.slice(-1));
						const first = Number(player.storage.wuxiaxianshushi_yzs[0]);
						const second = Number(player.storage.wuxiaxianshushi_yzs[1]);
						if (second > first) {
							if (get.number(trigger.card) > last) {
								player.markAuto("wuxiaxianshushi_yzs", get.number(trigger.card))
							} else {
								const num = player.storage.wuxiaxianshushi_yzs.length;
								player.storage.wuxiaxianshushi_yzs = [get.number(trigger.card)];
								player.markSkill("wuxiaxianshushi_yzs")
								if (!player.hasSkill("wuxiaxian_yzs_He") && player.countMark("yuzhe_yzs")) {
									player.addSkill("wuxiaxian_yzs_He")
									game.trySkillAudio("wuxiaxianshushi_yzs");
									player.popup("赫")
									await player.gain(game.createCard("wtwHe_yzs", "red", num), "gain2", "bySelf")
								}
							}
						} else {
							if (get.number(trigger.card) < last) {
								player.markAuto("wuxiaxianshushi_yzs", get.number(trigger.card))
							} else {
								const num = player.storage.wuxiaxianshushi_yzs.length;
								player.storage.wuxiaxianshushi_yzs = [get.number(trigger.card)];
								player.markSkill("wuxiaxianshushi_yzs")
								if (!player.hasSkill("wuxiaxian_yzs_Cang")) {
									player.addSkill("wuxiaxian_yzs_Cang")
									game.trySkillAudio("wuxiaxianshushi_yzs");
									player.popup("苍")
									await player.gain(game.createCard("wtwCang_yzs", "black", num), "gain2", "bySelf")
								}
							}
						}
					}
					player.addTip("wuxiaxianshushi_yzs", `无下限  ${get.number(trigger.card)}`, false);
				},
			},
			Cang: {
				charlotte: true,
				priority: 1324,
				forced: true,
				popup: false,
				trigger: {
					player:"phaseBegin"
				},
				filter(event, player) {
					return !event.skill
				},
				async content(event, trigger, player) {
					player.removeSkill(event.name)
				}
			},
			He: {
				charlotte: true,
				priority: 1324,
				forced: true,
				popup: false,
				trigger: {
					player: "phaseBegin"
				},
				filter(event, player) {
					return !event.skill
				},
				async content(event, trigger, player) {
					player.removeSkill(event.name)
				}
			},
			lv2: {
				charlotte:true,
			}
		},
		audio: "wuxiaxianshushi_yzs",
		nobracket: true,
		priority: 12,
		trigger: {
			player: "damageBegin3"
		},
		filter(event, player) {
			if (event.source?.hasSkill("wuxiaxianshushi_yzs_ban")) return false;
			if (get.itemtype(_status._yzsDomainPlayer) == "player" && _status._yzsDomainPlayer != player) return false;
			if (player.hasSkillTag("unequip2")) {
				return false;
			}
			if (
				event.source &&
				event.source.hasSkillTag("unequip", false, {
					name: event.card ? event.card.name : null,
					target: player,
					card: event.card,
				})
			) {
				return false;
			}
			return (player.countCards("h") > 0) && event.num > 0
		},
		async cost(event, trigger, player) {
			let str = `你 即将受到${trigger.source ? ` ${get.translation(trigger.source)} 造成的` : ``} ${trigger.num} 点${trigger.source ? `` : `无来源`} 伤害`;
			str += `你可弃置任意张手牌令伤害值减少等量点`
			str += `<br>然后你摸1张牌。若所弃的牌与摸的牌花色有不同，本技能本回合失效`
			let next = player.chooseToDiscard(player, "h");
			next.set("filterCard", (card) => true)
			next.set("selectCard", [1, trigger.num])
			next.set("prompt", str)
			next.set("incoming", trigger.num);
			next.set("ai", lib.skill.wuxiaxianshushi_yzs.aiReduce)
			next.set("chooseonly", true)
			event.result = await next.forResult();
		},
		async content(event, trigger, player) {
			await player.modedDiscard(event.cards)
			trigger.num -= event.cards.length;
			trigger.forceZero = true;
			let result = await player.draw().forResult();
			let cards = event.cards.concat(result.cards)
			let suits = get.suit(cards[0]);
			if (cards.some(card => !suits.includes(get.suit(card)))) await player.tempBanSkill(event.name);
		},
	},
	yuzhe_yzs: {
		group: ["yuzhe_yzs_awake","yuzhe_yzs_dying"],
		derivation: ["wuxiaxian_yzs_lv2", "fanzhuanshushi_yzs", "xushici_yzs"],
		subSkill: {
			dying: {
				forced: true,
				popup: false,
				priority: 33,
				audio: "ext:一中杀/audio/skill:1",
				trigger: {
					player:"dying"
				},
				filter(event, player) {
					if (player.countMark("yuzhe_yzs_dying")) return false;
					return player.name == "YoungGojo_yzs" && event.source?.name =="FushiguroToji_yzs"
				},
				async content(event, trigger, player) {
					player.addMark("yuzhe_yzs_dying",1,false)
					game.trySkillAudio("yuzhe_yzs_dying")
				}
			},
			awake: {
				forced: true,
				skillAnimation: true,
				animationColor: "thunder",
				priority: 321,
				trigger: {
					player:"useCardAfter"
				},
				filter(event, player) {
					return event.card?.storage?.yuzhe_yzs && !player.isDying() && !_status.dying.includes(player)
				},
				async content(event, trigger, player) {
					player.awakenSkill(event.name);
					game.broadcastAll(function (current) {
						if (current.node.avatar) game.yzs_setBackgroundImage(current.node.avatar, "extension/一中杀/image/YoungGojo_yzs2.png");
					}, player)
					player.awakenSkill('yuzhe_yzs');
					player.addMark("yuzhe_yzs", 1, false)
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
					await player.addSkill(['fanzhuanshushi_yzs',"xushici_yzs"]);
				}
			}
		},
		hiddenCard(player, name) {
			return name == "tao"
		},
		onChooseToUse(event) {
			if (!game.online) {
				const player = event.player;
				if (!player) return;
				if (player.getHistory("useSkill", function (evt) {
					return evt.skill == "wuxiaxian_yzs" || evt.skill == "wuxiaxian_yzs_use";
				}).length) {
					event.set("yuzhe_yzs",true)
				}
			}
		},
		juexingji: true,
		enable: "chooseToUse",
		position: "h",
		viewAs: {
			name: "tao",
			storage: { yuzhe_yzs :true,}
		},
		filter(event, player) {
			return player.countCards("h") > 1;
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
				if (card?.storage?.yuzhe_yzs && card?.name == "tao") {
					if (target != player || (!target.isDying()&&!_status.dying.includes(target))) return false;
				}
			},
			cardSavable(card, player) {
				if (card?.storage?.yuzhe_yzs && player !== _status.event.dying && card?.name === "tao") {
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
			const cost = get.value(card, player);
			if (ui.selected.cards.length) return Math.max(1, 15 - cost);
			const pairs = player.getCards("h", c => c != card && get.number(c) == get.number(card));
			if (!pairs.length) return 0;
			return Math.max(1, 30 - cost - Math.min(...pairs.map(c => get.value(c, player))));
		},
		ai: {
			threaten: 1.5,
			basic: {
				order(card, player) {
					return 12;
				},
				useful: 5,
				value(card, player) {
					return player.hp <= 1 ? 9 : 5;
				},
			},
			result: {
				target(player, target) {
					if (target != player || !player.isDamaged()) return 0;
					return player.isDying() ? 4 : 0;
				},
			},
			tag: {
				recover: 1,
				save: 1,
			},
		},
	},
}
export default skills;
