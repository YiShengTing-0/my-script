/*
 * Lucky Dice（幸运骰子）—— Gandi 3.0 / Scratch 3.0 扩展示例（进阶版）
 *
 * 基础能力：
 *   命令 / 报告器 / 布尔 / C 形循环 / 下拉菜单、可扩展参数（➕➖）、
 *   代码触发事件帽（EVENT hat）、作品级存档、舞台覆盖层、compile 模板、中英双语。
 *
 * 追加的进阶能力：
 *   - 双口条件（CONDITIONAL）、带拖出参数的遍历循环、边沿触发帽（HAT + func 复用布尔方法）
 *   - 积木栏 XML 预搭脚本
 *   - 可扩展键值对、逐槽自选类型（types）、自定义值类型 + 数据面板 describeValue
 *   - 颜色参数与 Scratch.Color 混色、动态角色菜单、按名取角色
 *   - 角色级存档（target.extensionStorage）、异步等待（Promise）、Patcher 帧钩子
 *   - Gandi 数据面板（registerProvider）与编辑器面板（__gandi3Engine，含延迟队列）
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
    // TargetType / Color / Patcher / gandi 都是宿主相关 API，缺失时给兜底或跳过。
    const TargetType = Scratch.TargetType || {SPRITE: 'sprite', STAGE: 'stage'};

    // 英文唯一 id：积木 type 前缀、存档键都用它，发布后不要改。
    const ID = 'luckyDice';

    // ---------------- 多语言（方案 A：中文写在 t() 里，英文集中成表） ----------------
    const EN = {
        // 基础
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
        toast: 'show a toast on stage: [TEXT]',

        // 流程进阶
        gFlow: 'Flow advanced',
        chance: 'win with probability [P]%',
        chanceElse: 'otherwise',
        forEach: 'iterate [LIST], current [item] (index [index])',
        whenHigh: 'when [N] reaches the jackpot line [T]',

        // 键值与类型
        gKV: 'Key-value & types',
        remember: 'remember[EXPAND]',
        rememberNothing: ' (nothing to remember)',
        addKV: 'add an entry',
        removeKV: 'remove an entry',
        level: 'level',
        param: 'param',
        recall: 'recall [KEY]',
        pack: 'pack [EXPAND]',
        makePoint: 'point x [X] y [Y]',

        // 颜色、角色与存档
        gLook: 'Color, sprites & save',
        mixColor: 'mix colors [A] and [B]',
        spriteX: 'x position of [SPRITE]',
        noSprites: '(no sprites)',
        saveNote: 'save note [TEXT] on this sprite',
        readNote: 'note saved on this sprite',

        // 运行时
        gRun: 'Runtime & async',
        waitMs: 'wait [MS] ms',
        frames: 'frames since loaded',

        // Gandi 面板
        gEditor: 'Editor panels (Gandi only)',
        openPanel: 'open Lucky Dice panel',
        hasEditor: 'editor bridge available?',
        hasDataPanel: 'data panel API available?',
        dataName: 'Lucky Dice',
        valRolls: 'total rolls',
        valLast: 'last roll',
        valFrames: 'frames',
        fieldNote: 'note length',
        pointType: 'Point',
        panelTitle: 'Lucky Dice',
        panelHint: 'Lucky Dice example panel',
        panelBodyRolls: 'Total rolls',
        panelBodyLast: 'Last roll',
        debugLabel: 'Lucky Dice extension',

        // 更多参数类型
        gInputs: 'More argument types',
        angleVal: 'angle [ANGLE]',
        noteVal: 'note [NOTE]',
        matrixVal: 'matrix [MATRIX]',
        assetVal: 'costume [COSTUME] sound [SOUND]',
        iconVal: 'inline image [ICON]',
        anyVal: 'pass through [V] (droppable anywhere)',

        // 分支、终止与编译函数形式
        gControl2: 'Branches, stop & compile fn',
        ifChain: 'if [COND] then',
        ifChainElse: '[EXPAND] else',
        elif: 'else if',
        elifThen: 'then',
        addElif: 'add an else-if branch',
        removeElif: 'remove an else-if branch',
        stopScript: 'stop this script',
        headText: 'first [N] chars of [S]',

        // 多段可扩展参数与可增减参数的事件帽
        gExpand2: 'Segments & dynamic-hat event',
        callWith: 'call [NAME], args [EXPAND:ARGS], tags [EXPAND:TAGS]',
        segArgs: 'arguments',
        segTags: 'tags',
        whenCustom: 'when custom event fires[EXPAND]',
        fireCustom: 'fire custom event[EXPAND]',
        withParams: ', params',

        // 时间与舞台查询
        gTimeStage: 'Timing & stage queries',
        deltaTime: 'frame delta (s)',
        framerate: 'measured framerate',
        stageSize: 'stage canvas size',
        stageMounted: 'stage panel mounted?',
        showCardAt: 'place card [TEXT] at x [X] y [Y]',
        clearCards: 'remove all positioned cards',

        // 废弃块（不在积木栏显示，老作品照常运行）
        joinOld: 'join [A] and [B] (legacy)',

        // 补充组合形态
        gLoopAdv: 'Loops, params & text',
        forRange: 'for [i] from [FROM] to [TO]',
        eachOf: 'for each [item] in [EXPAND]',
        withValue: 'set [value] = [V] then run',
        ifGandi: 'if running in Gandi 3.0',
        wrap: 'wrap [EXPAND] with [LEFT] and [RIGHT]',
        dirAngle: 'angle of direction [DIR]',
        dirUp: 'up',
        dirRight: 'right',
        dirDown: 'down',
        dirLeft: 'left',
        language: 'current UI language',
        addBonus: 'add [N] to bonus score',
        bonusScore: 'bonus score',
        gPageAdv: 'Webpage overlay',
        showPage: 'open webpage [URL] in a stage overlay',
        overlayShown: 'is any overlay showing?',
        tipText: 'Demo extension: copy any block implementation into your own extension.'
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

    /** 扩展自己的值类型：reporter 返回它，数据面板可展开显示（见 registerProvider）。 */
    class LuckyPoint {
        constructor (x, y) {
            this.x = x;
            this.y = y;
        }

        toString () {
            return `(${this.x}, ${this.y})`;
        }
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
            this.last = 0;        // 最近一次点数
            this.style = 'numeral'; // 文字样式：numeral / chinese / dice
            this.memory = new Map(); // 「记住」键值对
            this.frameCount = 0;   // Patcher 帧计数（字段名不能与 frames() 方法同名）
            this.editor = null;    // 编辑器面板上下文，非 Gandi 宿主一直为 null
            this.dataReg = null;
            this.cardLayer = null; // 坐标卡片专用的持久覆盖层（toast 用一次性层）
            this.pageLayer = null; // 网页 iframe 专用覆盖层（需要交互，单独一层）
            this.bonus = 0;        // 幸运分（命令编译模板里用 $$.bonus 访问）

            this._installDataProvider();
            this._installFrameHook();
        }

        /** 作品级存档命名空间（懒初始化，避免覆盖反序列化回来的数据）。 */
        _storage () {
            if (!runtime.extensionStorage) runtime.extensionStorage = {};
            if (!runtime.extensionStorage[ID]) {
                runtime.extensionStorage[ID] = {rolls: 0};
            }
            return runtime.extensionStorage[ID];
        }

        /** Gandi 数据面板：能力检测 + 回调保持便宜（面板约每秒轮询 10 次）。 */
        _installDataProvider () {
            const data = Scratch.gandi && Scratch.gandi.data;
            if (!data || typeof data.registerProvider !== 'function') return;
            try {
                this.dataReg = data.registerProvider({
                    id: ID,
                    name: t('dataName', '幸运骰子'),
                    // 每个角色一列：备注字数；舞台返回 undefined 不显示。
                    fields: [{
                        id: 'noteLength',
                        label: t('fieldNote', '备注字数'),
                        get: target => {
                            if (!target || target.isStage) return undefined;
                            const saved = target.extensionStorage && target.extensionStorage[ID];
                            return saved && typeof saved.note === 'string' ? saved.note.length : 0;
                        }
                    }],
                    // 扩展自己的只读数据组。
                    values: () => [
                        {id: 'rolls', label: t('valRolls', '累计掷骰'), value: this.totalRolls()},
                        {id: 'last', label: t('valLast', '上次点数'), value: this.last},
                        {id: 'frames', label: t('valFrames', '运行帧数'), value: this.frameCount}
                    ],
                    // 认得自定义值类型，面板里可展开 x/y。
                    describeValue: v => (v instanceof LuckyPoint ? {
                        type: t('pointType', '坐标点'),
                        summary: String(v),
                        children: [['x', v.x], ['y', v.y]]
                    } : null)
                });
            } catch (e) {
                this.dataReg = null;
            }
        }

        /** Patcher 帧钩子：不存在（非 Gandi 宿主）或挂钩失败时静默跳过。 */
        _installFrameHook () {
            if (typeof Scratch.Patcher !== 'function' || !runtime || !runtime._step) return;
            try {
                this.patcher = new Scratch.Patcher(ID);
                this.patcher.patch(runtime, '_step', {
                    after: () => { this.frameCount++; }
                });
            } catch (e) {
                this.patcher = null;
            }
        }

        getInfo () {
            return {
                id: ID,
                name: t('name', '幸运骰子'),
                menuIconURI: MENU_ICON,
                color1: '#7C5CFC', // 积木底色
                color2: '#6A48E8', // 边框
                color3: '#5A3BD6', // 输入槽
                // colorGradient 是 Gandi 3.0 的渐变终点（要轻，邻近色压一档）；其他编辑器忽略。
                colorGradient: '#8E7BFF',
                // 分类头提示：纯文本，不要放引号或尖括号；其他宿主忽略。
                warningTipText: t('tipText', '示例扩展：任意积木的实现都可以直接复制到你自己的扩展中。'),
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
                        text: t('resetRolls', '把掷骰次数清零'),
                        color1: '#D9534F',
                        color2: '#C0392B',
                        color3: '#A93226'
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
                    },

                    // ============================================================
                    // 进阶一：流程控制（预搭 XML / 双口条件 / 带参数遍历 / 边沿帽）
                    // ============================================================
                    `---${t('gFlow', '流程进阶')}|fold-closed`,
                    {
                        // XML 块：在积木栏里就是一段搭好的脚本，拖出来即可运行。
                        blockType: BlockType.XML,
                        xml: `<block type="${ID}_repeatN">` +
                            `<value name="N"><shadow type="math_number"><field name="NUM">3</field></shadow></value>` +
                            `<statement name="SUBSTACK"><block type="${ID}_rollDice">` +
                            `<value name="FACES"><shadow type="math_number"><field name="NUM">6</field></shadow></value>` +
                            `</block></statement></block>`
                    },
                    {
                        // 双口条件：branchCount 2 → SUBSTACK / SUBSTACK2；text 是两行文字。
                        opcode: 'chanceElse',
                        blockType: BlockType.CONDITIONAL,
                        branchCount: 2,
                        text: [
                            t('chance', '以 [P]% 的概率中奖'),
                            t('chanceElse', '否则')
                        ],
                        arguments: {
                            P: {type: ArgumentType.NUMBER, defaultValue: 50}
                        },
                        compile: {
                            js: 'if (Math.random() * 100 < $P) { $SUBSTACK } else { $SUBSTACK2 }'
                        }
                    },
                    {
                        // 遍历：item/index 是可拖出的参数椭圆，由 startBranch 第三参交付。
                        opcode: 'forEachItem',
                        blockType: BlockType.LOOP,
                        text: t('forEach', '遍历列表 [LIST]，当前项 [item]（第 [index] 项）'),
                        arguments: {
                            item: {type: ArgumentType.CCW_HAT_PARAMETER},
                            index: {type: ArgumentType.CCW_HAT_PARAMETER},
                            LIST: {type: ArgumentType.STRING, defaultValue: '苹果,香蕉,橙子'}
                        }
                    },
                    {
                        // 边沿条件帽：不写 isEdgeActivated（默认 true），
                        // func 复用下面的布尔方法 isJackpot；假→真那一帧启动脚本。
                        opcode: 'whenJackpotLine',
                        blockType: BlockType.HAT,
                        func: 'isJackpot',
                        text: t('whenHigh', '当 [N] 达到大奖线 [T]'),
                        arguments: {
                            N: {type: ArgumentType.NUMBER, defaultValue: 88},
                            T: {type: ArgumentType.NUMBER, defaultValue: 90}
                        },
                        compile: {js: '$N >= $T'}
                    },

                    // ============================================================
                    // 进阶二：键值记忆、逐槽类型、自定义值类型
                    // ============================================================
                    `---${t('gKV', '键值与类型')}|fold-closed`,
                    {
                        // 一个槽由「键 = 值」多个输入组成；prefixText 随槽数变化。
                        opcode: 'rememberPair',
                        blockType: BlockType.COMMAND,
                        text: t('remember', '记住[EXPAND]'),
                        expandable: {
                            slot: [
                                {
                                    name: 'KEY',
                                    type: ArgumentType.STRING,
                                    defaultValue: i => (i === 1 ? t('level', '关卡') : `${t('param', '参数')}${i}`)
                                },
                                {text: '='},
                                {name: 'VALUE', type: ArgumentType.STRING, defaultValue: i => String(i)}
                            ],
                            between: '，',
                            prefixText: n => (n === 0 ? t('rememberNothing', '（没有要记的内容）') : '：'),
                            min: 0,
                            max: 12,
                            start: 1,
                            addTooltip: t('addKV', '再加一条'),
                            removeTooltip: t('removeKV', '少一条')
                        }
                    },
                    {
                        opcode: 'recallPair',
                        blockType: BlockType.REPORTER,
                        text: t('recall', '想起 [KEY]'),
                        arguments: {
                            KEY: {type: ArgumentType.STRING, defaultValue: t('level', '关卡')}
                        }
                    },
                    {
                        // types：每个槽可在文本 / 数字 / 布尔之间切换，选择随作品存盘。
                        opcode: 'packTyped',
                        blockType: BlockType.REPORTER,
                        text: t('pack', '打包 [EXPAND]'),
                        expandable: {
                            slot: [{name: 'VAL', type: ArgumentType.STRING, defaultValue: 'a'}],
                            between: '，',
                            types: ['string', 'number', 'boolean'],
                            min: 1,
                            max: 8,
                            start: 2
                        }
                    },
                    {
                        // 返回自定义对象；存进变量后可在 Gandi 数据面板展开。
                        opcode: 'makePoint',
                        blockType: BlockType.REPORTER,
                        text: t('makePoint', '坐标点 x [X] y [Y]'),
                        arguments: {
                            X: {type: ArgumentType.NUMBER, defaultValue: 3},
                            Y: {type: ArgumentType.NUMBER, defaultValue: 4}
                        }
                    },

                    // ============================================================
                    // 进阶三：颜色、动态菜单、角色级存档
                    // ============================================================
                    `---${t('gLook', '颜色、角色与存档')}|fold-closed`,
                    {
                        opcode: 'mixColor',
                        blockType: BlockType.REPORTER,
                        text: t('mixColor', '把颜色 [A] 和 [B] 混合'),
                        arguments: {
                            A: {type: ArgumentType.COLOR, defaultValue: '#ff0000'},
                            B: {type: ArgumentType.COLOR, defaultValue: '#0000ff'}
                        }
                    },
                    {
                        // 动态菜单：menus.sprites.items 写方法名，每次打开重新列角色。
                        opcode: 'spriteX',
                        blockType: BlockType.REPORTER,
                        text: t('spriteX', '[SPRITE] 的 x 坐标'),
                        arguments: {
                            SPRITE: {type: ArgumentType.STRING, menu: 'sprites'}
                        }
                    },
                    {
                        // filter：只在选中角色时出现在积木栏（舞台上隐藏）。
                        opcode: 'saveNote',
                        blockType: BlockType.COMMAND,
                        text: t('saveNote', '把备注 [TEXT] 存在这个角色上'),
                        filter: [TargetType.SPRITE],
                        arguments: {
                            TEXT: {type: ArgumentType.STRING, defaultValue: 'hero'}
                        }
                    },
                    {
                        opcode: 'readNote',
                        blockType: BlockType.REPORTER,
                        text: t('readNote', '这个角色上存的备注'),
                        filter: [TargetType.SPRITE]
                    },

                    // ============================================================
                    // 进阶四：异步等待与运行时帧钩子
                    // ============================================================
                    `---${t('gRun', '运行时与异步')}|fold-closed`,
                    {
                        // 返回 Promise：脚本会等待指定毫秒；同步逻辑不要包 Promise。
                        opcode: 'waitMs',
                        blockType: BlockType.COMMAND,
                        text: t('waitMs', '等待 [MS] 毫秒'),
                        arguments: {
                            MS: {type: ArgumentType.NUMBER, defaultValue: 500}
                        }
                    },
                    {
                        opcode: 'frames',
                        blockType: BlockType.REPORTER,
                        text: t('frames', '装上以来运行的帧数')
                    },

                    // ============================================================
                    // 进阶五：Gandi 编辑器接口（其他宿主整块静默降级）
                    // ============================================================
                    `---${t('gEditor', '编辑器面板（仅 Gandi 3.0）')}|fold-closed`,
                    {
                        // BUTTON 用 func（不是 opcode）指定按下调用的方法。
                        func: 'OPEN_PANEL',
                        blockType: BlockType.BUTTON,
                        text: t('openPanel', '打开幸运骰子面板')
                    },
                    {
                        opcode: 'hasEditor',
                        blockType: BlockType.BOOLEAN,
                        text: t('hasEditor', '编辑器接口在吗？')
                    },
                    {
                        opcode: 'hasDataPanel',
                        blockType: BlockType.BOOLEAN,
                        text: t('hasDataPanel', '数据面板接口在吗？')
                    },

                    // ============================================================
                    // 进阶六：更多参数类型
                    // ============================================================
                    `---${t('gInputs', '更多参数类型')}|fold-closed`,
                    {
                        opcode: 'showAngle',
                        blockType: BlockType.REPORTER,
                        text: t('angleVal', '角度 [ANGLE]'),
                        arguments: {
                            ANGLE: {type: ArgumentType.ANGLE, defaultValue: 45}
                        }
                    },
                    {
                        opcode: 'showNote',
                        blockType: BlockType.REPORTER,
                        text: t('noteVal', '音符 [NOTE]'),
                        arguments: {
                            NOTE: {type: ArgumentType.NOTE, defaultValue: 60}
                        }
                    },
                    {
                        opcode: 'showMatrix',
                        blockType: BlockType.REPORTER,
                        text: t('matrixVal', '点阵 [MATRIX]'),
                        arguments: {
                            MATRIX: {
                                type: ArgumentType.MATRIX,
                                defaultValue: '0101010101100010101000100'
                            }
                        }
                    },
                    {
                        // COSTUME / SOUND 自动列出当前角色的造型与声音名，无需菜单。
                        opcode: 'showAsset',
                        blockType: BlockType.REPORTER,
                        text: t('assetVal', '造型 [COSTUME] 声音 [SOUND]'),
                        arguments: {
                            COSTUME: {type: ArgumentType.COSTUME},
                            SOUND: {type: ArgumentType.SOUND}
                        }
                    },
                    {
                        // IMAGE 是画在文字里的图标：用 dataURI，不写 defaultValue。
                        opcode: 'withIcon',
                        blockType: BlockType.COMMAND,
                        text: t('iconVal', '带内联图片 [ICON] 的积木'),
                        arguments: {
                            ICON: {type: ArgumentType.IMAGE, dataURI: MENU_ICON}
                        }
                    },
                    {
                        // allowDropAnywhere：reporter 也能塞进六边形布尔槽（返回类型随参数变化时用）。
                        opcode: 'anyValue',
                        blockType: BlockType.REPORTER,
                        allowDropAnywhere: true,
                        text: t('anyVal', '原样返回 [V]（可放进任意槽）'),
                        arguments: {
                            V: {type: ArgumentType.STRING, defaultValue: 'true'}
                        }
                    },

                    // ============================================================
                    // 进阶七：可扩展「否则如果」链、终止块、compile 函数形式
                    // ============================================================
                    `---${t('gControl2', '分支、终止与截取')}|fold-closed`,
                    {
                        /*
                         * 能加口的 C 形积木：可扩展段的一个槽里放 {branch:true}，
                         * 点 ➕ 多出一整条「否则如果 ⟨⟩ 那么 {}」。
                         * 固定 branchCount=2（那么口、否则口），扩展口编号接在后面，
                         * 实现里按 slot.index 定位（见 ifChain()）。
                         */
                        opcode: 'ifChain',
                        blockType: BlockType.CONDITIONAL,
                        branchCount: 2,
                        text: [
                            t('ifChain', '如果 [COND] 那么'),
                            t('ifChainElse', '[EXPAND] 否则')
                        ],
                        arguments: {
                            COND: {type: ArgumentType.BOOLEAN}
                        },
                        expandable: {
                            slot: [
                                {text: t('elif', '否则如果')},
                                {name: 'C', type: ArgumentType.BOOLEAN},
                                {text: t('elifThen', '那么')},
                                {branch: true}
                            ],
                            min: 0,
                            max: 16,
                            start: 1,
                            addTooltip: t('addElif', '再加一条否则如果'),
                            removeTooltip: t('removeElif', '少一条否则如果')
                        }
                    },
                    {
                        // isTerminal：积木下方没有接口，像原版「停止全部」。
                        opcode: 'stopScript',
                        blockType: BlockType.COMMAND,
                        isTerminal: true,
                        color1: '#D9534F',
                        color2: '#C0392B',
                        color3: '#A93226',
                        text: t('stopScript', '停止这段脚本')
                    },
                    {
                        opcode: 'headText',
                        blockType: BlockType.REPORTER,
                        text: t('headText', '[S] 的前 [N] 个字'),
                        arguments: {
                            S: {type: ArgumentType.STRING, defaultValue: 'Lucky Dice'},
                            N: {type: ArgumentType.NUMBER, defaultValue: 5}
                        },
                        /*
                         * compile.js 的函数形式：参数拿到的是**生成代码的源码**，
                         * compiler.constant('N') 在 N 是编译期常量时返回其值，否则 undefined，
                         * 可据此生成不同代码。函数形式仅页面加载的扩展可用（Gandi 3.0 都是）。
                         */
                        compile: {
                            returns: 'string',
                            pure: true,
                            js: (sources, compiler) => {
                                const n = compiler && typeof compiler.constant === 'function'
                                    ? compiler.constant('N')
                                    : undefined;
                                if (typeof n === 'number') {
                                    return `${sources.S}.slice(0, ${Math.max(0, Math.floor(n))})`;
                                }
                                return `${sources.S}.slice(0, Math.max(0, Math.floor(${sources.N})))`;
                            }
                        }
                    },

                    // ============================================================
                    // 进阶八：多段可扩展参数 + 参数可由用户增减的事件帽
                    // ============================================================
                    `---${t('gExpand2', '多段参数与动态事件')}|fold-closed`,
                    {
                        // 一块积木上两段可扩展区：[EXPAND:ID] 对应 expandable[].id。
                        opcode: 'callWith',
                        blockType: BlockType.REPORTER,
                        text: t('callWith', '调用 [NAME]，参数 [EXPAND:ARGS]，标签 [EXPAND:TAGS]'),
                        arguments: {
                            NAME: {type: ArgumentType.STRING, defaultValue: 'roll'}
                        },
                        expandable: [
                            {
                                id: 'ARGS',
                                label: t('segArgs', '参数'),
                                slot: [{name: 'ARG', type: ArgumentType.STRING, defaultValue: i => `a${i}`}],
                                between: '，',
                                min: 0,
                                max: 8,
                                start: 2
                            },
                            {
                                id: 'TAGS',
                                label: t('segTags', '标签'),
                                slot: [{name: 'TAG', type: ArgumentType.STRING, defaultValue: i => `t${i}`}],
                                between: '、',
                                min: 1,
                                max: 8,
                                start: 1
                            }
                        ]
                    },
                    {
                        /*
                         * 参数个数由用户增减的 hat：槽是 CCW_HAT_PARAMETER，
                         * rename:true 允许右键给椭圆改名；start:0 初始不带参数。
                         */
                        opcode: 'whenCustomEvent',
                        blockType: BlockType.EVENT,
                        isEdgeActivated: false,
                        shouldRestartExistingThreads: true,
                        text: t('whenCustom', '当自定义事件发生[EXPAND]'),
                        expandable: {
                            slot: [{
                                name: 'PARAM',
                                type: ArgumentType.CCW_HAT_PARAMETER,
                                defaultValue: i => (i === 1 ? t('level', '关卡') : `${t('param', '参数')}${i}`)
                            }],
                            between: ' ',
                            prefixText: n => (n === 0 ? '' : t('withParams', '，参数')),
                            min: 0,
                            max: 8,
                            start: 0,
                            rename: true
                        }
                    },
                    {
                        // 触发端：可扩展键值对，收集后 startHatsWithParams。
                        opcode: 'fireCustomEvent',
                        blockType: BlockType.COMMAND,
                        text: t('fireCustom', '发出自定义事件[EXPAND]'),
                        expandable: {
                            slot: [
                                {
                                    name: 'KEY',
                                    type: ArgumentType.STRING,
                                    defaultValue: i => (i === 1 ? t('level', '关卡') : `${t('param', '参数')}${i}`)
                                },
                                {text: '='},
                                {name: 'VALUE', type: ArgumentType.STRING, defaultValue: i => String(i)}
                            ],
                            between: '，',
                            prefixText: n => (n === 0 ? '' : t('withParams', '，参数')),
                            min: 0,
                            max: 8,
                            start: 1
                        }
                    },

                    // ============================================================
                    // 进阶九：时间指标与舞台查询 / 坐标覆盖层
                    // ============================================================
                    `---${t('gTimeStage', '时间与舞台查询')}|fold-closed`,
                    {
                        // 每帧变化的值不适合挂监视器，演示 disableMonitor。
                        opcode: 'deltaTime',
                        blockType: BlockType.REPORTER,
                        disableMonitor: true,
                        text: t('deltaTime', '帧间隔（秒）')
                    },
                    {
                        opcode: 'framerate',
                        blockType: BlockType.REPORTER,
                        text: t('framerate', '实际帧率')
                    },
                    {
                        opcode: 'stageSize',
                        blockType: BlockType.REPORTER,
                        text: t('stageSize', '舞台画布尺寸')
                    },
                    {
                        opcode: 'stageMounted',
                        blockType: BlockType.BOOLEAN,
                        text: t('stageMounted', '舞台面板开着吗？')
                    },
                    {
                        // 按舞台坐标（原点居中、y 向上）放卡片，内部换算成覆盖层坐标。
                        opcode: 'showCardAt',
                        blockType: BlockType.COMMAND,
                        text: t('showCardAt', '在舞台 x [X] y [Y] 放卡片 [TEXT]'),
                        arguments: {
                            X: {type: ArgumentType.NUMBER, defaultValue: 0},
                            Y: {type: ArgumentType.NUMBER, defaultValue: 0},
                            TEXT: {type: ArgumentType.STRING, defaultValue: '好运！'}
                        }
                    },
                    {
                        opcode: 'clearCards',
                        blockType: BlockType.COMMAND,
                        text: t('clearCards', '收起所有坐标卡片')
                    },

                    // ============================================================
                    // 进阶十：循环 / 传值 / 文本 / 菜单的组合形态
                    // ============================================================
                    `---${t('gLoopAdv', '循环、传值与文本')}|fold-closed`,
                    {
                        // 数值范围循环：两个数字参数 + 一颗可拖出的循环变量椭圆。
                        opcode: 'forRange',
                        blockType: BlockType.LOOP,
                        text: t('forRange', '对 [i] 从 [FROM] 到 [TO]'),
                        arguments: {
                            i: {type: ArgumentType.CCW_HAT_PARAMETER},
                            FROM: {type: ArgumentType.NUMBER, defaultValue: 1},
                            TO: {type: ArgumentType.NUMBER, defaultValue: 3}
                        }
                    },
                    {
                        // 三合一：LOOP + 可扩展槽 + 拖出参数。[EXPAND] 在积木自己那一行。
                        opcode: 'eachOf',
                        blockType: BlockType.LOOP,
                        text: t('eachOf', '对 [item] 依次取 [EXPAND]'),
                        arguments: {
                            item: {type: ArgumentType.CCW_HAT_PARAMETER}
                        },
                        expandable: {
                            slot: [{name: 'X', type: ArgumentType.STRING, defaultValue: i => String(i)}],
                            between: '、',
                            min: 1,
                            max: 10,
                            start: 3
                        }
                    },
                    {
                        // 一次性 C 形条件块也能交参数：身体只跑一次，value 椭圆读到 V。
                        opcode: 'withValue',
                        blockType: BlockType.CONDITIONAL,
                        text: t('withValue', '令 [value] = [V] 并执行'),
                        arguments: {
                            value: {type: ArgumentType.CCW_HAT_PARAMETER},
                            V: {type: ArgumentType.STRING, defaultValue: 'x'}
                        }
                    },
                    {
                        // 最简单的单口 CONDITIONAL：不写 branchCount（默认 1）。
                        opcode: 'ifGandi3',
                        blockType: BlockType.CONDITIONAL,
                        text: t('ifGandi', '如果是 Gandi 3.0')
                    },
                    {
                        // 可扩展段夹在积木中间：前后都有固定参数。
                        opcode: 'wrap',
                        blockType: BlockType.REPORTER,
                        text: t('wrap', '用 [LEFT] 和 [RIGHT] 括住 [EXPAND]'),
                        arguments: {
                            LEFT: {type: ArgumentType.STRING, defaultValue: '【'},
                            RIGHT: {type: ArgumentType.STRING, defaultValue: '】'}
                        },
                        expandable: {
                            slot: [{name: 'PART', type: ArgumentType.STRING, defaultValue: 'x'}],
                            between: '、',
                            min: 1,
                            max: 8,
                            start: 2
                        }
                    },
                    {
                        // 静态菜单但 acceptReporters:true：圆角槽，也能塞 reporter。
                        opcode: 'dirAngle',
                        blockType: BlockType.REPORTER,
                        disableMonitor: true,
                        text: t('dirAngle', '[DIR] 方向的角度'),
                        arguments: {
                            DIR: {type: ArgumentType.STRING, menu: 'dirs', defaultValue: 'right'}
                        }
                    },
                    {
                        opcode: 'language',
                        blockType: BlockType.REPORTER,
                        text: t('language', '当前界面语言')
                    },
                    {
                        // 命令的 compile 模板是语句；$$ 代表扩展实例，对应 this.bonus。
                        opcode: 'addBonus',
                        blockType: BlockType.COMMAND,
                        text: t('addBonus', '幸运分加 [N]'),
                        arguments: {
                            N: {type: ArgumentType.NUMBER, defaultValue: 10}
                        },
                        compile: {
                            js: '$$.bonus += $N'
                        }
                    },
                    {
                        opcode: 'bonusScore',
                        blockType: BlockType.REPORTER,
                        text: t('bonusScore', '幸运分')
                    },

                    // ============================================================
                    // 进阶十一：舞台网页覆盖层与覆盖层状态
                    // ============================================================
                    `---${t('gPageAdv', '网页覆盖层')}|fold-closed`,
                    {
                        opcode: 'showPage',
                        blockType: BlockType.COMMAND,
                        text: t('showPage', '在舞台覆盖层打开网页 [URL]'),
                        arguments: {
                            URL: {type: ArgumentType.STRING, defaultValue: 'https://example.com'}
                        }
                    },
                    {
                        opcode: 'overlayShown',
                        blockType: BlockType.BOOLEAN,
                        text: t('overlayShown', '有覆盖层内容显示吗？')
                    },

                    // ============================================================
                    // 废弃积木：hideFromPalette 隐藏但保留方法，老作品照常运行。
                    // 不要直接删 opcode，否则旧存档打开会变成灰色占位块。
                    // ============================================================
                    {
                        opcode: 'joinText',
                        blockType: BlockType.REPORTER,
                        hideFromPalette: true,
                        text: t('joinOld', '把 [A] 和 [B] 连起来（旧版）'),
                        arguments: {
                            A: {type: ArgumentType.STRING, defaultValue: 'a'},
                            B: {type: ArgumentType.STRING, defaultValue: 'b'}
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
                    },
                    // 动态角色菜单：items 是类方法名；acceptReporters 允许塞 reporter。
                    sprites: {
                        acceptReporters: true,
                        items: 'getSpriteMenu'
                    },
                    // 静态可编辑菜单：既能下拉，也允许塞入 reporter（实现需兜底未知值）。
                    dirs: {
                        acceptReporters: true,
                        items: [
                            {text: t('dirUp', '上'), value: 'up'},
                            {text: t('dirRight', '右'), value: 'right'},
                            {text: t('dirDown', '下'), value: 'down'},
                            {text: t('dirLeft', '左'), value: 'left'}
                        ]
                    }
                }
            };
        }

        // ==================== 菜单方法 ====================

        getSpriteMenu () {
            const targets = (runtime && runtime.targets) || [];
            const names = targets
                .filter(target => target && target.isOriginal && !target.isStage)
                .map(target => target.getName());
            // 列表为空时也要给一项：空菜单在编辑器里打不开。
            return names.length ? names : [t('noSprites', '（没有角色）')];
        }

        // ==================== 基础积木实现 ====================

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
            // 同时作为布尔积木和「当达到大奖线」边沿帽（HAT 的 func）的实现。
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

        // ==================== 进阶一：流程控制 ====================

        chanceElse (args, util) {
            // 命中进第 1 口，否则进第 2 口；一次性条件第二参传 false（跑完向下走）。
            const hit = Math.random() * 100 < Cast.toNumber(args.P);
            util.startBranch(hit ? 1 : 2, false);
        }

        forEachItem (args, util) {
            const frame = util.stackFrame;
            if (typeof frame.items === 'undefined') {
                frame.items = Cast.toString(args.LIST).split(',');
                frame.n = 0;
            }
            if (frame.n >= frame.items.length) return; // 不开分支，循环结束
            const item = frame.items[frame.n];
            const index = frame.n + 1;
            frame.n++;
            // 第三参把值交给身体里的 CCW_HAT_PARAMETER 椭圆。
            util.startBranch(1, true, {item, index});
        }

        // whenJackpotLine 是 HAT，声明里的 func 指向 isJackpot；
        // 同时保留同名方法委托过去，满足「每个 opcode 都有实现」的结构约定。
        whenJackpotLine (args) {
            return this.isJackpot(args);
        }

        // ==================== 进阶二：键值与类型 ====================

        rememberPair (args) {
            // 多输入槽用 expandedSlots，每项包含声明里的 KEY/VALUE 和 index。
            for (const slot of Scratch.expandedSlots(args)) {
                this.memory.set(Cast.toString(slot.KEY), Cast.toString(slot.VALUE));
            }
        }

        recallPair (args) {
            const value = this.memory.get(Cast.toString(args.KEY));
            return typeof value === 'undefined' ? '' : value;
        }

        packTyped (args) {
            // 逐槽选类型后，传进来的可能是布尔 / 数字 / 字符串，直接序列化展示。
            return JSON.stringify(Scratch.expandedValues(args, 'VAL'));
        }

        makePoint (args) {
            return new LuckyPoint(
                Cast.toNumber(args.X),
                Cast.toNumber(args.Y)
            );
        }

        // ==================== 进阶三：颜色 / 角色 / 角色存档 ====================

        mixColor (args) {
            // Scratch.Color 是 Gandi/部分宿主提供的混色工具；缺失时回退为第一个颜色。
            const colorApi = Scratch.Color;
            if (!colorApi || typeof Cast.toRgbColorObject !== 'function' ||
                typeof colorApi.mixRgb !== 'function') {
                return Cast.toString(args.A);
            }
            try {
                const mixed = colorApi.mixRgb(
                    Cast.toRgbColorObject(args.A),
                    Cast.toRgbColorObject(args.B),
                    0.5
                );
                return colorApi.rgbToHex({
                    r: Math.round(mixed.r),
                    g: Math.round(mixed.g),
                    b: Math.round(mixed.b)
                });
            } catch (e) {
                return Cast.toString(args.A);
            }
        }

        spriteX (args) {
            // 菜单可能被塞入任意 reporter 值，目标不存在时返回空字符串，不抛异常。
            const name = Cast.toString(args.SPRITE);
            if (!runtime || typeof runtime.getSpriteTargetByName !== 'function') return '';
            const target = runtime.getSpriteTargetByName(name);
            return target ? Math.round(target.x) : '';
        }

        saveNote (args, util) {
            const target = util.target;
            if (!target || !target.extensionStorage) return;
            // 与该角色已有的命名空间合并，避免覆盖其他字段。
            const old = target.extensionStorage[ID] || {};
            target.extensionStorage[ID] = Object.assign({}, old, {
                note: Cast.toString(args.TEXT)
            });
        }

        readNote (args, util) {
            const target = util.target;
            const saved = target && target.extensionStorage && target.extensionStorage[ID];
            return saved && typeof saved.note === 'string' ? saved.note : '';
        }

        // ==================== 进阶四：异步与帧计数 ====================

        waitMs (args) {
            const ms = Math.max(0, Cast.toNumber(args.MS));
            // 异步积木返回 Promise，执行器会等待其 resolve。
            return new Promise(resolve => setTimeout(resolve, ms));
        }

        frames () {
            return this.frameCount;
        }

        // ==================== 进阶五：编辑器面板 ====================

        OPEN_PANEL () {
            // 由编辑器半部分 setup(ctx) 保存上下文；非 Gandi 宿主上为空操作。
            if (this.editor && typeof this.editor.openPanel === 'function') {
                this.editor.openPanel('luckyMain', true); // 第二参 true：浮窗打开
            }
        }

        hasEditor () {
            return Boolean(this.editor);
        }

        hasDataPanel () {
            return Boolean(
                Scratch.gandi &&
                Scratch.gandi.data &&
                typeof Scratch.gandi.data.registerProvider === 'function'
            );
        }

        // ==================== 进阶六：更多参数类型 ====================

        showAngle (args) {
            return Cast.toNumber(args.ANGLE);
        }

        showNote (args) {
            return Cast.toNumber(args.NOTE);
        }

        showMatrix (args) {
            return Cast.toString(args.MATRIX);
        }

        showAsset (args) {
            // 造型/声音名由编辑器注入；目标上可能已不存在，仅做拼接展示。
            return `${Cast.toString(args.COSTUME)} / ${Cast.toString(args.SOUND)}`;
        }

        withIcon () {
            // IMAGE 参数只用于在积木文字里显示图标，没有运行时值。
        }

        anyValue (args) {
            // 原样返回（不做 Cast），allowDropAnywhere 允许它放进布尔等任意槽。
            return args.V;
        }

        // ==================== 进阶七：分支 / 终止 / 截取 ====================

        ifChain (args, util) {
            if (Cast.toBoolean(args.COND)) {
                util.startBranch(1, false); // 第 1 口：那么
                return;
            }
            /*
             * 按 slot.index 定位扩展口，不能按数组下标：空着的布尔槽不进 args，
             * 后面的槽会顶上来导致下标错位。固定 branchCount=2，
             * 第 index 条「否则如果」的口编号是 2 + slot.index（index 从 1 起）。
             */
            for (const slot of Scratch.expandedSlots(args, ['C'])) {
                if (Cast.toBoolean(slot.C)) {
                    util.startBranch(2 + slot.index, false);
                    return;
                }
            }
            util.startBranch(2, false); // 最后：否则
        }

        stopScript (args, util) {
            if (util && typeof util.stopThisScript === 'function') {
                util.stopThisScript();
            }
        }

        headText (args) {
            // 与 compile 函数模板同一语义：向下取整、负数截成 0。
            const s = Cast.toString(args.S);
            const n = Math.max(0, Math.floor(Cast.toNumber(args.N)));
            return s.slice(0, n);
        }

        // ==================== 进阶八：多段参数 / 动态事件 ====================

        callWith (args) {
            // 多段时按槽名分别取值；两段的 name 不同（ARG / TAG），不会串组。
            const argList = Scratch.expandedValues(args, 'ARG')
                .map(v => Cast.toString(v))
                .join(', ');
            const tagList = Scratch.expandedValues(args, 'TAG')
                .map(v => Cast.toString(v))
                .join('#');
            return `${Cast.toString(args.NAME)}(${argList}) #${tagList}`;
        }

        fireCustomEvent (args, util) {
            const parameters = {};
            for (const slot of Scratch.expandedSlots(args)) {
                parameters[Cast.toString(slot.KEY)] = slot.VALUE;
            }
            if (util && typeof util.startHatsWithParams === 'function') {
                util.startHatsWithParams(`${ID}_whenCustomEvent`, {parameters});
            }
        }

        // 参数可增减的代码触发帽：由 fireCustomEvent() 触发，保留同名空实现。
        whenCustomEvent () {
            // isEdgeActivated:false，运行时不会每帧轮询。
        }

        // ==================== 进阶九：时间与舞台查询 ====================

        deltaTime () {
            // 上一帧间隔（秒）；非 Gandi 宿主可能没有该字段，返回 0。
            return runtime && typeof runtime.deltaTime === 'number' ? runtime.deltaTime : 0;
        }

        framerate () {
            return Math.round((runtime && runtime.measuredFramerate) || 0);
        }

        stageSize () {
            const stage = Scratch.gandi && Scratch.gandi.stage;
            if (!stage || typeof stage.getCanvas !== 'function') return '';
            const canvas = stage.getCanvas();
            if (!canvas || typeof canvas.getBoundingClientRect !== 'function') return '';
            const box = canvas.getBoundingClientRect();
            return `${Math.round(box.width)}×${Math.round(box.height)}`;
        }

        stageMounted () {
            const stage = Scratch.gandi && Scratch.gandi.stage;
            return Boolean(
                stage &&
                typeof stage.getContainer === 'function' &&
                stage.getContainer()
            );
        }

        /** 坐标卡片复用的持久覆盖层；要不到时返回 null（静默降级）。 */
        _ensureCardLayer () {
            const stage = Scratch.gandi && Scratch.gandi.stage;
            if (!stage || typeof stage.addOverlay !== 'function') return null;
            if (!this.cardLayer) {
                try {
                    this.cardLayer = stage.addOverlay({
                        scale: true,
                        interactive: false,
                        name: `${ID}-cards`
                    });
                } catch (e) {
                    this.cardLayer = null;
                }
            }
            return this.cardLayer;
        }

        showCardAt (args) {
            const layer = this._ensureCardLayer();
            if (!layer) return;

            // 舞台坐标（原点居中、y 向上）→ 覆盖层坐标（左上原点、y 向下）。
            const w = layer.offsetWidth || 480;
            const h = layer.offsetHeight || 360;
            const left = w / 2 + Cast.toNumber(args.X);
            const top = h / 2 - Cast.toNumber(args.Y);

            const card = document.createElement('div');
            card.textContent = Cast.toString(args.TEXT);
            Object.assign(card.style, {
                position: 'absolute',
                left: `${left}px`,
                top: `${top}px`,
                transform: 'translate(-50%, -50%)',
                padding: '6px 12px',
                borderRadius: '10px',
                fontSize: '16px',
                fontFamily: 'sans-serif',
                color: '#ffffff',
                background: 'rgba(124, 92, 252, 0.92)',
                whiteSpace: 'nowrap',
                pointerEvents: 'none'
            });
            layer.appendChild(card);
        }

        clearCards () {
            const stage = Scratch.gandi && Scratch.gandi.stage;
            if (this.cardLayer && stage && typeof stage.removeOverlay === 'function') {
                try {
                    stage.removeOverlay(this.cardLayer);
                } catch (e) {
                    // 面板可能已销毁，忽略。
                }
            }
            this.cardLayer = null;
        }

        // ==================== 进阶十：循环 / 传值 / 文本 / 菜单 ====================

        forRange (args, util) {
            const frame = util.stackFrame;
            if (typeof frame.i === 'undefined') {
                frame.i = Cast.toNumber(args.FROM);
                frame.to = Cast.toNumber(args.TO);
            } else {
                frame.i++;
            }
            if (frame.i > frame.to) return; // 不开分支，循环结束
            // 第三参把当前 i 交给身体里的 CCW_HAT_PARAMETER 椭圆。
            util.startBranch(1, true, {i: frame.i});
        }

        eachOf (args, util) {
            const frame = util.stackFrame;
            if (typeof frame.items === 'undefined') {
                frame.items = Scratch.expandedValues(args, 'X').map(v => Cast.toString(v));
                frame.n = 0;
            }
            if (frame.n >= frame.items.length) return;
            util.startBranch(1, true, {item: frame.items[frame.n++]});
        }

        withValue (args, util) {
            // 不是循环：isLoop 传 false，身体只执行一次；value 由第三参交付。
            util.startBranch(1, false, {value: args.V});
        }

        ifGandi3 (args, util) {
            if (Scratch.gandi && Scratch.gandi.isGandi3) {
                util.startBranch(1, false);
            }
        }

        wrap (args) {
            const parts = Scratch.expandedValues(args, 'PART')
                .map(v => Cast.toString(v))
                .join('、');
            return `${Cast.toString(args.LEFT)}${parts}${Cast.toString(args.RIGHT)}`;
        }

        dirAngle (args) {
            const angles = {up: 0, right: 90, down: 180, left: -90};
            const dir = Cast.toString(args.DIR);
            if (Object.prototype.hasOwnProperty.call(angles, dir)) {
                return angles[dir];
            }
            // 用户塞进来的 reporter 可能是数字角度；空串或非数字时返回空，不抛异常。
            if (dir === '') return '';
            const n = Number(dir);
            return Number.isNaN(n) ? '' : n;
        }

        language () {
            return (Scratch.translate && Scratch.translate.language) || '';
        }

        addBonus (args) {
            // 解释器路径；编译器路径使用声明里的 $$.bonus += $N 模板，结果一致。
            this.bonus += Cast.toNumber(args.N);
        }

        bonusScore () {
            return this.bonus;
        }

        // ==================== 进阶十一：网页覆盖层 ====================

        showPage (args) {
            const stage = Scratch.gandi && Scratch.gandi.stage;
            if (!stage || typeof stage.addOverlay !== 'function') return;

            if (!this.pageLayer) {
                try {
                    // iframe 要接收交互，这一层必须 interactive:true。
                    this.pageLayer = stage.addOverlay({
                        scale: true,
                        interactive: true,
                        name: `${ID}-page`
                    });
                } catch (e) {
                    this.pageLayer = null;
                }
            }
            const layer = this.pageLayer;
            if (!layer) return;

            layer.replaceChildren();
            const frame = document.createElement('iframe');
            frame.src = Cast.toString(args.URL);
            Object.assign(frame.style, {
                position: 'absolute',
                left: '24px',
                top: '20px',
                width: 'calc(100% - 48px)',
                height: 'calc(100% - 40px)',
                border: '0',
                borderRadius: '10px',
                background: '#ffffff'
            });
            layer.appendChild(frame);
        }

        overlayShown () {
            const hasCard = Boolean(this.cardLayer && this.cardLayer.childElementCount > 0);
            const hasPage = Boolean(this.pageLayer && this.pageLayer.childElementCount > 0);
            return hasCard || hasPage;
        }

        // ==================== 废弃积木（保留实现，不再显示在积木栏） ====================

        joinText (args) {
            return Cast.toString(args.A) + Cast.toString(args.B);
        }
    }

    const extension = new LuckyDiceExtension();
    Scratch.extensions.register(extension);

    // =====================================================================
    // 编辑器那一半：window.__gandi3Engine（仅 Gandi 3.0）
    // 宿主可能晚于扩展加载：没有全局时先入队，由宿主就绪后统一安装。
    // =====================================================================
    const editorHalf = {
        id: ID,
        name: t('name', '幸运骰子'),
        setup (ctx) {
            extension.editor = ctx;

            if (typeof ctx.registerPanelWith === 'function') {
                ctx.registerPanelWith(
                    'luckyMain',
                    t('panelTitle', '幸运骰子'),
                    host => {
                        const box = document.createElement('div');
                        box.style.cssText = 'padding:16px;font-size:14px;line-height:2';
                        host.appendChild(box);

                        const paint = () => {
                            box.textContent =
                                `${t('panelBodyRolls', '累计掷骰')}: ${extension.totalRolls()}　` +
                                `${t('panelBodyLast', '上次点数')}: ${extension.lastRoll()}`;
                        };
                        paint();
                        const timer = setInterval(paint, 200);

                        // 面板关闭时清理定时器与 DOM。
                        return () => {
                            clearInterval(timer);
                            box.remove();
                        };
                    },
                    {
                        icon: '骰',
                        hint: t('panelHint', '幸运骰子示例面板'),
                        bar: true
                    }
                );
            }

            if (typeof ctx.registerDebugRow === 'function') {
                try {
                    ctx.registerDebugRow({
                        id: ID,
                        label: t('debugLabel', '幸运骰子扩展'),
                        tint: '#7C5CFC',
                        sample: () => ({
                            ms: 0,
                            note: `${t('valRolls', '累计掷骰')} ${extension.totalRolls()}`
                        })
                    });
                } catch (e) {
                    // 调试卡注册失败不影响面板与积木。
                }
            }

            // 宿主卸载扩展时调用。
            return () => {
                extension.editor = null;
            };
        }
    };

    if (typeof window !== 'undefined' && window.__gandi3Engine &&
        typeof window.__gandi3Engine.install === 'function') {
        window.__gandi3Engine.install(editorHalf);
    } else if (typeof window !== 'undefined') {
        window.__gandi3EngineQueue = window.__gandi3EngineQueue || [];
        window.__gandi3EngineQueue.push(editorHalf);
    }
})(window.Scratch);
