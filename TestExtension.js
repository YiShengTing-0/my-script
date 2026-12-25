/*
 * Lucky Dice（幸运骰子）—— Gandi 3.0 / Scratch 3.0 扩展示例
 *
 * 演示的常用能力：
 *   - 命令 / 报告器 / 布尔 / C 形循环 / 下拉菜单
 *   - 可扩展参数（➕➖ 候选列表）
 *   - 代码触发的事件帽（EVENT hat + startHatsWithParams）
 *   - 作品级存档（runtime.extensionStorage）
 *   - Gandi 舞台覆盖层（Scratch.gandi.stage，非 Gandi 宿主静默降级）
 *   - 编译模板 compile（解释器实现与模板结果保持一致）
 *   - 中英双语（中文默认 + 英文表）
 *
 * 安装：扩展库 → 自定义扩展 → 安装，填本文件 URL。
 * 本地开发：在本文件目录执行 `python3 -m http.server 5181`，
 *           然后填 `http://localhost:5181/lucky-dice-extension.js`。
 */
(function (Scratch) {
    'use strict';

    // 闭包住这一份 Scratch：加载器装完扩展会替换 global.Scratch，
    // 积木运行时再读 window.Scratch 可能拿到别的扩展的那一份。
    const {ArgumentType, BlockType, Cast} = Scratch;
    const runtime = Scratch.vm.runtime;

    // 英文唯一 id：积木 type 前缀、存档键都用它，发布后不要改。
    const ID = 'luckyDice';

    // ---------------- 多语言（方案 A：中文写在 t() 里，英文集中成表） ----------------
    const EN = {
        name: 'Lucky Dice',
        rollDice: 'roll a [FACES]-sided die',
        lastRoll: 'last roll',
        lastLabel: 'last roll as text',
        randInt: 'random integer from [A] to [B]',
        isJackpot: 'is [N] at least the jackpot line [T]?',
        repeatN: 'repeat [N] times',
        setStyle: 'set text style to [STYLE]',
        styleNumeral: 'numeral (4)',
        styleChinese: 'Chinese (四)',
        styleDice: 'die face (⚃)',
        gPick: 'Random pick',
        pickOne: 'pick one of [EXPAND]',
        addCandidate: 'add a candidate',
        removeCandidate: 'remove a candidate',
        opt1: 'Apple',
        opt2: 'Banana',
        opt3: 'Orange',
        optN: 'option ',
        gEvent: 'Events',
        whenJackpot: 'when a max face is rolled (value [value], faces [faces])',
        gStats: 'Stats & save',
        totalRolls: 'total dice rolls',
        resetRolls: 'reset roll count',
        gStage: 'Stage overlay (Gandi only)',
        toast: 'show a toast on stage: [TEXT]'
    };

    // 'zh-cn': {} 空表必须保留，否则中文界面会回退成英文。
    Scratch.translate.setup({
        'zh-cn': {},
        en: Object.fromEntries(
            Object.entries(EN).map(([k, v]) => [`${ID}.${k}`, v])
        )
    });

    // 翻译必须在 getInfo() 执行期间调用（编辑器切换语言会重新调 getInfo），
    // 所以这里只定义函数，不在顶层把文案算成常量。
    const t = (key, zh) => Scratch.translate({id: `${ID}.${key}`, default: zh});

    // ---------------- 纯工具函数（不依赖 this，方便单独测试） ----------------

    const CHINESE_DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
    const DICE_GLYPHS = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

    /** 0–99 转中文数字；超出范围或非法时回退成阿拉伯数字字符串。 */
    function toChineseNumber (n) {
        n = Math.floor(n);
        if (!isFinite(n) || n < 0 || n > 99) return String(n);
        if (n < 10) return CHINESE_DIGITS[n];
        if (n === 10) return '十';
        if (n < 20) return `十${CHINESE_DIGITS[n % 10]}`;
        const tens = `${CHINESE_DIGITS[Math.floor(n / 10)]}十`;
        const ones = n % 10 === 0 ? '' : CHINESE_DIGITS[n % 10];
        return tens + ones;
    }

    /** 面数兜底：正整数，最小 1；非法输入回退 6。 */
    function normalizeFaces (v) {
        const n = Math.floor(Cast.toNumber(v));
        if (!isFinite(n) || n <= 0) return 6;
        return n;
    }

    // 分类图标：内联 data URI（运行时编码 SVG），不发额外网络请求。
    const MENU_ICON = 'data:image/svg+xml,' + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">' +
        '<rect x="3" y="3" width="34" height="34" rx="8" fill="#ffffff"/>' +
        '<circle cx="13" cy="13" r="3.1" fill="#7C5CFC"/>' +
        '<circle cx="27" cy="13" r="3.1" fill="#7C5CFC"/>' +
        '<circle cx="20" cy="20" r="3.1" fill="#7C5CFC"/>' +
        '<circle cx="13" cy="27" r="3.1" fill="#7C5CFC"/>' +
        '<circle cx="27" cy="27" r="3.1" fill="#7C5CFC"/>' +
        '</svg>'
    );

    class LuckyDiceExtension {
        constructor () {
            // 只放跨积木共享的状态；循环的逐帧计数必须放 util.stackFrame。
            this.last = 0;       // 最近一次点数
            this.style = 'numeral'; // 文字样式：numeral / chinese / dice
        }

        /** 作品级存档命名空间（懒初始化，避免覆盖反序列化回来的数据）。 */
        _storage () {
            if (!runtime.extensionStorage) runtime.extensionStorage = {};
            if (!runtime.extensionStorage[ID]) {
                runtime.extensionStorage[ID] = {rolls: 0};
            }
            return runtime.extensionStorage[ID];
        }

        getInfo () {
            return {
                id: ID,
                name: t('name', '幸运骰子'),
                menuIconURI: MENU_ICON,
                color1: '#7C5CFC', // 积木底色
                color2: '#6A48E8', // 边框
                color3: '#5A3BD6', // 输入槽
                blocks: [
                    // -------- 最常用的几块直接平铺在分类最外层 --------
                    {
                        opcode: 'rollDice',
                        blockType: BlockType.COMMAND,
                        text: t('rollDice', '掷 [FACES] 面骰子'),
                        arguments: {
                            FACES: {type: ArgumentType.NUMBER, defaultValue: 6}
                        }
                    },
                    {
                        opcode: 'lastRoll',
                        blockType: BlockType.REPORTER, // 无参 reporter 自带舞台监视器勾选框
                        text: t('lastRoll', '上次点数')
                    },
                    {
                        opcode: 'lastRollLabel',
                        blockType: BlockType.REPORTER,
                        text: t('lastLabel', '上次结果（文字样式）')
                    },
                    {
                        opcode: 'randInt',
                        blockType: BlockType.REPORTER,
                        text: t('randInt', '随机整数从 [A] 到 [B]'),
                        arguments: {
                            A: {type: ArgumentType.NUMBER, defaultValue: 1},
                            B: {type: ArgumentType.NUMBER, defaultValue: 100}
                        },
                        // 编译模板：reporter 模板是一个表达式。
                        // $A/$B 已按 NUMBER 转换；用 IIFE 只求值一次并处理 B<A。
                        // 注意含 Math.random()，不能标 pure（常量参数也不能编译期定死）。
                        compile: {
                            sync: true,
                            returns: 'number',
                            js: '(function(){var a=Math.floor($A),b=Math.floor($B);' +
                                'if(b<a){return a;}' +
                                'return a+Math.floor(Math.random()*(b-a+1));})()'
                        }
                    },
                    {
                        opcode: 'isJackpot',
                        blockType: BlockType.BOOLEAN,
                        text: t('isJackpot', '[N] 达到大奖线 [T] 吗？'),
                        arguments: {
                            N: {type: ArgumentType.NUMBER, defaultValue: 88},
                            T: {type: ArgumentType.NUMBER, defaultValue: 90}
                        },
                        // 纯比较：结果只依赖参数，可以标 pure 让编译器在常量参数时直接求值。
                        compile: {
                            sync: true,
                            returns: 'boolean',
                            pure: true,
                            js: '$N >= $T'
                        }
                    },
                    {
                        // C 形循环：循环计数存在 util.stackFrame 上，
                        // 多线程 / 克隆体并发跑也不会串。
                        opcode: 'repeatN',
                        blockType: BlockType.LOOP,
                        text: t('repeatN', '重复 [N] 次'),
                        arguments: {
                            N: {type: ArgumentType.NUMBER, defaultValue: 3}
                        },
                        compile: {
                            js: 'for (let i = Math.max(0, Math.floor($N)); i > 0; i--) {' +
                                ' $SUBSTACK $YIELD }'
                        }
                    },
                    {
                        opcode: 'setStyle',
                        blockType: BlockType.COMMAND,
                        text: t('setStyle', '把文字样式设为 [STYLE]'),
                        arguments: {
                            STYLE: {type: ArgumentType.STRING, menu: 'faceStyles', defaultValue: 'numeral'}
                        }
                    },

                    // -------- 候选抽签：可扩展参数（➕➖） --------
                    `---${t('gPick', '候选抽签')}|fold-closed`,
                    {
                        opcode: 'pickOne',
                        blockType: BlockType.REPORTER,
                        text: t('pickOne', '从候选 [EXPAND] 中随机抽一个'),
                        expandable: {
                            slot: [{
                                name: 'ITEM',
                                type: ArgumentType.STRING,
                                // 默认值可按下标给：i 从 1 开始。
                                defaultValue: i => {
                                    if (i === 1) return t('opt1', '苹果');
                                    if (i === 2) return t('opt2', '香蕉');
                                    if (i === 3) return t('opt3', '橙子');
                                    return `${t('optN', '选项')}${i}`;
                                }
                            }],
                            between: '、',
                            min: 1,
                            max: 12,
                            start: 3,
                            addTooltip: t('addCandidate', '再加一个候选'),
                            removeTooltip: t('removeCandidate', '减少一个候选')
                        }
                    },

                    // -------- 事件帽：掷出满点时由代码触发 --------
                    `---${t('gEvent', '事件')}|fold-closed`,
                    {
                        opcode: 'whenJackpot',
                        blockType: BlockType.EVENT,
                        isEdgeActivated: false, // 代码触发帽，不由每帧条件评估
                        shouldRestartExistingThreads: true,
                        text: t('whenJackpot', '当掷出满点（点数 [value]，面数 [faces]）'),
                        arguments: {
                            value: {type: ArgumentType.CCW_HAT_PARAMETER},
                            faces: {type: ArgumentType.CCW_HAT_PARAMETER}
                        }
                    },

                    // -------- 统计与作品级存档 --------
                    `---${t('gStats', '统计与存档')}|fold-closed`,
                    {
                        opcode: 'totalRolls',
                        blockType: BlockType.REPORTER,
                        text: t('totalRolls', '累计掷骰次数')
                    },
                    {
                        opcode: 'resetRolls',
                        blockType: BlockType.COMMAND,
                        text: t('resetRolls', '把掷骰次数清零')
                    },

                    // -------- Gandi 专有：舞台覆盖层（其他宿主静默降级） --------
                    `---${t('gStage', '舞台提示（仅 Gandi 3.0）')}|fold-closed`,
                    {
                        opcode: 'toast',
                        blockType: BlockType.COMMAND,
                        text: t('toast', '在舞台上显示提示 [TEXT]'),
                        arguments: {
                            TEXT: {type: ArgumentType.STRING, defaultValue: '好运！'}
                        }
                    }
                ],
                menus: {
                    // acceptReporters:false = 纯下拉字段；true 时是可塞 reporter 的圆角槽。
                    faceStyles: {
                        acceptReporters: false,
                        items: [
                            {text: t('styleNumeral', '数字（4）'), value: 'numeral'},
                            {text: t('styleChinese', '中文（四）'), value: 'chinese'},
                            {text: t('styleDice', '骰子图案（⚃）'), value: 'dice'}
                        ]
                    }
                }
            };
        }

        // ==================== 积木实现 ====================

        rollDice (args, util) {
            const faces = normalizeFaces(args.FACES);
            const value = Math.floor(Math.random() * faces) + 1;
            this.last = value;

            // 累计次数写入作品级存档（随 .sb3 保存）。
            const stats = this._storage();
            stats.rolls = (Cast.toNumber(stats.rolls) || 0) + 1;

            // 满点（最大面）时触发事件帽，参数名与 hat 上的椭圆一一对应。
            if (value === faces && util && typeof util.startHatsWithParams === 'function') {
                util.startHatsWithParams(`${ID}_whenJackpot`, {
                    parameters: {value, faces}
                });
            }
        }

        lastRoll () {
            return this.last;
        }

        /** 按当前菜单样式格式化点数；骰子图案只有 1–6 面，超出范围回退数字。 */
        _formatLabel (value) {
            if (this.style === 'chinese') return toChineseNumber(value);
            if (this.style === 'dice' && value >= 1 && value <= 6) {
                return DICE_GLYPHS[value - 1];
            }
            return String(value);
        }

        lastRollLabel () {
            return this._formatLabel(this.last);
        }

        randInt (args) {
            // 与 compile 模板保持同一语义：向下取整；B<A 时返回 A。
            const a = Math.floor(Cast.toNumber(args.A));
            const b = Math.floor(Cast.toNumber(args.B));
            if (b < a) return a;
            return a + Math.floor(Math.random() * (b - a + 1));
        }

        isJackpot (args) {
            return Cast.toNumber(args.N) >= Cast.toNumber(args.T);
        }

        repeatN (args, util) {
            const frame = util.stackFrame; // 同一层循环每轮拿到同一个 frame
            if (typeof frame.left === 'undefined') {
                frame.left = Math.max(0, Math.floor(Cast.toNumber(args.N)));
            }
            if (frame.left > 0) {
                frame.left--;
                // startBranch(分支号, 跑完是否回到本块)；循环传 true。
                util.startBranch(1, true);
            }
        }

        setStyle (args) {
            const s = Cast.toString(args.STYLE);
            // 菜单允许塞 reporter（虽然这里是纯下拉），收到未知值时兜底，不抛异常。
            this.style = (s === 'chinese' || s === 'dice') ? s : 'numeral';
        }

        pickOne (args) {
            // 只读 expandedValues，不要读 args.mutation（编译器路径不注入它）。
            const items = Scratch.expandedValues(args, 'ITEM')
                .map(v => Cast.toString(v))
                .filter(s => s.length > 0);
            if (items.length === 0) return '';
            return items[Math.floor(Math.random() * items.length)];
        }

        // 代码触发帽：触发逻辑在 rollDice() 里；保留同名方法满足扩展结构约定。
        whenJackpot () {
            // isEdgeActivated:false，运行时不会把它当条件帽轮询。
        }

        totalRolls () {
            if (!runtime.extensionStorage || !runtime.extensionStorage[ID]) return 0;
            return Cast.toNumber(runtime.extensionStorage[ID].rolls) || 0;
        }

        resetRolls () {
            this._storage().rolls = 0;
        }

        toast (args) {
            // Gandi 专有 API：每次都做能力检测，拿不到就静默降级（积木仍可正常运行）。
            const stage = Scratch.gandi && Scratch.gandi.stage;
            if (!stage || typeof stage.addOverlay !== 'function') return;

            let layer = null;
            try {
                layer = stage.addOverlay({
                    scale: true,       // 内部坐标系固定为舞台原生尺寸
                    interactive: false, // 提示条不接收鼠标事件（覆盖层默认穿透）
                    name: ID
                });
            } catch (e) {
                return; // 面板可能已关闭 / 处于全屏切换中
            }
            if (!layer) return;

            // DOM 只能建在 addOverlay 返回的容器内。
            const box = document.createElement('div');
            box.textContent = Cast.toString(args.TEXT);
            Object.assign(box.style, {
                position: 'absolute',
                left: '50%',
                top: '24px',
                transform: 'translateX(-50%)',
                maxWidth: '80%',
                padding: '10px 18px',
                borderRadius: '12px',
                background: 'rgba(30, 20, 60, 0.82)',
                color: '#ffffff',
                fontSize: '20px',
                fontFamily: 'sans-serif',
                whiteSpace: 'nowrap',
                pointerEvents: 'none'
            });
            layer.appendChild(box);

            setTimeout(() => {
                try {
                    stage.removeOverlay(layer);
                } catch (e) {
                    // 覆盖层可能已随面板销毁，忽略。
                }
            }, 1800);
        }
    }

    Scratch.extensions.register(new LuckyDiceExtension());
})(window.Scratch);
