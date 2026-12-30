import {
	lib,
	game,
	ui,
	get,
	ai,
	_status
} from "../../noname.js";
import { playBlade, playHalfGhost, playEruption } from "./func/effects.js";
// 奇点的秘密位置仅由结算端保存，不写入角色标记、storage 或联机同步数据。
const yzsSingularityPositions = new WeakMap();
/** @type { importCharacterConfig['skill'] } */
const skills = {
	yzs_dieRemove: {
		charlotte: true,
		silent: true,
		fixed: true,
		forceDie: true,
		forceOut: true,
		trigger: {
			global: ["dieAfter"],
		},
		filter(event, player) {
			if (_status.over) return false;
			return !event.reserveOut && !event.reverseOut && (event.player == player ||
				(event.player == player._source && !player.isNoPlayer_OnionCells_yzs));
		},
		async content(event, trigger, player) {
			const next = game.createEvent("yzs_dieRemove_after", false, trigger);
			next.player = player;
			next.forceDie = true;
			next.forceOut = true;
			next.setContent(async (event, trigger, player) => {
				if (_status.over) return;
				// 最后一只复制体死亡后仍保留其客机连接，供后续阵营结算发送面板。
				if (player.isNoPlayer_OnionCells_yzs && (player === game.me || player.isOnline2())) return;
				await player.yzs_removePlayerOL();
			})
			trigger.next.remove(next);
			trigger.after.push(next);
		},
		mark: true,
		marktext: "👻",
		intro: {
			name: "死亡移除",
			content(storage, player, skill) {
				if (!player._source) {
					return `${get.translation(player)} 没有主人`;
				}
				const me = game.me._trueMe || game.me;
				if (player._source == me) {
					return `你是 ${get.translation(player)} 的召唤者`;
				} else {
					return `你不是 ${get.translation(player)} 的召唤者`;
				}
			},
		},
		forced: true,
		popup: false,
		"_priority": 1,
	},
	yzs_autoswap: {
		trigger: {
			player: ["playercontrol", "chooseToUseBegin", "chooseToRespondBegin", "chooseToDiscardBegin", "chooseToCompareBegin", "chooseButtonBegin", "chooseCardBegin", "chooseTargetBegin", "chooseCardTargetBegin", "chooseControlBegin", "chooseBoolBegin", "choosePlayerCardBegin", "discardPlayerCardBegin", "gainPlayerCardBegin", "dieAfter"],
		},
		firstDo: true,
		forced: true,
		priority: 9999,
		forceDie: true,
		charlotte: true,
		popup: false,
		silent: true,
		filter: function (event, player) {
			if (_status.over || !_status.yzs_autoswap?.[player.playerid]) return false;
			if (event.autochoose && event.autochoose()) return false;
			//if (lib.filter.wuxieSwap(event)) return false;
			return true;
		},
		async content(event, trigger, player) {
			const links = _status.yzs_autoswap[player.playerid];
			if (_status.over || !links) return;
			if (trigger.name == 'die') {
				const map = lib.playerOL ?? game.playerMap;
				for (const id of links) {
					const current = map[id];
					if (current?.isAlive() && current != player) {
						game.broadcastAll((die) => {
							if (_status.over || game.me.playerid != die.playerid) return;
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
			if (links.includes(player.playerid) && (_status.connectMode ? (!player.isOnline2() || player != game.me) : true)) {
				const map = lib.playerOL ?? game.playerMap;
				for (const id of links) {
					const current = map[id];
					if (!current) continue;
					if (_status.connectMode) {
						if ((current.isOnline2() || current == game.me) && current != player) {
							await game.yzs_swapPlayerOL(current, player);
							break;
						};
					} else if (current == game.me && !_status.auto && current != player) {
						game.swapPlayerAuto(player);
					};
				};
			}
		},
		ai: {
			viewHandcard: true,
			skillTagFilter(player, tag, arg) {
				if (player == arg) {
					return false;
				}
				if (!_status.yzs_autoswap[player.playerid]) return false
				if (_status.yzs_autoswap[player.playerid].includes(arg.playerid)) {
					return true;
				};
				return false;
			},
		},
	},
	//谭雅
	eling_yzs: {
		group: ["eling_yzs_use"],
		subSkill: {
			ban: {
				charlotte: true,
				mark: true,
				marktext: "<span style=\"text-decoration: line-through;\">恶</span>",
				intro: {
					content: "【恶伶】失效了",
				},
			},
			use: {
				priority: 31,
				direct: true,
				popup:false,
				trigger: {
					player: ["useCard1"],
				},
				filter(event, player) {
					return event.card?.storage?.eling_yzs;
				},
				async content(event, trigger, player) {
					let evt = trigger.getParent(4);
			//		game.log(evt.name)
					let card = false;
					if (!card && evt && evt.name == "phaseJudge" && evt.card) {
						card = evt.card;
					} else {
						evt = evt.getParent()
						if (!card && evt && evt.name == "useCard" && evt.card) {
							card = evt.card;
						}
					}
					//game.log(card)
					if (card?.name) {
						let targets = [];
						if (evt?.name == "phaseJudge") {
							targets = [evt.player]
						} else if (evt?.name == "useCard") {
							targets = evt.targets;
						}
						if (trigger.respondTo) {
							let respondTo = trigger.respondTo[1];
				//			game.log(card, respondTo, card == respondTo);
							if (!targets.includes(player) || respondTo.name == "wuxie") player.addTempSkill("eling_yzs_ban")
							game.log(player,"的【恶伶】失效了")
						}
					}

					if (get.suit(trigger.card, player) == "spade") return;
					player.addSkill("eling_yzs_damage");
					player.markAuto("eling_yzs_damage", get.suit(trigger.card, player))
					await player.draw();
				},
			},
			damage: {
				onremove: true,
				charlotte: true,
				intro: {
					content: "视为♠的花色：$",
				},
				priority: 22,
				direct: true,
				trigger: {
					player: ["damageAfter", "damageZero"]
				},
				filter(event, player) {
					return true;
				},
				async content(event, trigger, player) {
					player.storage.eling_yzs_damage = [];
					player.markSkill("eling_yzs_damage");
					player.unmarkSkill("eling_yzs_damage");
					player.removeSkill("eling_yzs_damage")
				},
				mod: {
					cardsuit(card, player) {
						if (player?.storage?.eling_yzs_damage?.includes?.(card.suit)) {
							return "spade"
						}
					},
				},
			},
		},
		audio: "ext:一中杀/audio/skill:3",
		hiddenCard(player, name) {
			if (player.hasSkill("eling_yzs_ban")) return ;
			var list = ["wuxie"];
			return list.includes(name) && player.countCards("h");
		},
		enable: ["chooseToUse"],
		filter(event, player) {
			if (player.hasSkill("eling_yzs_ban")) return;
			if (event.responded) return false;
			var list = ["wuxie"];
			if (!list.length) {
				return false;
			}
			if (!player.countCards("h")) {
				return false;
			}
			for (var i of list) {
				if (event.filterCard(get.autoViewAs({ name: i, storage: { eling_yzs: true, } }, "unsure"), player, event)) {
					return true;
				}
			}
			return false;
		},
		filterCard(card) {
			return true
		},
		check(card) {
			const player = get.player();
			return 9 - get.value(card, player) + (get.suit(card, player) !== "spade" ? 3 : 0);
		},
		selectCard: 1,
		position: "h",
		popname: true,
		viewAs: {
			name: "wuxie",
			storage: {
				eling_yzs: true,
			}
		},
		prompt(links, player) {
			const storage = player.getStorage("eling_yzs_damage")
			return `将1张手牌当做【无懈可击】使用或打出，若不为${get.translation(storage)}，你摸1张牌，你此花色的手牌和判定牌视为♠至你下次受到伤害后<br>
			若响应的牌未指定你为目标，本回合本技能失效`;
		},
		mod: {
			aiValue(player, card, num) {
				if (get.name(card) != "shan" && get.name(card) != "wuxie" && get.color(card) != "black") {
					return;
				}
				const cards2 = player.getCards("hs", function (card2) {
					return get.name(card2) == "shan" || get.name(card2) == "wuxie" || get.color(card2) == "black";
				});
				cards2.sort(function (a, b) {
					return (["wuxie", "shan"].includes(get.name(b)) ? 1 : 2) - (["wuxie", "shan"].includes(get.name(a)) ? 1 : 2);
				});
				const geti = function () {
					if (cards2.includes(card)) {
						return cards2.indexOf(card);
					}
					return cards2.length;
				};
				if (["wuxie", "shan"].includes(get.name(card))) {
					return Math.min(num, [6, 4, 3][Math.min(geti(), 2)]) * 0.6;
				}
				return Math.max(num, [6, 4, 3][Math.min(geti(), 2)]);
			},
			aiUseful() {
				return lib.skill.eling_yzs.mod.aiValue.apply(this, arguments);
			},
		},
		ai: {
			basic: {
				useful: [6, 4, 3],
				value: [6, 4, 3],
			},
			result: {
				player: 1,
			},
			expose: 0.2,
		},
	},
	shenyu_yzs: {
		group: ["shenyu_yzs_use","shenyu_yzs_effect"],
		subSkill: {
			use: {
				priority: 51,
				forced: true,
				popup: false,
				audio: "shenyu_yzs",
				trigger: {
					player: ["useCard"],
				},
				filter(event, player) {
					return get.suit(event.card, player) == "spade" && event.addCount !== false
				},
				async content(event, trigger, player) {
					if (trigger.card.name == "sha") game.trySkillAudio("shenyu_yzs")
					trigger.addCount = false;
					trigger.player.getStat("card")[trigger.card.name]--;
				},
				mod: {
					targetInRange: function (card) {
						if (get.suit(card) == "spade") {
							return true;
						}
					},
					cardUsable(card, player, num) {
						if (get.suit(card, player) == "spade") {
							return Infinity
						}
					},
				},
				"skill_id": "shenyu_yzs_use",
				sub: true,
				sourceSkill: "shenyu_yzs",
				"_priority": 5100,
			},
			effect: {
				forced: true,
				popup: false,
				priority: 13,
				trigger: {
					player: "phaseBegin",
				},
				filter(event, player) {
					return get.translation(player)=="谭雅"
				},
				async content(event, trigger, player) {
					player.addTempBackGroundOL("/extension/一中杀/image/background/shenyu_yzs_effect.jpg")
				},
				"skill_id": "shenyu_yzs_effect",
				sub: true,
				sourceSkill: "shenyu_yzs",
			},
		},
		locked: true,
		forced: true,
		priority: -3,
		audio: "ext:一中杀/audio/skill:6",
		trigger: {
			player: "phaseJieshuBegin",
		},
		async content(event, trigger, player) {
			await player.draw(2);
			await player.executeDelayCardEffect("shandian");
		},

	},
	tiandu_yzs: {
		group: ["tiandu_yzs_guicai"],
		subSkill: {
			guicai: {
				priority: 6,
				trigger: {
					player: "judge",
				},
				audio: "eling_yzs",
				preHidden: true,
				filter(event, player) {
					return player.countCards("h") > 0 && player.storage.tiandu_yzs;
				},
				async cost(event, trigger, player) {
				//	game.log(trigger.player.judging[0])
					if (get.suit(trigger.player.judging[0], player) == "spade" && get.number(trigger.player.judging[0], player) > 1 && get.number(trigger.player.judging[0], player) < 10) {
						game.broadcastAll(() => {
							game.yzs_playAudio("ext:一中杀/audio/skill/tiandu_yzs.MP3");
						});
					}
					event.result = await player.chooseCard(`${get.translation(trigger.player)}的${trigger.judgestr || ""}判定为${get.translation(trigger.player.judging[0])}，${get.prompt(event.skill)}`, "h", (card) => {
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
					}).set("ai", (card) => {
						const trigger2 = get.event().getTrigger();
						const { player: player2, judging } = get.event();
						const result = trigger2.judge(card) - trigger2.judge(judging);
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
					}).set("judging", trigger.player.judging[0]).setHiddenSkill(event.skill).forResult();
				},
				popup: false,
				async content(event, trigger, player) {
					player.changeZhuanhuanji("tiandu_yzs");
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
						trigger.tiandu_yzs = true;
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
				sub: true,
				sourceSkill: "tiandu_yzs",
				"skill_id": "tiandu_yzs_guicai",
				"_priority": 600,
			},
		},
		zhuanhuanji: true,
		mark: true,
		marktext: "☯",
		intro: {
			content(storage, player, skill) {
				const str = storage ? "你的判定牌亮出后，你可打出手牌代替之" : "你的判定牌亮出后，你可获得之"
				return str;
			},
		},
		audio: "shenyu_yzs",
		priority: 1,
		trigger: {
			player: "judgeEnd",
		},
		preHidden: true,
		frequent(event) {
			return event.result.card.name !== "du";
		},
		check(event) {
			return event.result.card.name !== "du";
		},
		filter(event, player) {
			if (event.tiandu_yzs) return false;
			return !player.storage?.tiandu_yzs && get.position(event.result.card, true) == "o";
		},
		async content(event, trigger, player) {
	//		game.log(trigger.result.card)
			if (get.suit(trigger.result.card, player) == "spade" && get.number(trigger.result.card, player) > 1 && get.number(trigger.result.card, player) < 10) {
				game.broadcastAll(() => {
					game.yzs_playAudio("ext:一中杀/audio/skill/tiandu_yzs.MP3");
				});
			}
			player.changeZhuanhuanji("tiandu_yzs");
			await player.gain(trigger.result.card, "gain2");
		},
		"skill_id": "tiandu_yzs",
		"_priority": 0,
	},
	//昆伊
	cangyao_yzs: {
		group: ["cangyao_yzs_zhuanlun"],
		subSkill: {
			zhuanlun: {
				priority: -2,
				audio: "cangyao_yzs",
				forced: true,
				trigger: {
					player: ["zhenjian_yzs_useEnd", "cangxingzhan_yzs_useEnd"],
				},
				filter(event, player) {
					return true;
				},
				async content(event, trigger, player) {
					const index = player.countMark("cangyao_yzs_zhuanlun") % 3;
					player.addMark("cangyao_yzs_zhuanlun", 1, false);
					if (index == 0) {
						await player.draw(2)
					} else if (index == 1) {
						await player.recover()
					} else if (index == 2) {
						player.playEffectOL(lib.skill.GodgivenSwordsmanship_yzs.Effect);
						player.addMark("cangyao_yzs", 1, false)
					}
				}
			},
			buff: {
				onremove(player) {
					game.broadcastAll(function (current) {
						if (current.name == "KunYee_yzs" && current.node.avatar) game.yzs_setBackgroundImage(current.node.avatar, "extension/一中杀/image/Cana_yzs.png");
					}, player)
					if (player.node.avatar && player.node.avatar.overlayElement_cangyao_yzs) {
						player.node.avatar.overlayElement_cangyao_yzs.remove();
						delete player.node.avatar.overlayElement_cangyao_yzs;
					}
				},
				charlotte: true,
				mod: {
					targetInRange: function (card) {
						return true;
					},
					cardUsable(card, player, num) {
						return Infinity
					},
				},
			},
		},
		locked: true,
		intro: {
			markcount: "storage",
			content: "手牌点数+#。",
		},
		mod: {
			cardnumber(card, player, number) {
				let num = number + player.countMark("cangyao_yzs");
				if (num <= 0) num = 1;
				return Math.min(num, 13);
			},
			cardname(card, player) {
				if (get.number(card, player) >= 13 && get.position(card) == "h") {
					return "sha";
				}
			},
			cardnature(card, player) {
				if (get.number(card, player) >= 13 && get.position(card) == "h") {
					return "thunder";
				}
			},
			ignoredHandcard(card, player) {
				if (get.number(card, player) >= 13) {
					return true;
				}
			},
			cardDiscardable(card, player, name) {
				if (name === "phaseDiscard" && get.number(card, player) >= 13) {
					return false;
				}
			},
		},
		audio: "ext:一中杀/audio/skill:2",
		enable: "phaseUse",
		usable: 1,
		prompt: `出牌阶段限1次：你摸2张牌，若你人物牌上的其他技能均失效，本阶段你使用牌无次数距离限制`,
		filter(event, player) {
			return true;
		},
		async content(event, trigger, player) {
			await player.draw(2);
			if (player.hasSkill("zhenjian_yzs_ban") && player.hasSkill("cangxingzhan_yzs_ban")) {
				player.addTempSkill("cangyao_yzs_buff", "phaseUseAfter")
				game.broadcastAll(function (current) {
					if (current.name == "KunYee_yzs" && current.node.avatar) game.yzs_setBackgroundImage(current.node.avatar, "extension/一中杀/image/KunYee_yzs2.png");
				}, player)
				game.broadcastAll(function (target) {
					if (target.node.avatar && !target.node.avatar.overlayElement_cangyao_yzs) {
						// --- 特效应用核心函数 ---
						const applyUltimateHalo = function (node, suffix) {
							// 1. 清除旧图层
							const propName = 'overlayElement_cangyao_yzs';
							if (node[propName]) {
								node[propName].remove();
							}

							// 2. 创建主特效容器（用于整体缩放和定位）
							let overlay = document.createElement('div');
							overlay.className = 'overlayElement_cangyao_yzs';

							// --- 核心样式设定 ---
							Object.assign(overlay.style, {
								position: 'absolute',
								// 让光环层远大于头像边界，形成笼罩感
								top: '-25%',
								left: '-25%',
								width: '150%',
								height: '150%',
								pointerEvents: 'none',
								zIndex: '20', // 确保在所有旧特效之上
								borderRadius: '50%', // 强制为圆形，更像光环
								opacity: '1'
							});

							// --- 3. 注入 CSS 动画（核心视觉源） ---
							if (!document.getElementById('halo-ultimate-style')) {
								let style = document.createElement('style');
								style.id = 'halo-ultimate-style';
								style.innerHTML = `
                /* 主容器呼吸缩放动画 */
                @keyframes halo-master-pulse {
                    0%, 100% { transform: scale(1); opacity: 0.8; }
                    50% { transform: scale(1.05); opacity: 1; }
                }

                /* 内层光环旋转动画 */
                @keyframes halo-inner-rotate {
                    from { transform: translate(-50%, -50%) rotate(0deg); }
                    to { transform: translate(-50%, -50%) rotate(360deg); }
                }

                /* 外层光环逆向旋转动画 */
                @keyframes halo-outer-rotate {
                    from { transform: translate(-50%, -50%) rotate(360deg); }
                    to { transform: translate(-50%, -50%) rotate(0deg); }
                }
            `;
								document.head.appendChild(style);
							}
							overlay.style.animation = 'halo-master-pulse 2.5s ease-in-out infinite';

							// --- 4. 创建子元素：中心高光晕 ---
							let glow = document.createElement('div');
							Object.assign(glow.style, {
								position: 'absolute',
								top: '50%',
								left: '50%',
								transform: 'translate(-50%, -50%)',
								width: '90%', // 略小于容器
								height: '90%',
								borderRadius: '50%',
								// 核心：强烈的中心到边缘渐变（白->黄->橙->透明）
								background: 'radial-gradient(circle, rgba(255,255,255,0.6) 0%, rgba(255,215,0,0.5) 40%, rgba(255,165,0,0.3) 70%, rgba(255,165,0,0) 100%)',
								filter: 'blur(10px)', // 柔化边缘
								mixBlendMode: 'screen', // 增强亮度
								opacity: '0.9'
							});
							overlay.appendChild(glow);

							// --- 5. 创建子元素：内层光环 ---
							let innerRing = document.createElement('div');
							Object.assign(innerRing.style, {
								position: 'absolute',
								top: '50%',
								left: '50%',
								width: '110%', // 环形尺寸
								height: '110%',
								borderRadius: '50%',
								border: '4px solid rgba(255, 215, 0, 0.9)', // 金黄实线环
								boxShadow: '0 0 15px rgba(255, 215, 0, 0.8), inset 0 0 10px rgba(255, 215, 0, 0.6)',
								mixBlendMode: 'screen',
								animation: 'halo-inner-rotate 5s linear infinite' // 慢速顺时针旋转
							});
							overlay.appendChild(innerRing);

							// --- 6. 创建子元素：外层光环 ---
							let outerRing = document.createElement('div');
							Object.assign(outerRing.style, {
								position: 'absolute',
								top: '50%',
								left: '50%',
								width: '130%', // 更大的尺寸
								height: '130%',
								borderRadius: '50%',
								border: '2px dotted rgba(255, 165, 0, 0.7)', // 橙色点线环，增加质感差异
								boxShadow: '0 0 20px rgba(255, 165, 0, 0.6)',
								mixBlendMode: 'screen',
								animation: 'halo-outer-rotate 7s linear infinite' // 慢速逆时针旋转
							});
							overlay.appendChild(outerRing);

							// 7. 挂载
							node.appendChild(overlay);
							node[propName] = overlay;
						};

						// --- 执行挂载 ---
						applyUltimateHalo(target.node.avatar);
						if (target.node.avatar2) {
							applyUltimateHalo(target.node.avatar2);
						}
					}
				}, player);
			}
		},
		ai: {
			order(item, player) {
				if (player.hasSkill("zhenjian_yzs_ban") && player.hasSkill("cangxingzhan_yzs_ban")) return 10;
				return player.countCards("h", "sha") >= 2 && !player.hasSkill("cangxingzhan_yzs_ban") ? 4 : 8;
			},
			result: {
				player: 2
			}
		}
	},
	zhenjian_yzs: {
		group: ["zhenjian_yzs_use"],
		subSkill: {
			ban: {
				charlotte: true,
				mark: true,
				marktext: "<span style=\"text-decoration: line-through;\">振</span>",
				intro: {
					content: "【振剑】失效了",
				},
			},
			use: {
				priority: 33,
				direct: true,
				trigger: {
					player: ["useCard","respond"],
				},
				filter(event, player) {
					return event.card?.storage?.zhenjian_yzs
				},
				async content(event, trigger, player) {
					//await player.draw();
				},
			},
		},
		audio: "ext:一中杀/audio/skill:2",
		hiddenCard(player, name) {
			if (player.hasSkill("zhenjian_yzs_ban")) return ;
			var list = ["wuxie", "shan"];
			return list.includes(name) && player.countCards("h");
		},
		enable: ["chooseToUse", "chooseToRespond"],
		filter(event, player) {
			if (player.hasSkill("zhenjian_yzs_ban")) return ;
			if (event.responded) return ;
			var list = ["wuxie", "shan"];
			if (!list.length) {
				return ;
			}
			if (!player.countCards("h", {name:"sha"})) {
				return ;
			}
			for (var i of list) {
				if (event.filterCard(get.autoViewAs({ name: i, storage: { zhenjian_yzs: true, } }, "unsure"), player, event)) {
					return true;
				}
			}
			return ;
		},
		chooseButton: {
			dialog(event, player) {
				var list = ["wuxie", "shan"];
				var list2 = [];
				for (var i of list) {
					var type = get.type2(i, false);
					if (event.filterCard(get.autoViewAs({ name: i, storage: { zhenjian_yzs: true, } }, "unsure"), player, event)) {
						list2.push([type, "", i]);
					}
				}
				return ui.create.dialog("振剑", [list2, "vcard"]);
			},
			check(button) {
				return button.link[2] === "shan" ? 2 : 1;
			},
			backup(links, player) {
				return {
					audio: "zhenjian_yzs",
					filterCard(card) {
						return get.name(card) == "sha";
					},
					check(card) {
						const player = get.player();
						return 9 - get.value(card, player) - Number(get.number(card, player) === 13);
					},
					selectCard: 1,
					position: "h",
					popname: true,
					viewAs: {
						name: links[0][2],
						storage: { zhenjian_yzs: true, }
					},
					async precontent(event, trigger, player) {
						if (event.result.card.name != "wuxie") return;
						let evt = event.getParent(4);
						//game.log(evt.name);
						let card = null;
						if (!card && evt && evt.name == "phaseJudge" && evt.card) {
							card = evt.card;
						} else {
							evt = evt.getParent()
							if (!card && evt && evt.name == "useCard" && evt.card) {
								card = evt.card;
							}
						}
						if (!card || !card.name) return;
						let targets = [];
						if (evt?.name == "phaseJudge") {
							targets = [evt.player]
						} else if (evt?.name == "useCard") {
							targets = evt.targets;
						}
						if (!targets.includes(player)) player.addTempSkill("zhenjian_yzs_ban")
					},
				};
			},
			prompt(links, player) {
				return "将1张【杀】当做【" + get.translation(links[0][2]) + "】使用或打出";
			},
		},
		mod: {
			aiValue(player, card, num) {
				if (get.name(card) != "shan" && get.name(card) != "wuxie" && get.color(card) != "black") {
					return;
				}
				const cards2 = player.getCards("hs", function (card2) {
					return get.name(card2) == "shan" || get.name(card2) == "wuxie" || get.color(card2) == "black";
				});
				cards2.sort(function (a, b) {
					return (["wuxie", "shan"].includes(get.name(b)) ? 1 : 2) - (["wuxie", "shan"].includes(get.name(a)) ? 1 : 2);
				});
				const geti = function () {
					if (cards2.includes(card)) {
						return cards2.indexOf(card);
					}
					return cards2.length;
				};
				if (["wuxie", "shan"].includes(get.name(card))) {
					return Math.min(num, [6, 4, 3][Math.min(geti(), 2)]) * 0.6;
				}
				return Math.max(num, [6, 4, 3][Math.min(geti(), 2)]);
			},
			aiUseful() {
				return lib.skill.zhenjian_yzs.mod.aiValue.apply(this, arguments);
			},
		},
		ai: {
			basic: {
				useful: [6, 4, 3],
				value: [6, 4, 3],
			},
			result: {
				player: 1,
			},
			expose: 0.2,
		},
	},
	cangxingzhan_yzs: {
		group: ["cangxingzhan_yzs_use"],
		subSkill: {
			ban: {
				charlotte: true,
				mark: true,
				marktext: "星",
				intro: {
					content: "苍星斩失效了",
				},
			},
			use: {
				priority: 32,
				direct: true,
				trigger: {
					player: ["useCardAfter"],
				},
				filter(event, player) {
					return event.card?.storage?.cangxingzhan_yzs && event.targets?.length;
				},
				async content(event, trigger, player) {
					const target = trigger.targets[0];
					if (target.canUse({ name: "juedou", isCard: true, storage: { cangxingzhan_yzs_use: true } }, player, false)) {
						await target.useCard({ name: "juedou", isCard: true, storage: { cangxingzhan_yzs_use: true } }, player, false);
					}
					if (player.hasHistory("sourceDamage", (evt) => {
						return evt.card && evt.card.storage?.cangxingzhan_yzs_use;
					})) {
						player.addTempSkill("cangxingzhan_yzs_ban");
					}
				},
			},
		},
		nobracket: true,
		audio: "cangyao_yzs",
		enable: "phaseUse",
		filter(event, player) {
			if (player.hasSkill("cangxingzhan_yzs_ban")) return false;
			if (!player.countCards("h")) return false;
			return true;
		},
		filterCard(card) {
			return get.name(card) == "sha";
		},
		position: "h",
		viewAs: {
			name: "guohe",
			storage: { cangxingzhan_yzs: true }
		},
		viewAsFilter(player) {
			if (player.hasSkill("cangxingzhan_yzs_ban")) return false;
			if (!player.countCards("h", { name: "sha" })) {
				return false;
			}
		},
		prompt: "将【杀】当做【过河拆桥】使用",
		check(card) {
			const player = get.player();
			const spare = player.countCards("h", "sha") - 1;
			if (spare <= 0 && player.hp <= 2) return 0;
			return (spare > 0 ? 7 : 4) - get.value(card, player);
		},
		ai: {
			wuxie: (target, card, player, viewer, status) => {
				if (
					!target.countCards("hej") ||
					status * get.attitude(viewer, player._trueMe || player) > 0 ||
					(target.hp > 2 &&
						!target.hasCard(i => {
							let val = get.value(i, target),
								subtypes = get.subtypes(i);
							if (val < 8 && target.hp < 2 && !subtypes.includes("equip2") && !subtypes.includes("equip5")) {
								return false;
							}
							return val > 3 + Math.min(5, target.hp);
						}, "e") &&
						target.countCards("h") * _status.event.getRand("guohe_wuxie") > 1.57)
				) {
					return 0;
				}
			},
			basic: {
				order: 9,
				useful: (card, i) => 10 / (3 + i),
				value: (card, player) => {
					let max = 0;
					game.countPlayer(cur => {
						max = Math.max(max, lib.card.guohe.ai.result.target(player, cur) * get.attitude(player, cur));
					});
					if (max <= 0) {
						return 5;
					}
					return 0.42 * max;
				},
			},
			yingbian(card, player, targets, viewer) {
				if (get.attitude(viewer, player) <= 0) {
					return 0;
				}
				if (
					game.hasPlayer(function (current) {
						return !targets.includes(current) && lib.filter.targetEnabled2(card, player, current) && get.effect(current, card, player, player) > 0;
					})
				) {
					return 6;
				}
				return 0;
			},
			result: {
				target(player, target) {
					const att = get.attitude(player, target);
					const hs = target.getDiscardableCards(player, "h");
					const es = target.getDiscardableCards(player, "e");
					const js = target.getDiscardableCards(player, "j");
					if (att < 0 && player.countCards("h", "sha") <= 1 && player.hp <= 2) return 0;
					if (!hs.length && !es.length && !js.length) {
						return 0;
					}
					if (att > 0) {
						if (
							js.some(card => {
								const cardj = card.viewAs ? { name: card.viewAs } : card;
								if (cardj.name === "xumou_jsrg") {
									return false;
								}
								return get.effect(target, cardj, target, player) < 0;
							})
						) {
							return 3;
						}
						if (target.isDamaged() && es.some(card => card.name === "baiyin") && get.recoverEffect(target, player, player) > 0) {
							if (target.hp === 1 && !target.hujia) {
								return 1.6;
							}
						}
						if (
							es.some(card => {
								return get.value(card, target) < 0;
							})
						) {
							return 1;
						}
						return -1.5;
					} else {
						const noh = hs.length === 0 || target.hasSkillTag("noh");
						const noe = es.length === 0 || target.hasSkillTag("noe");
						const noe2 =
							noe ||
							!es.some(card => {
								return get.value(card, target) > 0;
							});
						const noj =
							js.length === 0 ||
							!js.some(card => {
								const cardj = card.viewAs ? { name: card.viewAs } : card;
								if (cardj.name === "xumou_jsrg") {
									return true;
								}
								return get.effect(target, cardj, target, player) < 0;
							});
						if (noh && noe2 && noj) {
							return 1.5;
						}
						return -1.5;
					}
				},
			},
			tag: {
				loseCard: 1,
				discard: 1,
			},
		},
	},
	//王千
	xuansi_yzs: {
		locked: true,
		priority: 3,
		trigger: {
			player: "phaseZhunbei"
		},
		audio: "ext:一中杀/audio/skill:5",
		filter(event, player) {
			return !game.players.some(cur => cur.name == "QianmianDoll_yzs" && cur._source == player)
		},
		async cost(event, trigger, player) {
			event.result = await player.chooseTarget()
				.set("filterTarget", function (card, player, target) {
					return true
				})
				.set("ai", function (target) {
					const player = get.player();
					return target === player ? 6 : 1 - Math.sign(get.attitude(player, target.getNext()));
				})
				.set("prompt", "悬丝")
				.set("prompt2", `在目标角色下家召唤“${get.poptip("QianmianDoll_yzs")}”`)
				.setHiddenSkill(event.name.slice(0, -5))
				.forResult();
		},
		async content(event, trigger, player) {
			const pos = event.targets[0];
			await player.turnOver();
			game.broadcastAll(() => {
				var video = game.yzs_createEffectMedia("VIDEO");
				video.className = "anime";
				Object.assign(video, {
					src: lib.assetURL + "/extension/一中杀/image/background/xuansi_yzs.MP4",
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
			await player.yzs_addPlayerOL(pos, "QianmianDoll_yzs", null, true, { isControl: true, noCheckResult: true })
		},
	},
	tianmou_yzs: {
		priority: -1,
		trigger: {
			global: "useCard",
		},
		audio: "ext:一中杀/audio/skill:7",
		filter(event, player) {
			if (event.player == player) return false;
			if (get.type(event.card) != "basic" && get.type(event.card) != "trick") return false;
			if (!player.hasCard((card) => player.canRecast(card), "h")) return false;
			if (!event.targets?.length) return false;
			return true;
		},
		async cost(event, trigger, player) {
			event.result = await player.chooseCard({
				prompt: `你可重铸1张牌名为【${get.translation(get.name(trigger.card))}】的手牌`,
				selectCard: 1,
				filterCard: (card, player2) => player2.canRecast(card) && get.name(card, player2) == get.event().cardname,
				position: "h"
			})
				.set("ai", (card) => {
					let value = 6 - get.value(card);
					const name = get.event().cardname
					if (get.name(card) == name) value += 3;
					return value;
				})
				.set("cardname", get.name(trigger.card))
				.forResult();
		},
		async content(event, trigger, player) {
			const { cards } = event;
			let num = 1;
			let next = false;
			await player.recast(cards);
			let result2 = player.hasCard((card) => player.canRecast(card), "h") ? await player.chooseCard({
				prompt: `你可重铸1张点数为 ${get.number(trigger.card)} 的手牌`,
				selectCard: 1,
				filterCard: (card, player2) => player2.canRecast(card) && get.number(card, player2) == get.event().number,
				position: "h"
			})
				.set("ai", (card) => {
					let value = 6 - get.value(card);
					const number = get.event().number
					if (get.number(card) == number) value += 3;
					return value;
				})
				.set("number", get.number(trigger.card))
				.forResult() : { bool: false };
			if (result2?.bool && result2.cards?.length) {
				next = true;
				num++;
				await player.recast(result2.cards)
			}
			if (next) {
				let result3 = player.hasCard((card) => player.canRecast(card), "h") ? await player.chooseCard({
					prompt: `你可重铸1张花色为 ${get.translation(get.suit(trigger.card))} 的手牌`,
					selectCard: 1,
					filterCard: (card, player2) => player2.canRecast(card) && get.suit(card, player2) == get.event().suit,
					position: "h"
				})
					.set("ai", (card) => {
						let value = 6 - get.value(card);
						const suit = get.event().suit
						if (get.suit(card) == suit) value += 3;
						return value;
					})
					.set("suit", get.suit(trigger.card))
					.forResult() : { bool: false };
				if (result3?.bool && result3.cards?.length) {
					next = true;
					num++;
					await player.recast(result3.cards)
				}
			}
			if (num > 0) {
				num--;
				if (game.hasPlayer(target => {
					if (target.hasSkill("hidden_yzs")) return false;
					return target.countDiscardableCards(player, "h")
				})) {
					let result = await player.chooseTarget("弃置任意角色1张手牌", true)
						.set("filterTarget", (card, player, target) => {
							if (target.hasSkill("hidden_yzs")) return false;
							return target.countDiscardableCards(player, "h")
						})
						.set("ai", target => {
							const player = get.player();
							return -get.attitude(player, target) * (target.countCards("h") === 1 ? 1.4 : 1);
						})
						.forResult();
					if (result?.bool) {
						if (player.name == "QianmianDoll_yzs") {
							const audioName = ["tiance_yzs_basic", "tiance_yzs_damage", "tiance_yzs_judge", "tiance_yzs_trick", "tiance_yzs"].randomGet();
							game.trySkillAudio(audioName)
						} else {
							game.trySkillAudio("tianmou_yzs")
						}
						await player.discardPlayerCard(result.targets[0], "h", true);
					}
				}
			}
			if (num > 0) {
				num--;
				const targets = game.filterPlayer(current => {
					if (trigger.targets?.includes(current)) {
						return true
					}
					return lib.filter.targetEnabled2(trigger.card, trigger.player, current);
				});
				if (targets.length) {
					let result = await player
						.chooseTarget(
							`为${get.translation(trigger.card)}增加或取消一个目标`,
							(card, player, target) => {
								return get.event().targets.includes(target);
							},
							true
						)
						.set("onChooseTarget", function () {
							const event = get.event();
							let targetx = event.targetx;
							event.targetprompt2.add(target => {
								if (!target.classList.contains("selectable")) {
									return;
								}
								if (targetx.includes(target)) return "取消";
								return "增加";
							});
						})
						.set("forced", true)
						.set("ai", target => {
							const player = get.player(),
								trigger = get.event().getTrigger(),
								eff = get.effect(target, trigger.card, trigger.player, player);
							if (trigger.targets?.includes(target)) {
								return -eff;
							}
							return eff;
						})
						.set("targetx", trigger.targets)
						.set("targets", targets)
						.forResult()
					if (result?.bool && result.targets?.length) {
						if (player.name == "QianmianDoll_yzs") {
							const audioName = ["tiance_yzs_basic", "tiance_yzs_damage", "tiance_yzs_judge", "tiance_yzs_trick", "tiance_yzs"].randomGet();
							game.trySkillAudio(audioName)
						} else {
							game.trySkillAudio("tianmou_yzs")
						}
						for (let target of result.targets) {
							player.line(target);
							if (trigger.targets.includes(target)) {
								trigger.targets.remove(target);
								game.log(target, "从", trigger.card, "的目标中移除");
							} else {
								trigger.targets.add(target);
								game.log(target, "成为", trigger.card, "的额外目标");
							}
						}
					}
				}
			}
			if (num > 0) {
				num--;
				if (player.name == "QianmianDoll_yzs") {
					const audioName = ["tiance_yzs_basic", "tiance_yzs_damage", "tiance_yzs_judge", "tiance_yzs_trick", "tiance_yzs"].randomGet();
					game.trySkillAudio(audioName)
				} else {
					game.trySkillAudio("tianmou_yzs")
				}
				await player.gain(trigger.cards, 'gain2');
			}
		},
	},
	chaoyuezhishou_yzs: {
		group: ["chaoyuezhishou_yzs_die", "chaoyuezhishou_yzs_audio"],
		subSkill: {
			die: {
				trigger: {
					player: "dieBefore",
				},
				filter(event, player) {
					return true;
				},
				priority: -2,
				forceDie: true,
				async cost(event, trigger, player) {
					event.result = await player.chooseTarget("超越之手", "你即将死亡时，可令1名其他角色翻面", false)
						.set("filterTarget", (card, player, target) => {
							return !target.hasSkill("hidden_yzs") && player != target;
						})
						.set("ai", (target) => {
							const player = get.event().player;
							if (target.isTurnedOver()) return get.attitude(player, target);
							else return -get.attitude(player, target);
						})
						.forResult()
				},
				async content(event, trigger, player) {
					if (player.name == "QianmianDoll_yzs") {
						const audioName = ["shenzhiyishou_yzs_red", "shenzhiyishou_yzs_black"].randomGet();
						game.trySkillAudio(audioName)
					} else {
						game.trySkillAudio("chaoyuezhishou_yzs_audio")
					}
					const target = event.targets[0];
					await target.turnOver();
				}
			},
			audio: {
				audio: "xuansi_yzs",
			}
		},
		nobracket: true,
		enable: "phaseUse",
		usable: 1,
		filter: function (event, player) {
			return (game.hasPlayer(function (target) {
				return lib.skill.chaoyuezhishou_yzs.filterTarget(null, player, target)
			}))
		},
		filterTarget(card, player, target) {
			if (target == player) return false;
			if (target.hasSkill("hidden_yzs")) return false;
			return Math.abs(player.countCards("h") - target.countCards("h")) <= 2;
		},
		async content(event, trigger, player) {
			const target = event.target;
			const equal = target.countCards("h") == player.countCards("h");
			let big = false;
			let small = false;
			if (!equal) {
				big = target.countCards("h") > player.countCards("h") ? target : player;
				small = target.countCards("h") > player.countCards("h") ? player : target;
			}
			if (player.name == "QianmianDoll_yzs") {
				const audioName = ["shenzhiyishou_yzs_red", "shenzhiyishou_yzs_black"].randomGet();
				game.trySkillAudio(audioName)
			} else {
				game.trySkillAudio("chaoyuezhishou_yzs_audio")
			}
			await player.swapHandcards(target);
			if (!equal && big && small) {
				let result = await big.chooseTarget(`你可<font color="#ffb1b7">恢复1点体力</font>或<font color="#adbeff">视为对 ${get.translation(small)} 使用普通【杀】</font>`)
					.set("filterTarget", (card, player, target) => {
						if (!get.event().targetx.includes(target)) return false;
						if (target == player) return true;
						return player.canUse({ name: "sha", isCard: true }, target, false, false)
					})
					.set("ai", target => {
						const player = get.event().player;
						if (target == player) return get.recoverEffect(player, player, player);
						else return get.effect(target, { name: "sha", isCard: true }, player, player);
					})
					.set("onChooseTarget", function () {
						const player = get.event().player;
						const event = get.event();
						event.targetprompt2.add(target => {
							if (!target.classList.contains("selectable")) {
								return;
							}
							if (target == player) return ["回血"];
							return ["出杀"];
						});
					})
					.set("targetx", [big, small])
					.forResult();
				if (result?.bool && result.targets?.length) {
					if (result.targets[0] == big) {
						await result.targets[0].recover()
					} else {
						await big.useCard(result.targets[0], { name: "sha", isCard: true })
					}
				}
			}
		},
		ai: {
			order: 10,
			result: {
				target(player, target) {
					const diff = player.countCards("h") - target.countCards("h");
					if (diff === 0) return 0;
					if (get.attitude(player, target) > 0) {
						const giver = diff > 0 ? player : target;
						return giver.isDamaged() && giver.hp <= 2 ? 1.5 : 0;
					}
					if (diff > 0) return player.isDamaged() && player.hp === 1 && diff === 1 ? -1 : 0;
					const retaliation = Math.max(0, get.recoverEffect(target, target, target), get.effect(player, { name: "sha" }, target, target));
					return diff + retaliation / 5;
				},
			},
		},
	},
	Qianmiankui_yzs: {
		nobracket: true,
		global: "Qianmiankui_yzs_global",
		subSkill: {
			buff: {
				charlotte: true,
				mod: {
					maxHandcardFinal: function (player, num) {
						return 4;
					},
				},
			},
			global: {
				audio: "xuansi_yzs",
				enable: "phaseUse",
				usable: 1,
				filter(event, player) {
					if (!["WangQian_yzs", "QianmianDoll_yzs"].includes(player.name)) return false;
					return (game.hasPlayer(function (target) {
						return lib.skill.Qianmiankui_yzs_global.filterTarget(null, player, target)
					}))
				},
				prompt: `<font color="#ffb1b7">“王千”</font>或<font color="#adbeff">“千面傀儡”</font>的出牌阶段限1次：其可令二者之一失去1点体力，然后令二者之一：摸2张牌、本回合手牌上限视为4。`,
				filterTarget: function (card, player, target) {
					if (!["WangQian_yzs", "QianmianDoll_yzs"].includes(target.name)) return false;
					return true;
				},
				selectTarget: 1,
				ai: {
					order: 7,
					result: {
						target(player, target) {
							if (target.hp <= 1) return 0;
							return target.hp - 1 + (target.name === "QianmianDoll_yzs" ? 0.5 : 0);
						},
					},
				},
				async content(event, trigger, player) {
					const target = event.target;
					await target.loseHp();
					let targets = game.filterPlayer(target => lib.skill.Qianmiankui_yzs_global.filterTarget(null, player, target))
					let result = await player.chooseTarget(`你令 ${get.translation(targets)} 其中之一摸2张牌、本回合手牌上限视为4`)
						.set("filterTarget", (card, player, target) => {
							return get.event().targets.includes(target)
						})
						.set("ai", target => {
							const player = get.event().player;
							return get.attitude(player, target) * (1 + Math.max(0, 4 - target.countCards("h")) / 4 + Number(target === player));
						})
						.set('targets', targets)
						.forResult();
					if (result?.bool && result?.targets?.length) {
						await result.targets[0].draw(2);
						await result.targets[0].addTempSkill("Qianmiankui_yzs_buff");
					}
				},
			},
		},
		banned: ["lisu", "sp_xiahoudun", "xushao", "jsrg_xushao", "zhoutai", "old_zhoutai", "shixie", "xin_zhoutai", "dc_shixie", "old_shixie"],
		bannedType: ["Charlotte", "主公技", "觉醒技", "限定技", "隐匿技", "使命技", "锁定技", "转换技", "蓄力技", "蓄能技", "连招技"],
		priority: 6,
		audio: "tiance_yzs",
		trigger: {
			player: "phaseBegin",
			global: "addPlayerAfter",
		},
		filter(event, player) {
			if (event.name == "addPlayer") {
				if (!event.result?.target || event.result.target != player) return false;
			}
			return game.hasPlayer(current => {
				if (current == player) return false;
				if (current.hasSkill("hidden_yzs")) return false;
				return (
					current.getSkills(null, false, false).filter(skill => {
						let info = get.info(skill);
						if (!info || info.charlotte || get.skillInfoTranslation(skill, current).length == 0) {
							return false;
						}
						const categories = get.skillCategoriesOf(skill, player);
						return !categories.some(type => lib.skill.Qianmiankui_yzs.bannedType.includes(type)) && !player.hasSkill(skill);
					}).length > 0
				);
			});
		},
		async cost(event, trigger, player) {
			event.result = { bool: false };
			const targets = game.filterPlayer(current => {
				if (current.hasSkill("hidden_yzs")) return false;
				return (
					current.getSkills(null, false, false).filter(skill => {
						let info = get.info(skill);
						if (!info || info.charlotte || get.skillInfoTranslation(skill, current).length == 0) {
							return false;
						}
						const categories = get.skillCategoriesOf(skill, player);
						return !categories.some(type => lib.skill.Qianmiankui_yzs.bannedType.includes(type)) && !player.hasSkill(skill);
					}).length > 0
				);
			});
			if (!targets?.length) {
				return;
			}
			const result = await player
				.chooseTarget("千面傀：选择其他角色的1个通常技，你复制之至你下一回合开始或死亡", (card, player, target) => {
					return get.event().targets.includes(target);
				})
				.set("targets", targets)
				.set("ai", target => {
					const player = get.player();
					const skills = target.getSkills(null, false, false).filter(id => {
						const info = get.info(id);
						return info && !info.charlotte && !player.hasSkill(id) && get.skillInfoTranslation(id, target).length &&
							!get.skillCategoriesOf(id, player).some(type => lib.skill.Qianmiankui_yzs.bannedType.includes(type));
					});
					return Math.max(0, ...skills.map(id => get.skillRank(id, _status.currentPhase === player ? "in" : "out")));
				})
				.forResult();
			if (!result?.bool) {
				return;
			}
			const target = result.targets[0];
			player.line(target);
			const skills = target.getSkills(null, false, false).filter(skill => {
				let info = get.info(skill);
				if (!info || info.charlotte || get.skillInfoTranslation(skill, target).length == 0) {
					return false;
				}
				const categories = get.skillCategoriesOf(skill, player);
				return !categories.some(type => lib.skill.Qianmiankui_yzs.bannedType.includes(type)) && !player.hasSkill(skill);
			});
			if (!skills?.length) {
				return;
			}
			const result2 =
				skills.length > 1
					? await player.chooseButton([`你复制 ${get.translation(target)} 的一个通常技至你下一回合开始或死亡`, [skills, "skill"]], true)
						.set("ai", button => get.skillRank(button.link, _status.currentPhase === get.player() ? "in" : "out")).forResult()
					: {
						bool: true,
						links: skills,
					};
			if (result2?.bool) {
				event.result = { bool: true, cost_data: result2.links[0] }
			}
		},
		async content(event, trigger, player) {
			const skill = event.cost_data;
			player.addTempSkill(skill, { player: ["phaseBegin", "dieAfter"] });
		},
	},
	//伏黑甚尔
	ziqi_yzs: {
		group: ["ziqi_yzs_lebu"],
		subSkill: {
			lebu: {
				trigger: {
					global: "phaseBefore",
					player: ["enterGame", "phaseUseEnd"]
				},
				audio: "ext:一中杀/audio/skill:2",
				priority: -2,
				forced: true,
				filter(event, player) {
					if (player.countCards("h", card => player.canAddJudge({ name: "lebu", cards: [card] })) <= 0) return false;
					if (event.name == "phaseUse") return true;
					return event.name != "phase" || game.phaseNumber == 0
				},
				async content(event, trigger, player) {
					if (player.countCards("h", card => player.canAddJudge({ name: "lebu", cards: [card] })) <= 0) return;
					var next = player.chooseToUse(true);
					next.set("openskilldialog", "自弃：你将1张手牌当做【乐不思蜀】对自己使用");
					next.set("norestore", true);
					next.set("_backupevent", "ziqi_yzs_backup");
					next.set("custom", {
						add: {},
						replace: { window: function () { } },
					});
					next.backup("ziqi_yzs_backup");
					next.set("addCount", false);
					await next;
				}
			},
			backup: {
				locked: false,
				viewAs: {
					name: "lebu",
				},
				log: false,
				position: "h",
				filterCard(card, player, event) {
					return get.itemtype(card) == "card" && player.canAddJudge({
						name: lib.skill.ziqi_yzs_backup.viewAs.name,
						cards: [card]
					});
				},
				selectTarget: -1,
				filterTarget(card, player, target) {
					return player == target;
				},
				check(card) {
					return 9 - get.value(card);
				},
				ai: {
					result: {
						target(player, target) {
							let res = lib.card.lebu.ai.result.target(player, target);
							if (player.countCards("h", "sha") >= player.hp) {
								res++;
							}
							if (target.isDamaged()) {
								return res + 2 * Math.abs(get.recoverEffect(target, player, target));
							}
							return res;
						},
						ignoreStatus: true,
					},
					order(item, player) {
						if (player.hp > 1 && player.countCards("j")) {
							return 0;
						}
						return 12;
					},
					effect: {
						target(card, player, target) {
							if (target.isPhaseUsing() && typeof card === "object" && get.type(card, null, target) === "delay" && !target.countCards("j")) {
								let shas =
									target.getCards("s", i => {
										if (card === i || (card.cards && card.cards.includes(i))) {
											return false;
										}
										return get.name(i, target) === "sha" && target.getUseValue(i) > 0;
									}) - target.getCardUsable("sha");
								if (shas > 0) {
									return [1, 1.5 * shas];
								}
							}
						},
					},
					basic: {
						order: 1,
						useful(card, i) {
							let player = _status.event.player;
							if (_status.event.isPhaseUsing()) {
								return game.hasPlayer(cur => {
									return cur !== player && lib.filter.judge(card, player, cur) && get.effect(cur, card, player, player) > 0;
								})
									? 4.2
									: 1;
							}
							return 1.3;
						},
						value: 8,
					},
					tag: {
						skip: "phaseUse",
					},
				},
			},
			fuhei: {
				priority: 214,
				forced: true,
				popup:false,
				trigger: {
					source:"damageBegin1"
				},
				filter(event, player) {
					return get.translation(player.name).includes("伏黑甚尔")&&!player.countMark("ziqi_yzs_fuhei") && get.translation(event.player.name).includes("伏黑惠") && event.num >= event.player.hp;
				},
				async content(event, trigger, player) {
					player.addMark("ziqi_yzs_fuhei");
					trigger.cancel();
					player.chat("你...叫什么名字？")
					await new Promise(r => setTimeout(r, 2000))
					trigger.player.chat("伏黑...")
					await new Promise(r => setTimeout(r, 2000))
					player.chat("不叫禅院啊...那就好")
					await new Promise(r => setTimeout(r, 1000))
					await player.useCard({ name: "sha", isCard: true }, player);
				}
			},
		},
		init: function (player, skill) {
			player.addSkill("ziqi_yzs_fuhei");
		},
		locked: true,
		priority: 11,
		mod: {
			cardname(card, player, name) {
				if (player.isTempBanned("ziqi_yzs")) return;
				if (get.color(card) == "black" && card.name == "sha") return "jiedao";
			},
		},
		audio: "ext:一中杀/audio/skill:3",
		trigger: {
			player: "damageBefore",
			source: "damageBefore",
		},
		forced: true,
		popup: false,
		async content(event, trigger, player) {
			if (_status.currentPhase == player) {
				game.trySkillAudio("ziqi_yzs")
			}
			await player.draw();
			player.tempBanSkill("ziqi_yzs")
		}
	},
	//管郡
	newLife_yzs: {
		group: ["newLife_yzs_renew"],
		subSkill: {
			renew: {
				trigger: {
					global: "roundStart",
				},
				async content(event, trigger, player) {
					player.setMark("newLife_yzs_renew", 1, false);
				},
				nopop: true,
				charlotte: true,
				priority: 0.929,
				silent: true,
				popup: false,
				forced: true,
			},
			item1: {
				charlotte: true,
				locked: true,
				mod: {
					maxHandcard(player, num) {
						return num + 4;
					},
				},
			},
			item2: {
				charlotte: true,
				locked: true,
				popup: false,
				priority: 2,
				forced: true,
				trigger: {
					global: "phaseDrawBegin2",
				},
				filter(event, player) {
					if (event.numFixed) return false;
					if (event.player == player) return true;
					if (["GuanjunServant_yzs1", "GuanjunServant_yzs2", "GuanjunServant_yzs3"].includes(event.player.name) && event.player._source == player) return true;
					return false;;
				},
				async content(event, trigger, player) {
					if (player.name == "Guanjun_yzs") {
						game.trySkillAudio("newLife_yzs")
					} else {
						game.trySkillAudio("Guanjun_Chimera_yzs")
					}
					trigger.num++;
				},
				ai: {
					threaten: 1.3,
				},
			},
			item3: {
				charlotte: true,
				locked: true,
				enable: "phaseUse",
				filter(event, player) {
					if (!player.countMark("newLife_yzs_renew") && (!player._source || !player._source.countMark("newLife_yzs_renew"))) return false;
					const owner = get.itemtype(player._source) == "player" ? player._source : player;
					const players = game.filterPlayer(cur => cur._source == owner && ["GuanjunServant_yzs1", "GuanjunServant_yzs2", "GuanjunServant_yzs3", "newLifeChimera_yzs", "newLifeChimera_yzs1"].includes(cur.name));
					if (players.length < 2) return false;
					let num = 0;
					players.every(p => num += p.countCards("h"))
					if (num < 5) return false;
					return true;
				},
				prompt: `出牌阶段，你可将X名手牌总数为N的“${get.poptip("GuanjunServant_yzs")}”或“奇美拉”融合为新的“奇美拉”，融合所用的手牌作为新的“奇美拉”的初始手牌（X≥2，N≥5）。然后你移动此“奇美拉”至任意座次。`,
				filterTarget(card, player, target) {
					const owner = get.itemtype(player._source) == "player" ? player._source : player;
					if (target._source != owner) return false;
					if (game.players.some(cur => ["newLifeChimera_yzs", "newLifeChimera_yzs1"].includes(cur.name)) && (!ui.selected.targets || !ui.selected.targets.some(cur => ["newLifeChimera_yzs", "newLifeChimera_yzs1"].includes(cur.name)))) return ["newLifeChimera_yzs", "newLifeChimera_yzs1"].includes(target.name)
					return ["GuanjunServant_yzs1", "GuanjunServant_yzs2", "GuanjunServant_yzs3"].includes(target.name)
				},
				ai: {
					order: 7,
					result: {
						player(player, target) {
							if (!target) return 0;
							const chosen = ui.selected.targets;
							const total = chosen.reduce((sum, t) => sum + t.countCards("h"), 0);
							if (chosen.length >= 2 && total >= 5 && (total + chosen.length >= 12 || chosen.length >= 4)) return 0;
							return 1 + target.countCards("h") + Number(target.hp <= 1);
						},
					},
				},
				selectTarget: [2, Infinity],
				filterOk() {
					if (!ui.selected.targets || ui.selected.targets.length < 2) return false;
					let num = 0;
					ui.selected.targets.every(cur => num += cur.countCards("h"));
					return num >= 5;
				},
				multitarget: true,
				multiline: true,
				line: "thunder",
				async content(event, trigger, player) {
					if (player.name == "Guanjun_yzs") {
						game.trySkillAudio("PinkAnesthesia_yzs")
					} else {
						game.trySkillAudio("Guanjun_Chimera_yzs")
					}
					if (player.countMark("newLife_yzs_renew")) {
						player.clearMark("newLife_yzs_renew", false)
					} else if (player?._source?.countMark?.("newLife_yzs_renew")) {
						player._source.clearMark("newLife_yzs_renew", false)
					}
					let sum = 0;
					let num = 0;
					let cards = [];
					for (let target of event.targets) {
						sum += 1;
						num += target.countCards("h")
						cards.addArray(target.getCards("h"))
					}
					let name = num + sum >= 12 ? "newLifeChimera_yzs1" : "newLifeChimera_yzs"
					let result = await player.yzs_addPlayerOL(player, name, null, true, { startCards: 0, isControl: true, noCheckResult: true, noDieAfter: true, noDieAfter2: true }).forResult()
					if (!result?.target) return;
					const Chimera = result.target;
					Chimera.setMark("Guanjun_Chimera_yzs", sum, false);
					if (player.hasSkill("newLife_yzs_item4") || player._source?.hasSkill?.("newLife_yzs_item4")) {
						Chimera.playEffectOL(lib.skill.Sacrifice_yzs.Effect);
						Chimera.addSkill(["newLife_yzs", "PinkAnesthesia_yzs", "mixiang_yzs", "CharmingCommand_yzs", "newLife_yzs_item1", "newLife_yzs_item2", "newLife_yzs_item3", "newLife_yzs_item4"])
					}
					Chimera.maxHp = Math.min(sum + 1, 5);
					Chimera.hp = Chimera.maxHp
					Chimera.update();
					Chimera.directgain(cards);
					for (let target of event.targets) {
						await target.yzs_removePlayerOL();
					}
					let result2 = await player.chooseTarget()
						.set("filterTarget", function (card, player, target) {
							return true
						})
						.set("ai", function (target) {
							const player = get.player();
							if (target === _status.currentPhase) return 8;
							return target === player ? 5 : 1 - Math.sign(get.attitude(player, target.getNext()));
						})
						.set("prompt", "新生！")
						.set("prompt2", `移动此“奇美拉”至任意角色的下家`)
						.setHiddenSkill(event.name.slice(0, -5))
						.forResult();
					if (result2?.targets?.length) {
						const pos = result2.targets[0];
						if (pos == Chimera || pos.getNext() == Chimera) return;
						game.broadcastAll(
							function (Chimera, pos) {
								while (pos.getNext() != Chimera) {
									game.swapSeat(Chimera, Chimera.getNext());
								}
							},
							Chimera,
							pos
						);
					}
				}
			},
			item4: {
				charlotte: true,
				locked: true,
			}
		},
		locked: true,
		nobracket: true,
		audio: "ext:一中杀/audio/skill:6",
		trigger: {
			source: "die",
		},
		priority: 2,
		preHidden: true,
		forced: true,
		filter(event) {
			return true
		},
		async content(event, trigger, player) {
			event.togain = trigger.player.getCards("h");
			await player.gain(event.togain, trigger.player, "giveAuto", "bySelf");
			await player.recover();
			player.addMark("newLife_yzs", 1, false);
			const num = player.countMark("newLife_yzs");
			if (num == 1) {
				player.addSkill("newLife_yzs_item1")
			} else if (num == 2) {
				player.addSkill("newLife_yzs_item2")
			} else if (num == 3) {
				player.addSkill("newLife_yzs_item3")
			} else if (num == 4) {
				player.addSkill("newLife_yzs_item4");
				const players = game.filterPlayer(cur => cur._source == player && ["newLifeChimera_yzs", "newLifeChimera_yzs1"].includes(cur.name));
				for (let target of players) {
					target.playEffectOL(lib.skill.Sacrifice_yzs.Effect);
					target.addSkill(["newLife_yzs", "PinkAnesthesia_yzs", "mixiang_yzs", "CharmingCommand_yzs", "newLife_yzs_item1", "newLife_yzs_item2", "newLife_yzs_item3", "newLife_yzs_item4"])
				}
			}
		},
	},
	PinkAnesthesia_yzs: {
		locked: true,
		audio: "ext:一中杀/audio/skill:6",
		nobracket: true,
		enable: "phaseUse",
		filterCard: true,
		selectCard: [0, Infinity],
		allowChooseAll: true,
		discard: false,
		lose: false,
		delay: 0,
		prompt: `选择 1 名角色，在其下家召唤 1 名“${get.poptip("GuanjunServant_yzs")}”并给予“仆从”任意张手牌，然后结束本阶段并可对“仆从”发动${get.poptip("CharmingCommand_yzs")}。<br>
若给出牌数≥3，“仆从”获得${get.poptip("mixiang_yzs")}且无视非指向性伤害。`,
		filterTarget(card, player, target) {
			return true
		},
		check(card) {
			const player = get.player();
			if (ui.selected.cards.length >= 3) return 0;
			const expendable = player.countCards("h", c => get.value(c, player) < 6);
			if (expendable < 3 || player.countCards("h") <= 3) return 0;
			return 6 - get.value(card, player);
		},
		async content(event, trigger, player) {
			let name = "GuanjunServant_yzs" + (Math.floor(3 * Math.random()) + 1)
			let result = await player.yzs_addPlayerOL(event.target, name, null, true, { startCards: 0, isControl: true, noCheckResult: true,noDieAfter:true,noDieAfter2:true }).forResult()
			if (!result?.target) return;
			const evt = event.getParent("phaseUse", true);
			if (evt?.player == player) {
				evt.skipped = true;
			}
			if (event.cards.length >= 3) {
				result.target.addSkill(["mixiang_yzs", "ciyuanzhimen_yzs_summon_damage"])
			}
			await player.give(event.cards, result.target);
			if (!result.target?.isIn() || !player.countCards("h")) return;
			let result2 = await player.chooseCardTarget()
				.set("prompt", `你可对“仆从”发动${get.poptip("CharmingCommand_yzs")}<br><small>你正面向上给予其1张黑色手牌，然后其选择：<br>
	①：${get.poptip("sing_yzs")}1：摸1张牌，然后失去本吟唱。②：吟唱1：被你杀死。`)
				.set("position", "h")
				.set("filterTarget", (card, player, target) => {
					return get.event().target == target
				})
				.set("filterCard", (card, player, target) => {
					return get.color(card, player) == "black"
				})
				.set("ai1", card => 7 - get.value(card, get.player()))
				.set("ai2", target => {
					return 1
				})
				.set('target', result.target)
				.forResult();
			if (result2?.bool && result2.targets?.length && result2?.cards?.length) {
				let next = player.useSkill("CharmingCommand_yzs");
				next.cards = result2.cards;
				next.targets = result2.targets;
				await next;
			}
		},
		ai: {
			order(skill, player) {
				// 召唤会结束出牌阶段，先打出其他有价值的牌。
				return 0.5;
			},
			result: {
				player(player, target) {
					return target === player ? 4 : 1;
				},
			},
			effect: {
				target_use(card, player, target) {
					if (player == target && get.type(card) == "equip") {
						if (player.countCards("e", { subtype: get.subtype(card) })) {
							const players = game.filterPlayer();
							for (let i = 0; i < players.length; i++) {
								if (players[i] != player && get.attitude(player, players[i]) > 0) {
									return 0;
								}
							}
						}
					}
				},
			},
			threaten: 0.8,
		},
	},
	CharmingCommand_yzs: {
		nobracket: true,
		audio: "ext:一中杀/audio/skill:7",
		enable: "phaseUse",
		usable: 1,
		filter: (event, player) => {
			return game.hasPlayer((current) => current != player && !current.hasSkill("hidden_yzs")) && player.hasCard((card) => get.color(card, player), "h");
		},
		filterCard: {
			color: "black"
		},
		filterTarget: function (card, player, target) {
			if (target.hasSkill("hidden_yzs")) return false;
			return player != target;
		},
		discard: false,
		lose: false,
		delay: false,
		position: "h",
		check: (card) => {
			return 6 - get.value(card);
		},
		async content(event, trigger, player) {
			const { cards: cards2, target } = event;
			await player.give(cards2, target, true);
			let result = await target.chooseButton([
				"魅惑指令：请选择一项",
				[
					[
						["draw", `吟唱1：摸1张牌，然后失去本吟唱`],
						["die", `吟唱1：被 ${get.translation(player)} 杀死`],
					],
					"textbutton",
				],
			])
				.set("forced", true)
				.set("selectButton", 1)
				.set("filterButton", function (button) {
					return true;
				})
				.set("target", player)
				.set("ai", (button) => {
					const player = get.event().player;
					const target = get.event().target;
					if (button.link == "draw") {
						return 4;
					} else {
						if (player._source === target && target.hasSkill("newLife_yzs") && !player.hasSkill("Guanjun_Chimera_yzs")) {
							return target.countMark("newLife_yzs") < 4 || target.isDamaged() ? 6 : 0;
						}
						return 0;
					}
				})
				.forResult();
			if (result?.bool && result?.links?.length) {
				if (result.links[0] == "draw") {
					await target.yzs_setCountDown({
						num: 1,
						repeatNum: 1,
						once: true,
						command: {
							async todo(player) {
								await player.draw()
							},
							list: [target],
						},
						value(item, player) {
							return 1;
						},
						name: "CharmingCommand_yzs",
						prompt: `摸1张牌，然后失去本吟唱`,
						skill: "CharmingCommand_yzs"
					});
				} else {
					await target.yzs_setCountDown({
						num: 1,
						repeatNum: 1,
						command: {
							async todo(player, source) {
								await player.die({ source: source })
							},
							list: [target, player],
						},
						value(item, player) {
							return 0.1;
						},
						name: "CharmingCommand_yzs",
						prompt: `被 ${get.translation(player)} 杀死`,
						skill: "CharmingCommand_yzs"
					});
				}
			}
		},
		ai: {
			combo: "PinkAnesthesia_yzs",
			order: 5,
			result: {
				target(player, target) {
					if (target._source === player && player.hasSkill("newLife_yzs") && !target.hasSkill("Guanjun_Chimera_yzs")) return 4;
					if (get.attitude(player, target) <= 0 || target.hasSkillTag("nogain")) return 0;
					return 1 + Math.max(0, 3 - target.countCards("h"));
				},
			},
		},
	},
	Guanjun_servant_yzs: {
		locked: true,
		forced: true,
		popup: false,
		priority: 333,
		trigger: {
			player: ["phaseUseBefore", "phaseDiscardBefore"]
		},
		async content(event, trigger, player) {
			trigger.cancel();
		}
	},
	Guanjun_Chimera_yzs: {
		group: ["Guanjun_Chimera_yzs_draw"],
		subSkill: {
			draw: {
				forced: true,
				audio: "Guanjun_Chimera_yzs",
				trigger: {
					player: "phaseDrawBegin2",
				},
				priority: 331,
				filter(event, player) {
					return !event.numFixed;
				},
				async content(event, trigger, player) {
					trigger.num = player.countMark("Guanjun_Chimera_yzs");
					trigger.numFixed = true;
				},
			},
		},
		locked: true,
		audio: "ext:一中杀/audio/skill:4",
		nobracket: true,
		priority: 3,
		trigger: {
			global: "damageBegin4",
		},
		marktext: "融合",
		intro: {
			content: "当前融合数为：#",
		},
		prompt2: `锁定技：你可替“淫欲囚医-管郡”承受伤害。`,
		frequent: true,
		check(event, player) {
			if (player._source && player._source !== event.player) return false;
			const lethal = event.num >= event.player.hp + (event.player.hujia || 0);
			return lethal || (player.hp + (player.hujia || 0) > event.num && player.hp >= event.player.hp);
		},
		filter(event, player) {
			return event.player.name == "Guanjun_yzs"
		},
		async content(event, trigger, player) {
			trigger.player = player;
		}
	},
	//白蛇
	choudie_yzs: {
		subSkill: {
			disc: {
				nopop: true,
				charlotte: true,
				enable: "phaseUse",
				filter(event, player) {
					if (!player.storage.choudie_yzs) return false;
					const cards = player.storage.choudie_yzs;
					return cards.length;
				},
				ai: {
					order: 3,
					result: { player: 1 },
				},
				chooseButton: {
					dialog(event, player) {
						const list = player.storage.choudie_yzs;
						let cards = [];
						for (var i = 0; i < list.length; i++) {
							var cardname = "huashen_card_" + list[i];
							cards.push(game.createCard(cardname, "", ""));
						}
						return ui.create.dialog(`你可移去任意张【碟】以检索等量张锦囊牌`, cards);
					},
					select: [1, Infinity],
					filter(button, player) {
						return true;
					},
					check(button) {
						const player = get.player();
						const name = button.link.name.slice("huashen_card_".length);
						const skills = lib.skill.choudie_yzs.getSkills([name], player, true);
						const rank = Math.max(0, ...skills.map(id => get.skillRank(id, "in")));
						return (player.countCards("h") < 2 ? 2 : 1.25) - rank - ui.selected.buttons.length * 0.5;
					},
					backup(links, player) {
						return {
							filterCard: () => false,
							selectCard: -1,
							cards: links,
							async content(event, trigger, player) {
								const cards = lib.skill.choudie_yzs_disc_backup.cards;
								player.$throw(cards);
								let num = cards.length;
								let list = [];
								for (var i = 0; i < cards.length; i++) {
									list.push(cards[i].name.slice(13))
								}
								lib.skill.choudie_yzs.removeVisitors(list, player);
								var func = function (card) {
									return get.type2(card, false) == "trick"
								};
								let gains = [];
								while (num--) {
									let card = get.cardPile2(func)
									if (card) {
										await player.gain(card, "gain2");
									} else {
										break;
									}
								}
							},
						}
					}
				},
			},
			targeted: {
				charlotte: true,
				onremove: true,
			}
		},
		locked: true,
		banned: ["lisu", "sp_xiahoudun", "xushao", "jsrg_xushao", "zhoutai", "old_zhoutai", "shixie", "xin_zhoutai", "dc_shixie", "old_shixie"],
		bannedType: ["Charlotte", "主公技", "觉醒技", "限定技", "隐匿技", "使命技", "锁定技", "转换技", "蓄力技", "蓄能技", "连招技"],
		getSkills(characters2, player, includeOwned = false) {
			let skills2 = [];
			for (let name of characters2) {
				if (Array.isArray(get.character(name).skills)) {
					for (let skill of get.character(name).skills) {
						const categories = get.skillCategoriesOf(skill, player);
						if (categories.some(type => lib.skill.choudie_yzs.bannedType.includes(type)) || (!includeOwned && player.hasSkill(skill))) continue;
						let info = get.info(skill);
						if (info && (!info.unique || info.gainable)) {
							skills2.add(skill);
						}
					}
				}
			}
			return skills2;
		},
		addVisitors(characters2, player) {
			player.addSkillBlocker("choudie_yzs");
			game.log(player, "将", characters2.length, "张人物牌暗置为", "#g“碟”");
			game.broadcastAll(
				function (player2, characters3) {
					player2.tempname.addArray(characters3);
					const cards = characters3.map(function (name) {
						let cardname = "huashen_card_" + name;
						lib.card[cardname] = {
							fullimage: true,
							image: "character:" + name
						};
						lib.translate[cardname] = get.rawName2(name);
						return game.createCard(cardname, " ", " ");
					});
					player2.$draw(player2.isUnderControl(true) ? cards : cards.length, "nobroadcast");
				},
				player,
				characters2
			);
			player.markAuto("choudie_yzs", characters2);
			let storage = player.getStorage("choudie_yzs");
			let skills2 = lib.skill.choudie_yzs.getSkills(storage, player);
			player.addInvisibleSkill(skills2);
		},
		removeVisitors(characters2, player) {
			let skills2 = lib.skill.choudie_yzs.getSkills(characters2, player);
			let characters22 = player.getStorage("choudie_yzs").slice(0);
			characters22.removeArray(characters2);
			skills2.removeArray(lib.skill.choudie_yzs.getSkills(characters22, player));
			if (Array.isArray(player.tempname)) {
				game.broadcastAll((player2, characters3) => player2.tempname.removeArray(characters3), player, characters2);
			}
			player.unmarkAuto("choudie_yzs", characters2);
			_status.characterlist.addArray(characters2);
			player.removeInvisibleSkill(skills2);
		},
		onremove(player, skill) {
			lib.skill.choudie_yzs.removeVisitors(player.getStorage("choudie_yzs"), player);
			player.removeSkillBlocker("choudie_yzs");
		},
		skillBlocker(skill, player) {
			if (!player.invisibleSkills.includes(skill) || skill == "choudie_yzs") {
				return false;
			}
			player.removeSkillBlocker("choudie_yzs");
			const bool = !player.hasSkill("choudie_yzs");
			player.addSkillBlocker("choudie_yzs");
			return bool;
		},
		marktext: "碟",
		intro: {
			name: "DISC",
			mark(dialog, storage, player) {
				if (!storage || !storage.length) {
					return "当前没有“碟”";
				}
				if (player.isUnderControl(true)) {
					dialog.addSmall([storage, "character"]);
					let skills2 = lib.skill.choudie_yzs.getSkills(storage, player);
					if (skills2.length) {
						dialog.addText("<li>当前可用技能：" + get.translation(skills2), false);
					}
				} else {
					return `当前有 ${storage.length} 张“碟”`
				}
			},
		},
		forced: true,
		priority: 19,
		trigger: {
			player: "phaseZhunbeiBegin",
		},
		async content(event, trigger, player) {
			player.addSkill("choudie_yzs_skill");
			player.addSkill("choudie_yzs_disc");
			if (!_status.characterlist) {
				game.initCharacterList();
			}
			const characters2 = _status.characterlist.filter(name =>
				lib.skill.choudie_yzs.getSkills([name], player, true).length
			).randomGets(2);
			if (!characters2.length) return;
			_status.characterlist.removeArray(characters2);
			lib.skill.choudie_yzs.addVisitors(characters2, player);
		}
	},
	choudie_yzs_skill: {
		nopop: true,
		charlotte: true,
		priority: 32,
		trigger: {
			player: ["useSkill", "logSkillBegin"],
		},
		forced: true,
		filter(event, player) {
			let skill = get.sourceSkillFor(event);
			return player.invisibleSkills.includes(skill) && lib.skill.choudie_yzs.getSkills(player.getStorage("choudie_yzs"), player).includes(skill);
		},
		async content(event, trigger, player) {
			const visitors = player.getStorage("choudie_yzs").slice(0);
			const drawers = visitors.filter(function (name) {
				return get.character(name).skills?.includes(get.sourceSkillFor(trigger));
			});
			if (!drawers.length) return;
			const result = drawers.length > 1
				? await player.chooseButton(["光碟：移去一张拥有此技能的【碟】", [drawers, "character"]], true)
					.set("ai", button => {
						const skills = lib.skill.choudie_yzs.getSkills([button.link], get.player(), true);
						return 1 / (1 + skills.reduce((n, id) => n + Math.max(0, get.skillRank(id, "in")), 0));
					}).forResult()
				: { bool: true, links: drawers };
			if (!result.bool || !result.links?.length) return;
			event.drawers = result.links;
			player.$throw(game.createCard("huashen_card_" + event.drawers[0], " ", " "))
			lib.skill.choudie_yzs.removeVisitors(event.drawers, player);
			game.log(player, "移去了", "#y" + get.translation(event.drawers[0]));
		},
		group: "choudie_yzs_skill_trigger",
		subSkill: {
			trigger: {
				trigger: {
					player: "triggerInvisible",
				},
				forced: true,
				forceDie: true,
				popup: false,
				charlotte: true,
				priority: 10,
				filter(event, player) {
					if (event.revealed) {
						return false;
					}
					let info = get.info(event.skill);
					if (info.charlotte) {
						return false;
					}
					let skills2 = lib.skill.choudie_yzs.getSkills(player.getStorage("choudie_yzs"), player);
					game.expandSkills(skills2);
					return skills2.includes(event.skill);
				},
				async content(event, trigger, player) {
					let result;
					if (get.info(trigger.skill).silent) {
						return;
					} else {
						const info = get.info(trigger.skill);
						const evt = trigger, evtTrigger = evt._trigger;
						let str;
						info.check;
						if (info.prompt) {
							str = info.prompt;
						} else {
							if (typeof info.logTarget == "string") {
								str = get.prompt(evt.skill, evtTrigger[info.logTarget], player);
							} else if (typeof info.logTarget == "function") {
								const logTarget = info.logTarget(evtTrigger, player, evt.triggername, evt.indexedData);
								if (get.itemtype(logTarget)?.indexOf("player") == 0) {
									str = get.prompt(evt.skill, logTarget, player);
								}
							} else {
								str = get.prompt(evt.skill, null, player);
							}
						}
						if (typeof str == "function") {
							str = str(evtTrigger, player, evt.triggername, evt.indexedData);
						}
						let next = player.chooseBool("光碟：" + str);
						next.set("yes", !info.check || info.check(evtTrigger, player, evt.triggername, evt.indexedData));
						next.set("hsskill", evt.skill);
						next.set("forceDie", true);
						next.set("ai", function () {
							return _status.event.yes;
						});
						if (typeof info.prompt2 == "function") {
							next.set("prompt2", info.prompt2(evtTrigger, player, evt.triggername, evt.indexedData));
						} else if (typeof info.prompt2 == "string") {
							next.set("prompt2", info.prompt2);
						} else if (info.prompt2 != false) {
							if (lib.dynamicTranslate[evt.skill]) {
								next.set("prompt2", lib.dynamicTranslate[evt.skill](player, evt.skill));
							} else if (lib.translate[evt.skill + "_info"]) {
								next.set("prompt2", lib.translate[evt.skill + "_info"]);
							}
						}
						if (trigger.skillwarn) {
							if (next.prompt2) {
								next.set("prompt2", '<span class="thundertext">' + trigger.skillwarn + "。</span>" + next.prompt2);
							} else {
								next.set("prompt2", trigger.skillwarn);
							}
						}
						result = await next.forResult();
					}
					if (result?.bool) {
						if (!get.info(trigger.skill).cost) {
							trigger.revealed = true;
						}
					} else {
						trigger.untrigger();
						trigger.cancelled = true;
					}
				},
			},
		},
	},
	miyu_yzs: {
		group: ["miyu_yzs_use", "miyu_yzs_mark"],
		subSkill: {
			draw: {
				trigger: {
					player: "phaseDrawBegin2",
				},
				filter(event, player) {
					return !event.numFixed;
				},
				async content(event, trigger, player) {
					trigger.num += 1;
				},
				priority: 1.99,
				nopop: true,
				charlotte: true,
				silent: true,
				forced: true,
				popup: false,
			},
			use: {
				forced: true,
				priority: 2,
				trigger: {
					player: ["useCard", "respond"]
				},
				audio: "ext:一中杀/audio/skill:2",
				filter(event, player) {
					let count = player.getHistory("useCard").length + player.getHistory("respond").length;
					const isPrime = function (num) {
						if (num <= 1) return false;
						for (let i = 2; i < num; i++) {
							if (num % i === 0) {
								return false;
							}
						}
						return true;
					}
					return  isPrime(count);
				},
				async content(event, trigger, player) {
					await player.draw();
				}
			},
			mark: {
				forced: true,
				popup: false,
				priority: 14,
				trigger: {
					player: "useCard"
				},
				filter(event, player) {
					return true
				},
				async content(event, trigger, player) {
					player.addMark("miyu_yzs", 1, false);
					const num = player.countMark("miyu_yzs");
					const list = ["螺旋阶梯", "独角仙", "废墟街道", "无花果塔", "独角仙", "苦伤道", "独角仙", "特异点", "乔托",
						"天使", "紫阳花", "独角仙", "特异点", "秘密皇帝"];
					const path = `ext:一中杀/audio/skill/miyu_yzs_${list[num - 1]}.MP3`;
					player.popup(list[num])
					game.broadcastAll((path) => {
						game.yzs_playAudio(path);
					}, path);
				}
			}
		},
		mark: true,
		marktext: "语",
		intro: {
			name: "密语",
			content(storage, player, skill) {
				const list = ["『螺旋阶梯』", "『独角仙』", "『废墟街道』", "『无花果塔』", "『独角仙』", "『苦伤道』", "『独角仙』", "『特异点』", "『乔托』",
					"『天使』", "『紫阳花』", "『独角仙』", "『特异点』", "『秘密皇帝』"];
				let str = ``;
				const num = player.countMark("miyu_yzs");
				for (let i = 0; i < list.length; i++) {
					if (i < num) str += `<font color="#dbffa9">`;
					str += list[i];
					if (i < num) str += `</font>`;
					if (i % 2) str += `<br>`
				}
				return str;
			},
		},
		locked: true,
		skillAnimation: true,
		animationColor: "thunder",
		juexingji: true,
		forced: true,
		priority: 2,
		trigger: {
			player: "phaseAfter"
		},
		filter(event, player) {
			return player.countMark("miyu_yzs") > 13;
		},
		async content(event, trigger, player) {
			player.awakenSkill("miyu_yzs");
			game.broadcastAll(() => {
				_status.tempMusic = `ext:一中杀/audio/Crucified.mp3`;
				game.yzs_playBackgroundMusic();
				game.yzs_onBackgroundMusicEnd(() => {
					delete _status.tempMusic;
					game.yzs_playBackgroundMusic();
				}, { once: true });
			});
			await player.recoverTo(player.maxHp);
		//	player.addSkill("miyu_yzs_draw");
			await player.reinitCharacter(player.name1, 'CMoon_EnricoPucci_yzs');
		}
	},
	//新月
	yzs_fanzhuan: {
		trigger: { source: "damageBegin2" },
		filter(event, player) {
			return event.player != player && event.player.isIn() && event.notLink() && event.num > 0&&event.card?.name=="sha";
		},
		logTarget: "player",
		frequent:true,
		prompt2: "你使用【杀】对其他角色造成伤害时，可改为令失去2点体力",
		check(event, player) {
			const target = event.player;
			if (get.attitude(player, target) >= 0) return false;
			if (event.num - (target.hujia || 0) > 2 && get.damageEffect(target, player, player, event.nature) > 0) return false;
			return get.effect(target, { name: "losehp" }, player, player) > 0;
		},
		async content(event, trigger, player) {
			trigger.cancel();
			const target = trigger.player;
			const wasTurnedOver = target.isTurnedOver();
			await target.loseHp(2);
		},
	},
	Gravity_yzs: {
		locked: true,
		forced: true,
		lastDo: true,
		priority: 10,
		// 标准回合循环尚未选定下一行动者，换位后会按新座次继续。
		trigger: { global: "phaseOver" },
		group: ["Gravity_yzs_start"],
		filter(event, player) {
			const closingRound = event._triggering?._yzsGravityRoundEnd;
			if (_status.over || event.name !== "phaseLoop" || !event._isStandardLoop ||
				player.storage.Gravity_yzs_round === (closingRound ?? game.roundNumber)) return false;
			// 同一次轮末检查中，先发动者换位不影响其他重力持有者获得额外回合。
			if (closingRound != null) return true;
			const players = game.players.slice().concat(game.dead)
				.sort((a, b) => parseInt(a.dataset.position) - parseInt(b.dataset.position));
			const position = parseInt(event.player.dataset.position);
			const next = players.find(current => parseInt(current.dataset.position) > position) || players[0];
			// 与 phaseLoop 一样跳过死亡座位；循环经过该座位时会再次触发 phaseOver。
			if (!next || !game.players.includes(next)) return false;
			// 仅供轮次规则读取，不加入事件队列，也不提前执行/初始化下一回合。
			const phase = new lib.element.GameEvent("phase", false);
			phase.player = next;
			phase.parent = event;
			phase.forceDie = true;
			phase.includeOut = true;
			if (!lib.onround.every(onRound => onRound(phase, next))) return false;
			let isRoundEnd = _status.roundSkipped;
			if (_status.isRoundFilter) {
				isRoundEnd = _status.isRoundFilter(phase, next);
			} else if (_status.seatNumSettled) {
				const seatNum = next.getSeatNum();
				if (seatNum != 0 && (get.itemtype(_status.lastPhasedPlayer) !== "player" ||
					seatNum < _status.lastPhasedPlayer.getSeatNum())) isRoundEnd = true;
			} else if (next === _status.roundStart) {
				isRoundEnd = true;
			}
			return !!isRoundEnd && _status.globalHistory.some(history => history.isRound);
		},
		async content(event, trigger, player) {
			const round = trigger._triggering?._yzsGravityRoundEnd ?? game.roundNumber;
			player.storage.Gravity_yzs_round = round;
			if (trigger._triggering) trigger._triggering._yzsGravityRoundEnd = round;
			// 保留技能来源，供额外回合开始时授予联机临时技能。
			player.insertPhase("Gravity_yzs");
		},
		subSkill: {
			start: {
				forced: true,
				silent: true,
				popup: false,
				firstDo: true,
				priority: 100,
				trigger: { player: "phaseBegin" },
				filter(event, player) {
					return event.skill == "Gravity_yzs";
				},
				async content(event, trigger, player) {
					// 临时技能随原生技能状态同步，客机无需查找额外回合的父事件。
					// 若回合被中止，下一回合开始前也会清理，避免效果残留。
					player.addTempSkill("Gravity_yzs_swap", { player: "phaseAfter", global: "phaseBeforeStart" });
				},
			},
			swap: {
				charlotte: true,
				direct: true,
				mod: {
					targetInRange: () => true,
				},
				trigger: { player: "useCardAfter" },
				filter(event, player) {
					return event.targets?.some(target => target != player && target.isIn());
				},
				async content(event, trigger, player) {
					const targets = trigger.targets.filter(target => target != player && target.isIn());
					const result = await player.chooseTarget("重力：你可与此牌的一名目标角色交换座次", (card, player, target) => {
						return get.event().GravityTargets.includes(target);
					}).set("GravityTargets", targets).set("ai", target => {
						const player = get.player();
						const advance = player.getSeatNum() - target.getSeatNum();
						return advance > 0 ? advance - Math.sign(get.attitude(player, target)) / 2 : 0;
					}).forResult();
					const target = result.targets?.[0];
					if (!result.bool || !targets.includes(target) || !target.isIn() || !player.isIn()) return;
					player.logSkill("Gravity_yzs", target);
					game.broadcastAll((player, target) => game.swapSeat(player, target), player, target);
					// 只在重力实际换座之后发出；其他换座技能不会触发奇点。
					event.GravityTarget = target;
					await event.trigger("yzsGravitySwapAfter");
				},
			},
		},
	},
	Singularity_yzs: {
		// 重连回调先于玩家节点重建，只同步开场时间，不依赖觉醒者或本地座次。
		DaylightEffect: function (startedAt) {
			lib.skill.Singularity_yzs?.startDaylight?.(startedAt);
		},
		startDaylight(startedAt) {
			const arena = ui.arena, field = ui.window;
			if (_status.over || !arena?.isConnected || !field?.isConnected || !field.animate) return;
			const previous = _status.yzsHeavenLight;
			if (previous?.arena === arena && previous.sky.isConnected && previous.style.isConnected) return;
			previous?.dispose();

			// 样式随 clearArena 一起移除，光照层覆盖完整游戏窗口，不拦截操作。
			const style = document.createElement("style");
			style.textContent = `
.yzs-mih-light, .yzs-mih-light > i { position:absolute; inset:0; display:block; pointer-events:none; transition:none; }
.yzs-mih-light { z-index:2; overflow:hidden; }
.yzs-mih-light > .mih-night {
	background:radial-gradient(ellipse at 70% 15%, #234477 0%, #0c183e 45%, #050720 100%);
}
.yzs-mih-light > .mih-stars {
	background-image:radial-gradient(1.4px 1.4px at 23% 13%, #fffce0, transparent),
		radial-gradient(1.8px 1.8px at 82% 34%, #9adaff, transparent),
		radial-gradient(1px 1px at 50% 73%, #c7d4ff, transparent);
	background-size:143px 167px, 251px 221px, 113px 101px;
	mask-image:linear-gradient(black, transparent 78%);
}
.yzs-mih-light > .mih-day { background:linear-gradient(to bottom,#fffbe4,#ffe6a3 65%,#ffbf72); }
.yzs-mih-light > .mih-sun {
	background:radial-gradient(ellipse 50% 50% at center,#fffbc4 0%,#ffbf65 24%,#ed682b66 66%,transparent 100%);
}`;
			const sky = document.createElement("div");
			sky.className = "yzs-mih-light";
			sky.setAttribute("aria-hidden", "true");
			arena.appendChild(style);
			field.appendChild(sky);
			const tracks = new Map();
			const cycle = 3000;
			const initialRate = cycle / 13600, rampDuration = 18000;
			const light = (name, frames) => {
				const node = document.createElement("i");
				node.className = name;
				sky.appendChild(node);
				tracks.set(node, node.animate(frames, { duration: cycle, iterations: Infinity }));
			};
			// 同一周期的四个时刻依次为黎明、正午、黄昏、午夜。
			light("mih-night", [
				{ opacity: 0.12 }, { opacity: 0, offset: 0.14 }, { opacity: 0, offset: 0.4 },
				{ opacity: 0.15, offset: 0.5 }, { opacity: 0.46, offset: 0.68 },
				{ opacity: 0.46, offset: 0.82 }, { opacity: 0.12 },
			]);
			light("mih-stars", [
				{ opacity: 0 }, { opacity: 0, offset: 0.53 }, { opacity: 0.76, offset: 0.75 }, { opacity: 0 },
			]);
			light("mih-day", [
				{ opacity: 0.04 }, { opacity: 0.15 }, { opacity: 0.04 }, { opacity: 0 }, { opacity: 0.04 },
			]);
			light("mih-sun", [
				{ transform: "translate(-49%, 12%)", opacity: 0.34 },
				{ transform: "translate(-27%, -8%)", opacity: 0.21, offset: 0.12 },
				{ transform: "translate(0, -27%)", opacity: 0.16, offset: 0.25 },
				{ transform: "translate(27%, -8%)", opacity: 0.23, offset: 0.38 },
				{ transform: "translate(49%, 12%)", opacity: 0.38, offset: 0.5 },
				{ transform: "translate(60%, 28%)", opacity: 0, offset: 0.61 },
				{ transform: "translate(-60%, 28%)", opacity: 0, offset: 0.89 },
				{ transform: "translate(-49%, 12%)", opacity: 0.34 },
			]);
			sky.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700 });
			// 光源从左升、从右落。明暗交界扫过头像，外侧投影的方向与长度随之改变。
			const shadowFrames = rotated => [
				[18, 4, 0.71, "#ffc468cf"], [11, 8, 0.53, "#ffe29bb8"], [0, 6, 0.32, "#fffae1cf"],
				[-11, 8, 0.55, "#ffdd89bf"], [-18, 4, 0.75, "#ff9955db"],
				[-9, 5, 0.58, "#a2bdff80"], [0, 9, 0.50, "#a3d8ff88"], [9, 5, 0.6, "#adc5ff7a"],
				[18, 4, 0.71, "#ffc468cf"],
			].map(([x, y, alpha, rim]) => {
				if (rotated) [x, y] = [-y, x];
				return { boxShadow: `${x}px ${y}px 10px -2px rgba(7,5,23,${alpha}),
					inset ${-2 * x}px ${-2 * y}px 22px -10px rgba(9,6,31,${alpha}),
					inset ${0.8 * x}px ${0.8 * y}px 13px -6px ${rim}` };
			});
			const normal = shadowFrames(false), linked = shadowFrames(true);
			const start = performance.now() - Math.max(0, Date.now() - startedAt);
			let timer;
			const onOver = () => dispose(true);
			function dispose(defer = false) {
				clearInterval(timer);
				for (const animation of tracks.values()) animation.cancel();
				tracks.clear();
				sky.remove();
				style.remove();
				window.removeEventListener("pagehide", onOver);
				if (_status.yzsHeavenLight?.sky === sky) {
					delete _status.yzsHeavenLight;
					delete _status.postReconnect.yzsHeavenLight;
				}
				// 结算时引擎正按下标遍历 onover，延后移除以免跳过下一项。
				const removeHook = () => {
					const i = lib.onover.indexOf(onOver);
					if (i >= 0) lib.onover.splice(i, 1);
				};
				if (defer) setTimeout(removeHook, 0);
				else removeHook();
			}
			function sync() {
				// 联机客机结束游戏时会提前返回，未必执行 onover。
				if (_status.over || ui.arena !== arena || !arena.isConnected || !style.isConnected || !sky.isConnected) {
					dispose();
					return;
				}
				const avatars = new Set(arena.querySelectorAll(".player:not(.unseen) > .avatar:not(.hidden), .player:not(.unseen2) > .avatar2:not(.hidden)"));
				for (const [node, animation] of tracks) {
					if (node.parentNode === sky) continue;
					const turned = node.parentNode?.classList.contains("linked");
					if (avatars.has(node) && animation.yzsLinked === turned && animation.playState !== "idle") continue;
					animation.cancel();
					tracks.delete(node);
				}
				for (const avatar of avatars) {
					if (tracks.has(avatar)) continue;
					const turned = avatar.parentNode.classList.contains("linked");
					// 叠加阴影而非替换已有的选中光效；不触碰头像背景、翻面、透明度或变换。
					const animation = avatar.animate(turned ? linked : normal, { duration: cycle, iterations: Infinity, composite: "add" });
					animation.yzsLinked = turned;
					tracks.set(avatar, animation);
				}
				// 前 18 秒从每轮 13.6 秒加速到 3 秒。用加速段的平均速率计算进度，供重连和新入场头像同步。
				const elapsed = performance.now() - start, ramp = Math.min(elapsed, rampDuration);
				const speed = initialRate + (1 - initialRate) * (ramp / rampDuration);
				const phase = (initialRate + speed) * ramp / 2 + (elapsed - ramp);
				for (const animation of tracks.values()) {
					if (animation.playbackRate !== speed) animation.playbackRate = speed;
					if (Math.abs(animation.currentTime - phase) > 80) animation.currentTime = phase;
				}
			}
			_status.yzsHeavenLight = { arena, style, sky, dispose };
			lib.onover.push(onOver);
			window.addEventListener("pagehide", onOver, { once: true });
			timer = setInterval(sync, 400);
			sync();
		},
		group: ["Singularity_yzs_start"],
		subSkill: {
			draw: {
				trigger: {
					player: "phaseDrawBegin2",
				},
				filter(event, player) {
					return !event.numFixed;
				},
				async content(event, trigger, player) {
					trigger.num += 1;
				},
				priority: 2.99,
				nopop: true,
				charlotte: true,
				silent: true,
				forced: true,
				popup: false,
			},
			start: {
				charlotte: true,
				forced: true,
				silent: true,
				popup: false,
				firstDo: true,
				priority: 100,
				trigger: { global: "roundStart" },
				filter(event, player) {
					return !player.awakenedSkills.includes("Singularity_yzs") && game.hasPlayer(target => target != player);
				},
				async content(event, trigger, player) {
					const target = game.filterPlayer(target => target != player).randomGet();
					if (!target) return;
					if (!yzsSingularityPositions.has(player)) yzsSingularityPositions.set(player, new Set());
					// 累积保留以前的位置，不向任何玩家展示或广播选中的角色。
					yzsSingularityPositions.get(player).add(target);
				},
			},
		},
		locked: true,
		juexingji: true,
		forced: true,
		priority: 2,
		trigger: {
			player: "phaseEnd"
		},
		filter(event, player) {
			return player.countCards("h")==0&& !player.awakenedSkills.includes("Singularity_yzs")
		},
		async content(event, trigger, player) {
			player.awakenSkill("Singularity_yzs");
			game.broadcastAll(() => {
				ui.backgroundMusic.pause();
				game.yzs_playAudio(`ext:一中杀/audio/skill/Singularity_yzs.MP3`);
				var video = game.yzs_createEffectMedia("VIDEO");
				video.className = "anime";

				Object.assign(video, {
					src: lib.assetURL + "/extension/一中杀/image/background/Singularity_yzs.MP4",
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
						_status.tempMusic = `ext:一中杀/audio/Crucified.mp3`;
						game.yzs_playBackgroundMusic();
					}, 1000)//1s后移除视频
				})
				document.body.appendChild(video);
				setTimeout(() => {
					video.style.opacity = "1";
				}, 50)

			});
			await new Promise(r => setTimeout(r, 6000))
			await player.recoverTo(player.maxHp);
	//		player.addSkill("Singularity_yzs_draw");
			const name = player.name2 == "CMoon_EnricoPucci_yzs" ? player.name2 : player.name1;
			await player.reinitCharacter(name, 'MadeInHeaven_EnricoPucci_yzs');
			if (name === "CMoon_EnricoPucci_yzs" && [player.name1, player.name2].includes("MadeInHeaven_EnricoPucci_yzs") && !_status.over) {
				const effect = _status.postReconnect.yzsHeavenLight ?? [lib.skill.Singularity_yzs.DaylightEffect, Date.now()];
				game.broadcastAll(...effect);
				_status.postReconnect.yzsHeavenLight = effect;
			}
			const phase = player.insertPhase("Singularity_yzs");
			// 额定回合参与正常轮次判断，不保留额外回合的 skill 标识。
			delete phase.skill;
		}
	},
	//古明地觉
	mingji_yzs: {
		global: "mingji_yzs_global",
		subSkill: {
			global: {
				priority: -10,
				trigger: {
					target: "useCardToTargeted",
				},
				filter(event, player) {
					if (!game.hasPlayer(cur => cur.hasSkill("mingji_yzs"))) return false;
					if (!["basic", "trick"].includes(get.type(event.card))) return false;
					if (player.hasSkill("mingji_yzs_used") && !(get.itemtype(player.storage.MindControl_yzs) == "player" && player.storage?.MindControl_yzs?.isIn?.())) return false;
					const cards = player.getExpansions("mingji_yzs");
					let map = {};
					for (let card of cards) {
						if (card.name in map) map[card.name]++;
						else map[card.name] = 1;
						if (map[card.name] >= 2) return false;
					}
					let cards2 = event.cards.filterInD();
					return cards2.length > 0;
				},
				async cost(event, trigger, player) {
					let owner = player.storage.MindControl_yzs;
					if (!owner || get.itemtype(owner) !== "player" || !owner.isIn?.()) owner = player;
					event.result = await owner.chooseTarget(`你可将 ${get.translation(trigger.cards)} 正面向上扣置为 ${get.translation(player)} 的【忆】，然后无效对 ${get.translation(player)} 使用的 ${get.translation(trigger.card)}`)
						.set("filterTarget", (card, player, target) => {
							return target == _status.event.target;
						})
						.set("ai", target => {
							const player = get.event().player;
							const { goon2, val } = get.event();
							if (goon2) {
								return get.attitude(player, target)
							}
							return -get.attitude(player, target)
						})
						.set("val", get.value(trigger.cards.filterInD()))
						.set("goon2", get.effect(player, trigger.card, trigger.player, player) < 0)
						.set('target', player)
						.forResult();
				},
				async content(event, trigger, player) {
					if (trigger.targets.includes(player)) {
						trigger.targets.remove(player);
						game.log(player, "从", trigger.card, "的目标中移除");
					}
					let cards2 = trigger.cards.filterInD();
					player.addTempSkill("mingji_yzs_used")
					let next = player.addToExpansion(cards2, "gain2", player);
					next.gaintag.add("mingji_yzs")
					await next;
				},
			}
		},
		marktext: "忆",
		intro: {
			markcount: "expansion",
			mark(dialog, _, player) {
				const cards = player.getExpansions("mingji_yzs");
				if (cards.length) dialog.addAuto(cards);
			},
		},
	},
	MindControl_yzs: {
		Effect: function (player, target) {
			lib.skill.MindControl_yzs.playMindEffect?.(player, target, false);
		},
		playMindEffect(player, target, recall) {
			lib.skill.MasterSpark_yzs?.playSpellEffect?.(player, [target], recall ? 1660 : 1480, ({ ctx, ends, tau, ease, glow, ring, star }, t) => {
				const end = ends[0] || { x: 0, y: 0 };
				const length = Math.hypot(end.x, end.y);
				const nx = length ? -end.y / length : 0, ny = length ? end.x / length : 1;
				const pink = recall ? "#bb8dff" : "#ff6599", gold = "#ffe397";
				const heart = (x, y, r, angle, color) => {
					ctx.save();
					ctx.translate(x, y);
					ctx.rotate(angle);
					ctx.scale(r, r);
					ctx.beginPath();
					ctx.moveTo(0, 0.94);
					ctx.bezierCurveTo(-1.88, -0.36, -0.61, -1.43, 0, -0.56);
					ctx.bezierCurveTo(0.61, -1.43, 1.88, -0.36, 0, 0.94);
					ctx.fillStyle = color;
					ctx.fill();
					ctx.restore();
				};
				// 自选时从第三眼绕身一圈；选其他角色时，两根心线沿不同的弧线抵达目标。
				const path = (u, side) => {
					const wave = Math.sin(u * Math.PI);
					if (length < 1) return {
						x: side * 94 * wave,
						y: -68 * Math.sin(u * tau),
					};
					const d = wave * (Math.min(80, length * 0.24) + Math.sin(u * tau * 2 + t * 6) * 23) * side;
					return { x: end.x * u + nx * d, y: end.y * u + ny * d };
				};
				if (!recall) {
					const reach = ease((t - 0.12) / 0.42), lock = ease((t - 0.49) / 0.16);
					for (const side of [-1, 1]) {
						ctx.beginPath();
						for (let j = 0; j <= 48; j++) {
							const p = path(reach * j / 48, side);
							ctx.lineTo(p.x, p.y);
						}
						for (const [width, color] of [[9, "#ca145644"], [4, "#d62465"], [1.4, "#ffbfd2"]]) {
							ctx.lineWidth = width;
							ctx.strokeStyle = color;
							ctx.stroke();
						}
						for (let j = 0; j < 5; j++) {
							const u = j ? (t * 1.5 + j / 4) % 1 : 1;
							const p = path(reach * u, side);
							glow(p.x, p.y, j ? 14 : 30, "#ff486cb0");
							heart(p.x, p.y, j ? 6 : 13, side * 0.23, j ? gold : pink);
						}
					}
					if (lock) {
						ctx.save();
						ctx.translate(end.x, end.y);
						ctx.globalAlpha *= lock;
						const r = 92 - 32 * lock;
						ring(0, 0, r + 8, "#ff93ba78", 3);
						ring(0, 0, r, gold);
						for (let i = 0; i < 8; i++) {
							const a = i * tau / 8 + t * 1.8;
							heart(r * Math.cos(a), r * Math.sin(a), i % 2 ? 6 : 10, a - tau / 4, i % 2 ? gold : pink);
						}
						glow(0, 0, 72, "#ff2d6d88");
						heart(0, 0, 32, 0, gold);
						heart(0, 0, 27, 0, "#da2663");
						star(0, -3, 14, 0, "#fff6cc", 4, 0.24);
						ctx.restore();
					}
				} else {
					// 两枚同纹的【忆】逆流汇合。只绘制抽象牌背，选牌结果留在结算端。
					const travel = ease((t - 0.14) / 0.56), open = ease(t / 0.18), pulse = ease((t - 0.63) / 0.34);
					ring(end.x, end.y, 38 + 48 * travel, "#cbaaff99", 2);
					for (const side of [-1, 1]) {
						for (let j = 20; j >= 0; j--) {
							const u = ease((t - 0.14 - j * 0.011) / 0.56);
							const p = path(1 - u, side);
							const x = p.x + side * 23 * (1 - u), y = p.y - 18 * (1 - u);
							if (j) {
								star(x, y, 7 - j * 0.28, t * 4 + j, j % 3 ? "#dbadff" : gold, 4, 0.24);
								continue;
							}
							ctx.save();
							ctx.translate(x, y);
							ctx.rotate(side * (0.25 + travel * tau));
							const size = open * (1 - ease((t - 0.58) / 0.14));
							ctx.scale(size, size);
							glow(0, 0, 60, "#b385ffcb");
							ctx.fillStyle = "#492969e6";
							ctx.fillRect(-20, -29, 40, 58);
							ctx.strokeStyle = gold;
							ctx.lineWidth = 2;
							ctx.strokeRect(-20, -29, 40, 58);
							ctx.strokeStyle = pink;
							ctx.strokeRect(-16, -25, 32, 50);
							heart(0, 0, 12, 0, pink);
							star(0, 0, 8, 0, "#fff6cd", 4);
							for (const k of [-1, 1]) star(k * 11, k * 19, 4, 0, gold, 4);
							ctx.restore();
						}
					}
					if (pulse) {
						ring(0, 0, 48 + 82 * pulse, "#ce9affba", 3);
						for (let i = 0; i < 18; i++) {
							const a = tau * i / 18 + t, r = 38 + pulse * (i % 2 ? 94 : 66);
							star(r * Math.cos(a), r * Math.sin(a), 10 - pulse * 5, a, i % 2 ? gold : pink, 4);
						}
					}
				}
				// 第三眼在操控时先睁开，想起时等两张【忆】靠近再睁开。
				const lid = ease((t - (recall ? 0.45 : 0)) / 0.19) * ease((1 - t) / 0.17);
				const r = 33 + 5 * lid;
				glow(0, 0, 78, recall ? "#c078ffa0" : "#f22f639e");
				ring(0, 0, r + 6, gold, 1.4);
				ring(0, 0, r, pink, 3);
				ctx.beginPath();
				ctx.arc(0, 0, r - 1, 0, tau);
				ctx.fillStyle = recall ? "#632781" : "#b41a56";
				ctx.fill();
				ctx.save();
				ctx.scale(1, 0.05 + 0.95 * lid);
				ctx.beginPath();
				ctx.moveTo(-34, 0);
				ctx.bezierCurveTo(-15, -29, 15, -29, 34, 0);
				ctx.bezierCurveTo(15, 29, -15, 29, -34, 0);
				ctx.fillStyle = "#fff0d5";
				ctx.fill();
				ctx.translate(ny * 5, -nx * 4);
				ring(0, 0, 11, pink, 12);
				ring(0, 0, 15, "#9c255d", 2);
				ctx.beginPath();
				ctx.ellipse(0, 0, 7, 14, 0, 0, tau);
				ctx.fillStyle = "#391330";
				ctx.fill();
				star(-5, -6, 6, 0, "#ffffff", 4);
				ctx.restore();
			});
		},
		marktext: "操",
		intro: {
			markcount: "expansion",
			mark(dialog, _, player) {
				const owner = player.storage.MindControl_yzs
				if (owner && get.itemtype(owner) == "player" && owner.isIn?.()) return `当前被 ${get.translation(owner)} 精神操控中`;
				return `没被任何人精神操控`
			},
		},
		nobracket: true,
		enable: "phaseUse",
		usable: 1,
		filter(event, player) {
			return game.hasPlayer((target) => lib.skill.MindControl_yzs.filterTarget(null, player, target));
		},
		filterTarget: function (card, player, target) {
			return !target.hasSkill("hidden_yzs") && (target.countCards("h") > 0 || target.countExpansions("mingji_yzs") > 0);
		},
		selectTarget: 1,
		async content(event, trigger, player) {
			const target = event.target;
			const last = player.storage.MindControl_yzs_mark;
			if (last && get.itemtype(last) == "player") {
				delete last.storage.MindControl_yzs;
				last.markSkill("MindControl_yzs");
				last.unmarkSkill("MindControl_yzs")
			}
			player.setStorage("MindControl_yzs_mark", target);
			player.markSkill("MindControl_yzs_mark")
			target.setStorage("MindControl_yzs", player);
			target.markSkill("MindControl_yzs")
			player.playEffectOL(lib.skill.MindControl_yzs.Effect, target);

			if (target.countCards("h") < 1 && target.countExpansions("mingji_yzs") < 1) return;
			let args1 = [`观看 ${get.translation(target)} 的手牌并选择其1张手牌或【忆】，其将之加入【忆】/获得之`];
			if (target.countCards("h") > 0) {
				args1.push(`${get.translation(target)}的手牌`)
				args1.push(target.getCards("h"))
			}
			if (target.countExpansions("mingji_yzs")) {
				args1.push(`${get.translation(target)}的【忆】`)
				args1.push(target.getExpansions("mingji_yzs"))
			}
			args1.push("hidden")
			let result = await player.chooseButton(args1, true)
				.set("selectButton", 1)
				.set("ai", (button) => {
					const player = get.event().player;
					const card = button.link;
					const target = get.event().target;
					const stored = card.hasGaintag("mingji_yzs");
					const att = Math.sign(get.attitude(player, target));
					const pair = !stored && target.getExpansions("mingji_yzs").some(c => c.name === card.name);
					return (stored ? att : -att) * get.value(card, target) + (pair && player.hasSkill("xiangqi_yzs") ? 5 : 0);
				})
				.set("target", target)
				.forResult();
			if (result?.bool && result?.links?.length) {
				const card = result.links[0];
				if (target.getCards("h").includes(card)) {
					let next = target.addToExpansion(card, "give", target);
					next.gaintag.add("mingji_yzs")
					await next;
				} else if (target.getExpansions("mingji_yzs").includes(card)) {
					await target.gain(card, "give");
				}
			}
		},
		ai: {
			order: 7,
			expose: 0.4,
			result: {
				target(player, target) {
					const memories = target.getExpansions("mingji_yzs");
					if (get.attitude(player, target) > 0) return memories.length ? 1 + Math.max(...memories.map(c => get.value(c, target))) / 5 : 0;
					return target.countCards("h") ? -1 - Math.min(3, memories.length) / 2 : 0;
				}
			}
		}
	},
	xiangqi_yzs: {
		Effect: function (player, target) {
			lib.skill.MindControl_yzs.playMindEffect?.(player, target, true);
		},
		enable: "phaseUse",
		filter: (event, player) => {
			return game.hasPlayer((target) => lib.skill.xiangqi_yzs.filterTarget(null, player, target));
		},
		filterTarget: function (card, player, target) {
			if (target.hasSkill("hidden_yzs")) return false;
			const cards = target.getExpansions("mingji_yzs");
			if (!cards.length) return false;
			let map = {};
			for (let card of cards) {
				if (card.name in map) map[card.name]++;
				else map[card.name] = 1;
				if (map[card.name] >= 2) return true;
			}
			return false;
		},
		async content(event, trigger, player) {
			const target = event.target;
			const cards = target.getExpansions("mingji_yzs");
			if (!cards.length) return;
			let bool = true;
			let map = {};
			let gainable = [];
			for (let card of cards) {
				if (card.name in map) map[card.name].push(card);
				else map[card.name] = [card];
				if (map[card.name].length >= 2) bool = false;
			}
			if (bool) return;
			for (let i in map) {
				if (map[i].length < 2) continue;
				gainable.push(map[i]);
			}
			let result = gainable.length > 1
				? await player.chooseButton([`获得 ${get.translation(target)} 2张同名的【忆】`, cards], true)
					.set("pairs", gainable.flat())
					.set("ai", button => {
						if (!get.event().pairs.includes(button.link)) return -1;
						const player = get.player();
						return get.value(button.link, player);
					})
					.set("selectButton", 2)
					.set("filterButton", function (button) {
						if (!ui.selected.buttons.length) {
							return true
						} else {
							const name = get.name(button.link, false);
							return ui.selected.buttons.every(btn => get.name(btn.link, false) == name);
						}
					})
					.forResult()
				: { bool: true, links: gainable[0] }
			if (result?.bool && result.links?.length) {
				player.playEffectOL(lib.skill.xiangqi_yzs.Effect, target);
				await player.gain(result.links, "giveAuto")
				let cards2 = target.getExpansions("mingji_yzs");
				cards2 = cards2.filter(card => (get.type(card, false) == "basic" || get.type(card, false) == "trick") && player.canUse({
					name: get.name(card, false),
					nature: get.nature(card, false),
					isCard: true
				}, target, false, false))
				if (!cards2.length) return;
				while (cards2.some(card => {
					const cardx = {
						name: get.name(card, false),
						nature: get.nature(card, false),
						isCard: true
					};
					return player.canUse(cardx, target, false, false)
				})) {
					let result = await player
						.chooseButton(["想起：使用其中的一张牌", cards2])
						.set("filterButton", button => {
							const card = button.link;
							const player = get.event().player;
							const target = get.event().target;
							const cardx = {
								name: get.name(card, false),
								nature: get.nature(card, false),
								isCard: true
							};
							return player.canUse(cardx, target, false, false)
						})
						.set("forced", true)
						.set("target", target)
						.set("ai", button => {
							const { player, target } = get.event();
							const card = { name: get.name(button.link, false), nature: get.nature(button.link, false) };
							return get.effect(target, card, player, player);
						})
						.forResult();
					if (!result.bool) break;
					let card = result.links[0];
					cards2.remove(card);
					const cardx = {
						name: get.name(card, false),
						nature: get.nature(card, false),
						isCard: true
					};
					if (!player.canUse(cardx, target, false, false)) continue;
					await player.useCard(cardx, target, false)
				}
			}
		},
		ai: {
			order: 6,
			expose: 0.4,
			result: {
				player: 2,
				target(player, target) {
					let cards = target.getExpansions("mingji_yzs");
					if (!cards.length) return 0;
					let map = {};
					for (let card of cards) {
						if (card.name in map) map[card.name].push(card);
						else map[card.name] = [card];
					}
					let max = -Infinity;
					for (let i in map) {
						if (map[i].length < 2) continue;
						let cards2 = cards.slice();
						cards2 = cards2.removeArray(map[i]);
						cards2 = cards2.filter(card => (get.type(card, false) == "basic" || get.type(card, false) == "trick") && player.canUse({
							name: get.name(card, false),
							nature: get.nature(card, false),
							isCard: true
						}, target, false, false))
						let sum = 0;
						cards2.map(card => sum += get.effect(target, {
							name: get.name(card, false),
							nature: get.nature(card, false),
							isCard: true
						}, player, player));
						if (sum > max) max = sum;
					}
					return Number.isFinite(max) ? max / (get.attitude(player, target) || 1) : 0;
				}
			}
		}
	},
	//Jovanlin
	jingjuan_yzs: {
		group: ["jingjuan_yzs_use1", "jingjuan_yzs_use2", "jingjuan_yzs_use3"],
		subSkill: {
			use1: {
				priority: 4,
				popup: false,
				direct: true,
				trigger: {
					player: "useCard1"
				},
				filter(event, player) {
					return event.card?.name == "nanman" && event.card?.storage?.jingjuan_yzs && event.targets?.length;
				},
				async content(event, trigger, player) {
					let targets = trigger.targets;
					const map = await game.chooseAnyOL(targets, (player) => {
						return player
							.chooseButton(["选择你将于接下来的【南蛮入侵】中打出的【杀】张数", [["1", "2", "3", "4"], "tdnodes"]], true)
							.set("filterButton", button => {
								return true;
							})
							.set("ai", button => {
								const player = get.player();
								const count = player.countCards("hs", "sha");
								const affordable = Math.max(1, Math.min(4, count));
								return Number(button.link) === affordable ? 5 : 0;
							})
							.set("_global_waiting", true)
					}, []).forResult();
					const map2 = trigger.customArgs;
					for (const target of targets.sortBySeat()) {
						if (!map.get(target)) continue;
						const { links } = map.get(target);
						const num = parseInt(links[0])
						target.popup(num);
						game.log(target, "选择响应", num, "张");

						const idt = target.playerid;
						if (idt != null) {
							if (!map2[idt]) {
								map2[idt] = {};
							}
							map2[idt].shaRequired = num;
						}
					}
				}
			},
			use2: {
				priority: 4,
				popup: false,
				direct: true,
				trigger: {
					global: "respond"
				},
				filter(event, player) {
					const evt = event.getParent(2);
					if (evt.name != "nanman" || !evt.card) return false;
					const evt2 = evt.getParent();
					//	game.log(evt.name, evt2.name);
					if (evt2.name != "useCard") return false;
					return evt2.card?.name == "nanman" && evt2.card?.storage?.jingjuan_yzs
				},
				async content(event, trigger, player) {
					const evt = trigger.getParent(3);
					//		game.log(evt.name)
					const target = trigger.player;
					if (!evt.jingjuan_yzs) evt.jingjuan_yzs = {};
					if (!evt.jingjuan_yzs[target.playerid]) evt.jingjuan_yzs[target.playerid] = 0;
					evt.jingjuan_yzs[target.playerid]++;
					//	game.log(target, evt.jingjuan_yzs[target.playerid])
				}
			},
			use3: {
				priority: 4,
				popup: false,
				direct: true,
				trigger: {
					player: "useCardAfter"
				},
				filter(event, player) {
					return event.card?.name == "nanman" && event.card?.storage?.jingjuan_yzs && event.jingjuan_yzs;
				},
				async content(event, trigger, player) {
					let max = 0;
					let target = [];
					for (let id in trigger.jingjuan_yzs) {
						//	game.log(id, "|",trigger.jingjuan_yzs[id])
						if (trigger.jingjuan_yzs[id] > max) {
							max = trigger.jingjuan_yzs[id];
							target = [id];
						} else if (trigger.jingjuan_yzs[id] == max) {
							target.push(id);
						}
					}
					if (target.length == 1) {
						for (const cur of game.filterPlayer()) {
							if (cur.playerid == target) {
								game.log("响应牌数最多者为：", cur)
								game.broadcastAll(function () {
									if (lib.config.background_audio) {
										game.yzs_playAudio("effect/flappybird_score.wav");
									}
								});
								await cur.draw(3);
								break;
							}
						}
					} else {
						game.log("无人摸牌")
					}
				},
			}
		},
		enable: "phaseUse",
		usable: 1,
		selectTarget: [0, 1],
		multitarget: true,
		filterTarget: function (card, player, target) {
			return target == player;
		},
		async content(event, trigger, player) {
			let targets = game.filterPlayer(cur => player.canUse({ name: "nanman", isCard: true, storage: { jingjuan_yzs: true } }, cur, false, false));
			if (event.targets?.length) targets.addArray(event.targets);
			if (!targets.length) return;
			await player.useCard({ name: "nanman", isCard: true, storage: { jingjuan_yzs: true } }, targets);
		},
		ai: {
			order: 6,
			result: {
				player(player, target) {
					return game.filterPlayer(cur => cur !== player && player.canUse({ name: "nanman" }, cur, false, false))
						.reduce((value, cur) => value + get.effect(cur, { name: "nanman" }, player, player), 0) / 5;
				},
				target(player, target) {
					return player.countCards("hs", "sha") >= 2 ? 1 : -1;
				},
			}
		}
	},
	shixue_yzs: {
		group: ["shixue_yzs_damage", "shixue_yzs_mark"],
		subSkill: {
			damage: {
				forced: true,
				trigger: {
					player: "useCardAfter",
				},
				filter(event, player) {
					return player.hasHistory("sourceDamage", function (evt) {
						return evt.card == event.card;
					})
				},
				async content(event, trigger, player) {
					await player.draw()
				}
			},
			mark: {
				popup: false,
				forced: true,
				trigger: {
					global: "phaseBegin",
				},
				async content(event, trigger, player) {
					const targets = game.players.sortBySeat().slice();
					for (let target of targets) {
						target.removeGaintag("shixue_yzs", target.getCards("h"))
					}
				},
			}
		},
		locked: true,
		trigger: {
			player: "gainAfter",
		},
		forced: true,
		popup: false,
		async content(event, trigger, player) {
			await trigger.player.addGaintag(trigger.cards, "shixue_yzs")
		},
		mod: {
			targetInRange: function (card) {
				if (card.cards?.some(c => c.hasGaintag("shixue_yzs"))) return true;
			},
			cardUsable: function (card, num) {
				if (card.cards?.some(c => c.hasGaintag("shixue_yzs"))) return Infinity;
			},
			cardname(card, player) {
				if (get.itemtype(card) == "card" && card.hasGaintag("shixue_yzs")) {
					return ;
				}
				if (card.cards?.some(c=>c.hasGaintag("shixue_yzs"))) return;
				if (player.hp == 0) return "jiu";
				else if (player.hp == 1) return "tao";
				else if (player.hp == 2) return "sha";
				else if (player.hp == 3) return "shan";
			},
		},
	},
	//伊尔缪伊
	yunyu_yzs: {
		group: ["yunyu_yzs_summon"],
		subSkill: {
			summon: {
				audio: "yunyu_yzs",
				skillAnimation: true,
				animationColor: "fire",
				locked: true,
				trigger: {
					player: "phaseJieshu"
				},
				prompt2: `限定技：结束阶段，若你体力上限>8，你可于上家召唤“${get.poptip({
					id: "character_Faputa_yzs",
					name: "法仆塔",
					type: "character",
					dialog: "characterDialog",
				})}”，然后你扣除一半体力上限（向上取整），或令“法仆塔”翻面。`,
				priority: 5,
				filter(event, player) {
					return player.maxHp > 8 && !player.countMark("yunyu_yzs_summon")
				},
				check(event, player) {
					return !game.hasPlayer(t => t.name === "Faputa_yzs" && t._source === player);
				},
				async content(event, trigger, player) {
					let result = await player.yzs_addPlayerOL(player, "Faputa_yzs", null, false, { startCards: 0, isControl: true, dieRemove: false, sharedVictory: true }).forResult();
					if (!result?.target) return;
					game.broadcastAll(() => {
						_status.tempMusic = `ext:一中杀/audio/SAN-KEN「The Three SAGES」.mp3`;
						game.yzs_playBackgroundMusic();
						game.yzs_setMusicBackground("/extension/一中杀/image/background/yunyu_yzs.jpg");

						game.yzs_onBackgroundMusicEnd(() => {
							delete _status.tempMusic;
							game.yzs_playBackgroundMusic();
						}, { once: true });
					});
					player.addMark("yunyu_yzs_summon", 1, false)
					const target = result.target;
					let result2 = await player.chooseTarget(`你扣除一半体力上限（向上取整），或令“法仆塔”翻面`)
						.set("filterTarget", (card, player, target) => {
							return get.event().targets.includes(target)
						})
						.set("ai", target => {
							const player = get.event().player;
							const payHp = player.hp <= Math.floor(player.maxHp / 2) && player.hp >= 2;
							return (target === player) === payHp ? 3 : 1;
						})
						.set("onChooseTarget", function () {
							const event = get.event();
							const player = get.player();
							event.targetprompt2.add(target => {
								if (!target.classList.contains("selectable")) {
									return;
								}
								if (target == player) return "扣除上限";
								return "翻面"
							});
						})
						.set('targets', [player, target])
						.forResult();
					if (result2?.bool && result2?.targets?.length) {
						if (result2.targets[0] == player) {
							game.broadcastAll((current) => {
								game.yzs_playAudio("ext:一中杀/audio/skill/yunyu_yzs_summon1.MP3");
							}, player);
							await player.loseMaxHp(Math.ceil(player.maxHp / 2));
						} else {
							game.broadcastAll((current) => {
								game.yzs_playAudio("ext:一中杀/audio/skill/yunyu_yzs_summon2.MP3");
							}, player);
							await target.turnOver();
						}
					}
				}
			}
		},
		locked: true,
		forced: true,
		audio: "ext:一中杀/audio/skill:4",
		usable: 1,
		trigger: {
			player: "damageBegin4"
		},
		async content(event, trigger, player) {
			trigger.cancel();
			await player.gainMaxHp();
			if (trigger.source?.isIn()) {
				let dialog = [];
				const target = trigger.source;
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
					const cardsx = get.event().cardsx;
					const target = get.event().target;
					const player = get.event().player;
					if (cardsx.includes(button.link)) return 12 - get.value(button.link, player);
					const heal = button.link[2] === "tao";
					if (get.attitude(player, target) > 0) return heal ? (target.isDamaged() && target.hp <= 2 ? 5 : 1) : 3;
					return heal && (!target.isDamaged() || target.hp > 2) ? 4 : heal ? 1 : 2;
				}

				if (player.getCards("h").length > 0) {
					dialog.push(`${get.translation(player)}的手牌`);
					dialog.push(player.getCards("h"))
				}
				const list = get.inpileVCardList(info => {
					const name = info[2], type = get.type(name), infox = get.info({ name: name });
					return ["tao", "wuzhong"].includes(name);
				})
				if (list.length > 0) {
					dialog.push(`需转化的牌`);
					dialog.push([list, "vcard"])
				}
				if (dialog.length < 4) {
					return;
				}
				let cardsx = player.getCards("h")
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
					let cards = result.links.filter(card => cardsx.includes(card));
					let name = result.links.filter(card => !cardsx.includes(card))[0][2];
					await player.useCard(cards, { name }, target);
				}
			}
		},
		ai: {
			maixie: true,
			effect: {
				target(card, player, target) {
					if (player.hasSkillTag("jueqing", false, target)) {
						return [1, -1];
					}
				},
			},
		},
	},
	duozi_yzs: {
		global: "duozi_yzs_global",
		subSkill: {
			global: {
				enable: "phaseUse",
				usable: 1,
				filter(event, player) {
					if (!player.countCards("h", card => get.type(card, false) == "basic")) return false;
					return game.hasPlayer((target) => lib.skill.duozi_yzs_global.filterTarget(null, player, target));
				},
				filterTarget: function (card, player, target) {
					return !target.hasSkill("hidden_yzs") && target.hasSkill("duozi_yzs")
				},
				filterCard(card, player) {
					return get.type(card) == "basic"
				},
				check(card) {
					const player = get.player();
					return 6 - get.value(card, player) - (get.name(card, player) === "sha" ? 4 : 0);
				},
				discard: false,
				lose: false,
				delay: 0,
				prompt: `正面向上给予目标角色1张基本牌，然后视为对其使用【决斗】`,
				async content(event, trigger, player) {
					const target = event.target;
					if (target != player) await player.give(event.cards, target, true);
					await player.useCard(target, { name: "juedou", isCard: true })
				},
				ai: {
					order: 9,
					result: {
						target(player, target) {
							if (player === target || get.attitude(player, target) >= 0) return 0;
							const duel = get.effect(target, { name: "juedou" }, player, player);
							return duel > 0 && player.hasSha() ? -duel / 5 : 0;
						},
					},
				},
			}
		}
	},
	//法仆塔
	bianxing_yzs: {
		group: "bianxing_yzs_ex",
		subSkill: {
			ex: {
				priority: 5,
				popup: false,
				forced: true,
				trigger: {
					player: ["useCard"],
				},
				filter(event, player) {
					return event.card?.storage?.bianxing_yzs
				},
				async content(event, trigger, player) {
					if (trigger.addCount !== false) {
						trigger.addCount = false;
						trigger.player.getStat("card")[trigger.card.name]--;
					}
				},
				sub: true,
				sourceSkill: "bianxing_yzs",
			},
			used: {
				charlotte: true,
				onremove: "storage",
				sub: true,
				sourceSkill: "bianxing_yzs",
			},
		},
		hiddenCard(player, name) {
			var list = get
				.inpileVCardList(info => {
					const name = info[2];
					if (get.type(name) != "trick" && get.type(name) != "basic") {
						return false;
					}
					if (player.getStorage("bianxing_yzs_used").includes(name)) return false;
					const infox = get.info({ name: name });
					return (
						infox &&
						!infox.notarget &&
						(infox.toself || infox.singleCard || !infox.selectTarget || infox.selectTarget === 1)
					)
				})
			list = list.map(i => i = i[2]);
			return list.includes(name)
		},
		enable: ["chooseToUse"],
		filter(event, player) {
			if (event.responded) return false;
			return get
				.inpileVCardList(info => {
					const name = info[2];
					if (get.type(name) != "trick" && get.type(name) != "basic") {
						return false;
					}
					if (player.getStorage("bianxing_yzs_used").includes(name)) return false;
					const infox = get.info({ name: name });
					return (
						infox &&
						!infox.notarget &&
						(infox.toself || infox.singleCard || !infox.selectTarget || infox.selectTarget === 1)
					)
				})
				.some(card => event.filterCard({ name: card[2], nature: card[3], isCard: true }, player, event));
		},
		chooseButton: {
			dialog(event, player) {
				var list = get
					.inpileVCardList(info => {
						const name = info[2];
						if (get.type(name) != "trick" && get.type(name) != "basic") {
							return false;
						}
						if (player.getStorage("bianxing_yzs_used").includes(name)) return false;
						const infox = get.info({ name: name });
						return (
							infox &&
							!infox.notarget &&
							(infox.toself || infox.singleCard || !infox.selectTarget || infox.selectTarget === 1)
						) && event.filterCard({ name: info[2], nature: info[3], isCard: true }, player, event)
					})
				return ui.create.dialog("变形", [list, "vcard"]);
			},
			check(button) {
				if (_status.event.getParent().type != "phase") {
					return 1;
				}
				return _status.event.player.getUseValue({ name: button.link[2], isCard: false, }, null, true);
			},
			backup(links, player) {
				return {
					audio: "ext:一中杀/audio/skill:3",
					filterCard() {
						return false;
					},
					selectCard: -1,
					position: "h",
					popname: true,
					viewAs: {
						name: links[0][2],
						nature: links[0][3],
						isCard: false,
					},
					async precontent(event, trigger, player) {
						player.logSkill("bianxing_yzs");
						player.addTempSkill("bianxing_yzs_used");
						player.markAuto("bianxing_yzs_used", [event.result.card.name]);
						let result = await player
							.chooseButton([`令【变形】本回合失效，或减少1点体力上限`, [["技能失效", "扣除上限"], "tdnodes"]], true)
							.set("filterButton", button => {
								return true;
							})
							.set("ai", button => {
								const player = get.event().player;
								const pay = player.maxHp > Math.max(4, player.hp) && (player.countCards("h") <= 2 || _status.currentPhase === player);
								return (button.link === "扣除上限") === pay ? 2 : 1;
							})
							.forResult();
						if (!result.bool) return;
						if (result.links?.length) {
							if (result.links[0] == "技能失效") {
								player.tempBanSkill("bianxing_yzs");
							} else {
								await player.loseMaxHp();
							}
						}
					},
				};
			},
			prompt(links, player) {
				return "视为使用或打出【" + get.translation(links[0][2]) + "】";
			},
		},
		mod: {
			cardUsable(card, player, num) {
				if (card?.storage?.bianxing_yzs) {
					return Infinity
				}
			},
		},
		ai: {
			save: true,
			respondSha: true,
			respondShan: true,
			skillTagFilter(player, tag, arg) {
				if (player.isTempBanned("bianxing_yzs")) {
					return false;
				}
				if (tag == "respondSha") {
					if (arg == "respond") {
						return false;
					}
					return player.getStorage("bianxing_yzs").includes("sha");
				}
				return true
			},
			order: 4,
			result: {
				player: 1,
			},
			threaten: 2.4,
		},
	},
	jiazhi_yzs: {
		group: ["jiazhi_yzs_kill"],
		audio: "ext:一中杀/audio/skill:1",
		subSkill: {
			kill: {
				audio: "jiazhi_yzs",
				locked: true,
				trigger: {
					source: "die",
				},
				forced: true,
				async content(event, trigger, player) {
					game.broadcast(function () {
						if (lib.config.background_audio) {
							game.yzs_playAudio("effect", "recover");
						}
					});
					event.togain = trigger.player.getCards("h");
					await player.gain(event.togain, trigger.player, "giveAuto", "bySelf");
					if (typeof trigger.player.maxHp == "number") await player.gainMaxHp(trigger.player.maxHp);
				},
			}
		},
		locked: true,
		forced: true,
		trigger: {
			player: "phaseZhunbei"
		},
		priority: 3,
		async content(event, trigger, player) {
			game.broadcast(function () {
				if (lib.config.background_audio) {
					game.yzs_playAudio("effect", "recover");
				}
			});
			await player.gainMaxHp();
		}
	},
	//奥丽
	yupao_yzs: {
		group: ["yupao_yzs_damage"],
		subSkill: {
			damage: {
				forced: true,
				priority: -2,
				trigger: {
					player: "damageEnd"
				},
				filter(event, player) {
					return player.hujia > 0;
				},
				async content(event, trigger, player) {
					await player.changeHujia(-Math.ceil(player.hujia / 2), "lose")
				}
			}
		},
		locked: true,
		marktext: "炮",
		intro: {
			content: "累计因【驭炮】获得过#/10点护甲",
		},
		direct: true,
		popup: true,
		priority: -1,
		trigger: {
			player: "phaseDiscardEnd",
		},
		filter(event, player) {
			return event.cards?.length
		},
		async content(event, trigger, player) {
			if (!player.countMark("yupao_yzs_awaken")) player.addMark("yupao_yzs", trigger.cards.length, false);
			await player.changeHujia(trigger.cards.length, "gain", 6)
			if (player.countMark("yupao_yzs") >= 10 && !player.countMark("yupao_yzs_awaken")) {
				player.addMark("yupao_yzs_awaken", 1, false)
				player.unmarkSkill("yupao_yzs")
				player.playEffectOL(lib.skill.GodgivenSwordsmanship_yzs.Effect);
				player.addSkill(["bahu_yzs", "biyue"])
			}
		},
	},
	daolve_yzs: {
		priority: -4,
		trigger: {
			player: "phaseJudgeBegin"
		},
		filter(event, player) {
			return game.hasPlayer(cur => cur.hasGainableCards(player, "hej"))
		},
		async cost(event, trigger, player) {
			event.result = await player.chooseTarget("盗掠", "你可获得任意角色区域内1张牌", false)
				.set("filterTarget", (card, player, target) => {
					return !target.hasSkill("hidden_yzs") && target.hasGainableCards(player, "hej")
				})
				.set("ai", (target2) => {
					const player2 = get.event().player;
					return get.effect(target2, { name: "shunshou" }, player2, player2);
				})
				.forResult();
		},
		async content(event, trigger, player) {
			const target = event.targets?.[0];
			if (!target) return;
			let pos = "hej";
			if (target.countGainableCards(player, pos)) {
				await player.gainPlayerCard(pos, target, true).set("target", target).set("complexSelect", false).set("ai", lib.card.shunshou.ai.button);
			}
		}
	},
	fuyoupao_yzs: {
		nobracket: true,
		locked: true,
		priority: -2,
		trigger: {
			global: "phaseAfter"
		},
		filter(event, player) {
			return player.hujia > 0 && !event.skill;
		},
		async cost(event, trigger, player) {
			const num = player.hujia;
			const phaseList = ["phaseDraw", "phaseJudge", "phaseUse", "phaseDiscard", "phaseZhunbei", "phaseJieshu"]
			game.broadcastAll((phaseList) => {
				for (let phase of phaseList) {
					lib.card["fuyoupao_yzs_" + phase] = {
						image: "extension/一中杀/image/GoldenOrly_yzs.png",
						type: "skill",
						fullimage: true,
					}
					lib.translate["fuyoupao_yzs_" + phase] = get.translation(phase)
				}
			}, phaseList)
			let cards = phaseList.map(function (i) {
				return game.createCard("fuyoupao_yzs_" + i, "", "");
			});
			const next = player.chooseToMove();
			next.set("list", [["阶段顺序", cards]]);
			next.set("prompt", `执行前${num}个阶段`);
			next.set("num", num);
			next.set("filterMove", function (from, to, moved) {
				return true;
				const num = get.event().num;
				let targetIndex = typeof to == 'number' ? to : moved.findIndex(l => l.includes(to.link));
				let fromIndex = typeof from == 'number' ? from : moved.findIndex(l => l.includes(from.link));
				if (fromIndex == 0 && targetIndex == 0) return false;
				if (moved?.[1]?.length && moved[1].length >= num && fromIndex == 0) return false;
				return true;
			})
			next.set("processAI", (list) => {
				const player = get.event().player;
				// 对话框只有一列。先摸牌再出牌，避免将判定和弃牌提前。
				const priorities = ["phaseDraw", "phaseUse"];
				if (player.hasSkill("bahu_yzs")) priorities.splice(1, 0, "phaseZhunbei");
				if (player.hasSkill("biyue")) priorities.push("phaseJieshu");
				for (const phase of ["phaseZhunbei", "phaseJieshu", "phaseJudge", "phaseDiscard"]) {
					if (!priorities.includes(phase)) priorities.push(phase);
				}
				const order = card => priorities.indexOf(card.name.slice("fuyoupao_yzs_".length));
				return [list[0][1].slice().sort((a, b) => order(a) - order(b)).slice(0, get.event().num)];
			});
			const result = await next.forResult();
			const list = result?.moved?.[0] || [];
			if (list.length) {
				event.result = { bool: true, cost_data: list };
			} else {
				event.result = { bool: false };
			}
		},
		async content(event, trigger, player) {
			let list = event.cost_data;
			list = list.map(i => i = i.name.slice(13) + "|fuyoupao_yzs")
			const next = player.insertPhase("fuyoupao_yzs");
			next.set("phaseList", list);
		}
	},
	bahu_yzs: {
		charlotte: true,
		trigger: {
			player: "phaseZhunbeiBegin",
		},
		filter(event, player) {
			return true
		},
		forced: true,
		content() {
			player.draw();
		},
		mod: {
			cardUsable(card, player, num) {
				if (card.name == "sha") {
					return num + 1;
				}
			},
		},
	},
	//宇佐见堇子
	Metamorphosis_yzs: {
		replaceScore(player, target, name) {
			if (!name || target.storage.isSub || target.hasSkill("hidden_yzs") || lib.skill.Metamorphosis_yzs.bannedName.includes(target.name)) return 0;
			const att = get.attitude(player, target);
			const change = get.rank(name, true) - get.rank(target.name, true);
			const hp = (lib.character[name]?.maxHp || target.maxHp) - target.maxHp;
			// 被替换者本轮还会获得不死，残血敌人不宜替换。
			const protect = target.hp <= 1 ? 7 : target.hp <= 2 ? 3 : 0.5;
			return att * (change + Math.max(-2, Math.min(2, hp)) * 0.6 + protect) - 4;
		},
		Effect: function (targetPlayer) {
			// 1. 创建特效总容器
			const effectContainer = document.createElement('div');
			effectContainer.className = 'magic-curtain-effect-container';

			Object.assign(effectContainer.style, {
				position: 'absolute',
				top: '0',
				left: '0',
				width: '100%',
				height: '100%',
				zIndex: '1000',
				pointerEvents: 'none',
				overflow: 'hidden',
				borderRadius: 'inherit' // 跟随头像圆角
			});

			targetPlayer.appendChild(effectContainer);

			// 2. 幕布的公共样式（利用 CSS 渐变模拟丝绒褶皱质感）
			const curtainCommonStyle = {
				position: 'absolute',
				top: '0',
				width: '51%', // 稍微多出1%防止中间出现缝隙
				height: '100%',
				// 红色丝绒褶皱纹理
				background: 'linear-gradient(90deg, #8b0000 0%, #b22222 25%, #8b0000 50%, #d2143a 75%, #660000 100%)',
				backgroundSize: '40px 100%', // 褶皱的宽度
				boxShadow: 'inset 0 0 20px rgba(0, 0, 0, 0.6)',
				transition: 'transform 0.6s cubic-bezier(0.25, 1, 0.5, 1)', // 丝滑的展开收起过渡
				zIndex: '2'
			};

			// 创建左侧幕布
			const leftCurtain = document.createElement('div');
			Object.assign(leftCurtain.style, curtainCommonStyle, {
				left: '0',
				transform: 'translateX(-100%)' // 初始状态：隐藏在左侧外
			});

			// 创建右侧幕布
			const rightCurtain = document.createElement('div');
			Object.assign(rightCurtain.style, curtainCommonStyle, {
				right: '0',
				transform: 'translateX(100%)' // 初始状态：隐藏在右侧外
			});

			effectContainer.appendChild(leftCurtain);
			effectContainer.appendChild(rightCurtain);

			// 3. 动态注入头像缩放动画（幕布合拢时，头像微微向后退，增加空间感）
			if (!document.querySelector('#magic-curtain-style')) {
				const style = document.createElement('style');
				style.id = 'magic-curtain-style';
				style.textContent = `
            @keyframes curtainTargetScale {
                0% { transform: scale(1); filter: brightness(1); }
                15% { transform: scale(0.95); filter: brightness(0.8); }
                85% { transform: scale(0.95); filter: brightness(0.8); }
                100% { transform: scale(1); filter: brightness(1); }
            }
            .magic-curtain-target {
                animation: curtainTargetScale 2.2s ease-in-out forwards;
            }
        `;
				document.head.appendChild(style);
			}
			targetPlayer.classList.add('magic-curtain-target');

			// ================= 开始动画流程 =================

			// A. 幕布合拢（使用 requestAnimationFrame 确保过渡动画触发）
			requestAnimationFrame(() => {
				leftCurtain.style.transform = 'translateX(0)';
				rightCurtain.style.transform = 'translateX(0)';
			});

			// B. 保持合拢 2 秒后，拉开幕布
			// 总闭合时间 = 幕布合拢动画(0.6s) + 彻底掩盖(2s) = 2600ms 后开始拉开
			setTimeout(() => {
				leftCurtain.style.transform = 'translateX(-100%)';
				rightCurtain.style.transform = 'translateX(100%)';
				if (lib.config.background_audio) {
					game.yzs_playAudio("effect/throw_flower1.mp3");
				}
			}, 1600);

			// C. 清理战场
			// 幕布拉开动画需要 0.6s，所以 2600ms + 600ms = 3200ms 后移除 DOM
			setTimeout(() => {
				if (effectContainer.parentNode) {
					effectContainer.parentNode.removeChild(effectContainer);
				}
				targetPlayer.classList.remove('magic-curtain-target');
			}, 2200);
		},
		group: ["Metamorphosis_yzs_start", "Metamorphosis_yzs_phaseBegin"],
		subSkill: {
			mark: {
				markimage: "extension/一中杀/image/Metamorphosis_yzs.png",
				intro: {
					name: "大变活人",
					mark(dialog, storage, player) {
						const characters = [];
						if (storage.name1) characters.push(storage.name1);
						if (storage.name2) characters.push(storage.name2)
						if (!characters.length) {
							return "没有变化";
						}
						dialog.addText("本轮结束时变为：");
						dialog.addSmall([characters, "character"]);
					},
				},
				priority: 14125,
				charlotte: true,
				fored: true,
				popup: false,
				trigger: {
					global: "roundEnd"
				},
				async content(event, trigger, player) {
					player.removeSkill("Metamorphosis_yzs_mark");
					await player.reinitCharacter(player.name1, player.storage.Metamorphosis_yzs_mark.name1);
					if (player.storage.Metamorphosis_yzs_mark.name2) {
						await player.reinitCharacter(player.name2, player.storage.Metamorphosis_yzs_mark.name2);
					}
					player.maxHp = player.storage.Metamorphosis_yzs_mark.maxHp;
					if (player.storage.Metamorphosis_yzs_mark.exHp) {
						player.hp += player.storage.Metamorphosis_yzs_mark.exHp;
					}
					player.update();
					delete player.storage.Metamorphosis_yzs_mark;
					player.unmarkSkill("Metamorphosis_yzs_mark")
				}
			},
			start: {
				trigger: {
					global: "phaseBefore",
					player: ["enterGame"]
				},
				forced: true,
				filter(event, player) {
					return event.name != "phase" || game.phaseNumber == 0
				},
				async content(event, trigger, player) {
					lib.skill.Metamorphosis_yzs.addHuashens(player, 3);
				}
			},
			phaseBegin: {
				trigger: {
					player: ["phaseBegin"]
				},
				priority: 98,
				filter(event, player) {
					return true
				},
				async cost(event, trigger, player) {
					event.result = { bool: false };
					let list = player.storage.Metamorphosis_yzs.character
					const result = await player.chooseButton()
						.set("ai", function (button) {
							const player = get.player();
							const best = Math.max(0, ...game.filterPlayer().map(t => lib.skill.Metamorphosis_yzs.replaceScore(player, t, button.link)));
							return best > 0 ? 0 : 6 - get.rank(button.link, true);
						})
						.set("createDialog", ["你可重铸1张【秘身】", [list, "character"]])
						.forResult();
					if (result?.links?.length) {
						event.result = {
							bool: true,
							cost_data: result.links
						}
					}
				},
				async content(event, trigger, player) {
					const cards = event.cost_data;
					if (!cards) return;
					lib.skill.Metamorphosis_yzs.removeHuashen(player, cards);
					lib.skill.Metamorphosis_yzs.addHuashens(player, 1);
				}
			},
		},
		locked: true,
		nobracket: true,
		mark: true,
		init(player, skill) {
			if (!player.storage[skill]) {
				player.storage[skill] = {
					character: [],
					choosed: [],
					map: {},
				};
			}
		},
		bannedName: ["SixSoulsFlowey_yzs", "MegumiSukuna_yzs", "FoolSeele_Vollerei_yzs", "YoungGojo_yzs", "Makora_yzs", "Seele_Vollerei_yzs", "RyomenSukuna_yzs"],
		markimage: "extension/一中杀/image/Metamorphosis_yzs.png",
		intro: {
			onunmark(storage, player) {
				_status.characterlist.addArray(storage.character);
				storage.character = [];
				const name = player.name ? player.name : player.name1;
				if (name) {
					const sex = get.character(name).sex;
					const group = get.character(name).group;
					if (player.sex !== sex) {
						game.broadcastAll(
							(player, sex) => {
								player.sex = sex;
							},
							player,
							sex
						);
						game.log(player, "将性别变为了", "#y" + get.translation(sex) + "性");
					}
					if (player.group !== group) {
						game.broadcastAll(
							(player, group) => {
								player.group = group;
								player.node.name.dataset.nature = get.groupnature(group);
							},
							player,
							group
						);
						game.log(player, "将势力变为了", "#y" + get.translation(group + 2));
					}
				}
			},
			mark(dialog, storage, player) {
				if (storage && storage.current) {
					dialog.addSmall([[storage.current], (item, type, position, noclick, node) => lib.skill.Metamorphosis_yzs.$createButton(item, type, position, noclick, node)]);
				}
				if (storage && storage.current2) {
					dialog.add('<div><div class="skill">【' + get.translation(lib.translate[storage.current2 + "_ab"] || get.translation(storage.current2).slice(0, 2)) + "】</div><div>" + get.skillInfoTranslation(storage.current2, player, false) + "</div></div>");
				}
				if (storage && storage.character.length) {
					if (player.isUnderControl(true)) {
						dialog.addSmall([storage.character, "character"]);
					} else {
						dialog.addText("共有" + get.cnNumber(storage.character.length) + "张“秘身”");
					}
				} else {
					return "没有 “秘身”";
				}
			},
			content(storage, player) {
				return "共有" + get.cnNumber(storage.character.length) + "张“秘身”";
			},
			markcount(storage, player) {
				if (storage && storage.character) {
					return storage.character.length;
				}
				return 0;
			},
		},
		addHuashen(player) {
			if (!player.storage.Metamorphosis_yzs) {
				return;
			}
			if (!_status.characterlist) {
				game.initCharacterList();
			}
			_status.characterlist.randomSort();
			for (let i = 0; i < _status.characterlist.length; i++) {
				let name = _status.characterlist[i];
				if (name.indexOf("zuoci") != -1 || name.indexOf("key_") == 0 || name.indexOf("sp_key_") == 0 || get.is.double(name) || player.storage.Metamorphosis_yzs.character.includes(name)) {
					continue;
				}
				if (lib.skill.Metamorphosis_yzs.bannedName.includes(name)) continue;
				let skills = lib.character[name][3]
				if (skills.length) {
					player.storage.Metamorphosis_yzs.character.push(name);
					player.storage.Metamorphosis_yzs.map[name] = skills;
					_status.characterlist.remove(name);
					return name;
				}
			}
		},
		addHuashens(player, num) {
			var list = [];
			for (var i = 0; i < num; i++) {
				var name = lib.skill.Metamorphosis_yzs.addHuashen(player);
				if (name) {
					list.push(name);
				}
			}
			if (list.length) {
				player.syncStorage("Metamorphosis_yzs");
				player.updateMarks("Metamorphosis_yzs");
				game.log(player, "获得了", get.cnNumber(list.length) + "张", "“秘身”");
				lib.skill.Metamorphosis_yzs.drawCharacter(player, list);
			}
		},
		removeHuashen(player, links) {
			player.storage.Metamorphosis_yzs.character.removeArray(links);
			_status.characterlist.addArray(links);
			lib.skill.Metamorphosis_yzs.throwCharacter(player, links)
			game.log(player, "失去了", get.cnNumber(links.length) + "张", "“秘身”");
		},
		drawCharacter(player, list) {
			game.broadcastAll(
				function (player, list) {
					if (player.isUnderControl(true)) {
						var cards = [];
						for (var i = 0; i < list.length; i++) {
							var cardname = "huashen_card_" + list[i];
							lib.card[cardname] = {
								fullimage: true,
								image: "character:" + list[i],
							};
							lib.translate[cardname] = get.rawName2(list[i]);
							cards.push(game.createCard(cardname, "", ""));
						}
						player.$draw(cards, "nobroadcast");
					}
				},
				player,
				list
			);
		},
		throwCharacter(player, list) {
			var cards = [];
			for (var i = 0; i < list.length; i++) {
				var cardname = "huashen_card_" + list[i];
				lib.card[cardname] = {
					fullimage: true,
					image: "character:" + list[i],
				};
				lib.translate[cardname] = get.rawName2(list[i]);
				cards.push(game.createCard(cardname, "", ""));
			}
			player.$throw(cards);
		},
		$createButton(item, type, position, noclick, node) {
			node = ui.create.buttonPresets.character(item, "character", position, noclick);
			const info = lib.character[item];
			const skills = info[3]
			if (skills.length) {
				const skillstr = skills.map(i => `[${get.translation(i)}]`).join("<br>");
				const skillnode = ui.create.caption(`<div class="text" data-nature=${get.groupnature(info[1], "raw")}m style="font-family: ${lib.config.name_font || "xinwei"},xinwei">${skillstr}</div>`, node);
				skillnode.style.left = "2px";
				skillnode.style.bottom = "2px";
			}
			node._customintro = function (uiintro, evt) {
				const character = node.link,
					characterInfo = get.character(node.link);
				let capt = get.translation(character);
				if (characterInfo) {
					capt += `&nbsp;&nbsp;${get.translation(characterInfo.sex)}`;
					let charactergroup;
					const charactergroups = get.is.double(character, true);
					if (charactergroups) {
						charactergroup = charactergroups.map(i => get.translation(i)).join("/");
					} else {
						charactergroup = get.translation(characterInfo.group);
					}
					capt += `&nbsp;&nbsp;${charactergroup}`;
				}
				uiintro.add(capt);

				if (lib.characterTitle[node.link]) {
					uiintro.addText(get.colorspan(lib.characterTitle[node.link]));
				}
				for (let i = 0; i < skills.length; i++) {
					if (lib.translate[skills[i] + "_info"]) {
						let translation = lib.translate[skills[i] + "_ab"] || get.translation(skills[i]).slice(0, 2);
						if (lib.skill[skills[i]] && lib.skill[skills[i]].nobracket) {
							uiintro.add('<div><div class="skilln">' + get.translation(skills[i]) + "</div><div>" + get.skillInfoTranslation(skills[i], null, false) + "</div></div>");
						} else {
							uiintro.add('<div><div class="skill">【' + translation + "】</div><div>" + get.skillInfoTranslation(skills[i], null, false) + "</div></div>");
						}
						if (lib.translate[skills[i] + "_append"]) {
							uiintro._place_text = uiintro.add('<div class="text">' + lib.translate[skills[i] + "_append"] + "</div>");
						}
					}
				}
			};
			return node;
		},
		trigger: {
			global: "roundStart",
		},
		async cost(event, trigger, player) {
			event.result = { bool: false };
			let list = player.storage.Metamorphosis_yzs.character
			const result = await player.chooseButtonTarget()
				.set("ai1", function (button) {
					const player = get.player();
					return Math.max(0, ...game.filterPlayer().map(t => lib.skill.Metamorphosis_yzs.replaceScore(player, t, button.link)));
				})
				.set("ai2", function (target) {
					return lib.skill.Metamorphosis_yzs.replaceScore(get.player(), target, ui.selected.buttons[0]?.link);
				})
				.set("filterTarget", function (card, player, target) {
					if (target.storage.isSub) return false;
					return !target.hasSkill("hidden_yzs") && !lib.skill.Metamorphosis_yzs.bannedName.includes(target.name)
				})
				.set("createDialog", ["你可移去1张【秘身】，将1名人物的角色牌替换为此【秘身】至本轮结束", [list, "character"]])
				.forResult();
			if (result?.bool && result.targets?.length && result.links?.length) {
				event.result = {
					bool: true,
					targets: result.targets,
					cost_data: result.links
				}
			}
		},
		async content(event, trigger, player) {
			let target = event.targets[0];
			let name = event.cost_data[0];
			if (!target || !name) return;
			lib.skill.Metamorphosis_yzs.removeHuashen(player, event.cost_data);
			target.storage.Metamorphosis_yzs_mark = {
				maxHp: target.maxHp,
				name1: target.name1,
			};
			target.markSkill("Metamorphosis_yzs_mark")
			target.playEffectOL(lib.skill.Metamorphosis_yzs.Effect);
			await target.reinitCharacter(target.name1, name);
			if (target.name2) {
				await target.reinitCharacter(target.name2, name);
				target.storage.Metamorphosis_yzs_mark.name2 = target.name2;
			}
			let maxHp = lib.character[name].maxHp;
			if (maxHp) {
				if (maxHp < target.hp) {
					target.storage.Metamorphosis_yzs_mark.exHp = target.hp - maxHp;
				}
				target.maxHp = maxHp;
				target.update();
			}
			target.addSkill("Metamorphosis_yzs_mark")
			target.addTempSkill("Undying_yzs", { global: "roundEnd" });
		},

	},
	MiracleRetail_yzs: {
		group: ["MiracleRetail_yzs_wyc", "MiracleRetail_yzs_draw", "MiracleRetail_yzs_sha", "MiracleRetail_yzs_phaseDraw", "MiracleRetail_yzs_moshu", "MiracleRetail_yzs_moshu1", "MiracleRetail_yzs_moshu3"],
		subSkill: {
			nodraw: {
				forced: true,
				priority: 124,
				trigger: {
					player: "drawBefore"
				},
				filter(event, player) {
					return _status.MiracleRetail_yzs_moshu3 === game.roundNumber;
				},
				async content(event, trigger, player) {
					trigger.cancel();
				}
			},
			moshu1: {
				name: "魔术",
				enable: ["chooseToUse", "chooseToRespond"],
				hiddenCard: function (player, name) {
					return name == 'jiu' || name == "tao" || name == "sha" || name == "shan"
				},
				filter(event, player) {
					let cards = player.getExpansions("MiracleRetail_yzs_moshu");
					if (!["phase", "dying"].includes(event.type)) return false;
					if (event.responded) return false;
					cards = cards.filter(card => get.suit(card, false) != "diamond")
					if (event.type !== "phase") cards = cards.filter(card => get.suit(card, false) == "spade")
					return cards.length;
				},
				swapScore(player, first, second) {
					if (first === second || first.hasSkill("hidden_yzs") || second.hasSkill("hidden_yzs")) return 0;
					const diff = second.countCards("h") - first.countCards("h");
					return (get.attitude(player, first) - get.attitude(player, second)) * diff - 6;
				},
				ai: {
					order: 9,
					save: true,
					skillTagFilter(player, tag, target) {
						if (tag !== "save") return;
						if (target?.hasSkill?.("hidden_yzs")) return false;
						return player.getExpansions("MiracleRetail_yzs_moshu").some(c => get.suit(c, false) === "spade");
					},
					result: { player: 1 },
				},
				chooseButton: {
					dialog(event, player) {
						let cards = player.getExpansions("MiracleRetail_yzs_moshu");
						cards = cards.filter(card => get.suit(card, false) != "diamond")
						if (event.type !== "phase") cards = cards.filter(card => get.suit(card, false) == "spade")
						return ui.create.dialog("魔术", cards);
					},
					check(button) {
						const player = get.player(), suit = get.suit(button.link, false);
						if (suit === "heart") return 10;
						if (suit === "spade") {
							const parent = get.event().getParent();
							const dying = parent.dying || (parent.type === "dying" && _status.dying?.[0]);
							if (dying) return !dying.hasSkill("hidden_yzs") && get.attitude(player, dying) > 0 ? 20 : 0;
							if (player.isDying()) return 20;
							return game.hasPlayer(t => !t.hasSkill("hidden_yzs") && get.attitude(player, t) < 0 && t.hp > 1) ? 4 : 0;
						}
						if (player.hasSkill("MiracleRetail_yzs_moshu2")) return 0;
						const list = game.filterPlayer();
						return Math.max(0, ...list.map(a => Math.max(...list.map(b => lib.skill.MiracleRetail_yzs_moshu1.swapScore(player, a, b))))) / 3;
					},
					backup(links, player) {
						const card = links[0];
						if (get.suit(card, false) == "heart") return {
							name: "魔术",
							cards: links,
							filterCard(card) {
								return lib.skill.MiracleRetail_yzs_moshu1_backup.cards.includes(card);
							},
							selectCard: -1,
							position: "x",
							lose: false,
							discard: false,
							ai: { result: { player: 2 } },
							async content(event, trigger, player) {
								await player.loseToDiscardpile(event.cards);
								await player.changeHujia(1, "gain")
								lib.skill.Metamorphosis_yzs.addHuashens(player, 1);
								await player.draw(2);
								player.skip("phaseDiscard")
							}
						}
						if (get.suit(card, false) == "spade") return {
							name: "魔术",
							cards: links,
							filterCard(card) {
								return lib.skill.MiracleRetail_yzs_moshu1_backup.cards.includes(card);
							},
							selectCard: -1,
							filterTarget: function (card, player, target) {
								return !target.hasSkill("hidden_yzs")
							},
							selectTarget: [1, Infinity],
							position: "x",
							multitarget: true,
							lose: false,
							discard: false,
							ai: {
								result: {
									target(player, target) {
										if (target.isDying()) return 3;
										if (target === player || target.hp <= 1 && player.inRange(target) && player.hasSha()) return 0;
										return -1 - target.countCards("h") / 5;
									},
								},
							},
							content: lib.skill.MiracleRetail_yzs_wyc.content,
						}
						if (get.suit(card, false) == "club") return {
							name: "魔术",
							cards: links,
							filterCard(card) {
								return lib.skill.MiracleRetail_yzs_moshu1_backup.cards.includes(card);
							},
							selectCard: -1,
							filterTarget: function (card, player, target) {
								return !target.hasSkill("hidden_yzs")
							},
							selectTarget: 2,
							multitarget: true,
							lose: false,
							discard: false,
							position: "x",
							ai: {
								result: {
									player(player, target) {
										if (!target) return 0;
										const rate = lib.skill.MiracleRetail_yzs_moshu1.swapScore;
										const first = ui.selected.targets[0];
										return first ? rate(player, first, target) : Math.max(0, ...game.filterPlayer().map(t => rate(player, target, t)));
									},
								},
							},
							async content(event, trigger, player) {
								await player.loseToDiscardpile(event.cards);
								await player.changeHujia(1, "gain")
								await event.targets[0].swapHandcards(event.targets[1]);
								player.addSkill("MiracleRetail_yzs_moshu2");
								player.markAuto("MiracleRetail_yzs_moshu2", event.targets)
							}
						}
					},
					prompt(links, player) {
						const card = links[0];
						if (get.suit(card, false) == "heart") return "摸1张人物牌加入【秘身】，摸2张牌并跳过本回合弃牌阶段"
						if (get.suit(card, false) == "spade") return "将任意名人物送至其一自轮后的次元"
						if (get.suit(card, false) == "club") return "交换2名角色手牌至你下一回合开始"
					},
				},
			},
			moshu2: {
				name: "魔术",
				forced: true,
				charlotte: true,
				priority: -3,
				trigger: {
					player: "phaseBegin"
				},
				filter(event, player) {
					let targets = player.getStorage("MiracleRetail_yzs_moshu2")
					return targets.every(i => i.isIn())
				},
				async content(event, trigger, player) {
					let targets = player.getStorage("MiracleRetail_yzs_moshu2");
					delete player.storage.MiracleRetail_yzs_moshu2;
					player.removeSkill("MiracleRetail_yzs_moshu2")
					await targets[0].swapHandcards(targets[1]);
				}
			},
			moshu3: {
				name: "魔术",
				priority: 5,
				trigger: {
					global: "roundStart"
				},
				filter(event, player) {
					let cards = player.getExpansions("MiracleRetail_yzs_moshu");
					return cards.some(card => get.suit(card, player) == "diamond")
				},
				async cost(event, trigger, player) {
					event.result = { bool: false };
					let cards = player.getExpansions("MiracleRetail_yzs_moshu");
					cards = cards.filter(card => get.suit(card, player) == "diamond");
					if (!cards.length) return;
					let result = await player.chooseButton([`获得1点护甲，然后令牌堆消失至本轮结束`, cards]).set("ai", button => {
						const player = get.player();
						const advantage = game.filterPlayer().reduce((sum, t) =>
							sum - Math.sign(get.attitude(player, t)) * (t.countCards("h") < 3 ? 2 : 1), 0);
						return (player.hp <= 1 ? 2 : 0) + advantage - get.value(button.link, player) / 10;
					}).forResult();
					if (result?.bool && result.links?.length) {
						event.result = { bool: true, cost_data: result.links }
					}
				},
				async content(event, trigger, player) {
					await player.loseToDiscardpile(event.cost_data);
					await player.changeHujia(1, "gain")
					game.addGlobalSkill("MiracleRetail_yzs_nodraw")
					game.broadcastAll(() => {
						_status.MiracleRetail_yzs_moshu3 = game.roundNumber;
					})
					game.broadcastAll(() => {
						const Origin_get_cards = get.cards;
						get.cards = function (num, putBack) {
							if (_status.MiracleRetail_yzs_moshu3 === game.roundNumber) {
								return Origin_get_cards.call(this, 1, putBack)
							}
							// 否则调用原始函数
							return Origin_get_cards.call(this, num, putBack);
						};
						const Origin_get_cardPile = get.cardPile;
						get.cardPile = function (pattern, position, start = "top") {
							if (_status.MiracleRetail_yzs_moshu3 === game.roundNumber) {
								if (position === true) {
									return game.createCard(pattern);
								}
								return null
							}
							return Origin_get_cardPile.call(this, pattern, position, start);
						}
					});
					if (!_status.postReconnect.MiracleRetail_yzs_moshu3) {
						_status.postReconnect.MiracleRetail_yzs_moshu3 = [
							function () {
								const Origin_get_cards = get.cards;
								get.cards = function (num, putBack) {
									if (_status.MiracleRetail_yzs_moshu3 === game.roundNumber) {
										return Origin_get_cards.call(this, 1, putBack)
									}
									// 否则调用原始函数
									return Origin_get_cards.call(this, num, putBack);
								};
								const Origin_get_cardPile = get.cardPile;
								get.cardPile = function (pattern, position, start = "top") {
									if (_status.MiracleRetail_yzs_moshu3 === game.roundNumber) {
										if (position === true) {
											return game.createCard(pattern);
										}
										return null
									}
									return Origin_get_cardPile.call(this, pattern, position, start);
								}
							},
							[],
						];
					}
				}
			},
			moshu: {
				marktext: "魔",
				intro: {
					markcount: "expansion",
					mark(dialog, _, player) {
						const cards = player.getExpansions("MiracleRetail_yzs_moshu");
						dialog.addAuto(cards);
					},
				},
				priority: -9,
				forced: true,
				trigger: {
					player: "phaseUseAfter"
				},
				filter(event, player) {
					return true;
				},
				async content(event, trigger, player) {
					let cards = player.getExpansions("MiracleRetail_yzs_phaseDraw");
					const history = player.getHistory("useCard", evt => evt.getParent(trigger.name) == trigger);
					const num = history.length;
					cards = cards.filter(card => typeof get.number(card, false) == "number" && get.number(card, false) <= num);
					game.broadcastAll((cards) => {
						for (var i = 0; i < cards.length; i++) {
							cards[i].removeGaintag("MiracleRetail_yzs_phaseDraw");
							cards[i].addGaintag("MiracleRetail_yzs_moshu")
						}
					}, cards)
					player.unmarkSkill("MiracleRetail_yzs_phaseDraw")
					if (player.getExpansions("MiracleRetail_yzs_moshu").length) player.markSkill("MiracleRetail_yzs_moshu")
					await player.loseToDiscardpile(player.getExpansions("MiracleRetail_yzs_phaseDraw"));

				}
			},
			phaseDraw: {
				marktext: "术",
				intro: {
					markcount: "expansion",
					mark(dialog, _, player) {
						const cards = player.getExpansions("MiracleRetail_yzs_phaseDraw");
						dialog.addAuto(cards);
					},
				},
				forced: true,
				priority: 3,
				trigger: {
					player: "phaseDrawBefore",
				},
				async content(event, trigger, player) {
					trigger.cancel();
					let result = await player.draw(4).forResult();
					if (result?.cards?.length && player.countCards("h", card => result.cards.includes(card) && get.suit(card, false) != "none")) {
						let result2 = await player.chooseCard(`扣置其中一张，出牌阶段结束时，若你本阶段使用牌数≥扣置牌点数，你将扣置牌置为【魔术】，否则移去此扣置牌`, true)
							.set("filterCard", (card) => {
								const cards = get.event().cards;
								return cards.includes(card) && get.suit(card, false) != "none";
							})
							.set("cards", result.cards)
							.set("ai", (card) => {
								const number = get.number(card, false);
								if (typeof number != "number") return 0;
								const player = get.player();
								const suit = get.suit(card, false);
								const playable = player.countCards("h", c => c !== card && player.hasUseTarget(c));
								const bonus = suit === "heart" ? 4 : suit === "spade" ? 2 : 1;
								return (number <= playable ? 5 + bonus : 0) - number / 2 - get.value(card, player);
							})
							.forResult();
						if (result2?.bool && result2.cards?.length) {
							let next = player.addToExpansion(result2.cards, player, "giveAuto");
							next.gaintag.add("MiracleRetail_yzs_phaseDraw");
							await next;
						}
					}
				},
			},
			draw: {
				trigger: {
					player: "drawAfter",
				},
				priority: -2,
				forced: true,
				filter(event, player) {
					return event.result?.cards?.length
				},
				async content(event, trigger, player) {
					let result = await player.chooseToUse("你摸牌后可使用其中一张牌，然后摸1张牌", function (card, player, event) {
						const cards = get.event().cards;
						if (!cards?.includes(card)) {
							return false;
						}
						return lib.filter.filterCard.apply(this, arguments);
					})
						.set("logSkill", event.name)
						.set("cards", trigger.result?.cards?.length ? trigger.result.cards : [])
						.forResult()
					if (result?.bool) await player.draw();
				},
			},
			sha: {
				forced: true,
				popup: false,
				priority: -1255123,
				trigger: {
					player: "useCard",
				},
				filter(event, player) {
					return event.card.name == "sha" && event.addCount !== false;
				},
				async content(event, trigger, player) {
					player.addSkill("MiracleRetail_yzs_shaused")
				},
				mod: {
					cardUsable: function (card, player, num) {
						if (card.name == 'sha' && player.hasSkill('MiracleRetail_yzs_shaused')) return false;
					},
					cardEnabled(card, player) {
						if (card.name == 'sha' && player.hasSkill('MiracleRetail_yzs_shaused')) return false;
					},
				}
			},
			shaused: {
				forced: true,
				popup: false,
				trigger: {
					player: "phaseBegin"
				},
				filter(event, player) {
					return !event.skill;
				},
				priority: 214,
				async content(event, trigger, player) {
					player.removeSkill("MiracleRetail_yzs_shaused")
				}
			},
		},
		locked: true,
		nobracket: true,
		init: function (player, skill) {
			player.yzs_InitShunfaji("MiracleRetail_yzs");
		},
		onremove(player, skill) {
			if (player.node.yzs_shunfajiButtons) {
				player.node.yzs_shunfajiButtons.forEach(btn => { if (btn.innerHTML == get.translation("MiracleRetail_yzs")) btn.delete() });
			}
		},
		clickable: function (player) {
			player.yzs_UseShunfaji("MiracleRetail_yzs");
		},
		clickableFilter: function (player) {
			let cards = player.getExpansions("MiracleRetail_yzs_moshu");
			cards = cards.filter(card => get.suit(card, false) == "spade")
			if (!cards.length) {
				return false;
			}
			if (!game.hasPlayer(function (target) {
				return !target.hasSkill("hidden_yzs")
			})) return false;
			return true
		},
		clickableContent: async function (event, trigger, player) {
			let cards = player.getExpansions("MiracleRetail_yzs_moshu");
			cards = cards.filter(card => get.suit(card, false) == "spade")
			if (!cards.length) return;
			let result = await player.chooseButtonTarget()
				.set("ai1", function (button) {
					return 12 - get.value(button.link, get.player());
				})
				.set("ai2", function (target) {
					const att = get.attitude(get.player(), target);
					return target.isDying() ? att * 2 : -att * (1 + target.countCards("h") / 5);
				})
				.set("filterTarget", function (card, player, target) {
					return !target.hasSkill("hidden_yzs")
				})
				.set("selectTarget", [1, Infinity])
				.set("createDialog", ["将任意名人物送至其一自轮后的次元", cards])
				.forResult()
			if (result?.bool && result.links?.length && result.targets?.length) {
				await player.useSkill("MiracleRetail_yzs_wyc", result.links, result.targets);
			}
		},
		multitarget: true,
	},
	MiracleRetail_yzs_wyc: {
		locked: true,
		multitarget: true,
		lose: false,
		discard: false,
		async content(event, trigger, player) {
			await player.loseToDiscardpile(event.cards);
			await player.changeHujia(1, "gain");
			for (const target of event.targets) {
				target.setMark("ciyuanchaoyue_yzs_effect", 1, false);
				target.playEffectOL(lib.skill.ciyuanchaoyue_yzs.Effect);
				await target.addSkill("ciyuanchaoyue_yzs_effect");
			}
		}
	},
	//陈序
	jinling_yzs: {
		isSkipCard(card) {
			return get.type(card, null, false) === "equip" || get.number(card, false) === 9;
		},
		canSkip(player, target) {
			if (!target?.isIn() || target !== _status.currentPhase || target === player || target.hasSkill("hidden_yzs")) return false;
			return player.getExpansions("jinling_yzs").some(lib.skill.jinling_yzs.isSkipCard) &&
				lib.phaseName.some(name => !target.getStorage("jinling_yzs_skip").includes(name));
		},
		async chooseSkipCard(event, player, target) {
			event.result = { bool: false };
			const cards = player.getExpansions("jinling_yzs").filter(lib.skill.jinling_yzs.isSkipCard);
			if (!cards.length) return;
			const result = await player.chooseButton([`禁令：移去一张牌，摸两张牌并跳过${get.translation(target)}下回合的一个阶段`, cards], false)
				.set("target", target)
				.set("ai", button => {
					const player = get.player(), target = get.event().target;
					if (get.attitude(player, target) >= 0) return 0;
					return 12 - get.value(button.link, player);
				})
				.forResult();
			if (result?.bool && cards.includes(result.links?.[0])) {
				event.result = { bool: true, cost_data: [result.links[0]] };
			}
		},
		async applySkip(event, player, target) {
			await player.loseToDiscardpile(event.cost_data);
			await player.draw(2);
			if (!target.isIn()) return;
			// 此处触发事件是出牌阶段或伤害，不含下回合的 phaseList。
			const phases = lib.phaseName.filter(name => !target.getStorage("jinling_yzs_skip").includes(name));
			if (phases.length) {
				const list = phases.map(name => [name, get.translation(name)]);
				const result = await player.chooseButton([`禁令：跳过${get.translation(target)}下回合任意一个阶段`, [list, "textbutton"]], true)
					.set("target", target)
					.set("ai", button => {
						const target = get.event().target;
						const phase = button.link;
						if (get.attitude(get.player(), target) >= 0) {
							if (phase === "phaseJudge" && (target.hasJudge("lebu") || target.hasJudge("bingliang"))) return 6;
							return phase === "phaseDiscard" ? 5 : phase === "phaseJudge" ? 3 : 0;
						}
						if (phase === "phaseUse") return target.hasJudge("lebu") ? 4 : 6;
						if (phase === "phaseDraw") return target.hasJudge("bingliang") ? 3 : 5;
						return ({ phaseZhunbei: 2, phaseJieshu: 1 })[phase] || 0;
					})
					.forResult();
				const phase = result?.links?.[0];
				if (phases.includes(phase)) {
					target.addSkill("jinling_yzs_skip");
					target.markAuto("jinling_yzs_skip", [phase]);
				}
			}
			const result = await player.chooseCard("你可将1张手牌扣置为【禁令】，本阶段结束后你获得【禁令】").set("ai", lib.skill.jinling_yzs.chooseOrder).forResult();
			if (result?.bool && result.cards?.length) {
				const next = player.addToExpansion(result.cards, player, "giveAuto");
				next.gaintag.add("jinling_yzs");
				await next;
				if (target.isIn()) {
					target.addTempSkill("jinling_yzs_mark", { player: "phaseUseAfter" });
					target.setMark("jinling_yzs_mark", 1, false);
				}
			}
		},
		chooseOrder(card) {
			const player = get.player(), target = _status.currentPhase;
			if (!target || get.attitude(player, target) >= 0) return 0;
			const black = get.color(card, player) === "black";
			const danger = player.hp <= 2 || target.countCards("h") >= 4;
			return 6 + (black === danger ? 1 : 0) + (lib.skill.jinling_yzs.isSkipCard(card) ? 2 : 0) - get.value(card, player);
		},
		cancelScore() {
			const { player, target, usedCard, affected } = get.event();
			if (!affected?.length) return -get.attitude(player, target);
			return -affected.reduce((sum, t) => sum + get.effect(t, usedCard, target, player), 0);
		},
		group: ["jinling_yzs_gain", "jinling_yzs_use", "jinling_yzs_damage", "jinling_yzs_phaseEnd"],
		subSkill: {
			mark: {
				charlotte: true,
				onremove: true,
			},
			skip: {
				name: "禁令",
				charlotte: true,
				onremove: true,
				priority: 14,
				trigger: {
					player: "phaseBegin",
				},
				filter(event, player) {
					return player.getStorage("jinling_yzs_skip").length;
				},
				forced: true,
				async content(event, trigger, player) {
					// 仅标记本回合实际存在的首个对应阶段，保留额外阶段来源，避免缺段时顺延。
					const list = trigger.phaseList.slice();
					for (const phase of player.getStorage("jinling_yzs_skip")) {
						const index = list.findIndex(name => name.split("|")[0] === phase);
						if (index !== -1) list[index] = list[index].replace(phase, `skip${phase.slice(5)}-jinling_yzs`);
					}
					trigger.phaseList = list;
					player.removeSkill(event.name);
				},
			},
			phaseEnd: {
				audio: "jinling_yzs_use",
				name: "禁令",
				priority: -4,
				trigger: { global: "phaseUseEnd" },
				filter(event, player) {
					return lib.skill.jinling_yzs.canSkip(player, event.player) &&
						!event.player.hasHistory("useCard", evt => evt.getParent("phaseUse") === event);
				},
				logTarget: "player",
				async cost(event, trigger, player) {
					await lib.skill.jinling_yzs.chooseSkipCard(event, player, trigger.player);
				},
				async content(event, trigger, player) {
					await lib.skill.jinling_yzs.applySkip(event, player, trigger.player);
				},
			},
			damage: {
				audio: "jinling_yzs_use",
				name: "禁令",
				priority: -3,
				trigger: { player: "damageEnd" },
				filter(event, player) {
					return event.num > 0 && lib.skill.jinling_yzs.canSkip(player, event.source);
				},
				logTarget: "source",
				async cost(event, trigger, player) {
					await lib.skill.jinling_yzs.chooseSkipCard(event, player, trigger.source);
				},
				async content(event, trigger, player) {
					await lib.skill.jinling_yzs.applySkip(event, player, trigger.source);
				},
			},
			use: {
				name: "禁令",
				priority: -6,
				audio: "ext:一中杀/audio/skill:2",
				trigger: {
					global: "useCard"
				},
				filter(event, player) {
					if (event.player != _status.currentPhase) return false;
					if (!event.player.countMark("jinling_yzs_mark")) return false;
					event.player.clearMark("jinling_yzs_mark", false);
					if (!event.player.isIn()) return false;
					if (event.player.hasSkill("hidden_yzs")) return false;
					return player.countExpansions("jinling_yzs") > 0;
				},
				logTarget: `player`,
				async cost(event, trigger, player) {
					event.result = { bool: false };
					let cards = player.getExpansions("jinling_yzs");
					let result = await player.chooseButton(["禁令", cards], false)
						.set("filterButton", function (button) {
							const card = get.event().card;
							if (get.color(button.link) == "black") {
								return get.is.damageCard(card, true)
							} else if (get.color(button.link) == "red") {
								return !get.is.damageCard(card, true)
							}
							return false;
						})
						.set("target", trigger.player)
						.set("card", trigger.card)
						.set("usedCard", trigger.card)
						.set("affected", trigger.targets || [])
						.set("ai", lib.skill.jinling_yzs.cancelScore)
						.forResult();
					if (result?.bool && result.links?.length) {
						event.result = { bool: true, cost_data: result.links }
					}
				},
				async content(event, trigger, player) {
					let cards = event.cost_data;
					await player.loseToDiscardpile(cards);
					await player.draw(2);
					trigger.targets.length = 0;
					trigger.all_excluded = true;
					game.log(trigger.card, "被无效了");
					let result = await player.chooseCard("你可将1张手牌扣置为【禁令】，本阶段结束后你获得【禁令】").set("ai", lib.skill.jinling_yzs.chooseOrder).forResult();
					if (result?.bool && result.cards?.length) {
						let next = player.addToExpansion(result.cards, player, "giveAuto");
						next.gaintag.add("jinling_yzs");
						await next;
						if (_status.currentPhase?.isIn()) {
							_status.currentPhase.addTempSkill("jinling_yzs_mark", { player: "phaseUseAfter" })
							_status.currentPhase.setMark("jinling_yzs_mark", 1, false);
						}
					}
				},
			},
			gain: {
				audio: "jinling_yzs",
				forced: true,
				priority: -4,
				trigger: {
					global: "phaseUseAfter"
				},
				filter(event, player) {
					return player.countExpansions("jinling_yzs") > 0;
				},
				async content(event, trigger, player) {
					await player.gain(player.getExpansions("jinling_yzs"), "giveAuto");
				}
			},
		},
		marktext: "禁",
		intro: {
			markcount: "expansion",
			mark(dialog, _, player) {
				const cards = player.getExpansions("jinling_yzs");
				if (player.isUnderControl(true) && cards.length) dialog.addAuto(cards);
				else return "共有" + get.cnNumber(cards.length) + "张【禁令】";
			},
		},
		locked: true,
		priority: -9,
		audio: "ext:一中杀/audio/skill:2",
		trigger: {
			global: "phaseUseBegin"
		},
		filter(event, player) {
			return event.player != player && player.countCards("h") > 0;
		},
		async cost(event, trigger, player) {
			event.result = await player.chooseCard("你可将1张手牌扣置为【禁令】，本阶段结束后你获得【禁令】").set("ai", lib.skill.jinling_yzs.chooseOrder).forResult();
		},
		async content(event, trigger, player) {
			let next = player.addToExpansion(event.cards, player, "giveAuto");
			next.gaintag.add("jinling_yzs");
			await next;
			if (_status.currentPhase?.isIn()) {
				_status.currentPhase.addTempSkill("jinling_yzs_mark", { player: "phaseUseAfter" })
				_status.currentPhase.setMark("jinling_yzs_mark", 1, false);
			}
		},
	},
	shouxu_yzs: {
		group: ["shouxu_yzs_use", "shouxu_yzs_respond"],
		subSkill: {
			use: {
				audio: "jinling_yzs_use",
				priority: 1,
				trigger: {
					global: "useCard"
				},
				filter(event, player) {
					let cards = event.player.getExpansions("shouxu_yzs");
					cards = cards.filter(card => card.name == event.card.name);
					return cards.length
				},
				async cost(event, trigger, player) {
					event.result = { bool: false };
					let cards = trigger.player.getExpansions("shouxu_yzs");
					let result = await player.chooseButton([`你可移去1张牌名为 ${get.translation(trigger.card)} 的【序】以无效之`, cards])
						.set("filterButton", (button) => {
							return get.name(button.link, false) == get.event().cardname;
						})
						.set("usedCard", trigger.card)
						.set("affected", trigger.targets || [])
						.set("ai", lib.skill.jinling_yzs.cancelScore)
						.set("target", trigger.player)
						.set("cardname", trigger.card.name)
						.forResult()
					if (result?.bool && result.links?.length) {
						event.result = { bool: true, cost_data: result.links }
					}
				},
				async content(event, trigger, player) {
					await trigger.player.loseToDiscardpile(event.cost_data);
					trigger.targets.length = 0;
					trigger.all_excluded = true;
					game.log(trigger.card, "被无效了");
				},
			},
			respond: {
				audio: "jinling_yzs_use",
				priority: 1,
				trigger: {
					global: "respond"
				},
				filter(event, player) {
					let cards = event.player.getExpansions("shouxu_yzs");
					cards = cards.filter(card => card.name == event.card.name);
					return cards.length
				},
				async cost(event, trigger, player) {
					event.result = { bool: false };
					let cards = trigger.player.getExpansions("shouxu_yzs");
					let result = await player.chooseButton([`你可移去1张牌名为 ${get.translation(trigger.card)} 的【序】以无效之`, cards])
						.set("filterButton", (button) => {
							return get.name(button.link, false) == get.event().cardname;
						})
						.set("ai", button => {
							const player = get.player();
							const target = get.event().target;
							return -get.attitude(player, target);
						})
						.set("target", trigger.player)
						.set("cardname", trigger.card.name)
						.forResult()
					if (result?.bool && result.links?.length) {
						event.result = { bool: true, cost_data: result.links }
					}
				},
				async content(event, trigger, player) {
					await trigger.player.loseToDiscardpile(event.cost_data);
					trigger.cancel();
					let evt = trigger.getParent();
					if (evt.name == "chooseToRespond") {
						evt.result.bool = false;
					}
				},
			},
		},
		locked: true,
		priority: 2,
		marktext: "序",
		intro: {
			markcount: "expansion",
			mark(dialog, _, player) {
				const cards = player.getExpansions("shouxu_yzs");
				if (game.me.hasSkill("shouxu_yzs") && cards.length) dialog.addAuto(cards);
				else return "共有" + get.cnNumber(cards.length) + "张【序】";
			},
		},
		audio: "jinling_yzs",
		trigger: {
			player: "phaseUseBegin"
		},
		filter(event, player) {
			return player.countCards("h") > 0 && game.hasPlayer(cur => !cur.hasSkill("hidden_yzs") && cur.countExpansions("shouxu_yzs") < 3);
		},
		async cost(event, trigger, player) {
			event.result = { bool: false };
			let selectedCards = [];
			let given_map = {};
			while (player.countCards("h", card => !selectedCards.includes(card)) && selectedCards.length < 2) {
				let result = await player.chooseCardTarget()
					.set("prompt", `你可将至多${2 - selectedCards.length}张手牌扣置为任意角色的【序】（每名角色至多3张）并结束本阶段`)
					.set("filterTarget", (card, player, target) => {
						return !target.hasSkill("hidden_yzs") && target.countExpansions("shouxu_yzs") < 3
					})
					.set("filterCard", (card) => {
						return !get.event().selectedCards.includes(card);
					})
					.set("selectCard", [1, 2 - selectedCards.length])
					.set("selectedCards", selectedCards)
					.set("ai1", card => {
						const player = get.player();
						if (!get.event().selectedCards.length && player.countCards("h", c => player.hasValueTarget(c)) > 1) return 0;
						const common = ["sha", "shan", "tao"].includes(get.name(card, player));
						return (common ? 7 : 3) - get.value(card, player);
					})
					.set("ai2", target => {
						const player = get.player(), cards = ui.selected.cards;
						if (target.countExpansions("shouxu_yzs") + cards.length > 3) return 0;
						const known = target.getKnownCards(player).some(c => cards.some(card => c.name === card.name));
						return -get.attitude(player, target) * (known ? 3 : 1 + target.countCards("h") / 6);
					})
					.forResult();
				if (result?.bool && result.cards?.length && result.targets?.length) {
					selectedCards.addArray(result.cards);
					const target = result.targets[0];
					const id = target.playerid
					if (!given_map[id]) {
						given_map[id] = [];
					}
					given_map[id].addArray(result.cards)
				} else {
					break;
				}
			}
			if (selectedCards.length) event.result = { bool: true, cost_data: given_map }
		},
		async content(event, trigger, player) {
			const given_map = event.cost_data;
			for (const i in given_map) {
				const target = (_status.connectMode ? lib.playerOL : game.playerMap)[i];
				player.line(target, "green");
				let next = target.addToExpansion(given_map[i], player, "giveAuto");
				next.gaintag.add("shouxu_yzs");
				await next;
			}
			trigger.cancel();
		},
	},
	xuanpan_yzs: {
		group: ["xuanpan_yzs_limited", "xuanpan_yzs_lose", "xuanpan_yzs_mark"],
		subSkill: {
			mark: {
				charlotte: true,
				onremove: true,
			},
			lose: {
				priority: 2,
				forced: true,
				popup: false,
				trigger: {
					global: ["loseToDiscardpileBegin"]
				},
				filter(event, player) {
					const evt = event.getParent();
					if (player != evt.player) return false;
					return event.cards.some(card => card.hasGaintag("shouxu_yzs") || card.hasGaintag("jinling_yzs"))
				},
				async content(event, trigger, player) {
					player.addTempSkill("xuanpan_yzs_mark");
					player.addMark("xuanpan_yzs_mark", 1, false);
					if (player.countMark("xuanpan_yzs_mark") % 3 == 0) trigger.xuanpan_yzs = true;
				}
			},
		},
		locked: true,
		limited: true,
		skillAnimation: false,
		init: function (player, skill) {
			player.yzs_InitShunfaji("xuanpan_yzs");
		},
		onremove(player, skill) {
			if (player.node.yzs_shunfajiButtons) {
				player.node.yzs_shunfajiButtons.forEach(btn => { if (btn.innerHTML == get.translation("xuanpan_yzs")) btn.delete() });
			}
		},
		clickable: function (player) {
			player.yzs_UseShunfaji("xuanpan_yzs");
		},
		hiddenCard: function (player, name) {
			return name == 'jiu' || name == "tao" || name == "sha" || name == "shan"
		},
		clickableFilter: function (player) {
			if (player.awakenedSkills.includes("xuanpan_yzs_limited")) return false;
			return player.countCards("h") && game.hasPlayer(cur => cur.countExpansions("shouxu_yzs"))
		},
		clickableContent: async function (event, trigger, player) {
			if (!(player.countCards("h") && game.hasPlayer(cur => cur.countExpansions("shouxu_yzs")))) return;
			let result = await player.chooseTarget(`是否发动【宣判】?<br>你用1张手牌交换【序】`)
				.set("filterTarget", function (card, player, target) {
					return !target.hasSkill("hidden_yzs") && target.countExpansions("shouxu_yzs")
				})
				.set("ai", target => lib.skill.xuanpan_yzs_limited.exchangeScore(get.player(), target))
				.forResult();
			if (result?.bool && result.targets?.length) {
				let next = player.useSkill("xuanpan_yzs_limited");
				next.targets = result.targets;
				await next;
			}
		},
		audio: "jinling_yzs",
		priority: 2,
		forced: true,
		trigger: {
			global: ["loseToDiscardpile"]
		},
		filter(event, player) {
			return event.xuanpan_yzs
		},
		async content(event, trigger, player) {
			player.restoreSkill("xuanpan_yzs_limited");
			if (_status.currentPhase?.isIn()) await _status.currentPhase.damage();
			await player.recover();
		}
	},
	xuanpan_yzs_limited: {
		audio: "jinling_yzs",
		enable: ["chooseToUse", "chooseToRespond"],
		filterTarget: function (card, player, target) {
			return !target.hasSkill("hidden_yzs") && target.countExpansions("shouxu_yzs")
		},
		filter(event, player) {
			if (player.awakenedSkills.includes("xuanpan_yzs_limited")) return false;
			let evt = event.getParent();
			if (evt.name != "phaseUse" && evt.name != "_save") return false;
			if (event.responded) return false;
			return true
		},
		exchangeScore(player, target) {
			if (!target || !player.countCards("h")) return 0;
			const cost = Math.min(...player.getCards("h").map(c => get.value(c, player)));
			const gain = Math.max(0, ...target.getExpansions("shouxu_yzs").map(c => get.value(c, player)));
			return gain - cost - (player.hp <= 1 ? 0 : 1);
		},
		ai: {
			order: 6,
			result: { player(player, target) { return lib.skill.xuanpan_yzs_limited.exchangeScore(player, target); } },
		},
		async content(event, trigger, player) {
			player.awakenSkill("xuanpan_yzs_limited");
			let target = event.target;
			let dialog = [];
			function filterButton(button, player) {
				if (!ui.selected.buttons || !ui.selected.buttons.length) return true;
				if (ui.selected.buttons[0].link.hasGaintag("shouxu_yzs")) {
					return !button.link.hasGaintag("shouxu_yzs")
				} else {
					return button.link.hasGaintag("shouxu_yzs")
				}
				return false;
			}

			function processAI(button) {
				const card = button.link, player = get.player();
				return card.hasGaintag("shouxu_yzs") ? get.value(card, player) : 10 - get.value(card, player);
			}

			if (target.getExpansions("shouxu_yzs").length > 0) {
				dialog.push(`${get.translation(target)}的【序】`);
				dialog.push(target.getExpansions("shouxu_yzs"))
			}
			if (player.getCards("h").length > 0) {
				dialog.push(`你的手牌`);
				dialog.push(player.getCards("h"))
			}
			if (dialog.length < 4) {
				return;
			}
			let next = player.chooseButton(2, dialog);
			next.set("target", target);
			next.set("forced", false);
			next.set("filterButton", filterButton);
			next.set("complexSelect", true);
			next.set("ai", processAI);
			let result = await next.forResult();
			if (result?.bool && result.links?.length) {
				const pushs = result.links.filter(card => !card.hasGaintag("shouxu_yzs"));
				const gains = result.links.filter(card => card.hasGaintag("shouxu_yzs"))
				let next = target.addToExpansion(pushs, player, "giveAuto")
				next.gaintag.add("shouxu_yzs");
				await next;
				await player.gain(gains, "giveAuto");
			}
			const evt = event.getParent(2);
			if (evt.name == "chooseToUse") {
				evt.goto(0);
				delete evt.openskilldialog;
			}
		},
	},
	//芙兰朵露
	sichong_yzs: {
		// 清空后各端都读不到旧记录，用本次清空的花色数选择回调。
		EchoEffects: {
			1: player => lib.skill.sichong_yzs.playEchoes?.(player, 1),
			2: player => lib.skill.sichong_yzs.playEchoes?.(player, 2),
			3: player => lib.skill.sichong_yzs.playEchoes?.(player, 3),
			4: player => lib.skill.sichong_yzs.playEchoes?.(player, 4),
		},
		playEchoes(player, count) {
			// 只取本机当前可见的武将图，双将时跟随芙兰所在的一侧。
			const deputy = player.name2 === "Flandre_yzs";
			const avatar = deputy ? player.node?.avatar2 : player.node?.avatar;
			const hidden = () => !avatar?.isConnected || player.isUnseen?.(deputy ? 1 : 0) || avatar.classList.contains("hidden");
			if (hidden() || !ui.arena?.isConnected) return;
			const skin = getComputedStyle(avatar);
			if (skin.visibility !== "visible" || Number(skin.opacity) === 0 || skin.backgroundImage === "none") return;
			const colors = ["#ff567a", "#76edff", "#ffcb55", "#b899ff"];
			const layer = document.createElement("div");
			layer.setAttribute("aria-hidden", "true");
			layer.inert = true;
			layer.style.cssText = "position:absolute;inset:0;overflow:visible;pointer-events:none;transition:none;z-index:4;";
			// 浅复制头像，不复制操作按钮、技能标记和交互事件。原节点的样式始终不变。
			const echoes = Array.from({ length: count }, (_, i) => {
				const copy = avatar.cloneNode(false);
				for (const attr of copy.getAttributeNames()) copy.removeAttribute(attr);
				copy.style.cssText = "position:absolute;pointer-events:none;transition:none;will-change:transform,opacity;box-sizing:border-box;";
				Object.assign(copy.style, {
					backgroundImage: skin.backgroundImage, backgroundSize: skin.backgroundSize,
					backgroundPosition: skin.backgroundPosition, backgroundRepeat: skin.backgroundRepeat,
					borderRadius: skin.borderRadius, clipPath: skin.clipPath,
					boxShadow: "0 0 0 2px " + colors[i] + ", 0 0 23px " + colors[i] + ", inset 0 0 25px " + colors[i],
					filter: "saturate(0.8) brightness(1.18)",
				});
				layer.appendChild(copy);
				return copy;
			});
			const skill = lib.skill.sichong_yzs;
			let observer;
			lib.skill.MasterSpark_yzs.playSpellEffect(avatar, [], 2160, (fx, t) => {
				const { ctx, tau, ease, glow, star } = fx, canvas = ctx.canvas;
				if (hidden() || skin.visibility !== "visible" || Number(skin.opacity) === 0) {
					canvas.remove();
					return;
				}
				if (!observer) {
					const arena = canvas.parentElement;
					arena.appendChild(layer);
					// 画布正常结束、被提前移除或后台超时，头像副本都随同清理。
					observer = new MutationObserver(() => {
						if (canvas.isConnected) return;
						observer.disconnect();
						layer.remove();
					});
					observer.observe(arena, { childList: true });
				}
				const rect = avatar.getBoundingClientRect(), plane = layer.getBoundingClientRect(), box = canvas.getBoundingClientRect();
				if (!rect.width || !rect.height || !plane.width || !plane.height || !box.width || !box.height) {
					canvas.remove();
					return;
				}
				// 屏幕缩放和武将位移动时，画布与副本共用实时头像中心。
				const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
				const unit = Math.min(rect.width, rect.height) / 116;
				const w = rect.width / unit, h = rect.height / unit;
				const sx = canvas.width / box.width, sy = canvas.height / box.height;
				ctx.setTransform(sx * unit, 0, 0, sy * unit, (cx - box.left) * sx, (cy - box.top) * sy);
				const split = ease(t / 0.24) * (1 - ease((t - 0.72) / 0.28));
				const spread = ease(t / 0.19) * (1 - ease((t - 0.78) / 0.22));
				// 靠窗边的座位压缩近侧半径，给虚影留出半张牌的余量。
				const left = cx / unit, right = (window.innerWidth - cx) / unit;
				const top = cy / unit, bottom = (window.innerHeight - cy) / unit;
				const reach = (room, size, extra) => Math.min(size / 2 + extra, Math.max(0, room - size * 0.3 - 6));
				const x1 = reach(left, w, 98), x2 = reach(right, w, 98);
				const y1 = reach(top, h, 36), y2 = reach(bottom, h, 36);
				const orbit = (a, b, v) => 0.5 * (b - a + (a + b) * v) * split;
				for (let i = 0; i < count; i++) {
					const angle = tau * (i / count + (t - 0.5) * 1.32) + Math.PI / 4;
					const depth = (1 + Math.sin(angle)) / 2;
					const radius = (0.42 + depth * 0.16) * split + (1 - split) * 0.96;
					const x = orbit(x1, x2, Math.cos(angle)), y = orbit(y1, y2, Math.sin(angle));
					const style = echoes[i].style;
					style.left = (cx - plane.left) / plane.width * 100 + "%";
					style.top = (cy - plane.top) / plane.height * 100 + "%";
					style.width = rect.width / plane.width * 100 + "%";
					style.height = rect.height / plane.height * 100 + "%";
					style.opacity = split * (0.65 + 0.18 * depth);
					style.transform = `translate(${100 * x / w - 50}%,${100 * y / h - 50}%) rotate(${0.15 * Math.cos(angle)}rad) scale(${radius})`;
					for (let j = 0; j < 12; j++) {
						const a = angle - j * 0.045, k = (1 - j / 12) * split;
						const px = orbit(x1, x2, Math.cos(a)), py = orbit(y1, y2, Math.sin(a));
						glow(px, py, 19 * k, colors[i] + "86");
						star(px, py, 8 * k, a, j % 3 ? colors[i] : "#fffbdc", 4, 0.24);
					}
				}
				skill.drawWings(fx, t, w, h, spread, left, right, top);
			});
		},
		drawWings({ ctx, tau, glow, star }, t, w, h, spread, left, right, top) {
			// 黑色翼骨由头像两侧展开，棱晶依次亮起，随翼尖摆动。
			const gems = ["#ff3863", "#ff852f", "#ffe652", "#59f98c", "#36ebff", "#568cff", "#b367ff", "#ff76ca"];
			for (const side of [-1, 1]) {
				ctx.save();
				ctx.translate(side * (w / 2 - 4), -h * 0.12);
				const room = (side < 0 ? left : right) - w / 2;
				const span = Math.max(0.38, Math.min(1, room / 161));
				ctx.scale(side * spread * span, 0.64 + spread * 0.36);
				// 上排武将的翼尖向下收，避免被屏幕上缘截去。
				ctx.transform(1, Math.max(0, (128 + h * 0.12 - top) / 144), 0, 1, 0, 0);
				ctx.rotate(0.36 * (1 - spread) + 0.043 * Math.sin(t * tau * 2));
				const arc = x => -0.64 * x - 14 * Math.sin(Math.PI * x / 149);
				ctx.beginPath();
				ctx.moveTo(0, 8);
				ctx.bezierCurveTo(32, -7, 30, -32, 79, -52);
				ctx.quadraticCurveTo(121, -66, 146, -106);
				ctx.lineTo(160, -101);
				ctx.lineTo(145, -119);
				ctx.quadraticCurveTo(126, -86, 94, -80);
				ctx.lineTo(101, -97);
				ctx.lineTo(75, -71);
				ctx.bezierCurveTo(44, -60, 33, -33, 0, -11);
				ctx.closePath();
				ctx.fillStyle = "#1b1026";
				ctx.strokeStyle = "#ffcd8e";
				ctx.lineWidth = 3;
				ctx.stroke();
				ctx.fill();
				ctx.beginPath();
				ctx.moveTo(2, -6);
				ctx.quadraticCurveTo(53, -59, 86, -66);
				ctx.quadraticCurveTo(129, -78, 145, -108);
				ctx.strokeStyle = "#8d3350";
				ctx.lineWidth = 2;
				ctx.stroke();
				for (let j = 0; j < gems.length; j++) {
					const x = 15 + 17.5 * j, y = arc(x), color = gems[j];
					const shimmer = 0.5 + 0.5 * Math.sin(17 * t - j * 0.84);
					const size = (j === 0 || j === 7 ? 0.72 : 1) * Math.min(1, Math.max(0, 1.65 * spread - j * 0.086));
					ctx.save();
					ctx.translate(x, y);
					ctx.rotate(0.15 + 0.19 * Math.sin(t * 12 - 0.43 * j));
					ctx.scale(size, size);
					const chain = 11 + (j % 3) * 4;
					ctx.beginPath();
					ctx.moveTo(0, -5);
					ctx.lineTo(0, chain);
					ctx.strokeStyle = "#19132d";
					ctx.lineWidth = 3;
					ctx.stroke();
					ctx.translate(0, chain);
					glow(0, 16, 27 + shimmer * 9, color + "91");
					ctx.beginPath();
					ctx.moveTo(0, 0);
					ctx.lineTo(10, 13);
					ctx.lineTo(0, 40);
					ctx.lineTo(-10, 13);
					ctx.closePath();
					ctx.fillStyle = color;
					ctx.fill();
					ctx.strokeStyle = "#fff4d8";
					ctx.lineWidth = 1.45;
					ctx.stroke();
					ctx.beginPath();
					ctx.moveTo(0, 0);
					ctx.lineTo(-9, 13);
					ctx.lineTo(2, 16);
					ctx.lineTo(0, 40);
					ctx.lineTo(-3, 14);
					ctx.fillStyle = "#ffffffbb";
					ctx.fill();
					ctx.beginPath();
					ctx.moveTo(2, 16);
					ctx.lineTo(9, 13);
					ctx.lineTo(0, 39);
					ctx.fillStyle = "#35155484";
					ctx.fill();
					star(-3, 12, 2 + 6 * shimmer, 0, "#ffffff", 4, 0.22);
					ctx.restore();
				}
				ctx.restore();
			}
		},
		locked: true,
		forced: true,
		priority: -4,
		intro: {
			content: "记录过的花色：$",
		},
		trigger: {
			player: "useCardToPlayered",
			target: "useCardToTargeted",
		},
		filter(event, player) {
			if (event.card.name != "sha") return false;
			return ["club", "spade", "diamond", "heart"].includes(get.suit(event.card));
		},
		async content(event, trigger, player) {
			//game.log(trigger.target)
			//	player.$moveImageTo(trigger.target, 1000, lib.assetURL + `/extension/阴阳师杀/Yuhun/xinfan_yuxinyan.png`,)
			if (!player.getStorage("sichong_yzs").includes(get.suit(trigger.card))) {
				player.markAuto("sichong_yzs", get.suit(trigger.card))
			} else {
				const x = player.getStorage("sichong_yzs").length
				player.storage.sichong_yzs = [];
				player.markSkill("sichong_yzs");
				player.unmarkSkill("sichong_yzs");
				if (x <= 0) return;
				player.playEffectOL(lib.skill.sichong_yzs.EchoEffects[x]);
				player.yzs_addPP();
				await player.recoverTo(x);
				await player.draw(x);
			}
		}
	},
	Laevatein_yzs: {
		GainEffect: player => lib.skill.Laevatein_yzs.playEmbers?.(player),
		SlashEffect: (player, ...targets) => lib.skill.Laevatein_yzs.playSlash?.(player, targets),
		playEmbers(player) {
			lib.skill.MasterSpark_yzs.playSpellEffect(player, [], 1420, ({ ctx, tau, ease, glow, ring, star }, t) => {
				const rise = ease(t / 0.32), flare = ease((t - 0.14) / 0.33);
				ctx.translate(0, 53 - 58 * rise - 14 * t);
				glow(0, 0, 114 * rise, "#fa2603c9");
				ring(0, 40, 69 * rise, "#ffb120", 2, 15);
				for (let i = 0; i < 22; i++) {
					const f = (i / 22 + 1.6 * t) % 1;
					const x = Math.cos(i * 2.4) * (59 - 31 * f);
					star(x, 41 - 136 * f, 2 + (1 - f) * 6, i + t, i % 2 ? "#ffd171" : "#ff4b26", 4);
				}
				ctx.rotate(-0.12);
				ctx.scale(rise, rise);
				ctx.fillStyle = "#591335";
				ctx.fillRect(-30, -40, 60, 80);
				ctx.strokeStyle = "#ffd17a";
				ctx.lineWidth = 2;
				ctx.strokeRect(-30, -40, 60, 80);
				ctx.strokeRect(-25, -35, 50, 70);
				ctx.translate(0, 35);
				for (let i = 0; i < 3; i++) {
					const size = (1 - 0.28 * i) * flare, sway = 10 * Math.sin(17 * t + i);
					ctx.save();
					ctx.scale(size, size);
					ctx.beginPath();
					ctx.moveTo(0, 8);
					ctx.bezierCurveTo(-31, 8, -50, -23, -34, -65);
					ctx.quadraticCurveTo(-31, -45, -17, -42);
					ctx.bezierCurveTo(-26, -76, 22 + sway, -80, 7 + sway, -111);
					ctx.quadraticCurveTo(40 + sway, -71, 24, -40);
					ctx.quadraticCurveTo(39, -46, 38, -65);
					ctx.bezierCurveTo(57, -20, 28, 8, 0, 8);
					ctx.fillStyle = ["#fe3016d9", "#ff9d12", "#fff194"][i];
					ctx.fill();
					ctx.restore();
				}
				ctx.textAlign = "center";
				ctx.fillStyle = "#a62116";
				ctx.font = "bold 29px SimSun, serif";
				ctx.fillText("杀", 0, -12);
			});
		},
		playSlash(player, targets) {
			lib.skill.MasterSpark_yzs.playSpellEffect(player, targets, 1550, ({ ctx, ends, tau, ease, glow, star }, t) => {
				const fly = ease(t / 0.34), swing = ease((t - 0.21) / 0.48), hit = ease((t - 0.46) / 0.39);
				const angle = -1.52 + 2.22 * swing;
				for (const end of ends.length ? ends : [{ x: 0, y: 0 }]) {
					ctx.save();
					ctx.translate(end.x * fly, end.y * fly - 36 * Math.sin(Math.PI * fly));
					glow(0, 0, 105, "#fe340196");
					// 两层火弧跟随剑尖，挥过后收束为余烬。
					ctx.save();
					ctx.translate(-43, 20);
					ctx.globalAlpha *= 1 - ease((t - 0.59) / 0.29);
					ctx.scale(fly, fly);
					for (let i = 0; i < 3; i++) {
						ctx.beginPath();
						ctx.arc(0, 0, 116 + i * 5, angle - 1.86 * swing, angle);
						ctx.strokeStyle = ["#ff3914a8", "#ff941a", "#ffea83"][i];
						ctx.lineWidth = [22, 10, 3][i];
						ctx.stroke();
					}
					ctx.rotate(angle);
					for (let i = 0; i < 13; i++) {
						const x = 22 + 8 * i, h = 22 + (i % 4) * 7 + 7 * Math.sin(19 * t + i);
						ctx.beginPath();
						ctx.moveTo(x - 14, 3);
						ctx.quadraticCurveTo(x - 19, -11, x - 6, -h);
						ctx.quadraticCurveTo(x - 4, -18, x + 14, 1);
						ctx.fillStyle = i % 2 ? "#ff4516" : "#ff9015";
						ctx.fill();
					}
					ctx.fillStyle = "#872241";
					ctx.fillRect(-26, -5, 26, 10);
					ctx.strokeStyle = "#ffe195";
					ctx.lineWidth = 2;
					ctx.strokeRect(-26, -5, 26, 10);
					ctx.beginPath();
					ctx.moveTo(0, 0);
					ctx.lineTo(14, -17);
					ctx.lineTo(97, -10);
					ctx.lineTo(130, 0);
					ctx.lineTo(97, 10);
					ctx.lineTo(14, 17);
					ctx.closePath();
					ctx.fillStyle = "#ff621a";
					ctx.fill();
					ctx.stroke();
					ctx.beginPath();
					ctx.moveTo(9, 0);
					ctx.lineTo(22, -9);
					ctx.lineTo(127, 0);
					ctx.lineTo(22, 9);
					ctx.fillStyle = "#fff7ab";
					ctx.fill();
					star(0, 0, 29, 0, "#ffc435", 4, 0.36);
					star(0, 0, 13, 0, "#de1048", 4, 0.42);
					star(127, 0, 16, t * 4, "#fff9e1", 4, 0.2);
					ctx.restore();
					for (let i = 0; i < 21; i++) {
						const a = i * tau / 21 + t, r = (64 + (i % 5) * 13) * hit;
						star(Math.cos(a) * r, Math.sin(a) * r, (i % 3 + 2) * 5 * hit * (1 - hit), a, i % 2 ? "#ff9c14" : "#ffef96", 4);
					}
					star(0, 0, 64 * Math.sin(Math.PI * hit), 0.56, "#fff5be", 8, 0.2);
					ctx.restore();
				}
			});
		},
		group: ["Laevatein_yzs_use", "Laevatein_yzs_slash"],
		subSkill: {
			slash: {
				// 使用牌时属性已经结算。每次火杀仅广播一次，含明置转火和多目标。
				silent: true,
				popup: false,
				forced: true,
				lastDo: true,
				trigger: { player: "useCard" },
				filter(event) {
					return event.card?.name === "sha" && game.hasNature(event.card, "fire");
				},
				async content(event, trigger, player) {
					player.playEffectOL(lib.skill.Laevatein_yzs.SlashEffect, ...trigger.targets);
				},
			},
			use: {
				priority: 5,
				direct: true,
				popup: false,
				trigger: {
					player: ["useCard"],
				},
				filter(event, player) {
					if (event.addCount === false) return false;
					return player.hasHistory("lose", evt => {
						return (evt.relatedEvent || evt.getParent()) == event && evt.hs.length && Object.values(evt.gaintag_map).flat().includes("visible_Laevatein_yzs");
					})
				},
				async content(event, trigger, player) {
					if (trigger.addCount !== false) {
						trigger.addCount = false;
						trigger.player.getStat("card")[trigger.card.name]--;
					}
				},
			},
		},
		nobracket: true,
		direct: true,
		trigger: {
			global: "discard"
		},
		filter(event, player) {
			let evt = event.getParent(2);
			let cards = event.cards
			//	game.log(evt.player, event.cards, cards);
			if (evt?.player == player && (evt?.name == "phaseDiscard" || evt?.name == "pohuai_yzs")) {
				return (cards.some(card => get.name(card, false) == "sha"));
			}
			return false;
		},
		async content(event, trigger, player) {
			let cards = trigger.cards
			cards = cards.filter(card => get.name(card, false) == "sha");
			await player.gain(cards, "gain2");
			const next = game.createEvent("faceUpCard");
			next.player = player;
			next.cards = cards;
			next.skill = "Laevatein_yzs";
			next.setContent(async (event, trigger, player) => {
				const { cards } = event;
				game.log(player, "明置了", cards);
				game.addCardKnower(
					cards,
					game.filterPlayer(() => true)
				);
				game.broadcastAll(cards => {
					cards.forEach(card => card.addGaintag("visible_Laevatein_yzs"));
				}, cards);
				player.playEffectOL(lib.skill.Laevatein_yzs.GainEffect);
			});
		},
		mod: {
			cardname(card, player) {
				if (card.hasGaintag("visible_Laevatein_yzs")) {
					return "sha"
				}
			},
			cardnature(card, player) {
				if (card.hasGaintag("visible_Laevatein_yzs")) {
					return "fire"
				}
			},
			aiOrder(card, player, num) {
				if (card.cards?.some?.(c => c.hasGaintag("visible_Laevatein_yzs"))) {
					return num + 4;
				}
			},
			aiValue(player, card, num) {
				if (card.cards?.some?.(c => c.hasGaintag("visible_Laevatein_yzs"))) {
					return num + 4;
				}
			},
			aiUseful(player, card, num) {
				if (card.cards?.some?.(c => c.hasGaintag("visible_Laevatein_yzs"))) {
					return num + 4;
				}
			},
			targetInRange: function (card) {
				if (card.cards?.some?.(c => c.hasGaintag("visible_Laevatein_yzs"))) {
					return true;
				}
			},
			cardUsable: function (card, num) {
				if (card.cards?.some?.(c => c.hasGaintag("visible_Laevatein_yzs"))) {
					return Infinity;
				}
			},
		},
	},
	pohuai_yzs: {
		Effect: (player, target) => lib.skill.pohuai_yzs.playShatter?.(player, target),
		playShatter(player, target) {
			if (!target?.isConnected) return;
			if (lib.config.background_audio) game.yzs_playAudio("ext:一中杀/audio/skill/huizhen_yzs_shatter.mp3");
			let rect = target.node?.avatar?.getBoundingClientRect();
			if (!rect?.width || !rect.height) rect = target.getBoundingClientRect();
			const size = Math.min(rect.width, rect.height);
			if (!size) return;
			// 每条断层从上一条的折点生长。节点分别为横坐标、纵坐标、裂口半宽。
			const fissures = [
				[0, [[-8, 6, 13], [13, -18, 9], [8, -26, 6], [37, -46, 5], [34, -53, 2], [81, -109, 0]]],
				[0, [[-8, 6, 12], [-3, 22, 8], [-32, 37, 7], [-25, 50, 4], [-71, 102, 0]]],
				[0.03, [[-8, 6, 8], [-25, -17, 5], [-43, -14, 3], [-52, -34, 3], [-109, -53, 0]]],
				[0.05, [[-8, 6, 9], [21, 16, 6], [31, 8, 3], [49, 31, 5], [67, 31, 1], [92, 59, 0]]],
				[0.08, [[13, -18, 5], [45, -17, 3], [61, -29, 1], [103, -28, 0]]],
				[0.09, [[-25, -17, 4], [-18, -35, 2], [-30, -42, 3], [-38, -91, 0]]],
				[0.10, [[-3, 22, 5], [13, 42, 3], [8, 48, 2], [30, 99, 0]]],
				[0.12, [[-32, 37, 3], [-52, 25, 3], [-60, 32, 1], [-104, 21, 0]]],
				[0.15, [[8, -26, 3], [5, -49, 2], [13, -59, 1], [7, -81, 0]]],
				[0.17, [[37, -46, 2], [51, -44, 1], [79, -63, 0]]],
				[0.18, [[49, 31, 3], [42, 52, 1.5], [59, 79, 0]]],
				[0.20, [[-52, 25, 2], [-72, 4, 1], [-90, 5, 0]]],
				[0.22, [[-25, 50, 2], [-14, 58, 1], [-17, 74, 0]]],
			].map(([delay, line]) => [delay, line.map(([x, y, width], i) => {
				const prev = line[i - 1] || line[i], next = line[i + 1] || line[i];
				const dx = next[0] - prev[0], dy = next[1] - prev[1];
				const scale = width / Math.hypot(dx, dy);
				return [x, y, -dy * scale, dx * scale];
			})]);
			// 用目标自己的头像定中心和大小。指向自己时也不依赖 ends 中的目标列表。
			lib.skill.MasterSpark_yzs.playSpellEffect(target, [], 1370, ({ ctx, ease }, t) => {
				if (!target.isConnected) return;
				ctx.scale(Math.min(1.6, rect.width / size), Math.min(1.5, rect.height / size * 0.8));
				const tear = ease((t - 0.13) / 0.19), close = ease((t - 0.62) / 0.38);
				const shock = Math.sin(Math.PI * tear);
				const width = (0.22 + 0.84 * tear + 0.4 * shock) * (1 - close);
				ctx.translate(3 * shock * Math.sin(t * 126), 2 * shock * Math.cos(t * 143));
				ctx.lineJoin = "miter";
				ctx.miterLimit = 2.4;
				ctx.fillStyle = "#030305";
				ctx.strokeStyle = "#fffefa";
				ctx.lineWidth = 2.3 * (1 - close);
				ctx.beginPath();
				for (const [delay, line] of fissures) {
					if (t <= delay) continue;
					const progress = ease((t - delay) / 0.21) * (line.length - 1);
					const end = Math.floor(progress);
					for (let i = 0; i <= end; i++) {
						const [x, y, nx, ny] = line[i];
						if (i) ctx.lineTo(x + nx * width, y + ny * width);
						else ctx.moveTo(x + nx * width, y + ny * width);
					}
					if (end < line.length - 1) {
						const [x, y] = line[end], [tx, ty] = line[end + 1];
						ctx.lineTo(x + (tx - x) * (progress - end), y + (ty - y) * (progress - end));
					}
					for (let i = end; i >= 0; i--) {
						const [x, y, nx, ny] = line[i];
						ctx.lineTo(x - nx * width, y - ny * width);
					}
					ctx.closePath();
				}
				// 先描一圈纸白切边再整片落墨，交汇处不会被白线切断。
				ctx.stroke();
				ctx.fill();
				// 墨片从各自的折点迸出，翻转后下坠。
				for (let i = 0; i < 24; i++) {
					const flight = (t - 0.18 - 0.04 * (i % 5)) / 0.66;
					if (flight <= 0 || flight >= 1) continue;
					const [x, y] = fissures[i % 8][1][1];
					const a = Math.atan2(y, x) + 0.69 * Math.sin(i * 4);
					const r = (74 + 36 * Math.cos(i * 7)) * flight * (2 - flight);
					const w = (3 + i % 5) * Math.sin(Math.PI * flight);
					ctx.save();
					ctx.translate(x + r * Math.cos(a), y + r * Math.sin(a) - 31 * flight + 59 * flight * flight);
					ctx.rotate(a + flight * 4 * Math.sin(i * 3));
					ctx.scale(1, Math.cos(flight * (2 + i % 4)));
					ctx.beginPath();
					ctx.moveTo(-1.9 * w, 0);
					ctx.lineTo(w, -w);
					ctx.lineTo(0.5 * w, 0.4 * w);
					ctx.lineTo(-w, w);
					ctx.closePath();
					ctx.lineWidth = 1.5;
					ctx.stroke();
					ctx.fill();
					ctx.restore();
				}
			});
		},
		enable: "phaseUse",
		filter(event, player) {
			if (!player.countMark("yzs_PP")) return false;
			return game.hasPlayer(function (target) {
				return lib.skill.pohuai_yzs.filterTarget(null, player, target)
			})
		},
		filterTarget: function (card, player, target) {
			return !target.hasSkill("hidden_yzs")
		},
		selectTarget: 1,
		async content(event, trigger, player) {
			player.yzs_removePP()
			player.playEffectOL(lib.skill.pohuai_yzs.Effect, event.target);
			if (event.target.countDiscardableCards(player, "hej") < 2) {
				await event.target.damage();
				await event.target.draw(2);
			} else {
				await player.discardPlayerCard(event.target, 2, "hej", (button) => {
					const { player, target } = get.event(), card = button.link;
					if (player === target) {
						if (get.position(card) === "j") return 12;
						if (get.name(card, false) === "sha" && !card.hasGaintag("visible_Laevatein_yzs")) return 10;
						return 6 - get.value(card, player);
					}
					return lib.card.guohe.ai.button(button);
				})
			}
		},
		ai: {
			order: 8,
			result: {
				target(player, target) {
					if (player == target) {
						if (player.countDiscardableCards(player, "hej") < 2) {
							if (player.hp + player.hujia <= 2) return -1;
							return player.countCards("h") <= 1 && get.damageEffect(player, player, player) > -8 ? 1 : 0;
						}
						return 1.7 * player.countCards("h", card => get.name(card) == "sha" && !card.hasGaintag("visible_Laevatein_yzs")) - 3;
					} else {
						if (target.countDiscardableCards(player, "hej") < 2) {
							return get.damageEffect(target, player, target) + get.effect(target, { name: "wuzhong" }, player, target);
						}
						return 2 * get.effect(target, { name: "guohe" }, player, target);
					}
				},
			},
			expose: 0.3,
			threaten: 1.2,
		},
	},
	//伏黑惠
	shizhongying_yzs: {
		group: ["shizhongying_yzs_ying", "shizhongying_yzs_use"],
		subSkill: {
			ying: {
				priority: -3,
				trigger: {
					player: "useCard"
				},
				forced: true,
				filter(event, player) {
					return event.cards.some(card => get.name(card, false) == "ying")
				},
				async content(event, trigger, player) {
					await player.draw();
				}
			},
			use: {
				audio: "ext:一中杀/audio/skill:5",
				locked: true,
				hiddenCard(player, name) {
					var list = player.getStorage("shizhongying_yzs").slice(0);
					return list.some(i => i[1] == name) && player.countCards("h");
				},
				enable: ["chooseToUse"],
				filter(event, player) {
					var list = player.getStorage("shizhongying_yzs").slice(0);
					if (!list.length) {
						return false;
					}
					if (!player.countCards("h")) {
						return false;
					}
					for (var i of list) {
						if (event.filterCard(get.autoViewAs({ name: i[1], number: i[0], isCard: false }, "unsure"), player, event)) {
							if (player.hasCards("h", card => get.number(card, player) == i[0])) return true;
						}
					}
					return false;
				},
				chooseButton: {
					dialog(event, player) {
						var list = player.getStorage("shizhongying_yzs").slice(0);
						var list2 = [];
						for (var i of list) {
							var type = get.type2(i[1], false);
							if (event.filterCard(get.autoViewAs({ name: i[1], number: i[0], isCard: false, }, "unsure"), player, event)) {
								if (player.hasCards("h", card => get.number(card, player) == i[0]) && !list2.some(c => c[2] == i[1])) list2.push([type, "", i[1]]);
							}
						}
						return ui.create.dialog("十种影", [list2, "vcard"]);
					},
					check(button) {
						const player = get.player(), name = button.link[2];
						const numbers = player.getStorage("shizhongying_yzs").filter(i => i[1] === name).map(i => i[0]);
						const materials = player.getCards("h", c => numbers.includes(get.number(c, player)));
						if (!materials.length) return 0;
						const cost = Math.min(...materials.map(c => get.value(c, player) - (get.name(c, false) === "ying" ? 4 : 0)));
						if (get.event().getParent().type !== "phase") return 12 - cost;
						const value = player.getUseValue({ name, isCard: false }, null, true);
						return value > 0 ? value - Math.max(0, cost - 4) : 0;
					},
					backup(links, player) {
						return {
							audio: links[0][2] == "moxuluo_yzs" ? "ext:一中杀/audio/skill:1" : "shizhongying_yzs_use",
							filterCard(card) {
								const player = get.player();
								var storage = player.getStorage("shizhongying_yzs").slice(0);
								let list = [];
								storage.forEach(function (item, index) {
									if (item[1] == links[0][2]) list.push(item[0])
								})
								return list.includes(get.number(card, player));
							},
							selectCard: 1,
							position: "h",
							check(card) {
								const player = get.player();
								const responding = get.event().type !== "phase";
								return (responding ? 12 : 7) + (get.name(card, false) === "ying" ? 4 : 0) - get.value(card, player);
							},
							popname: true,
							viewAs: {
								name: links[0][2],
								isCard: false,
							},
						};
					},
					prompt(links, player) {
						return "将1张手牌当做【" + get.translation(links[0][2]) + "】使用";
					},
				},
				ai: {
					save: true,
					respondShan: true,
					skillTagFilter(player, tag, arg) {
						if (!player.countCards("h") || player.isTempBanned("shizhongying_yzs")) {
							return false;
						}
						const available = name => player.getStorage("shizhongying_yzs").some(([number, saved]) =>
							saved === name && player.hasCard(c => get.number(c, player) === number, "h"));
						if (tag == "respondShan") {
							if (arg == "respond") {
								return false;
							}
							return available("shan");
						}
						return available("tao") || (arg === player && available("jiu"));
					},
					order: 4,
					result: {
						player: 1,
					},
					threaten: 1.9,
				},
			},
		},
		marktext: "影",
		intro: {
			markcount(storage) {
				return storage.length;
			},
			mark(dialog, content, player) {
				const storage = player.getStorage("shizhongying_yzs").sort(function (a, b) {
					return a[0] - b[0];
				});
				if (storage.length) {
					dialog.addText("当前记录的点数和牌名：");
					storage.forEach(function (item, index) {
						dialog.addText(item[0] + "=>" + get.translation(item[1]));
					})
				}
			},
		},
		nobracket: true,
		locked: true,
		priority: -4,
		trigger: {
			player: "useCardAfter"
		},
		filter(event, player) {
			if (!player.countCards("h")) return false;
			return !get.is.convertedCard(event.card) && (get.type(event.card) == "basic" || get.type(event.card) == "trick")
		},
		async cost(event, trigger, player) {
			const storage = player.getStorage("shizhongying_yzs").sort(function (a, b) {
				return a[0] - b[0];
			});
			let str = ``;
			if (storage.length) {
				str += `当前已经记录过：`;
				storage.forEach(function (item, index) {
					str += item[0] + " ";
				})
			}
			event.result = await player.chooseCard("h", `你可重铸1张手牌，若之点数为数字且你未记录过，你记录之，此后你可将此点数的牌当做此即时牌使用。<br>${str}`)
				.set("recordName", get.name(trigger.card, false))
				.set("ai", (card) => {
					const player = get.player();
					const storage = player.getStorage("shizhongying_yzs");
					const v = get.value(card, player);
					const number = get.number(card, player)
					if (!storage.some(i => i[0] == number) && number > 1 && number < 11) {
						const useful = ["tao", "wuzhong", "wuxie", "shan", "shunshou"].includes(get.event().recordName);
						return (useful ? 8 : 6) - v;
					}
					return 4 - v;
				})
				.forResult();
		},
		async content(event, trigger, player) {
			await player.recast(event.cards);
			const number = get.number(event.cards[0], player);
			const storage = player.getStorage("shizhongying_yzs");
			if (!storage.some(i => i[0] == number) && number > 1 && number < 11) {
				player.markAuto("shizhongying_yzs", [[number, get.name(trigger.card, false)]])
				game.log(player, "记录了", number, get.name(trigger.card, false))
				//	await player.draw();
			}
		}
	},
	zongying_yzs: {
		locked: true,
		getYing(count) {
			var cards = [];
			if (typeof count != "number") {
				count = 1;
			}
			while (count--) {
				let card = game.createCard("ying", "spade", Math.ceil(13 * Math.random()));
				cards.push(card);
			}
			return cards;
		},
		priority: 1,
		trigger: {
			player: "phaseJieshuBegin"
		},
		forced: true,
		popup:false,
		async content(event, trigger, player) {
			await player.gain(lib.skill.zongying_yzs.getYing(2), "gain2");
			await player.chooseToUse("你可以使用一张牌",).set("logSkill", event.name);
		}
	},
	qianheanyiting_yzs: {
		group: ["qianheanyiting_yzs_fight"],
		subSkill: {
			fight: {
				trigger: {
					global: "yzs_ExpandDomainBegin",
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
			//		player.tempBanSkill("qianheanyiting_yzs", { global: "roundStart" })
					const animation = () => {
						var video = game.yzs_createEffectMedia("VIDEO");
						video.className = "anime";

						Object.assign(video, {
							src: lib.assetURL + "/extension/一中杀/image/background/qianheanyiting_yzs.MP4",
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
						_status.tempMusic = `ext:一中杀/audio/qianheanyiting_yzs.mp3`;

						// 2. 调用播放逻辑
						game.yzs_playBackgroundMusic();
						game.yzs_onBackgroundMusicEnd(() => {
							delete _status.tempMusic;
							game.yzs_playBackgroundMusic();
						}, { once: true });

					}
					trigger.addExpandPlayer(player, "qianheanyiting_yzs", "thunder", event.cards.length, animation)
				},
				sub: true,
				sourceSkill: "qianheanyiting_yzs",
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
		prompt: `${get.poptip("lingyuzhankai_yzs")}：每回合结束时，你发动${get.poptip("zongying_yzs")}`,
		check(card) {
			let player = _status.event.player;
			const reserve = player.hp <= 2 ? 2 : 1;
			if (ui.selected.cards.length >= player.countCards("h") - reserve) return 0;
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
					src: lib.assetURL + "/extension/一中杀/image/background/qianheanyiting_yzs.MP4",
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
				_status.tempMusic = `ext:一中杀/audio/qianheanyiting_yzs.mp3`;

				// 2. 调用播放逻辑
				game.yzs_playBackgroundMusic();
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
				const reserve = player.hp <= 2 ? 2 : 1;
				if (Math.min(cheap, player.countCards("h") - reserve) <= (_status._yzsDomainCount || 0)) return 0;
				return player.getStorage("shizhongying_yzs").length >= 2 ? 9 : 0;
			},
			result: {
				player: 1,
			},
			threaten: 1.5,
		},
	},
	qianheanyiting_yzs_skill: {
		locked: true,
		popup: false,
		domainskill: true,
		forced: true,
		trigger: {
			player: ["phaseEnd"],
		},
		filter(event, player) {
			//		if (player.hasSkill("SimpleDomain_yzs_buff")) return false;
			return get.itemtype(_status._yzsDomainPlayer) == "player"
		},
		async content(event, trigger, player) {
			await _status._yzsDomainPlayer.useSkill("zongying_yzs")
		},
		priority: -25,
	},
	tiaofuyishi_yzs: {
		subSkill: {
			kill: {
				charlotte: true,
				trigger: {
					global: "die"
				},
				filter(event, player) {
					return event.player == player.getStorage("tiaofuyishi_yzs_kill") && event.source == player;
				},
				priority: 23,
				forced: true,
				popup: false,
				async content(event, trigger, player) {
					player.markAuto("shizhongying_yzs", [[1, "moxuluo_yzs"]])
				}
			}
		},
		//	audio: "ext:一中杀/audio/skill:1",
		nobracket: true,
		limited: true,
		skillAnimation: false,
		enable: "phaseUse",
		filter(event, player) {
			return game.hasPlayer(function (target) {
				return lib.skill.tiaofuyishi_yzs.filterTarget(null, player, target)
			})
		},
		filterTarget: function (card, player, target) {
			return player == target;
		},
		selectTarget: 1,
		async content(event, trigger, player) {
			player.awakenSkill(event.name);
			player.addSkill("tiaofuyishi_yzs_kill")

			game.log(player, '开启了“魔虚罗”的调伏仪式');
			game.broadcastAll(() => {
				game.yzs_playAudio("ext:一中杀/audio/skill/tiaofuyishi_yzs1.MP3");
			});
			player.$fullscreenpop("布瑠部", "thunder")
			await new Promise(r => setTimeout(r, 1300))
			player.$fullscreenpop("由良由良", "thunder")
			await new Promise(r => setTimeout(r, 1800))
			game.broadcastAll(() => {
				ui.background.style.transition = 'none';
				ui.background.style.filter = 'brightness(0.3)';
				ui.backgroundMusic.pause();
				game.yzs_playAudio("ext:一中杀/audio/skill/tiaofuyishi_yzs2.MP3");
			});
			await new Promise(r => setTimeout(r, 6000))

			// 与其他召唤物共用结算入口，避免调伏仪式重新覆盖联机判胜函数。
			const result = await player.yzs_addPlayerOL(player, "Makora_yzs", null, true, {
				startCards: 0,
				dieRemove: false,
				noCheckResult: true,
				noIdentity: true,
				neutral: true,
				noDieAfter: true,
				animate: false,
			}).forResult();
			event.result = result;
			const newPlayer = result.target;
			player.setStorage("tiaofuyishi_yzs_kill", newPlayer);

			const Makora = newPlayer;
			Makora.addSkill("rg_treasure_ban");
			Makora.addSkill("yzs_NeutralAttitude")

			game.broadcastAll(() => {
				var video = game.yzs_createEffectMedia("VIDEO");
				//	video.className = "anime";

				Object.assign(video, {
					src: lib.assetURL + "/extension/一中杀/image/background/tiaofuyishi_yzs.MP4",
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
						var music = lib.config.background_music;
						if (music && music != "music_off") ui.backgroundMusic.play();
						video.remove();
					}, 1000)//1s后移除视频
				})
				document.body.appendChild(video);
				setTimeout(() => {
					video.style.opacity = "1";
					setTimeout(() => {
						game.yzs_setBackgroundImage(ui.background, 'extension/一中杀/image/background/tiaofuyishi_yzs.jpg');
					}, 500)
				}, 50)

				setTimeout(() => {
					ui.background.style.transition = 'none';
					ui.background.style.filter = 'brightness(1)';
				}, 2250)
			});
			await new Promise(r => setTimeout(r, 1000))
			player.$fullscreenpop("八握剑", "thunder")
			await new Promise(r => setTimeout(r, 2000))
			player.$fullscreenpop("异戒神将", "thunder")
			await new Promise(r => setTimeout(r, 2500))
			player.$fullscreenpop("魔虚罗", "thunder")
		},
		ai: {
			order(item, player2) {
				if (player2.hp + player2.hujia < 3 || !player2.hasSha()) return 0;
				return player2.countCards("h") >= 4 && game.hasPlayer(t => get.attitude(player2, t) < 0) ? 5 : 0;
			},
			result: {
				player: 1,
			},
			threaten: 2,
		},
	},
	//中立态度
	yzs_NeutralAttitude: {
		group: ["yzs_NeutralAttitude_damage", "yzs_NeutralAttitude_die"],
		subSkill: {
			die: {
				charlotte: true,
				silent: true,
				fixed: true,
				forceDie: true,
				forceOut: true,
				trigger: {
					player: ["dieAfter"],
				},
				filter(event, player) {
					return !event.reverseOut
				},
				async content(event, trigger, player) {
					const next = game.createEvent("yzs_dieRemove_after", false, trigger);
					next.player = player;
					next.forceDie = true;
					next.forceOut = true;
					next.setContent(async (event, trigger, player) => {
						await player.yzs_removePlayerOL();
					})
					trigger.next.remove(next);
					trigger.after.push(next);
				},
			},
			damage: {
				popup: false,
				forced: true,
				priority: 3124,
				trigger: {
					player: "damageAfter"
				},
				filter(event, player) {
					return event.source;
				},
				async content(event, trigger, player) {
					if (!player.storage.yzs_NeutralAttitude) player.storage.yzs_NeutralAttitude = new Map();
					if (!player.storage.yzs_NeutralAttitude.has(trigger.source)) player.storage.yzs_NeutralAttitude.set(trigger.source, 0)
					player.storage.yzs_NeutralAttitude.set(trigger.source, player.storage.yzs_NeutralAttitude.get(trigger.source) + trigger.num)
				}
			}
		},
		priority: 214,
		popup: false,
		trigger: {
			player: "phaseAfter",
		},
		forced: true,
		async content(event, trigger, player) {
			player.ai.modAttitudeFrom = function (from, to, att) {
				let at = att || 0;
				if (Number.isNaN(at)) at = 0;
				//你对其他角色的态度
				if (to == from?._source) {
					//game.log(from._source)
					at = -1;
				}
			//	game.log(from,at,to);
				if (from.storage.yzs_NeutralAttitude?.has?.(to)) at -= from.storage.yzs_NeutralAttitude.get(to)
				return at;
			};
			if (player.storage.yzs_NeutralAttitude === undefined) player.storage.yzs_NeutralAttitude = new Map();
			for (const [key, value] of player.storage.yzs_NeutralAttitude) {
				if (value > 0) player.storage.yzs_NeutralAttitude.set(key, value - 1);
			}
		},
	},
	//爱莉希雅
	yzs_wanciwang: {
		nobracket: true,
		locked: true,
		priority: -5,
		trigger: {
			player: "drawAfter"
		},
		filter(event, player) {
			return event.result?.cards?.length > 0;
		},
		async cost(event, trigger, player) {
			event.result = {
				bool: false, cards: [], targets: [], cost_data: new Map()
			};
			let cards = trigger.result.cards.slice();
			while (cards.some(card => get.name(card, player) == "sha")) {
				let result1 = await player.chooseCardTarget(false)
					.set("filterTarget", (card, player, target) => {
						if (target.hasSkill("hidden_yzs")) return false;
						for (let i = 0; i <= 4; i++) {
							if (target.hasEquipableSlot(i)) {
								return true;
							}
						}
						return false;
					})
					.set("prompt", "万雌王")
					.set("prompt2", `你摸牌后可将其中的【杀】当做${get.poptip("yzs_Girlyheart")}置入场上任意装备栏，然后摸置入数张牌<br>当前为第${event.result.cards.length + 1}张`)
					.set("filterCard", (card, player, target) => {
						if (get.name(card, player) != "sha") return false;
						if (!get.event().cardsx.includes(card)) return false;
						return true
					})
					.set("ai1", card => 8 - get.value(card, get.player()))
					.set("planned", event.result.targets.slice())
					.set("ai2", target => {
						const player = get.player();
						if (get.event().planned.includes(target)) return 0;
						const hearts = target.countCards("e", c => get.name(c, target).startsWith("yzs_Girlyheart"));
						const att = get.attitude(player, target);
						const slots = [1, 2, 3, 4].filter(i => target.hasEquipableSlot(i));
						if (!slots.length) return 0;
						const empty = slots.some(i => !target.getEquip(i));
						const mitigate = hearts % 2 === 0;
						const defensive = target.hp <= 2 || target !== _status.currentPhase;
						const benefit = mitigate === defensive ? 1 : -1;
						return att * (benefit * (target.hp <= 2 ? 2 : 1) - (empty ? 0 : 1) + (target === player ? 0.5 : 0));
					})
					.set("cardsx", cards)
					.set("position", "h")
					.forResult()
				if (!result1?.bool || !result1?.cards?.length || !result1?.targets?.length) {
					return false;
				}
				const target = result1.targets[0];
				const choices = [];
				for (let i = 1; i <= 4; i++) {
					if (target.hasEquipableSlot(i)) {
						choices.push(`equip${i}`);
					}
				}
				if (!choices.length) {
					return;
				}
				const result2 = await player
					.chooseControl(choices)
					.set("prompt", `请选择为${get.translation(target)}置入【少女心】的装备栏`)
					.set("recipient", target)
					.set("ai", () => {
						const { controls, recipient, player } = get.event();
						const score = slot => {
							const equip = recipient.getEquip(slot);
							if (!equip) return 1;
							if (get.name(equip, recipient).startsWith("yzs_Girlyheart")) return -20;
							return -Math.sign(get.attitude(player, recipient)) * get.value(equip, recipient);
						};
						return controls.slice().sort((a, b) => score(b) - score(a))[0];
					})
					.forResult();
				const card = get.autoViewAs({
					name: "yzs_Girlyheart_" + result2.control
				}, result1.cards)
				//	card.subtypes = [result2.control];

				event.result.bool = true;
				cards.removeArray(result1.cards);
				event.result.targets.push(target)
				event.result.cards.addArray(result1.cards);
				if (event.result.cost_data.has(target)) {
					event.result.cost_data.set(target, event.result.cost_data.get(target).concat([card]))
				} else {
					event.result.cost_data.set(target, [card])
				}
			}
		},
		async content(event, trigger, player) {
			const cost_data = event.cost_data;
			for (let target of event.targets) {
				if (!cost_data.has(target)) continue;
				const cards = cost_data.get(target);
				target.addSkill("yzs_Girlyheart_skill")
				for (let card of cards) {
					await player.$give(card, target, false);
					await target.equip(card);
				}
			}
			await player.draw(event.cards.length);
		},
		mod: {
			maxHandcard(player, num) {
				return num + player.countCards("e", card => get.name(card, player).startsWith("yzs_Girlyheart"));
			},
		},
	},
	yzs_Girlyheart_skill: {
		group: ["yzs_Girlyheart_skill_phaseAfter", "yzs_Girlyheart_skill_damage"],
		subSkill: {
			phaseAfter: {
				trigger: {
					player: "phaseAfter"
				},
				priority: 4,
				forced: true,
				filter(event, player) {
					let suits = [];
					game.getGlobalHistory("useCard", evt => {
						if (!suits.includes(evt.card.suit)) {
							suits.push(evt.card.suit)
						}
					});
					return player.countCards("e", card => get.name(card, player).startsWith("yzs_Girlyheart") && suits.includes(get.suit(card, player)))
				},
				async content(event, trigger, player) {
					let suits = [];
					game.getGlobalHistory("useCard", evt => {
						if (!suits.includes(evt.card.suit)) {
							suits.push(evt.card.suit)
						}
					});
					const cards = player.getCards("e", card => get.name(card, player).startsWith("yzs_Girlyheart") && suits.includes(get.suit(card, player)))
					if (cards.length > 1) {
						const result = await player.chooseToMove("少女心：将这些牌置于牌堆顶", true)
							.set("list", [["牌堆顶(左为顶)", cards]])
							.set("processAI", function (list) {
								const cards = list[0][1].slice(0).sort(function (a, b) {
									const player = get.player(), next = player.getNext();
									return Math.sign(get.attitude(player, next)) * (get.value(b, next) - get.value(a, next));
								});
								return [cards];
							})
							.forResult();
						if (result?.bool) {
							const {
								moved: [top],
							} = result;
							top.reverse();
							player.$throw(cards, 1000);
							game.log(player, `将${get.cnNumber(top.length)}张牌置于牌堆顶`);
							await player
								.lose(top, ui.cardPile)
								.set("top_cards", top)
								.set("insert_index", (event, card) => {
									if (event.top_cards.includes(card)) {
										return ui.cardPile.firstChild;
									}
									return null;
								});
							await game.delayx();
						}
					} else {
						player.$throw(cards, 1e3);
						game.log(player, "将", cards, "置于牌堆顶");
						await player.lose(cards, ui.cardPile, "insert");
						await game.delayx();
					}
				},
			},
			damage: {
				priority: 3,
				forced: true,
				trigger: {
					source: "damageBegin1",
					player: "damageBegin3",
				},
				filter(event, player, name) {
					return player.getStorage("yzs_Girlyheart_skill") == 1 || player.getStorage("yzs_Girlyheart_skill") == -1;
				},
				async content(event, trigger, player) {
					trigger.yzs_Girlyheart_skill_damage = true;
					trigger.num += player.getStorage("yzs_Girlyheart_skill");
					player.setStorage("yzs_Girlyheart_skill", 0);
					player.removeTip("yzs_Girlyheart_skill");
					player.unmarkSkill("yzs_Girlyheart_skill")
				}
			},
		},
		markimage: "extension/一中杀/image/yzs_Girlyheart_skill.png",
		intro: {
			mark(dialog, content, player) {
				const storage = player.getStorage("yzs_Girlyheart_skill");
				if (storage == 1) {
					dialog.addText(`下次伤害结算伤害值+1`);
				} else if (storage == -1) {
					dialog.addText(`下次伤害结算伤害值-1`);
				} else {
					return
				}
			},
		},
		charlotte: true,
		forced: true,
		popup: false,
		priority: 3,
		trigger: {
			player: ["loseAfter", "loseBegin"],
			global: ["gainAfter", "gainBegin", "equipAfter", "equipBegin", "loseAsyncAfter", "loseAsyncBegin", "addToExpansionAfter", "addToExpansionBegin", "addJudgeAfter", "addJudgeBegin"],
		},
		filter(event, player, name, type) {
			if (event.name == "lose" && event.getParent() && event.getParent().name == "equip") return false;
			if (name.includes("Begin")) {
				event.yzs_Girlyheart_skill = player.countCards("e", card => get.name(card, player).startsWith("yzs_Girlyheart"));
				return false;
			} else {
				//	if (player.countCards("e", card => get.name(card, player) == "yzs_Girlyheart") == 0) return false;
				return typeof event.yzs_Girlyheart_skill == "number" && player.countCards("e", card => get.name(card, player).startsWith("yzs_Girlyheart")) != event.yzs_Girlyheart_skill
			}
		},
		async content(event, trigger, player) {
			const num = player.countCards("e", card => get.name(card, player).startsWith("yzs_Girlyheart"));
			if (num % 2) {
				player.setStorage("yzs_Girlyheart_skill", -1);
				player.addTip("yzs_Girlyheart_skill", "少女心 减伤", false);
				player.markSkill("yzs_Girlyheart_skill")
			} else {
				player.setStorage("yzs_Girlyheart_skill", 1);
				player.addTip("yzs_Girlyheart_skill", "少女心 加伤", false);
				player.markSkill("yzs_Girlyheart_skill")
			}
		}
	},
	yzs_wusuobuneng: {
		group: ["yzs_wusuobuneng_damage", "yzs_wusuobuneng_count", "yzs_wusuobuneng_use", "yzs_wusuobuneng_sha", "yzs_wusuobuneng_zhiheng"],
		subSkill: {
			damage: {
				priority: 31,
				forced: true,
				popup: false,
				trigger: {
					source: ["damageZero"]
				},
				filter(event, player) {
					return player.hasSkill('MiracleRetail_yzs_shaused')
				},
				async content(event, trigger, player) {
					player.removeSkill("MiracleRetail_yzs_shaused")
				}
			},
			count: {
				forced: true,
				popup: false,
				priority: -1255123,
				trigger: {
					player: "useCard",
				},
				filter(event, player) {
					return event.card.name == "sha" && event.addCount !== false;
				},
				async content(event, trigger, player) {
					player.addSkill("MiracleRetail_yzs_shaused")
				},
				mod: {
					cardUsable: function (card, player, num) {
						if (card.name == 'sha' && player.hasSkill('MiracleRetail_yzs_shaused')) return false;
					},
					cardEnabled(card, player) {
						if (card.name == 'sha' && player.hasSkill('MiracleRetail_yzs_shaused')) return false;
					},
				},
			},
			use: {
				name: "无所不能(用杀)",
				hiddenCard: function (player, name) {
					return name == 'jiu' || name == "tao" || name == "sha" || name == "shan";
				},
				enable: ["chooseToUse", "chooseToRespond"],
				filter(event, player) {
					let evt = event.getParent();
					if (event.yzs_wusuobuneng_use) return false;
					if (evt.name != "phaseUse" && evt.name != "_save") return false;
					if (event.responded) return false;
					return player.hasUseTarget({ name: "sha" }, true);
				},
				ai: {
					order(item, player) {
						if (get.event().type === "dying" || !player.hasSha()) return 0;
						return player.hasValueTarget({ name: "sha" }) ? 3 : 0;
					},
					result: { player: 1 },
				},
				async content(event, trigger, player) {
					const evt = event.getParent(2);
					if (evt) {
						evt.yzs_wusuobuneng_use = true;
					}
					await player.chooseToUse("使用一张【杀】", function (card, player3) {
						if (get.name(card) != "sha") {
							return false;
						}
						return lib.filter.cardEnabled.apply(this, arguments);
					}).forResult();
				},

			},
			sha: {
				enable: ["chooseToUse", "chooseToRespond"],
				name: "无所不能(印杀)",
				hiddenCard: function (player, name) {
					if (!player.countCards("hs")) return
					return name == 'sha'
				},
				filterCard: true,
				viewAsFilter: function (player) {
					return player.countCards('hs') > 0;
				},
				selectCard: [1, Infinity],
				allowChooseAll: true,
				position: "hs",
				viewAs: {
					name: "sha",
				},
				complexCard: true,
				filter(event, player) {
					return player.countCards("hs") > 0;
				},
				async precontent(event, trigger, player) {
					let cards = event.result.cards;
					if (!cards.length) return;
					let number = 0;
					for (let card of cards) {
						number += get.number(card, player) || 0
					}
					if (number > 13) {
						number %= 13;
						if (number == 0) number = 13;
					}
					event.result.card.number = number;
				},
				prompt: "将任意张手牌当做【杀】使用或打出（点数取总和对13取余）",
				check(card) {
					let player = _status.event.player;
					if (
						_status.event &&
						_status.event.name === "chooseToRespond" &&
						player.hp < 3 &&
						!player.countCards("hs", function (card) {
							return get.name(card) !== "tao" && get.name(card) !== "jiu";
						})
					) {
						return (player.hp > 1 ? 10 : 8) - get.value(card);
					}
					return Math.max(5, 8 - 0.7 * player.hp) - get.value(card);
				},
				ai: {
					yingbian(card, player, targets, viewer) {
						if (get.attitude(viewer, player) <= 0) {
							return 0;
						}
						var base = 0,
							hit = false;
						if (get.cardtag(card, "yingbian_hit")) {
							hit = true;
							if (
								targets.some(target => {
									return target.mayHaveShan(viewer, "use") && get.attitude(viewer, target) < 0 && get.damageEffect(target, player, viewer, get.natureList(card)) > 0;
								})
							) {
								base += 5;
							}
						}
						if (get.cardtag(card, "yingbian_add")) {
							if (
								game.hasPlayer(function (current) {
									return !targets.includes(current) && lib.filter.targetEnabled2(card, player, current) && get.effect(current, card, player, player) > 0;
								})
							) {
								base += 5;
							}
						}
						if (get.cardtag(card, "yingbian_damage")) {
							if (
								targets.some(target => {
									return (
										get.attitude(player, target) < 0 &&
										(hit ||
											!target.mayHaveShan(viewer, "use") ||
											player.hasSkillTag(
												"directHit_ai",
												true,
												{
													target: target,
													card: card,
												},
												true
											)) &&
										!target.hasSkillTag("filterDamage", null, {
											player: player,
											card: card,
											jiu: true,
										})
									);
								})
							) {
								base += 5;
							}
						}
						return base;
					},
					canLink(player, target, card) {
						if (!target.isLinked() && !player.hasSkill("wutiesuolian_skill")) {
							return false;
						}
						if (player.hasSkill("jueqing") || player.hasSkill("gangzhi") || target.hasSkill("gangzhi")) {
							return false;
						}
						let obj = {};
						if (get.attitude(player, target) > 0 && get.attitude(target, player) > 0) {
							if (
								(player.hasSkill("jiu") ||
									player.hasSkillTag("damageBonus", true, {
										target: target,
										card: card,
									})) &&
								!target.hasSkillTag("filterDamage", null, {
									player: player,
									card: card,
									jiu: player.hasSkill("jiu"),
								})
							) {
								obj.num = 2;
							}
							if (target.hp > obj.num) {
								obj.odds = 1;
							}
						}
						if (!obj.odds) {
							obj.odds = 1 - target.mayHaveShan(player, "use", true, "odds");
						}
						return obj;
					},
					basic: {
						useful: [5, 3, 1],
						value: [5, 3, 1],
					},
					order(item, player) {
						let res = 3.2;
						if (player.hasSkillTag("presha", true, null, true)) {
							res = 10;
						}
						if (typeof item !== "object" || !game.hasNature(item, "linked") || game.countPlayer(cur => cur.isLinked()) < 2) {
							return res;
						}
						//let used = player.getCardUsable('sha') - 1.5, natures = ['thunder', 'fire', 'ice', 'kami'];
						let uv = player.getUseValue(item, true);
						if (uv <= 0) {
							return res;
						}
						let temp = player.getUseValue("sha", true) - uv;
						if (temp < 0) {
							return res + 0.15;
						}
						if (temp > 0) {
							return res - 0.15;
						}
						return res;
					},
					result: {
						target(player, target, card, isLink) {
							let eff = -1.5,
								odds = 1.35,
								num = 1;
							if (isLink) {
								eff = isLink.eff || -2;
								odds = isLink.odds || 0.65;
								num = isLink.num || 1;
								if (
									num > 1 &&
									target.hasSkillTag("filterDamage", null, {
										player: player,
										card: card,
										jiu: player.hasSkill("jiu"),
									})
								) {
									num = 1;
								}
								return odds * eff * num;
							}
							if (
								player.hasSkill("jiu") ||
								player.hasSkillTag("damageBonus", true, {
									target: target,
									card: card,
								})
							) {
								if (
									target.hasSkillTag("filterDamage", null, {
										player: player,
										card: card,
										jiu: player.hasSkill("jiu"),
									})
								) {
									eff = -0.5;
								} else {
									num = 2;
									if (get.attitude(player, target) > 0) {
										eff = -7;
									} else {
										eff = -4;
									}
								}
							}
							if (
								!player.hasSkillTag(
									"directHit_ai",
									true,
									{
										target: target,
										card: card,
									},
									true
								)
							) {
								odds -= 0.7 * target.mayHaveShan(player, "use", true, "odds");
							}
							_status.event.putTempCache("sha_result", "eff", {
								bool: target.hp > num && get.attitude(player, target) > 0,
								card: ai.getCacheKey(card, true),
								eff: eff,
								odds: odds,
							});
							return odds * eff;
						},
					},
					tag: {
						damage(card) {
							if (game.hasNature(card, "poison")) {
								return;
							}
							return 1;
						},
						natureDamage(card) {
							if (game.hasNature(card, "linked")) {
								return 1;
							}
						},
						fireDamage(card, nature) {
							if (game.hasNature(card, "fire")) {
								return 1;
							}
						},
						thunderDamage(card, nature) {
							if (game.hasNature(card, "thunder")) {
								return 1;
							}
						},
						poisonDamage(card, nature) {
							if (game.hasNature(card, "poison")) {
								return 1;
							}
						},
						respond: 1,
						respondShan: 1,
					},
				},
			},
			zhiheng: {
				name: "无所不能(制衡)",
				usable: 1,
				enable: "phaseUse",
				filter(event, player) {
					return player.countCards("h") > 0;
				},
				ai: {
					order: 5,
					result: {
						player(player) {
							return player.countCards("h", c => get.value(c, player) < 5);
						},
					},
				},
				async content(event, trigger, player) {
					let cards = player.getCards("h")
					const result = await player.chooseToMove("将全部手牌任意置顶或底，然后摸等量张牌", true)
						.set("list", [["牌堆顶(左为顶)", []], ["牌堆底(右为底)", cards]])
						.set("processAI", function (list) {
							const player = get.player();
							const cards = list[1][1].slice().sort((a, b) => get.value(b, player) - get.value(a, player));
							const keep = cards.filter(c => get.value(c, player) >= 5);
							return [keep, cards.slice(keep.length)];
						})
						.forResult();
					if (result?.bool) {
						const {
							moved: [top, bottom],
						} = result;
						top.reverse();
						player.$throw(cards.length, 1000);
						player.popup(get.cnNumber(top.length) + "上" + get.cnNumber(bottom.length) + "下");
						game.log(player, `将${get.cnNumber(top.length)}张牌置于牌堆顶`);
						game.log(player, `将${get.cnNumber(bottom.length)}张牌置于牌堆底`);
						await player
							.lose(top.concat(bottom), ui.cardPile)
							.set("top_cards", top)
							.set("insert_index", (event, card) => {
								if (event.top_cards.includes(card)) {
									return ui.cardPile.firstChild;
								}
								return null;
							});
						await game.delayx();
						await player.draw(cards.length);
					}
				}
			},
		},
		init: function (player, skill) {
			player.yzs_InitShunfaji(skill);
		},
		onremove(player, skill) {
			if (player.node.yzs_shunfajiButtons) {
				player.node.yzs_shunfajiButtons.forEach(btn => { if (btn.innerHTML == get.translation(skill)) btn.delete() });
			}
		},
		clickable: function (player) {
			player.yzs_UseShunfaji("yzs_wusuobuneng");
		},
		clickableFilter: function (player) {
			return player.hasUseTarget({ name: "sha" }, true)
		},
		clickableContent: async function (event, trigger, player) {
			await player.useSkill("yzs_wusuobuneng_use")
		},
		intro: {
			markcount: "storage",
			mark(dialog, content, player) {
				const storage = player.countMark("yzs_wusuobuneng")
				dialog.addText(`再使用或打出总计${13 - storage}点的牌，摸牌至手牌上限。`);
			},
		},
		nobracket: true,
		locked: true,
		priority: -5,
		forced: true,
		popup: false,
		trigger: {
			player: ["useCard", "respond"]
		},
		filter(event, player) {
			const number = get.number(event.card, player);
			return typeof number == "number" && number > 0;
		},
		async content(event, trigger, player) {
			const number = get.number(trigger.card, player);
			player.addMark("yzs_wusuobuneng", number, false)
			if (player.countMark("yzs_wusuobuneng") == 13) {
				player.clearMark("yzs_wusuobuneng", false);
				player.logSkill("yzs_wusuobuneng")
				await player.drawTo(player.getHandcardLimit())
			} else {
				player.setMark("yzs_wusuobuneng", player.countMark("yzs_wusuobuneng") % 13, false)
			}
		},
		mod: {
			aiValue(player, card, num) {
				if (card.name === "sha") {
					return num + 5;
				}
			},
			aiOrder(player, card, num) {
				if (typeof card == "object") {
					if (card.number && card.number + player.countMark("yzs_wusuobuneng") == 13) {
						return num + 10;
					}
					return num;
				}
			},
		},
	},
	yzs_zhenwowuxia: {
		group: ["yzs_zhenwowuxia_zero"],
		subSkill: {
			zero: {
				priority: 2,
				direct: true,
				trigger: {
					player: ["damageZero"]
				},
				filter(event, player) {
					return event.num <= 0 && event.yzs_Girlyheart_skill_damage;
				},
				async content(event, trigger, player) {
					if (player.hp < player.maxHp) {
						await player.recover();
					} else {
						await player.draw();
						await player.changeHujia(1, "gain", 2)
					}
				}
			}
		},
		prompt: `你受到非零伤害后可移动场上1张牌`,
		nobracket: true,
		priority: 2,
		trigger: {
			player: ["damageEnd"]
		},
		filter(event, player) {
			return event.num > 0 && game.hasPlayer(target => target.countCards("hej"));
		},
		frequent: true,
		async content(event, trigger, player) {
			let result1 = await player.chooseTarget("真我无暇", "选择 1 名角色，将其区域内1张牌移走", false)
				.set("filterTarget", (card, player, target) => {
					return !(target.hasSkill("hidden_yzs")) && player != target;
				})
				.set("ai", (target2) => {
					const player2 = get.event().player;
					return get.effect(target2, { name: "guohe" }, player2, player2);
				})
				.forResult()
			if (!result1?.bool || !result1?.targets?.length) return;
			const target = result1.targets[0];
			let next = player.choosePlayerCard(target, 1, "hej", false);
			next.set("prompt", "你可移动 " + get.translation(target) + " 区域内的1张牌(不选则移动场上1张牌)");
			next.set("ai", lib.card.shunshou.ai.button);
			const result = await next.forResult();
			if (result.bool) {
				let gainer;
				let next = await player.chooseTarget()
					.set("filterTarget", (card, player, target) => {
						return !(target.hasSkill("hidden_yzs"));
					})
					.set("forced", true)
					.set("ai", target => {
						const player = get.player();
						if (target.hasSkillTag("nogain")) return 0;
						return get.attitude(player, target) * (1 + Math.max(0, 3 - target.countCards("h")) / 3);
					})
					.set("prompt", "真我无暇")
					.set("prompt2", "令任意角色获得此牌(不选则你获得)")
					.forResult()
				if (!next.bool) gainer = player;
				else gainer = next.targets[0];
				await gainer.gain(result.cards, "draw");
			} else {
				await player.moveCard(true);
			}

		},
	},
	//丹恒
	yzs_hualongmiaofa: {
		nobracket: true,
		locked: true,
		priority: 8,
		trigger: {
			global: "phaseUseBefore"
		},
		filter(event, player) {
			return event.player.isDamaged();
		},
		async cost(event, trigger, player) {
			event.result = { bool: false };
			const num = player.hp;
			let result = await player
				.chooseNumbers('終焉', [{
					prompt: `你可失去任意点体力，然后你记录当前体力状态并替换武将牌为“${get.poptip({
						id: "character_yzs_DanHengImbibitorLunae",
						name: "饮月",
						type: "character",
						dialog: "characterDialog",
					})}”，体力上限为你已损体力值，死亡后切换回当前武将牌并调整体力状态至记录值`, min: 1, max: num
				}], false)
				.set('processAI', () => {
					const { player, numz } = get.event();
					if (numz <= 1) return numz === 1 && lib.skill.fanzhuanshushi_yzs.canSelfSave(player) ? [1] : false;
					const cost = Math.max(1, Math.ceil(player.maxHp / 2) - player.getDamagedHp());
					return [Math.min(cost, numz - 1)];
				})
				.set('numz', num)
				.forResult();
			if (result?.bool) {
				const num2 = result.numbers?.[0];
				event.result = { bool: true, cost_data: num2 }
			}
		},
		async content(event, trigger, player) {
			const num = event.cost_data;
			await player.loseHp(num);
			const maxHp = player.getDamagedHp()
			player.storage.yzs_hualongmiaofa = {
				maxHp: player.maxHp,
				hp: player.hp,
				name1: player.name1,
			};
			player.markSkill("yzs_hualongmiaofa")
			await player.reinitCharacter(player.name1, 'yzs_DanHengImbibitorLunae');
			if (player.name2) {
				await player.reinitCharacter(player.name2, 'yzs_DanHengImbibitorLunae');
				player.storage.yzs_hualongmiaofa.name2 = player.name2;
			}
			player.maxHp = maxHp;
			player.hp = maxHp;
			player.update();
			player.clearMark("yzs_disi",false)
			await event.trigger("yzs_canglongzhuoshi");
		},
	},
	yzs_qianlong: {
		priority: 4,
		trigger: {
			global: "useCard",
		},
		filter(event, player) {
			if (get.type(event.card) != "basic" && get.type(event.card) != "trick") return false;
			if (!event.targets?.length) return false;
			return true;
		},
		async cost(event, trigger, player) {
			event.result = await player.chooseToDiscard([0,1],`你可摸或弃1张牌并展示之（不弃则摸），<br>若之花色为${get.translation(get.suit(trigger.card, false))}，令${get.translation(trigger.player)}摸或弃1张牌；否则本技能本回合失效`)
				.set("ai", (card) => {
					const player = get.event().player;
					const target = get.event().target;
					const suit = get.event().suit;
					if (get.suit(card, false) !== suit || !get.attitude(player, target)) return 0;
					if (get.attitude(player, target) < 0 && !target.countDiscardableCards(target, "he")) return 0;
					return (target.hp <= 2 ? 5 : 4) - get.value(card, player);
				})
				.set("suit", get.suit(trigger.card, false))
				.set("target", trigger.player)
				.set("chooseonly", true)
				.forResult();
		},
		async content(event, trigger, player) {
			await player.modedDiscard(event.cards);
			let card = false;
			if (event.cards?.length) {
				card = event.cards[0];
			} else {
				let result2 = await player.draw().forResult();
				if (result2.cards?.length) {
					card = result2.cards[0];
				}
			}
			if (card) {
				await player.showCards([card], "【潜龙】展示牌")
			}
			if (card && get.suit(card, false) == get.suit(trigger.card, false)) {
				let result3 = await player
					.chooseButton([`令${get.translation(trigger.player)}摸或弃1张牌`, [["摸", "弃"], "tdnodes"]], true)
					.set("filterButton", button => {
						const target = get.event().target
						if (button.link == "弃") return target.countDiscardableCards(target, "he") > 0;
						return true;
					})
					.set("target", trigger.player)
					.set("ai", button => {
						const player = get.event().player;
						const target = get.event().target;
						if (get.attitude(player, target) > 0) {
							if (button.link == "摸") return 2;
							return 1;
						} else {
							if (button.link == "弃") return 2;
							return 1;
						}
					})
					.forResult();
				if (result3?.bool && result3?.links?.length) {
					if (result3.links[0] == "摸") {
						await trigger.player.draw()
					} else {
						await trigger.player.chooseToDiscard("he", true)
					}
				}
			} else {
				player.tempBanSkill("yzs_qianlong")
			}
		}
	},
	yzs_shuofeng: {
		mod: {
			cardUsable(card, player, num) {
				if (card.name == "sha") {
					return Infinity;
				}
			},
			targetInRange(card) {
				if (get.name(card) == "sha") {
					return true;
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
	yzs_jiyu: {
		subSkill: {
			mark: {
				name: "蚀",
				marktext: "蚀",
				intro: {
					markcount: "storage",
					content: "当前有#/3点“蚀”。",
				},
				charlotte: true,
			}
		},
		direct: true,
		trigger: {
			player: "useCard0"
		},
		priority: 2,
		filter(event, player) {
			return event.card.name == "sha"
		},
		async content(event, trigger, player) {
			trigger.cancel();
			player.addMark("yzs_jiyu_mark");
			if (player.countMark("yzs_jiyu_mark") >= 3) {
				player.clearMark("yzs_jiyu_mark");
				_status.currentPhase?.damage?.()
			}
		}
	},
	//饮月
	yzs_canglongzhuoshi: {
		nobracket: true,
		forced: true,
		locked: true,
		priority: 41,
		trigger: {
			player: ["yzs_canglongzhuoshi", "dieBefore"]
		},
		async content(event, trigger, player) {
			if (trigger.name == "yzs_hualongmiaofa") {
				await player.drawTo(player.getHandcardLimit());
			} else {
				trigger.cancel();
				await player.reinitCharacter(player.name1, player.storage.yzs_hualongmiaofa.name1);
				if (player.storage.yzs_hualongmiaofa.name2) {
					await player.reinitCharacter(player.name2, player.storage.yzs_hualongmiaofa.name2);
				}
				player.maxHp = player.storage.yzs_hualongmiaofa.maxHp;
				player.hp = player.storage.yzs_hualongmiaofa.hp;;
				player.update();
				delete player.storage.yzs_hualongmiaofa;
				player.markSkill("yzs_hualongmiaofa")

				const method = [
					["mark", "得蚀"],
					["recover", "回血"],
				];
				let result = await player
					.chooseButton([`苍龙濯世：请选择要执行的效果`, [method, "tdnodes"], "hidden"], true)
					.set("filterButton", button => {
						const card = button.link;
						const player = get.player();
						if (card == "draw") {
							return player.countCards("h") < player.getHandcardLimit()
						}
						return true;
					})
					.set("ai", button => {
						const player = get.event().player;
						const target = _status.currentPhase || player;
						if (button.link == "draw") {
							return 1.5 * (player.getHandcardLimit() - player.countCards("h"))
						}
						if (button.link == "mark") {
							if (player.countMark("yzs_jiyu_mark") == 2) return get.damageEffect(target, player, player);
							return 2;
						}
						if (button.link == "recover") {
							return get.recoverEffect(player, player, player);
						}
						return 0
					})
					.forResult();
				if (result?.bool && result?.links?.length) {
					const method = result.links[0];
					if (method == "mark") {
						player.addMark("yzs_jiyu_mark");
						if (player.countMark("yzs_jiyu_mark") >= 3) {
							player.clearMark("yzs_jiyu_mark");
							_status.currentPhase?.damage?.()
						}
					}
					if (method == "recover") {
						await player.recover()
					}
				}
			}
		}
	},
	yzs_disi: {
		locked: true,
		zhuanhuanji: true,
		forced: true,
		priority: 6,
		mark: true,
		marktext: "抵",
		intro: {
			content: function (storage, player) {
				let str = `转换技：场上角色出牌阶段开始前，你获得：<br>`
				if (storage == 0) {
					str += `①${get.poptip("yzs_qianlong")}`
				} else if (storage == 1) {
					str += `②${get.poptip("yzs_shuofeng")}`
				} else if (storage == 2) {
					str += `③${get.poptip("yzs_jiyu")}`
				}
				str += `，然后扣除1点体力上限，若已获得则改为失去本技能并获得${get.poptip("yzs_longlizizai")}。`
				return str;
			},
		},
		trigger: {
			global: "phaseUseBefore"
		},
		async content(event, trigger, player) {
			const list = ["yzs_qianlong", "yzs_shuofeng", "yzs_jiyu"]
			const storage = player.countMark("yzs_disi");
			player.setMark("yzs_disi", (storage + 1) % 3, false);
			if (player.hasSkill(list[storage])) {
				player.removeSkill("yzs_disi")
				player.addSkill("yzs_longlizizai")
			} else {
				player.addSkill(list[storage]);
				await player.loseMaxHp();
			}
		}
	},
	yzs_longlizizai: {
		derivation: ["yzs_qianlong", "yzs_shuofeng", "yzs_jiyu", "yzs_longlizizai"],
		nobracket: true,
		mod: {
			maxHandcardFinal(player, num) {
				return 4;
			},
		},
		usable: 1,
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
			player.yzs_UseShunfaji("yzs_longlizizai");
		},
		hiddenCard: function (player, name) {
			return name == 'jiu' || name == "tao" || name == "sha" || name == "shan"
		},
		clickableFilter: function (player) {
			return true
		},
		clickableContent: async function (event, trigger, player) {
			const method = [
				["draw", "摸牌"],
				["mark", "得蚀"],
				["recover", "回血"],
			];
			let result = await player
				.chooseButton([`龙力自在：请选择要执行的效果`, [method, "tdnodes"], "hidden"], true)
				.set("filterButton", button => {
					const card = button.link;
					const player = get.player();
					if (card == "draw") {
						return player.countCards("h") < player.getHandcardLimit()
					}
					return true;
				})
				.set("ai", button => {
					const player = get.event().player;
					const target = _status.currentPhase || player;
					if (button.link == "draw") {
						return 1.5 * (player.getHandcardLimit() - player.countCards("h"))
					}
					if (button.link == "mark") {
						if (player.countMark("yzs_jiyu_mark") == 2) return get.damageEffect(target, player, player);
						return 2;
					}
					if (button.link == "recover") {
						return get.recoverEffect(player, player, player);
					}
					return 0
				})
				.forResult();
			if (result?.bool && result?.links?.length) {
				const method = result.links[0];
				player.logSkill("yzs_longlizizai")
				if (method == "draw") {
					await player.drawTo(player.getHandcardLimit())
				}
				if (method == "mark") {
					player.addMark("yzs_jiyu_mark");
					if (player.countMark("yzs_jiyu_mark") >= 3) {
						player.clearMark("yzs_jiyu_mark");
						_status.currentPhase?.damage?.()
					}
				}
				if (method == "recover") {
					await player.recover()
				}
			}
		},
		enable: ["chooseToUse", "chooseToRespond"],
		filter(event, player) {
			let evt = event.getParent();
			if (evt.name != "phaseUse" && evt.name != "_save") return false;
			if (event.responded) return false;
			return true
		},
		chooseButton: {
			dialog(event, player) {
				const method = [
					["draw", "摸牌"],
					["mark", "得蚀"],
					["recover", "回血"],
				];
				return ui.create.dialog(`龙力自在：请选择要执行的效果`, [method, "tdnodes"], "hidden");
			},
			select: 1,
			check(button) {
				const player = get.player()
				const target = _status.currentPhase || player;
				if (button.link == "draw") {
					return 1.5 * (player.getHandcardLimit() - player.countCards("h"))
				}
				if (button.link == "mark") {
					if (player.countMark("yzs_jiyu_mark") == 2) return get.damageEffect(target, player, player);
					return 2;
				}
				if (button.link == "recover") {
					return get.recoverEffect(player, player, player);
				}
				return 0
			},
			filter(button, player) {
				const card = button.link;
				if (card == "draw") {
					return player.countCards("h") < player.getHandcardLimit()
				}
				return true;
			},
			backup(links, player) {
				const method = links[0];
				if (method == "draw") {
					return {
						name: "龙力自在",
						discard: false,
						lose: false,
						log: false,
						delay: false,
						prepare: () => true,
						async content(event, trigger, player) {
							await player.drawTo(player.getHandcardLimit())
							const evt = event.getParent(2);
							if (evt.name == "chooseToUse") {
								evt.goto(0);
								delete evt.openskilldialog;
							}
						},
					}
				}
				if (method == "recover") {
					return {
						name: "龙力自在",
						discard: false,
						lose: false,
						log: false,
						delay: false,
						prepare: () => true,
						async content(event, trigger, player) {
							await player.recover();
							const evt = event.getParent(2);
							if (evt.name == "chooseToUse") {
								evt.goto(0);
								delete evt.openskilldialog;
							}
						},
					}
				}
				return {
					name: "龙力自在",
					discard: false,
					lose: false,
					log: false,
					delay: false,
					prepare: () => true,
					async content(event, trigger, player) {
						player.addMark("yzs_jiyu_mark");
						if (player.countMark("yzs_jiyu_mark") >= 3) {
							player.clearMark("yzs_jiyu_mark");
							_status.currentPhase?.damage?.()
						}
						const evt = event.getParent(2);
						if (evt.name == "chooseToUse") {
							evt.goto(0);
							delete evt.openskilldialog;
						}
					},
				}
			},
			prompt(links, player) {
				return ``
			},
		},
		ai: {
			order: 8,
			result: {
				player: 4,
			},
		},
	},
	//马知康
	yzs_idol: {
		confessionScore(player, target) {
			const att = get.attitude(player, target);
			const canChange = player.hasSkill("yzs_zongqing") && player.countCards("h", c => get.suit(c, player) === "heart");
			if (target.hp <= 1 && !canChange) return 0;
			if (att <= 0) return 0;
			return att * (1 + (target.isDamaged() ? 1 : 0) + (canChange && target.hp <= 2 ? 2 : 0) - (target.hasSkillTag("nogain") ? 1 : 0));
		},
		group: ["yzs_idol_summon"],
		subSkill: {
			summon: {
				priority: 1,
				trigger: {
					player: "judgeEnd",
				},
				forced: true,
				filter(event, player) {
					return _status._yzsStorm !== "LoveStorm" && get.suit(event.result.card, player) == "heart"
				},
				async content(event, trigger, player) {
					await player.yzs_SummonStorm("LoveStorm");
				},
			},
			gaobai: {
				locked: true,
				async content(event, trigger, player) {
					const judgeResult = await player.judge(function (card) {
						const suit2 = get.suit(card);
						if (suit2 == "heart") {
							return 4;
						}
						if (suit2 == "spade") {
							return -4;
						}
						return 2;
					}).forResult();
					if (get.suit(judgeResult.card, player) == "heart") {
						game.log(player, "告白成功")
						await player.recover()
					} else if (get.suit(judgeResult.card, player) == "spade") {
						game.log(player, "告白失败");
						await player.loseHp()
					} else {
						await player.gain(judgeResult.card)
						game.log(player, "没得到明确答复", "获得了", judgeResult.card)
					}
				}
			},
		},
		init: function (player, skill) {
			if (!player.storage.extraStorm) {
				player.storage.extraStorm = "LoveStorm";
				player.markSkill("extraStorm");
			}
		},
		nobracket: true,
		locked: true,
		priority: 520,
		trigger: {
			player: "useCardAfter"
		},
		filter(event, player) {
			return get.type(event.card) == "basic";
		},
		async cost(event, trigger, player) {
			event.result = await player.chooseTarget("爱“豆”", `你可令任意角色进行${get.poptip("yzs_idol_gaobai")}`, false)
				.set("filterTarget", (card, player, target) => {
					return !target.hasSkill("hidden_yzs")
				})
				.set("ai", (target2) => {
					return lib.skill.yzs_idol.confessionScore(get.player(), target2);
				}).forResult();
		},
		async content(event, trigger, player) {
			const target = event.targets[0];
			await target.useSkill("yzs_idol_gaobai")
		}
	},
	LoveStorm_skill: {
		group: "LoveStorm_skill_instant",
		subSkill: {
			instant: {
				name: "告白风暴",
				popup: false,
				locked: true,
				log: false,
				stormskill: true,
				async content(event, trigger, player) {
					event.result = await player.chooseTarget("爱“豆”", `你可令任意角色进行${get.poptip("yzs_idol_gaobai")}`, true)
						.set("filterTarget", (card, player, target) => {
							return !target.hasSkill("hidden_yzs")
						})
						.set("ai", (target2) => {
							return lib.skill.yzs_idol.confessionScore(get.player(), target2);
						}).forResult();
					if (event.result?.bool && event.result?.targets?.length) {
						const target = event.result.targets[0];
						await target.useSkill("yzs_idol_gaobai")
					}
				}
			},
		},
		locked: true,
		popup: false,
		stormskill: true,
		forced: true,
		trigger: {
			player: "phaseBegin",
		},
		filter(event, player) {
			return true
		},
		async content(event, trigger, player) {
			let result = player.countCards("h") ? await player.chooseCardTarget(false)
				.set("filterTarget", (card, player, target) => {
					if (target.hasSkill("hidden_yzs")) return false;
					return true;
				})
				.set("prompt", "告白风暴")
				.set("prompt2", `给予其他角色1张手牌以令其进行${get.poptip("yzs_idol_gaobai")}，否则你进行${get.poptip("yzs_idol_gaobai")}`)
				.set("filterCard", (card, player, target) => {
					return true
				})
				.set("ai1", card => {
					const player = get.player();
					if (player.hasSkill("yzs_zongqing") && get.suit(card, player) === "heart") return 0;
					return (player.hp <= 1 ? 9 : 5) - get.value(card, player);
				})
				.set("ai2", target => {
					const player = get.player()
					if (target === player || target.hasSkillTag("nogain")) return 0;
					return lib.skill.yzs_idol.confessionScore(player, target) - (player.hp <= 1 ? 0 : 2);
				})
				.set("position", "h")
				.forResult() : { bool: false }
			if (result?.bool && result?.cards?.length && result?.targets?.length) {
				const target = result.targets[0];
				await player.give(result.cards, target);
				await target.useSkill("yzs_idol_gaobai")
			} else {
				await player.useSkill("yzs_idol_gaobai")
			}
		},
		priority: -25,
	},
	yzs_zongqing: {
		priority: -520,
		trigger: {
			global: "judge",
		},
		preHidden: true,
		filter(event, player) {
			return player.hasCards("h");
		},
		async cost(event, trigger, player) {
			event.result = await player.chooseCard({
				prompt: `${get.translation(trigger.player)}的${trigger.judgestr || ""}判定为${get.translation(trigger.player.judging[0])}，你可打出1张手牌代替之。然后若原判定牌为♥，你获得之`,
				filterCard(card) {
					const player2 = get.player();
					const mod2 = game.checkMod(card, player2, "unchanged", "cardEnabled2", player2);
					if (mod2 !== "unchanged") {
						return !!mod2;
					}
					const mod = game.checkMod(card, player2, "unchanged", "cardRespondable", player2);
					if (mod !== "unchanged") {
						return !!mod;
					}
					return true;
				},
				position: "h",
				ai(card) {
					const trigger2 = get.event().getTrigger();
					const { player: player2, judging } = get.event();
					const result = trigger2.judge(card) - trigger2.judge(judging);
					const attitude = get.attitude(player2, trigger2.player);
					if (!attitude || result * attitude < 0) return 0;
					const gain = get.suit(judging, player2) === "heart" ? get.value(judging, player2) : 0;
					const cost = get.value(card, player2);
					return Math.sign(attitude) * result + (gain - cost) / 4;
				}
			}).set("judging", trigger.player.judging[0]).setHiddenSkill(event.skill).forResult();

		},
		popup: false,
		async content(event, trigger, player) {
			const next = player.respond({
				cards: event.cards,
				skill: event.name,
				highlight: true,
				noOrdering: true
			});
			await next;
			const { cards: cards2 } = next;
			if (cards2?.length) {
				const card = trigger.player.judging[0];
				if (trigger.player.judging[0].clone) {
					trigger.player.judging[0].clone.classList.remove("thrownhighlight");
					game.broadcast((card) => {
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
				if (get.suit(card, player) == "heart") {
					player.$gain2(card);
					await player.gain(card);
				}
			}
		},
		ai: {
			rejudge: true,
			tag: {
				rejudge: 1,
			},
		},
	},
	//漏瑚
	yzs_ronghuo: {
		playEruption,
		Eruption: player => lib.skill.yzs_ronghuo?.playEruption?.(player, false),
		FireEruption: player => lib.skill.yzs_ronghuo?.playEruption?.(player, true),
		group: ["yzs_ronghuo_use", "yzs_ronghuo_die", "yzs_ronghuo_zhuque","yzs_ronghuo_effect"],
		subSkill: {
			die: {
				popup: false,
				priority: 314,
				trigger: {
					player:"die"
				},
				filter(event, player) {
					return event.source?.hasSkill?.("zuzhouzhiwang_yzs");
				},
				async content(event, trigger, player) {
					trigger.source.chat("自豪吧，你很强！")
					game.broadcastAll((current) => {
						game.yzs_playAudio("ext:一中杀/audio/skill/yzs_ronghuo_die.MP3");
					}, player);
				}
			},
			use: {
				enable: ["chooseToUse"],
				hiddenCard: function (player, name) {
					return ["wuzhong", "tao"].includes(name)
				},
				filter: function (event, player) {
					if (!player.hasCard(function (card) {
						return card.hasGaintag("visible_yzs_ronghuo");
					}, "h")) return false;
					for (var i of ["wuzhong", "tao"]) {
						if (event.filterCard({ name: i }, player, event)) return true;
					}
					return false
				},
				chooseButton: {
					dialog: function (event, player) {
						var list = [];
						let pile = ["wuzhong", "tao"]
						for (var i = 0; i < pile.length; i++) {
							var name = pile[i];
							var type = get.type2(name, false);
							if (event.filterCard({ name: name }, player, event)) list.push([type, '', name]);
						}
						return ui.create.dialog('熔火', [list, 'vcard']);
					},
					filter: function (button, player) {
						return _status.event.getParent().filterCard({ name: button.link[2] }, player, _status.event.getParent());
					},
					check: function (button) {
						if (_status.event.getParent().type != 'phase') return 1;
						var player = _status.event.player;
						if (button.link[2] === "tao" && player.hp <= 2 && player.isDamaged()) return 12;
						return player.getUseValue({
							name: button.link[2],
							nature: button.link[3],
						});
					},
					backup: function (links, player) {
						return {
							filterCard(card, player) {
								return card?.hasGaintag?.("visible_yzs_ronghuo")
							},
							popname: true,
							check: function (card) {
								const player = get.player();
								return (get.event().type === "dying" ? 12 : 8) - get.value(card, player);
							},
							position: 'h',
							viewAs: { name: links[0][2] },
						}
					},
					prompt: function (links, player) {
						return '将1张“熔火”牌当做' + (get.translation(links[0][3]) || '') + get.translation(links[0][2]) + '使用';
					},
				},
				ai: {
					save: true,
					skillTagFilter(player, tag, arg) {
						if (!player.hasCard(function (card) {
							return card.hasGaintag("visible_yzs_ronghuo");
						}, "h") || player.isTempBanned("yzs_ronghuo")) {
							return false;
						}
						return true
					},
					order: 4,
					result: {
						player(player) {
							if (get.event().dying) return get.attitude(player, get.event().dying) > 0 ? 1 : 0;
							return player.hasCard(c => c.hasGaintag("visible_yzs_ronghuo") && get.value(c, player) < 8, "h") ? 1 : 0;
						},
					},
					threaten: 1.9,
				},
			},
			zhuque: {
				nobracket: true,
				equipSkill: true,
				trigger: {
					player: "useCard1",
				},
				filter(event, player) {
					if (!player.hasEmptySlot(1) || !lib.card.zhuque || player.hasSkillTag("unequip_equip1")) {
						return false;
					}
					if (event.card.name === "sha" && !game.hasNature(event.card)) {
						return true;
					}
					return false;
				},
				audio: "zhuque_skill",
				check(event, player) {
					let eff = 0;
					const nature = event.card.nature;
					for (const target of event.targets) {
						eff -= get.effect(target, event.card, player, player);
						event.card.nature = "fire";
						eff += get.effect(target, event.card, player, player);
						event.card.nature = nature;
					}
					return eff > 0;
				},
				prompt2(event, player) {
					return `将${get.translation(event.card)}改为火属性`;
				},
				async content(event, trigger, player) {
					game.setNature(trigger.card, "fire");
					if (get.itemtype(trigger.card) === "card") {
						const next = game.createEvent("yzs_ronghuo_clear");
						next.card = trigger.card;
						event.next.remove(next);
						trigger.after.push(next);
						next.setContent(async (event2, trigger2) => {
							game.setNature(trigger2.card, []);
						});
					}
				},
				mod: {
					attackRangeBase(player2) {
						var num = lib.card?.zhuque?.distance?.attackFrom;
						if (typeof num != "number" || !player2.hasEmptySlot(1)) {
							return;
						}
						return Math.max(player2.getEquipRange(player2.getCards("e")), 1 - num);
					},
				},
			},
			effect: {
				forced: true,
				popup: false,
				priority: 13,
				trigger: {
					player: "phaseBegin",
				},
				filter(event, player) {
					return get.translation(player) == "漏瑚";
				},
				async content(event, trigger, player) {
					player.addTempBackGroundOL("/extension/一中杀/image/background/yzs_ronghuo_effect.jpg")
				},
				sub: true,
				sourceSkill: "yzs_ronghuo",
			},
		},
		priority: -5,
		locked: true,
		init(player2, skill) {
			player2.addExtraEquip(skill, "zhuque", true, (player3) => player3.hasEmptySlot(1) && lib.card.zhuque);
		},
		onremove(player2, skill) {
			player2.removeExtraEquip(skill);
		},
		forced: true,
		audio: "ext:一中杀/audio/skill:3",
		trigger: {
			player: "damageAfter",
			source: "damageAfter",
		},
		filter(event, player) {
			if (event.num <= 0) return false;
			if (event.yzs_ronghuo) return false;
			return true
		},
		async content(event, trigger, player) {
			trigger.yzs_ronghuo = true;
			const fire = trigger.hasNature("fire");
			player.playEffectOL(fire ? lib.skill.yzs_ronghuo.FireEruption : lib.skill.yzs_ronghuo.Eruption);
			let result = await player.draw(Math.min(trigger.num,5)).forResult();
			if (result?.cards?.length) {
				game.broadcastAll(cards => {
					cards.forEach(card => card.addGaintag("yzs_ronghuo"));
				}, result.cards);
				if (fire) {
					const next = game.createEvent("faceUpCard");
					next.player = player;
					next.cards = result.cards;
					next.skill = "yzs_ronghuo";
					next.setContent(async (event, trigger, player) => {
						const { cards } = event;
						game.log(player, "明置了", cards);
						game.addCardKnower(
							cards,
							game.filterPlayer(() => true)
						);
						game.broadcastAll(cards => {
							cards.forEach(card => card.addGaintag("visible_yzs_ronghuo"));
						}, cards);
					});
				}
			}
		},
		mod: {
			aiOrder(card, player, num) {
				if (card.cards?.some?.(c => c.hasGaintag("visible_yzs_ronghuo"))) {
					return num + 4;
				}
			},
			aiValue(player, card, num) {
				if (card.cards?.some?.(c => c.hasGaintag("visible_yzs_ronghuo"))) {
					return num + 4;
				}
			},
			aiUseful(player, card, num) {
				if (card.cards?.some?.(c => c.hasGaintag("visible_yzs_ronghuo"))) {
					return num + 4;
				}
			},
			ignoredHandcard(card, player) {
				if (card.hasGaintag("yzs_ronghuo")) {
					return true;
				}
			},
			cardDiscardable(card, player, name) {
				if (name === "phaseDiscard" && card.hasGaintag("yzs_ronghuo")) {
					return false;
				}
			},
		},
	},
	yzs_yun: {
		group: ["yzs_yun_use"],
		subSkill: {
			use: {
				popup: false,
				forced: true,
				priority: 43,
				trigger: {
					player: "useCard",
				},
				filter(event, player) {
					return event.card.name === "huogong" && event.card?.storage?.yzs_yun
				},
				forced: true,
				async content(event, trigger, player) {
					if (!trigger.baseDamage) trigger.baseDamage = 0;
					trigger.baseDamage += trigger.card.storage.yzs_yun - 1;
					if (trigger.card.storage.yzs_yun > 2&&trigger.targets?.some(target => ["MegumiSukuna_yzs", "RyomenSukuna_yzs"].includes(target.name))) {
						game.broadcastAll(() => {
							game.yzs_playAudio("ext:一中杀/audio/skill/yzs_yun_use1.MP3");
						}, player);
					} else if (trigger.targets?.some(target => ["GojoSatoru_yzs"].includes(target.name))) {
						game.broadcastAll(() => {
							game.yzs_playAudio("ext:一中杀/audio/skill/yzs_yun_use2.MP3");
						}, player);
					}
				},
			},
			backup: {
				viewAs: {
					name: "huogong",
				},
				viewAsFilter(player) {
					return player.countCards("he") > 0;
				},
				selectCard() {
					return [1, Infinity];
				},
				selectTarget:1,
				complexCard: true,
				filterCard(card) {
					return true;
				},
				check(card) {
					const suits = [];
					if (ui.selected?.cards?.length) {
						for (let c of ui.selected.cards) {
							if (!suits.includes(get.suit(c, false))) suits.push(get.suit(c, false));
						}
					}
					if (suits.includes(get.suit(card, false))) return -1;
					const player = get.player();
					const remaining = player.getCards("h", c => c !== card && !ui.selected.cards.includes(c));
					if (!remaining.length) return 0;
					const coverage = new Set(remaining.map(c => get.suit(c, player))).size;
					return 5 + Math.min(2, coverage - 2) - get.value(card, player);
				},
				position: "he",
				async precontent(event, trigger, player) {
					const cards = event.result.cards;
					const suits = [];
					if (cards?.length) {
						for (let c of cards) {
							if (!suits.includes(get.suit(c, false))) suits.push(get.suit(c, false));
						}
					}
					event.result.card.storage = { yzs_yun: suits.length };
					if (suits.length > 2) {
						game.broadcastAll((current) => {
							game.yzs_playAudio("ext:一中杀/audio/skill/yzs_yun1.MP3");
						}, player);
					} else {
						game.broadcastAll((current) => {
							game.yzs_playAudio("ext:一中杀/audio/skill/yzs_yun2.MP3");
						}, player);
					}
				},
			},
		},
		forced: true,
		popup: false,
		locked:false,
		priority: -6,
		trigger: {
			player:"phaseJieshuBegin"
		},
		filter(event, player) {
			return player.countCards("he") > 0 && player.hasUseTarget({ name: "huogong" });
		},
		async content(event, trigger, player) {
			var next = player.chooseToUse();
			next.set("openskilldialog", `###${get.prompt("yzs_yun")}###你可将任意张牌当做【火攻】使用，此牌伤害为底牌花色数`);
			next.set("norestore", true);
			next.set("addCount", false);
			next.set("_backupevent", "yzs_yun_backup");
			next.set("custom", {
				add: {},
				replace: { window() { } },
			});
			next.backup("yzs_yun_backup");
		},
	},
	yzs_gaiguantieweishan: {
		group: ["yzs_gaiguantieweishan_fight"],
		subSkill: {
			fight: {
				trigger: {
					global: "yzs_ExpandDomainBegin",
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
				//	player.tempBanSkill("yzs_gaiguantieweishan", { global: "roundStart" })
					const animation = () => {
						var video = game.yzs_createEffectMedia("VIDEO");
						video.className = "anime";

						Object.assign(video, {
							src: lib.assetURL + "/extension/一中杀/image/background/yzs_gaiguantieweishan.MP4",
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
						_status.tempMusic = `ext:一中杀/audio/霹靂.mp3`;

						// 2. 调用播放逻辑
						game.yzs_playBackgroundMusic();
						game.yzs_onBackgroundMusicEnd(() => {
							delete _status.tempMusic;
							game.yzs_playBackgroundMusic();
						}, { once: true });
					}
					trigger.addExpandPlayer(player, "yzs_gaiguantieweishan", "fire", event.cards.length, animation)
				},
				sub: true,
				sourceSkill: "yzs_gaiguantieweishan",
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
		prompt: `${get.poptip("lingyuzhankai_yzs")}：你使用的牌不可响应。其他角色回合结束时，你视为对其使用火【杀】`,
		check(card) {
			const player = get.player();
			if (ui.selected.cards.length >= Math.max(1, player.countCards("h") - 2)) return 0;
			return 6 - get.value(card, player) - (get.is.damageCard(card) && player.hasValueTarget(card) ? 3 : 0);
		},
		filter(event, player) {
			return _status._yzsDomainPlayer != player && player.countCards("h") > 0;
		},
		async content(event, trigger, player) {
			player.awakenSkill(event.name);
		//	player.tempBanSkill(event.name, { global: "roundStart" })
			const animation = () => {
				var video = game.yzs_createEffectMedia("VIDEO");
				video.className = "anime";

				Object.assign(video, {
					src: lib.assetURL + "/extension/一中杀/image/background/yzs_gaiguantieweishan.MP4",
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
				_status.tempMusic = `ext:一中杀/audio/霹靂.mp3`;

				// 2. 调用播放逻辑
				game.yzs_playBackgroundMusic();
				game.yzs_onBackgroundMusicEnd(() => {
					delete _status.tempMusic;
					game.yzs_playBackgroundMusic();
				}, { once: true });
			}
			let result = await player.yzs_ExpandDomain(event.name, "fire", event.cards.length, animation).forResult();
		},
		ai: {
			order(item, player) {
				const cheap = player.countCards("h", c => get.value(c, player) < 6 && !(get.is.damageCard(c) && player.hasValueTarget(c)));
				const available = Math.min(cheap, Math.max(1, player.countCards("h") - 2));
				if (available <= (_status._yzsDomainCount || 0)) return 0;
				const fire = game.filterPlayer(t => t !== player && !t.hasSkill("SimpleDomain_yzs_buff"))
					.reduce((sum, t) => sum + get.effect(t, { name: "sha", nature: "fire" }, player, player), 0);
				return fire > 0 || player.countCards("h", c => get.is.damageCard(c) && player.hasValueTarget(c)) >= 2 ? 10 : 0;
			},
			result: {
				player: 1,
			},
			threaten: 1.5,
		},
	},
	yzs_gaiguantieweishan_skill: {
		locked: true,
		popup: false,
		domainskill: true,
		forced: true,
		trigger: {
			player: ["phaseEnd", "useCard"],
		},
		filter(event, player) {
			if (event.name == "useCard") {
				return event.player == _status._yzsDomainPlayer && !event.yzs_gaiguantieweishan_skill_buff
			}
			if (player == _status._yzsDomainPlayer) return false;
			if (player.hasSkill("SimpleDomain_yzs_buff")) return false;
			return get.itemtype(_status._yzsDomainPlayer) == "player"
		},
		async content(event, trigger, player) {
			if (trigger.name == "useCard") {
				trigger.yzs_gaiguantieweishan_skill_buff = true;
				trigger.directHit.addArray(game.filterPlayer(cur => !cur.hasSkill("SimpleDomain_yzs_buff")))
				return;
			}
			await _status._yzsDomainPlayer.useCard({ name: "sha", nature: "fire" }, player, false)
		},
		priority: -25,
	},
	//斩龙勇者
	yzs_jianyou: {
		group: ["yzs_jianyou_draw", "yzs_jianyou_discard"],
		subSkill: {
			draw: {
			//	audio: "yzs_jianyou",
				forced: true,
				trigger: {
					player:"drawBegin"
				},
				priority: 9,
				filter(event, player) {
					const evt = event.getParent();
					if (evt?.name == player.getStorage("yzs_jianyou", "shizhongjian_yzs") + "_skill"&&evt.player==player) return true;
					return false;
				},
				async content(event, trigger, player) {
					trigger.num++;
				}
			},
			discard: {
			//	audio: "yzs_jianyou",
				forced: true,
				trigger: {
					player: "discardBegin"
				},
				priority: -9,
				filter(event, player) {
					let evt = event.getParent();
					if (evt?.name == "chooseToDiscard") evt = evt.getParent();
					if (evt?.name == player.getStorage("yzs_jianyou", "shizhongjian_yzs") + "_skill"&&evt.player==player) return true;
					return false;
				},
				async content(event, trigger, player) {
					let cards = trigger.cards
					trigger.cards=[];
					let next = player.addToExpansion(cards, player, "giveAuto");
					next.gaintag.add("yzs_zhanlong");
					await next;
				}
			},
		},
		locked: true,
		init(player, skill) {
			player.setStorage("yzs_jianyou", "shizhongjian_yzs")
			player.addAdditionalSkills("yzs_jianyou", player.storage.yzs_jianyou + "_skill");
			player.addExtraEquip(skill, "shizhongjian_yzs", true, player => player.hasEmptySlot(1) && lib.card.shizhongjian_yzs);
		},
		onremove(player, skill) {
			const equip = player.storage?.yzs_jianyou
			player.removeExtraEquip(equip);
		},
		mod: {
			attackRange: function (player, num) {
				if (player.storage.yzs_jianyou) {
					const info = lib.card[player.storage.yzs_jianyou];
					let count = 0;
					if (info?.distance?.attackFrom) count = info.distance.attackFrom
					if (typeof num == "number") {
						return num - count;
					}
				}
			},
		},
		forced: true,
		locked:false,
		priority: 56,
		audio: "ext:一中杀/audio/skill:3",
		trigger: {
			player:"useCardAfter"
		},
		filter(event, player) {
			return event.card.name == "sha";
		},
		async content(event, trigger, player) {
			const num = player.countMark("yzs_jianyou_mark") + 1;
			player.setMark("yzs_jianyou_mark", num % 3, false);
			const list = get.inpileVCardList(info => {
				const name = info[2], type = get.type(name), infox = get.info({ name: name });
				let count = 0;
				if (infox?.distance?.attackFrom) count = infox.distance.attackFrom
				return type == "equip"&&count-1==-num&&get.subtype(name)=="equip1";
			})
			if (!list.length) return;
			const description = `你视为装备“${get.poptip(player.storage.yzs_jianyou)}”,将“”内牌名改为攻击距离为 ${num} 的任意武器`
			const result = await player.chooseButton([description, [list, "vcard"]])
				.set("filterButton", button => {
					return true;
				})
				.set("ai", button => {
					return get.equipValue({ name: button.link[2] }, get.player());
				})
				.forResult();
			if (result?.bool&&result?.links?.length) {
				const name = result.links[0][2]
				const equip = player.storage?.yzs_jianyou
				if (name == equip) return;
				player.removeExtraEquip(equip);
				player.removeAdditionalSkills("yzs_jianyou", player.storage.yzs_jianyou + "_skill");

				player.setStorage("yzs_jianyou", name);

				player.addAdditionalSkills("yzs_jianyou", player.storage.yzs_jianyou + "_skill");
				player.addExtraEquip("yzs_jianyou", name, true, player => player.hasEmptySlot(1) && lib.card[name]);
			}
		}
	},
	yzs_jianshu: {
		enable: ["chooseToUse", "chooseToRespond"],
		hiddenCard: function (player, name) {
			if (player.countCards("h")< player.countMark("yzs_jianshu_used")+1) {
				return false;
			}
			var type = get.type2(name);
			return (type == 'basic') && player.countCards('h') > 0;
		},
		filter(event, player) {
			if (player.countCards("h", card => get.type2(card) == "basic") < player.countMark("yzs_jianshu_used")+1 ) {
				return false;
			}
			for (var i of lib.inpile) {
				var type = get.type(i);
				if ((type == "basic" ) && event.filterCard(get.autoViewAs({ name: i }, "unsure"), player, event)) {
					return true;
				}
			}
			return false;
		},
		chooseButton: {
			dialog(event, player) {
				var list = [];
				for (var i = 0; i < lib.inpile.length; i++) {
					var name = lib.inpile[i];
					if (name == "sha") {
						if (event.filterCard(get.autoViewAs({ name }, "unsure"), player, event)) {
							list.push(["基本", "", "sha"]);
						}
						for (var nature of lib.inpile_nature) {
							if (event.filterCard(get.autoViewAs({ name, nature }, "unsure"), player, event)) {
								list.push(["基本", "", "sha", nature]);
							}
						}
					} else if (get.type(name) == "basic" && event.filterCard(get.autoViewAs({ name }, "unsure"), player, event)) {
						list.push(["基本", "", name]);
					}
				}
				return ui.create.dialog("剑术", [list, "vcard"]);
			},
			check(button) {
				const player = get.player(), needed = player.countMark("yzs_jianshu_used") + 1;
				const costs = player.getCards("h", c => get.type(c) === "basic").map(c => get.value(c, player)).sort((a, b) => a - b);
				if (costs.length < needed) return 0;
				if (get.event().getParent().type !== "phase") return 1;
				const name = button.link[2], nature = button.link[3];
				if (player.hasCard(c => get.name(c, player) === name && get.nature(c, player) === nature, "h")) return 0;
				const cost = costs.slice(0, needed).reduce((sum, v) => sum + v, 0);
				const value = player.getUseValue({ name, nature }, null, true);
				return value > 0 ? value - Math.max(0, cost - 4) / 2 : 0;
			},
			backup(links, player) {
				return {
					filterCard(card, player) {
						return get.type(card) == "basic";
					},
					audio: "yzs_jianyou",
					popname: true,
					check(card) {
						const player = get.player();
						const reserve = get.event().type === "phase" && player.hp <= 2 && ["shan", "tao"].includes(get.name(card, player));
						return (get.event().type === "phase" ? 8 : 12) - get.value(card, player) - (reserve ? 4 : 0);
					},
					selectCard() {
						const player = get.player();
						return player.countMark("yzs_jianshu_used") + 1;
					},
					position: "h",
					viewAs: { name: links[0][2], nature: links[0][3] },
					async precontent(event, trigger, player) {
						player.addTempSkill("yzs_jianshu_used");
						player.addMark("yzs_jianshu_used",1,false)
					},
				};
			},
			prompt(links, player) {
				return "将" + get.cnNumber(player.countMark("yzs_jianshu_used")+1) + "张基本牌当做" + (get.translation(links[0][3]) || "") + get.translation(links[0][2]) + "使用或打出";
			},
		},
		ai: {
			fireAttack: true,
			skillTagFilter(player) {
				if (player.countCards("h", c => get.type(c) === "basic") < player.countMark("yzs_jianshu_used")+1 ) {
					return false;
				}
			},
			order: 1,
			result: {
				player(player) {
					if (_status.event.dying) {
						return get.attitude(player, _status.event.dying);
					}
					return 1;
				},
			},
		},
		subSkill: {
			used: {
				onremove: true,
				charlotte: true,
				"skill_id": "yzs_jianshu_used",
				sub: true,
				sourceSkill: "yzs_jianshu",
				"_priority": 0,
			},
		},
	},
	yzs_jianxin: {
		priority: -5,
		trigger: {
			player:"phaseUseBegin"
		},
		audio: "yzs_jianyou",
		frequent:true,
		filter(event, player) {
			return player.countCards("h") < player.getHandcardLimit();
		},
		async content(event, trigger, player) {
			let num = player.getHandcardLimit() - player.countCards("h");
			if (num <= 0) return;
			await player.draw(num);
			player.addTempSkill("yzs_jianxin_used","phaseUseAfer");
			player.addMark("yzs_jianxin_used", num, false);
		},
		mod: {
			cardUsable(card, player, num) {
				if (card.name == "sha") {
					return num + player.countMark("yzs_jianxin_used")
				}
			},
		},
		subSkill: {
			used: {
				onremove: true,
				charlotte: true,
				"skill_id": "yzs_jianxin_used",
				sub: true,
				sourceSkill: "yzs_jianxin",
				"_priority": 0,
			},
		},
	},
	yzs_zhanlong: {
		group: ["yzs_zhanlong_awake"],
		subSkill: {
			backup: {
				sub: true,
				sourceSkill:"yzs_zhanlong"
			},
			awake: {
				juexingji: true,
				skillAnimation: true,
				animationColor: "fire",
				async content(event, trigger, player) {
					player.addMark("yzs_zhanlong_awaken", 1, false);
					await player.gainMaxHp();
					await player.recover();
				}
			},
		},
		marktext: "<span style=\"text-decoration: line-through;\">斩</span>",
		intro: {
			markcount:"expansion",
			mark(dialog, content, player) {
				let cards = player.getExpansions("yzs_zhanlong");
				if (!cards.length) return "无【剑势】";
				dialog.addAuto(cards);
			},
		},
		enable:"phaseUse",
		juexingji: true,
		audio: "yzs_jianyou",
		filter(event, player) {
			const num = player.countMark("yzs_zhanlong_awaken") ? 3 : 4;
			return player.countExpansions("yzs_zhanlong") >= num;
		},
		onChooseToUse(event) {
			event.targetprompt2.add(target => {
				if (event.skill !== "yzs_zhanlong_backup" || !target.classList.contains("selectable")) {
					return;
				}
				return Math.max(0,Math.floor(target.hp/2))
			});
		},
		chooseButton: {
			dialog(event, player) {
				const cards = player.getExpansions("yzs_zhanlong");
				const num = player.countMark("yzs_zhanlong_awaken") ? 3 : 4;
				let prompt = `你可移去<font color="#fd816e">${num}</font>张【剑势】，然后对1名其他角色造成其体力值向下取半数点伤害`;
				return ui.create.dialog(prompt, cards, "hidden");
			},
			select() {
				const player = _status.event.player
				const num = player.countMark("yzs_zhanlong_awaken") ? 3 : 4;
				return num;
			},
			filter(button, player) {
				return true;
			},
			check(button) {
				return 12 - get.value(button.link, get.player());
			},
			backup(links, player) {
				return {
					name: "yzs_zhanlong",
					cards: links,
					filterCard(card) {
						return lib.skill.yzs_zhanlong_backup.cards.includes(card);
					},
					filterTarget(card, player, target) {
						return !target.hasSkill("hidden_yzs")
					},
					selectCard: -1,
					discard: false,
					lose: false,
					position: "x",
					async content(event, trigger, player) {
						await player.loseToDiscardpile(player.getExpansions("yzs_zhanlong"));
						let target = event.target;
						let num = Math.max(0, Math.floor(target.hp / 2));
						await target.damage(num);
						player.addMark("yzs_zhanlong_awake", num)
						if (player.countMark("yzs_zhanlong_awake") >= 3 && !player.countMark("yzs_zhanlong_awaken")) {
							await player.useSkill("yzs_zhanlong_awake")
						}
					},
					ai: {
						order: 8,
						result: {
							target(player, target) {
								const damage = Math.floor(target.hp / 2);
								if (target === player || damage < 1) return 0;
								return damage * get.damageEffect(target, player, target) / 5;
							},
						},
						expose: 0.3,
						threaten: 1.2
					},
				}
			},
			prompt(links, player) {
				return ""
			},
		},
		ai: {
			order: 9,
			threaten: 2.1,
			result: {
				player(player) {
					return game.hasPlayer(t => t !== player && !t.hasSkill("hidden_yzs") && t.hp >= 2 && get.damageEffect(t, player, player) > 0) ? 1 : 0;
				},
			},
		},
	},
	//魂魄妖梦
	yzs_halfGhost: {
		playHalfGhost,
		// 由结算端选定本次分支，各端只接收角色，不读取手牌或猜测转换状态。
		ExchangeEffect: player => lib.skill.yzs_halfGhost?.playHalfGhost?.(player, "exchange"),
		HumanEffect: player => lib.skill.yzs_halfGhost?.playHalfGhost?.(player, "human"),
		SpiritEffect: player => lib.skill.yzs_halfGhost?.playHalfGhost?.(player, "spirit"),
		group: ["yzs_halfGhost_start", "yzs_halfGhost_phase", "yzs_halfGhost_fuka"],
		subSkill: {
			fuka: {
				enable: "phaseUse",
				filter(event, player) {
					return player.countMark("yzs_PP") > 0;
				},
				async content(event, trigger, player) {
					player.yzs_removePP();
					await player.draw();
					let cards = player.getExpansions("yzs_halfGhost");
					let handcards = player.getCards("h");
					if (cards.length || handcards.length) player.playEffectOL(lib.skill.yzs_halfGhost.ExchangeEffect);
					let next = player.addToExpansion(handcards, player, "giveAuto")
					next.gaintag.add("yzs_halfGhost")
					next.untrigger(true);
					await next
					if (cards && cards.length) {
						await player.gain(cards, "draw");
						player.removeGaintag("yzs_halfGhost", cards);
					}
					await game.delayx();
				},
				ai: {
					order(item, player) {
						const stored = player.getExpansions("yzs_halfGhost");
						const hand = player.getCards("h");
						const value = cards => cards.reduce((sum, c) => sum + get.value(c, player), 0);
						if (!stored.length || value(stored) <= value(hand) + (player.countMark("yzs_PP") === 1 ? 4 : 0)) return 0;
						return hand.some(c => player.hasValueTarget(c)) ? 1 : 9;
					},
					threaten: 1.1,
					result: {
						player(player) {
							return lib.skill.yzs_halfGhost_fuka.ai.order(null, player) > 0 ? 1 : 0;
						},
					},
				},
			},
			phase: {
				forced: true,
				priority: 913,
				trigger: {
					player:["phaseBegin","phaseEnd"]
				},
				async content(event, trigger, player) {
					player.yzs_addPP()
					let cards = player.getExpansions("yzs_halfGhost");
					let handcards = player.getCards("h");
					if (cards.length || handcards.length) player.playEffectOL(lib.skill.yzs_halfGhost.ExchangeEffect);
					let next = player.addToExpansion(handcards, player, "giveAuto")
					next.gaintag.add("yzs_halfGhost")
					next.untrigger(true);
					await next
					if (cards && cards.length) {
						await player.gain(cards, "draw");
						player.removeGaintag("yzs_halfGhost", cards);
					}
					await game.delayx();
				}
			},
			start: {
				priority:8,
				trigger: {
					player: "enterGame",
					global: "phaseBefore",
				},
				filter(event, player) {
					return event.name != "phase" || game.phaseNumber == 0;
				},
				forced: true,
				async content(event, trigger, player) {
					await player.draw(4);
					let result = player.countCards("h") > 4 ?
						await player.chooseCard(4, true,"扣置4张手牌，称为“半灵”牌").set("ai", card => {
							const player = get.player();
							if (["shan", "tao", "wuxie"].includes(get.name(card, player))) return 1;
							return player.hasValueTarget(card) ? 10 : 6 - get.value(card, player);
						}).forResult()
						: { bool: true, cards: player.getCards("h") };
					if (result?.bool&&result.cards?.length) {
						let next = player.addToExpansion(result.cards, "giveAuto", player)
						next.gaintag.add("yzs_halfGhost");
						await next;
					}
				}
			},
		},
		locked: true,
		mark: true,
		markimage: "extension/一中杀/image/guangyousheguainiao_yzs.png",
		intro: {
			markcount: "expansion",
			mark(dialog, content, player) {
				let cards = player.getExpansions("yzs_halfGhost");
				if (!cards.length) return "无“半灵”牌";
				if (player.isUnderControl(true) && cards.length) dialog.addAuto(cards);
				else return "共有" + get.cnNumber(cards.length) + "张“半灵”牌";
			},
		},
		frequent: true,
		prompt2() {
			const player = get.player();
			return [
				`转换技：每名角色的额定回合结束时，若你手牌数与“半灵”牌数相等，<font color="#1fffc0">人：摸2张牌；</font>灵：执行仅有出牌阶段的额外回合`,
				`转换技：每名角色的额定回合结束时，若你手牌数与“半灵”牌数相等，人：摸2张牌；<font color="#ffac27">灵：执行仅有出牌阶段的额外回合</font>`,
			][!player.storage.yzs_halfGhost ? 0 : 1];
		},
		trigger: {
			global:"phaseAfter"
		},
		filter(event, player) {
			return !event.skill && player.countCards("h") == player.countExpansions("yzs_halfGhost")
		},
		check(event, player) {
			return true;
		},
		async content(event, trigger, player) {
			player.changeZhuanhuanji("yzs_halfGhost");
			const storage = player.storage["yzs_halfGhost"];
			if (!storage) {
				player.playEffectOL(lib.skill.yzs_halfGhost.SpiritEffect);
				let list = ["phaseUse|yzs_halfGhost"];
				const next = player.insertPhase("yzs_halfGhost");
				next.set("phaseList", list);
			} else {
				player.playEffectOL(lib.skill.yzs_halfGhost.HumanEffect);
				await player.draw(2);
			}
		}
	},
	yzs_zhanwang: {
		playBlade,
		HakurouEffect: player => lib.skill.yzs_zhanwang?.playBlade?.(player, [], false),
		RoukanEffect: (player, ...targets) => lib.skill.yzs_zhanwang?.playBlade?.(player, targets, true),
		group: ["yzs_zhanwang_use","yzs_zhanwang_useAfter"],
		subSkill: {
			useAfter: {
				priority: 23,
				trigger: {
					global:"useCardAfter"
				},
				filter(event, player) {
					if (!event.yzs_zhanwang) return false;
					if (!player.countMark("yzs_PP")) return false;
					if (!player.countExpansions("yzs_halfGhost")) return false;
					const name = event.card.name;
					if (get.type(name) != "trick" && get.type(name) != "basic") {
						return false;
					}
					const infox = get.info({ name: name });
					return (
						infox &&
						!infox.notarget &&
						(infox.toself || infox.singleCard || !infox.selectTarget || infox.selectTarget === 1)
					)
				},
				async cost(event, trigger, player) {
					event.result = {bool:false}
					const cards = player.getExpansions("yzs_halfGhost")
					let result = await player.chooseButtonTarget()
						.set("createDialog", [`你可消耗1点${get.poptip("yzs_PP")}，将1张“半灵”牌当做 ${get.translation(trigger.card.name)} 使用`, cards])
						.set("selectButton", 1)
						.set("filterButton", function (button) {
							return true;
						})
						.set("complexSelect", true)
						.set("filterTarget", (card, player, target) => {
							if (!ui.selected?.buttons?.length) return false;
							const cards = ui.selected.buttons;
							const name = get.event().cardname;
							const vcard = get.autoViewAs({ name:name }, cards, player);
							return player.canUse(vcard,target);
						})
						.set("cardname",trigger.card.name)
						.set("ai1", button => {
							return 7 - get.value(button.link, get.player());
						})
						.set("ai2", target => {
							const name = get.event().cardname;
							const player = get.player();
							return get.effect(target, { name: name }, player, player);
						})
						.forResult();
					if (result?.bool && result?.links?.length && result.targets?.length) {
						event.result = {
							bool: true,
							cards: result.links,
							targets:result.targets
						}
					}
				},
				async content(event, trigger, player) {
					player.yzs_removePP();
					const name = trigger.card.name;
					const words = ["狱神剑「业风神闪斩」", "畜趣剑「无为无策之冥罚」", "人符「现世斩」", "人鬼「未来永劫斩」", "断命剑「冥想斩」",
						"断迷剑「迷津慈航斩」", "符之二「心眼迷想斩」", "符之三「业风神闪斩」", "奥义「西行春风斩」", "空观剑「六根清净斩」", "转生剑「圆心流转斩」",
						].randomGet();
					player.popup(words);
					player.playEffectOL(lib.skill.yzs_zhanwang.RoukanEffect, ...event.targets);
					await player.useCard({ name: trigger.card.name }, event.targets, event.cards);
				},
			},
			use: {
				priority: 131,
				direct: true,
				popup: false,
				trigger: {
					player: ["useCard1"],
				},
				filter(event, player) {
					if (!event.respondTo) return false;
					if (!event.card?.storage?.yzs_zhanwang) return false;
					let card = event.respondTo[1];
					const name = card.name;
					if (get.type(name) != "trick" && get.type(name) != "basic") {
						return false;
					}
					const infox = get.info({ name: name });
					return (
						infox &&
						!infox.notarget &&
						(infox.toself || infox.singleCard || !infox.selectTarget || infox.selectTarget === 1)
					)
				},
				async content(event, trigger, player) {
					let evt = trigger.getParent(5);
					//        game.log(evt.name)
					let card = false;
					if (evt && evt.name == "useCard" && evt.card) {
						card = evt.card;
					}
					//game.log(card)
					if (trigger.respondTo) {
						let respondTo = trigger.respondTo[1];
						//            game.log(card, respondTo, card == respondTo);
						if (respondTo == card) evt.yzs_zhanwang = true;
					}

				},
				"skill_id": "eling_yzs_use",
				sub: true,
				sourceSkill: "eling_yzs",
				"_priority": 3100,
			},
		},
		hiddenCard(player, name) {
			if (!player.countMark("yzs_PP")) return false;
			var list = ["wuxie"];
			return list.includes(name) && player.countCards("h");
		},
		enable: ["chooseToUse"],
		filter(event, player) {
			if (!player.countMark("yzs_PP")) return;
			if (event.responded) return false;
			var list = ["wuxie"];
			if (!list.length) {
				return false;
			}
			if (!player.countCards("h")) {
				return false;
			}
			for (var i of list) {
				if (event.filterCard(get.autoViewAs({ name: i, storage: { yzs_zhanwang: true, } }, "unsure"), player, event)) {
					return true;
				}
			}
			return false;
		},
		filterCard(card) {
			return true
		},
		selectCard: 1,
		position: "h",
		popname: true,
		viewAs: {
			name: "wuxie",
			storage: {
				"yzs_zhanwang": true,
			},
		},
		async precontent(event, trigger, player) {
			player.yzs_removePP();
			const words = ["幽鬼剑「妖童饿鬼之断食」", "饿鬼剑「饿鬼道草纸」", "饿王剑「饿鬼十王的报应」", "狱界剑「二百由旬之一闪」", "狱炎剑「业风闪影阵」",
				"修罗剑「现世妄执」", "人界剑「悟入幻想」", "人世剑「大悟显晦」", "人神剑「俗谛常住」", "天上剑「天人之五衰」", "天界剑「七魄忌讳」",
				"天神剑「三魂七魄」", "六道剑「一念无量劫」", "魂符「幽明的苦轮」", "魂魄「幽明求闻持聪明之法」","符之一「二重的苦轮」"].randomGet();
			player.popup(words);
			player.playEffectOL(lib.skill.yzs_zhanwang.HakurouEffect);
		},
		prompt(links, player) {
			return `你可消耗1点${get.poptip("yzs_PP")}以将手牌当做【无懈可击】使用，抵消的牌结算结束后，若为单目标即时牌，你可消耗1点${get.poptip("yzs_PP")}，将1张“半灵”牌当做此牌使用`;
		},
		mod: {
			aiValue(player, card, num) {
				if (get.name(card) != "shan" && get.name(card) != "wuxie" && get.color(card) != "black") {
					return;
				}
				const cards2 = player.getCards("hs", function (card2) {
					return get.name(card2) == "shan" || get.name(card2) == "wuxie" || get.color(card2) == "black";
				});
				cards2.sort(function (a, b) {
					return (["wuxie", "shan"].includes(get.name(b)) ? 1 : 2) - (["wuxie", "shan"].includes(get.name(a)) ? 1 : 2);
				});
				const geti = function () {
					if (cards2.includes(card)) {
						return cards2.indexOf(card);
					}
					return cards2.length;
				};
				if (["wuxie", "shan"].includes(get.name(card))) {
					return Math.min(num, [6, 4, 3][Math.min(geti(), 2)]) * 0.6;
				}
				return Math.max(num, [6, 4, 3][Math.min(geti(), 2)]);
			},
			aiUseful() {
				return lib.skill.yzs_zhanwang.mod.aiValue.apply(this, arguments);
			},
		},
		ai: {
			basic: {
				useful: [6, 4, 3],
				value: [6, 4, 3],
			},
			result: {
				player: 1,
			},
			expose: 0.2,
		},
	},
}
export default skills;
