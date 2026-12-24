/*
 * Advanced Math —— Gandi 3.0 / Scratch 3.0 高级数学扩展
 * 包含：数论与组合、可变参数统计、函数/对数/三角、随机数与数学常量。
 * 安装：扩展库 → 自定义扩展 → 安装，填本文件 URL
 *       （本地开发：python3 -m http.server 5181 后填
 *         http://localhost:5181/advanced-math.js）。
 */
(function (Scratch) {
    'use strict';

    // 闭包住这一份 Scratch：加载器装完扩展会替换全局 Scratch，
    // 积木运行时再读 window.Scratch 可能拿到别的扩展的那份。
    const {ArgumentType, BlockType, Cast} = Scratch;
    const runtime = Scratch.vm && Scratch.vm.runtime; // 非标准宿主上允许缺失

    const ID = 'advancedMath'; // 英文唯一 id，发布后不可改（积木前缀 / 存档键）

    // 英文文案表；中文是 t() 里的默认原文。'zh-cn': {} 空表必须保留，
    // 否则中文界面会回退英文。翻译在 getInfo() 执行期间通过 t() 取值。
    const EN = {
        name: 'Advanced Math',

        // 常用
        factorial: 'factorial of [N]',
        gcd: 'gcd of [A] and [B]',
        isPrime: 'is [N] prime?',
        clamp: 'clamp [X] between [MIN] and [MAX]',
        mapRange: 'map [X] from [AMIN]–[AMAX] to [BMIN]–[BMAX]',
        lerp: 'lerp from [A] to [B] at [T]',
        average: 'average [EXPAND:NUMS]',
        distance: 'distance from ([X1],[Y1]) to ([X2],[Y2])',

        // 数论与组合
        groupNumber: 'Number Theory & Combinatorics',
        lcm: 'lcm of [A] and [B]',
        permutation: 'permutation P([N],[R])',
        combination: 'combination C([N],[R])',
        modPow: '[BASE]^[EXP] mod [MOD] (fast pow)',
        nthPrime: 'the [N]th prime',
        factors: 'prime factorization of [N]',
        fibonacci: 'Fibonacci F([N])',

        // 统计
        groupStats: 'Statistics',
        sum: 'sum [EXPAND:NUMS]',
        maxOf: 'max [EXPAND:NUMS]',
        minOf: 'min [EXPAND:NUMS]',
        median: 'median [EXPAND:NUMS]',
        variance: 'population variance [EXPAND:NUMS]',
        stddev: 'population std dev [EXPAND:NUMS]',

        // 函数 / 对数 / 三角
        groupFunc: 'Functions, Logs & Trig',
        roundTo: 'round [X] to [D] decimal places',
        sign: 'sign of [X] (-1/0/1)',
        logBase: 'log base [BASE] of [X]',
        log10: 'common log (lg) of [X]',
        degToRad: '[D] degrees to radians',
        radToDeg: '[R] radians to degrees',
        sinh: 'hyperbolic sine of [X]',
        cosh: 'hyperbolic cosine of [X]',
        tanh: 'hyperbolic tangent of [X]',
        hypot: 'hypotenuse of legs [A] and [B]',

        // 随机与常量
        groupRandom: 'Random & Constants',
        randomFloat: 'random decimal from [A] to [B]',
        randomInt: 'random integer from [A] to [B] (inclusive)',
        pi: 'pi π',
        e: "Euler's number e",

        // 可扩展槽提示
        addNum: 'add a number',
        removeNum: 'remove a number',

        // 复数
        groupComplex: 'Complex Numbers',
        cMake: 'complex [R] + [I]i',
        cReal: 'real part of [Z]',
        cImag: 'imaginary part of [Z]',
        cAdd: 'complex sum [A] + [B]',
        cSub: 'complex difference [A] - [B]',
        cMul: 'complex product [A] × [B]',
        cDiv: 'complex quotient [A] ÷ [B]',
        cAbs: 'magnitude of [Z]',
        cConj: 'conjugate of [Z]',
        cArg: 'argument of [Z] (degrees)',
        cSqrt: 'square root of [Z] (principal)',
        cPow: '[Z] to the power [N]',

        // 向量
        groupVector: 'Vectors (2D)',
        vMake: 'vector ([X],[Y])',
        vX: 'x component of [V]',
        vY: 'y component of [V]',
        vAdd: 'vector sum [A] + [B]',
        vSub: 'vector difference [A] - [B]',
        vScale: 'scale vector [V] by [K]',
        vDot: 'dot product of [A] and [B]',
        vCross: '2D cross product (z) of [A] and [B]',
        vLen: 'length of vector [V]',
        vAngle: 'angle between [A] and [B] (degrees)',
        vNorm: 'unit vector of [V]',
        vRotate: 'rotate [V] by [D] degrees',

        // 几何
        groupGeometry: 'Geometry Formulas',
        circleArea: 'area of circle radius [R]',
        circleCirc: 'circumference of circle radius [R]',
        triArea: 'area of triangle base [B] height [H]',
        heron: "Heron area of triangle sides [A],[B],[C]",
        sphereVol: 'volume of sphere radius [R]',
        sphereArea: 'surface area of sphere radius [R]',

        // 概率与高级统计
        groupProb: 'Probability & Advanced Stats',
        mode: 'mode [EXPAND:NUMS]',
        rangeOf: 'range (max-min) [EXPAND:NUMS]',
        geoMean: 'geometric mean [EXPAND:NUMS]',
        harMean: 'harmonic mean [EXPAND:NUMS]',
        weightedPick: 'weighted pick [EXPAND:PAIRS]',
        gaussian: 'Gaussian random with mean [M] and std dev [S]',
        exponential: 'exponential random with mean [M]',
        weightLabel: 'weight',
        optionDefault: 'Option',
        noMode: 'no repeated value'
    };

    Scratch.translate.setup({
        'zh-cn': {},
        en: Object.fromEntries(Object.entries(EN).map(([k, v]) => [`${ID}.${k}`, v]))
    });
    const t = (key, zh) => Scratch.translate({id: `${ID}.${key}`, default: zh});

    // 分类图标：内联 SVG data URI，不发网络请求。
    const ICON_SVG =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">' +
        '<rect width="40" height="40" rx="9" fill="#5B6EE1"/>' +
        '<text x="20" y="28" font-size="24" text-anchor="middle" ' +
        'fill="#FFFFFF" font-family="Georgia, serif" font-style="italic">π</text>' +
        '</svg>';
    const MENU_ICON = `data:image/svg+xml,${encodeURIComponent(ICON_SVG)}`;

    // 统一的数字参数声明，减少重复。
    const num = (defaultValue) => ({type: ArgumentType.NUMBER, defaultValue});

    // 可变参数（➕➖）槽位：一组 NUMBER 输入，start 为积木栏预览槽数。
    const numberExpandable = (start) => ({
        id: 'NUMS',
        slot: [{name: 'NUM', type: ArgumentType.NUMBER, defaultValue: 0}],
        between: '、',
        min: 1,
        max: 30,
        start,
        addTooltip: t('addNum', '添加一个数'),
        removeTooltip: t('removeNum', '删除一个数')
    });

    class AdvancedMath {
        getInfo () {
            return {
                id: ID,
                name: t('name', '高级数学'),
                color1: '#5B6EE1', // 积木底色（靛蓝）
                color2: '#4A5BC7', // 边框
                color3: '#3D4DAE', // 输入槽
                menuIconURI: MENU_ICON,
                blockIconURI: MENU_ICON,
                blocks: [
                    // ---------- 常用：直接平铺在分类最外层 ----------
                    {
                        opcode: 'factorial',
                        blockType: BlockType.REPORTER,
                        text: t('factorial', '阶乘 [N]'),
                        arguments: {N: num(5)}
                    },
                    {
                        opcode: 'gcd',
                        blockType: BlockType.REPORTER,
                        text: t('gcd', '[A] 和 [B] 的最大公约数'),
                        arguments: {A: num(12), B: num(18)}
                    },
                    {
                        opcode: 'isPrime',
                        blockType: BlockType.BOOLEAN,
                        text: t('isPrime', '[N] 是质数吗？'),
                        arguments: {N: num(7)}
                    },
                    {
                        opcode: 'clamp',
                        blockType: BlockType.REPORTER,
                        text: t('clamp', '把 [X] 限制在 [MIN] 到 [MAX] 之间'),
                        arguments: {X: num(150), MIN: num(0), MAX: num(100)}
                    },
                    {
                        opcode: 'mapRange',
                        blockType: BlockType.REPORTER,
                        text: t('mapRange', '把 [X] 从 [AMIN]–[AMAX] 映射到 [BMIN]–[BMAX]'),
                        arguments: {
                            X: num(50),
                            AMIN: num(0), AMAX: num(100),
                            BMIN: num(0), BMAX: num(1)
                        }
                    },
                    {
                        opcode: 'lerp',
                        blockType: BlockType.REPORTER,
                        text: t('lerp', '在 [A] 到 [B] 之间按 [T] 线性插值'),
                        arguments: {A: num(0), B: num(100), T: num(0.5)}
                    },
                    {
                        opcode: 'average',
                        blockType: BlockType.REPORTER,
                        text: t('average', '平均值 [EXPAND:NUMS]'),
                        arguments: {},
                        expandable: numberExpandable(3)
                    },
                    {
                        opcode: 'distance',
                        blockType: BlockType.REPORTER,
                        text: t('distance', '点 ([X1],[Y1]) 到 ([X2],[Y2]) 的距离'),
                        arguments: {X1: num(0), Y1: num(0), X2: num(3), Y2: num(4)}
                    },

                    // ---------- 数论与组合 ----------
                    `---${t('groupNumber', '数论与组合')}|fold-closed`,
                    {
                        opcode: 'lcm',
                        blockType: BlockType.REPORTER,
                        text: t('lcm', '[A] 和 [B] 的最小公倍数'),
                        arguments: {A: num(4), B: num(6)}
                    },
                    {
                        opcode: 'permutation',
                        blockType: BlockType.REPORTER,
                        text: t('permutation', '排列数 P([N],[R])'),
                        arguments: {N: num(5), R: num(2)}
                    },
                    {
                        opcode: 'combination',
                        blockType: BlockType.REPORTER,
                        text: t('combination', '组合数 C([N],[R])'),
                        arguments: {N: num(5), R: num(2)}
                    },
                    {
                        opcode: 'modPow',
                        blockType: BlockType.REPORTER,
                        text: t('modPow', '快速幂 [BASE] 的 [EXP] 次方模 [MOD]'),
                        arguments: {BASE: num(2), EXP: num(10), MOD: num(1000)}
                    },
                    {
                        opcode: 'nthPrime',
                        blockType: BlockType.REPORTER,
                        text: t('nthPrime', '第 [N] 个质数'),
                        arguments: {N: num(10)}
                    },
                    {
                        opcode: 'primeFactors',
                        blockType: BlockType.REPORTER,
                        text: t('factors', '[N] 的质因数分解'),
                        arguments: {N: num(360)}
                    },
                    {
                        opcode: 'fibonacci',
                        blockType: BlockType.REPORTER,
                        text: t('fibonacci', '斐波那契数 F([N])'),
                        arguments: {N: num(10)}
                    },

                    // ---------- 统计 ----------
                    `---${t('groupStats', '统计')}|fold-closed`,
                    {
                        opcode: 'sum',
                        blockType: BlockType.REPORTER,
                        text: t('sum', '求和 [EXPAND:NUMS]'),
                        arguments: {},
                        expandable: numberExpandable(3)
                    },
                    {
                        opcode: 'maxOf',
                        blockType: BlockType.REPORTER,
                        text: t('maxOf', '最大值 [EXPAND:NUMS]'),
                        arguments: {},
                        expandable: numberExpandable(3)
                    },
                    {
                        opcode: 'minOf',
                        blockType: BlockType.REPORTER,
                        text: t('minOf', '最小值 [EXPAND:NUMS]'),
                        arguments: {},
                        expandable: numberExpandable(3)
                    },
                    {
                        opcode: 'median',
                        blockType: BlockType.REPORTER,
                        text: t('median', '中位数 [EXPAND:NUMS]'),
                        arguments: {},
                        expandable: numberExpandable(3)
                    },
                    {
                        opcode: 'variance',
                        blockType: BlockType.REPORTER,
                        text: t('variance', '总体方差 [EXPAND:NUMS]'),
                        arguments: {},
                        expandable: numberExpandable(3)
                    },
                    {
                        opcode: 'stddev',
                        blockType: BlockType.REPORTER,
                        text: t('stddev', '总体标准差 [EXPAND:NUMS]'),
                        arguments: {},
                        expandable: numberExpandable(3)
                    },

                    // ---------- 函数、对数与三角 ----------
                    `---${t('groupFunc', '函数、对数与三角')}|fold-closed`,
                    {
                        opcode: 'roundTo',
                        blockType: BlockType.REPORTER,
                        text: t('roundTo', '把 [X] 四舍五入到 [D] 位小数'),
                        arguments: {X: num(3.14159), D: num(2)}
                    },
                    {
                        opcode: 'sign',
                        blockType: BlockType.REPORTER,
                        text: t('sign', '[X] 的符号（-1/0/1）'),
                        arguments: {X: num(-7)}
                    },
                    {
                        opcode: 'logBase',
                        blockType: BlockType.REPORTER,
                        text: t('logBase', '以 [BASE] 为底 [X] 的对数'),
                        arguments: {X: num(8), BASE: num(2)}
                    },
                    {
                        opcode: 'log10',
                        blockType: BlockType.REPORTER,
                        text: t('log10', '[X] 的常用对数 lg'),
                        arguments: {X: num(100)}
                    },
                    {
                        opcode: 'degToRad',
                        blockType: BlockType.REPORTER,
                        text: t('degToRad', '[D] 度转弧度'),
                        arguments: {D: num(180)}
                    },
                    {
                        opcode: 'radToDeg',
                        blockType: BlockType.REPORTER,
                        text: t('radToDeg', '[R] 弧度转度'),
                        arguments: {R: num(Math.PI)}
                    },
                    {
                        opcode: 'sinh',
                        blockType: BlockType.REPORTER,
                        text: t('sinh', '[X] 的双曲正弦'),
                        arguments: {X: num(1)}
                    },
                    {
                        opcode: 'cosh',
                        blockType: BlockType.REPORTER,
                        text: t('cosh', '[X] 的双曲余弦'),
                        arguments: {X: num(1)}
                    },
                    {
                        opcode: 'tanh',
                        blockType: BlockType.REPORTER,
                        text: t('tanh', '[X] 的双曲正切'),
                        arguments: {X: num(1)}
                    },
                    {
                        opcode: 'hypot',
                        blockType: BlockType.REPORTER,
                        text: t('hypot', '直角边 [A]、[B] 的斜边长'),
                        arguments: {A: num(3), B: num(4)}
                    },

                    // ---------- 随机与常量 ----------
                    `---${t('groupRandom', '随机数与常量')}|fold-closed`,
                    {
                        opcode: 'randomFloat',
                        blockType: BlockType.REPORTER,
                        text: t('randomFloat', '[A] 到 [B] 之间的随机小数'),
                        arguments: {A: num(0), B: num(1)}
                    },
                    {
                        opcode: 'randomInt',
                        blockType: BlockType.REPORTER,
                        text: t('randomInt', '[A] 到 [B] 之间的随机整数（含两端）'),
                        arguments: {A: num(1), B: num(10)}
                    },
                    {
                        opcode: 'pi',
                        blockType: BlockType.REPORTER,
                        text: t('pi', '圆周率 π')
                    },
                    {
                        opcode: 'e',
                        blockType: BlockType.REPORTER,
                        text: t('e', '自然常数 e')
                    },

                    // ---------- 复数运算（a+bi 文本表示） ----------
                    `---${t('groupComplex', '复数运算')}|fold-closed`,
                    {
                        opcode: 'cMake',
                        blockType: BlockType.REPORTER,
                        text: t('cMake', '复数 [R] + [I]i'),
                        arguments: {R: num(3), I: num(4)}
                    },
                    {
                        opcode: 'cReal',
                        blockType: BlockType.REPORTER,
                        text: t('cReal', '[Z] 的实部'),
                        arguments: {Z: {type: ArgumentType.STRING, defaultValue: '3+4i'}}
                    },
                    {
                        opcode: 'cImag',
                        blockType: BlockType.REPORTER,
                        text: t('cImag', '[Z] 的虚部'),
                        arguments: {Z: {type: ArgumentType.STRING, defaultValue: '3+4i'}}
                    },
                    {
                        opcode: 'cAdd',
                        blockType: BlockType.REPORTER,
                        text: t('cAdd', '复数和 [A] + [B]'),
                        arguments: {
                            A: {type: ArgumentType.STRING, defaultValue: '1+2i'},
                            B: {type: ArgumentType.STRING, defaultValue: '3-4i'}
                        }
                    },
                    {
                        opcode: 'cSub',
                        blockType: BlockType.REPORTER,
                        text: t('cSub', '复数差 [A] - [B]'),
                        arguments: {
                            A: {type: ArgumentType.STRING, defaultValue: '5+2i'},
                            B: {type: ArgumentType.STRING, defaultValue: '1+4i'}
                        }
                    },
                    {
                        opcode: 'cMul',
                        blockType: BlockType.REPORTER,
                        text: t('cMul', '复数积 [A] × [B]'),
                        arguments: {
                            A: {type: ArgumentType.STRING, defaultValue: '1+2i'},
                            B: {type: ArgumentType.STRING, defaultValue: '3+4i'}
                        }
                    },
                    {
                        opcode: 'cDiv',
                        blockType: BlockType.REPORTER,
                        text: t('cDiv', '复数商 [A] ÷ [B]'),
                        arguments: {
                            A: {type: ArgumentType.STRING, defaultValue: '1+2i'},
                            B: {type: ArgumentType.STRING, defaultValue: '3+4i'}
                        }
                    },
                    {
                        opcode: 'cAbs',
                        blockType: BlockType.REPORTER,
                        text: t('cAbs', '复数 [Z] 的模'),
                        arguments: {Z: {type: ArgumentType.STRING, defaultValue: '3+4i'}}
                    },
                    {
                        opcode: 'cConj',
                        blockType: BlockType.REPORTER,
                        text: t('cConj', '[Z] 的共轭复数'),
                        arguments: {Z: {type: ArgumentType.STRING, defaultValue: '3+4i'}}
                    },
                    {
                        opcode: 'cArg',
                        blockType: BlockType.REPORTER,
                        text: t('cArg', '[Z] 的辐角（度）'),
                        arguments: {Z: {type: ArgumentType.STRING, defaultValue: '1+i'}}
                    },
                    {
                        opcode: 'cSqrt',
                        blockType: BlockType.REPORTER,
                        text: t('cSqrt', '[Z] 的平方根（主根）'),
                        arguments: {Z: {type: ArgumentType.STRING, defaultValue: '3+4i'}}
                    },
                    {
                        opcode: 'cPow',
                        blockType: BlockType.REPORTER,
                        text: t('cPow', '[Z] 的 [N] 次方'),
                        arguments: {
                            Z: {type: ArgumentType.STRING, defaultValue: '1+i'},
                            N: num(2)
                        }
                    },

                    // ---------- 二维向量（"x,y" 文本表示） ----------
                    `---${t('groupVector', '向量运算（二维）')}|fold-closed`,
                    {
                        opcode: 'vMake',
                        blockType: BlockType.REPORTER,
                        text: t('vMake', '向量 ([X],[Y])'),
                        arguments: {X: num(3), Y: num(4)}
                    },
                    {
                        opcode: 'vX',
                        blockType: BlockType.REPORTER,
                        text: t('vX', '向量 [V] 的 x 分量'),
                        arguments: {V: {type: ArgumentType.STRING, defaultValue: '3,4'}}
                    },
                    {
                        opcode: 'vY',
                        blockType: BlockType.REPORTER,
                        text: t('vY', '向量 [V] 的 y 分量'),
                        arguments: {V: {type: ArgumentType.STRING, defaultValue: '3,4'}}
                    },
                    {
                        opcode: 'vAdd',
                        blockType: BlockType.REPORTER,
                        text: t('vAdd', '向量和 [A] + [B]'),
                        arguments: {
                            A: {type: ArgumentType.STRING, defaultValue: '1,2'},
                            B: {type: ArgumentType.STRING, defaultValue: '3,4'}
                        }
                    },
                    {
                        opcode: 'vSub',
                        blockType: BlockType.REPORTER,
                        text: t('vSub', '向量差 [A] - [B]'),
                        arguments: {
                            A: {type: ArgumentType.STRING, defaultValue: '5,2'},
                            B: {type: ArgumentType.STRING, defaultValue: '1,4'}
                        }
                    },
                    {
                        opcode: 'vScale',
                        blockType: BlockType.REPORTER,
                        text: t('vScale', '向量 [V] 乘倍数 [K]'),
                        arguments: {
                            V: {type: ArgumentType.STRING, defaultValue: '3,4'},
                            K: num(2)
                        }
                    },
                    {
                        opcode: 'vDot',
                        blockType: BlockType.REPORTER,
                        text: t('vDot', '[A] 与 [B] 的点积'),
                        arguments: {
                            A: {type: ArgumentType.STRING, defaultValue: '1,2'},
                            B: {type: ArgumentType.STRING, defaultValue: '3,4'}
                        }
                    },
                    {
                        opcode: 'vCross',
                        blockType: BlockType.REPORTER,
                        text: t('vCross', '[A] 与 [B] 的叉积（二维 z 分量）'),
                        arguments: {
                            A: {type: ArgumentType.STRING, defaultValue: '1,0'},
                            B: {type: ArgumentType.STRING, defaultValue: '0,1'}
                        }
                    },
                    {
                        opcode: 'vLen',
                        blockType: BlockType.REPORTER,
                        text: t('vLen', '向量 [V] 的长度'),
                        arguments: {V: {type: ArgumentType.STRING, defaultValue: '3,4'}}
                    },
                    {
                        opcode: 'vAngle',
                        blockType: BlockType.REPORTER,
                        text: t('vAngle', '[A] 与 [B] 的夹角（度）'),
                        arguments: {
                            A: {type: ArgumentType.STRING, defaultValue: '1,0'},
                            B: {type: ArgumentType.STRING, defaultValue: '0,1'}
                        }
                    },
                    {
                        opcode: 'vNorm',
                        blockType: BlockType.REPORTER,
                        text: t('vNorm', '[V] 的单位向量'),
                        arguments: {V: {type: ArgumentType.STRING, defaultValue: '3,4'}}
                    },
                    {
                        opcode: 'vRotate',
                        blockType: BlockType.REPORTER,
                        text: t('vRotate', '向量 [V] 旋转 [D] 度'),
                        arguments: {
                            V: {type: ArgumentType.STRING, defaultValue: '1,0'},
                            D: num(90)
                        }
                    },

                    // ---------- 几何公式 ----------
                    `---${t('groupGeometry', '几何公式')}|fold-closed`,
                    {
                        opcode: 'circleArea',
                        blockType: BlockType.REPORTER,
                        text: t('circleArea', '半径 [R] 的圆面积'),
                        arguments: {R: num(5)}
                    },
                    {
                        opcode: 'circleCirc',
                        blockType: BlockType.REPORTER,
                        text: t('circleCirc', '半径 [R] 的圆周长'),
                        arguments: {R: num(5)}
                    },
                    {
                        opcode: 'triArea',
                        blockType: BlockType.REPORTER,
                        text: t('triArea', '底 [B] 高 [H] 的三角形面积'),
                        arguments: {B: num(6), H: num(4)}
                    },
                    {
                        opcode: 'heron',
                        blockType: BlockType.REPORTER,
                        text: t('heron', '三边 [A]、[B]、[C] 的三角形面积（海伦公式）'),
                        arguments: {A: num(3), B: num(4), C: num(5)}
                    },
                    {
                        opcode: 'sphereVol',
                        blockType: BlockType.REPORTER,
                        text: t('sphereVol', '半径 [R] 的球体积'),
                        arguments: {R: num(5)}
                    },
                    {
                        opcode: 'sphereArea',
                        blockType: BlockType.REPORTER,
                        text: t('sphereArea', '半径 [R] 的球表面积'),
                        arguments: {R: num(5)}
                    },

                    // ---------- 概率与高级统计 ----------
                    `---${t('groupProb', '概率与高级统计')}|fold-closed`,
                    {
                        opcode: 'mode',
                        blockType: BlockType.REPORTER,
                        text: t('mode', '众数 [EXPAND:NUMS]'),
                        arguments: {},
                        expandable: numberExpandable(4)
                    },
                    {
                        opcode: 'rangeOf',
                        blockType: BlockType.REPORTER,
                        text: t('rangeOf', '极差（最大值减最小值）[EXPAND:NUMS]'),
                        arguments: {},
                        expandable: numberExpandable(3)
                    },
                    {
                        opcode: 'geoMean',
                        blockType: BlockType.REPORTER,
                        text: t('geoMean', '几何平均数 [EXPAND:NUMS]'),
                        arguments: {},
                        expandable: numberExpandable(3)
                    },
                    {
                        opcode: 'harMean',
                        blockType: BlockType.REPORTER,
                        text: t('harMean', '调和平均数 [EXPAND:NUMS]'),
                        arguments: {},
                        expandable: numberExpandable(3)
                    },
                    {
                        opcode: 'weightedPick',
                        blockType: BlockType.REPORTER,
                        text: t('weightedPick', '按权重随机抽取 [EXPAND:PAIRS]'),
                        arguments: {},
                        expandable: {
                            id: 'PAIRS',
                            slot: [
                                {
                                    name: 'ITEM',
                                    type: ArgumentType.STRING,
                                    defaultValue: i => `${t('optionDefault', '选项')}${i}`
                                },
                                {text: t('weightLabel', '权重')},
                                {name: 'W', type: ArgumentType.NUMBER, defaultValue: 1}
                            ],
                            between: '；',
                            min: 1,
                            max: 30,
                            start: 2,
                            addTooltip: t('addNum', '添加一项'),
                            removeTooltip: t('removeNum', '删除一项')
                        }
                    },
                    {
                        opcode: 'gaussian',
                        blockType: BlockType.REPORTER,
                        text: t('gaussian', '均值 [M]、标准差 [S] 的正态随机数'),
                        arguments: {M: num(0), S: num(1)}
                    },
                    {
                        opcode: 'exponential',
                        blockType: BlockType.REPORTER,
                        text: t('exponential', '均值为 [M] 的指数分布随机数'),
                        arguments: {M: num(1)}
                    }
                ]
            };
        }

        // ============ 内部工具（方法名以下划线开头，避免与 opcode 冲突） ============

        _n (args, key) {
            return Cast.toNumber(args[key]);
        }

        // 读取可扩展参数槽。编译器路径不注入 args.mutation，
        // 必须只用 Scratch.expandedValues / expandedSlots。
        _numberList (args) {
            if (typeof Scratch.expandedValues !== 'function') return [];
            return Scratch.expandedValues(args, 'NUM').map(v => Cast.toNumber(v));
        }

        _sum (list) {
            let total = 0;
            for (const x of list) total += x;
            return total;
        }

        _isPrimeInt (n) {
            if (!Number.isInteger(n) || n < 2) return false;
            if (n % 2 === 0) return n === 2;
            for (let d = 3; d * d <= n; d += 2) {
                if (n % d === 0) return false;
            }
            return true;
        }

        // ============ 常用 ============

        factorial (args) {
            const n = Math.trunc(this._n(args, 'N'));
            if (n < 0) return NaN;
            // 171! 已超过 double 上限（Infinity），无需空转超大循环。
            if (n > 170) return Infinity;
            let result = 1;
            for (let i = 2; i <= n; i++) result *= i;
            return result;
        }

        gcd (args) {
            let a = Math.abs(Math.trunc(this._n(args, 'A')));
            let b = Math.abs(Math.trunc(this._n(args, 'B')));
            while (b !== 0) {
                const r = a % b;
                a = b;
                b = r;
            }
            return a; // gcd(0,0) = 0
        }

        isPrime (args) {
            return this._isPrimeInt(Math.trunc(this._n(args, 'N')));
        }

        clamp (args) {
            const x = this._n(args, 'X');
            let lo = this._n(args, 'MIN');
            let hi = this._n(args, 'MAX');
            if (lo > hi) { const tmp = lo; lo = hi; hi = tmp; } // 上下限写反时自动交换
            return Math.min(hi, Math.max(lo, x));
        }

        mapRange (args) {
            const x = this._n(args, 'X');
            const aMin = this._n(args, 'AMIN');
            const aMax = this._n(args, 'AMAX');
            const bMin = this._n(args, 'BMIN');
            const bMax = this._n(args, 'BMAX');
            if (aMax === aMin) return bMin; // 输入区间宽度为 0，无法映射，兜底取目标下限
            return bMin + ((x - aMin) * (bMax - bMin)) / (aMax - aMin);
        }

        lerp (args) {
            const a = this._n(args, 'A');
            const b = this._n(args, 'B');
            const t = this._n(args, 'T');
            return a + (b - a) * t;
        }

        average (args) {
            const list = this._numberList(args);
            if (list.length === 0) return 0;
            return this._sum(list) / list.length;
        }

        distance (args) {
            const x1 = this._n(args, 'X1');
            const y1 = this._n(args, 'Y1');
            const x2 = this._n(args, 'X2');
            const y2 = this._n(args, 'Y2');
            return Math.hypot(x2 - x1, y2 - y1);
        }

        // ============ 数论与组合 ============

        lcm (args) {
            const a = Math.abs(Math.trunc(this._n(args, 'A')));
            const b = Math.abs(Math.trunc(this._n(args, 'B')));
            if (a === 0 || b === 0) return 0;
            return (a / this.gcd({A: a, B: b})) * b; // 先除后乘，降低中间溢出风险
        }

        permutation (args) {
            const n = Math.trunc(this._n(args, 'N'));
            const r = Math.trunc(this._n(args, 'R'));
            if (n < 0 || r < 0 || r > n) return NaN;
            let result = 1;
            for (let i = 0; i < r; i++) result *= n - i;
            return result;
        }

        combination (args) {
            const n = Math.trunc(this._n(args, 'N'));
            let r = Math.trunc(this._n(args, 'R'));
            if (n < 0 || r < 0 || r > n) return NaN;
            r = Math.min(r, n - r); // C(n,r)=C(n,n-r)，减少迭代次数
            let result = 1;
            for (let i = 1; i <= r; i++) {
                result = (result * (n - r + i)) / i;
            }
            return Math.round(result); // 消除浮点乘除累积误差
        }

        modPow (args) {
            const mod = Math.trunc(this._n(args, 'MOD'));
            let base = this._n(args, 'BASE');
            const exp = Math.trunc(this._n(args, 'EXP'));
            if (mod <= 0) return NaN; // 模数必须为正整数
            if (exp < 0) return NaN; // 不支持负指数（模逆元）
            base = ((base % mod) + mod) % mod;
            let result = 1 % mod;
            let e = exp;
            while (e > 0) {
                if (e & 1) result = (result * base) % mod;
                e = Math.floor(e / 2);
                base = (base * base) % mod;
            }
            return result;
        }

        nthPrime (args) {
            const n = Math.trunc(this._n(args, 'N'));
            if (n <= 0) return NaN;
            let count = 0;
            let candidate = 1;
            while (count < n) {
                candidate++;
                if (this._isPrimeInt(candidate)) count++;
            }
            return candidate;
        }

        primeFactors (args) {
            const raw = this._n(args, 'N');
            if (!Number.isFinite(raw)) return String(raw); // NaN / Infinity 原样展示
            let n = Math.trunc(raw);
            if (n === 0) return '0';
            const negative = n < 0;
            n = Math.abs(n);
            if (n === 1) return negative ? '-1' : '1';

            const factors = new Map(); // 质因子 -> 指数
            let d = 2;
            while (d * d <= n) {
                while (n % d === 0) {
                    factors.set(d, (factors.get(d) || 0) + 1);
                    n /= d;
                }
                d = d === 2 ? 3 : d + 2;
            }
            if (n > 1) factors.set(n, (factors.get(n) || 0) + 1);

            let text = [...factors.entries()]
                .map(([p, c]) => (c > 1 ? `${p}^${c}` : `${p}`))
                .join(' × ');
            if (negative) text = `-1 × ${text}`;
            return text;
        }

        fibonacci (args) {
            const n = Math.trunc(this._n(args, 'N'));
            if (n < 0) return NaN;
            let a = 0;
            let b = 1;
            for (let i = 0; i < n; i++) {
                const next = a + b;
                a = b;
                b = next;
            }
            return a; // F(0)=0, F(1)=1
        }

        // ============ 统计 ============

        sum (args) {
            return this._sum(this._numberList(args));
        }

        maxOf (args) {
            const list = this._numberList(args);
            return list.length ? Math.max.apply(null, list) : NaN;
        }

        minOf (args) {
            const list = this._numberList(args);
            return list.length ? Math.min.apply(null, list) : NaN;
        }

        median (args) {
            const list = this._numberList(args).sort((a, b) => a - b);
            if (list.length === 0) return 0;
            const mid = Math.floor(list.length / 2);
            if (list.length % 2 === 1) return list[mid];
            return (list[mid - 1] + list[mid]) / 2;
        }

        variance (args) {
            const list = this._numberList(args);
            if (list.length === 0) return 0;
            const mean = this._sum(list) / list.length;
            let acc = 0;
            for (const x of list) acc += (x - mean) * (x - mean);
            return acc / list.length; // 总体方差（除以 n）
        }

        stddev (args) {
            return Math.sqrt(this.variance(args));
        }

        // ============ 函数、对数与三角 ============

        roundTo (args) {
            const x = this._n(args, 'X');
            if (!Number.isFinite(x)) return x;
            let digits = Math.trunc(this._n(args, 'D'));
            if (digits >= 0) {
                digits = Math.min(digits, 100); // toFixed 合法范围 0–100
                return Number(x.toFixed(digits));
            }
            // 负位数：舍入到十、百、千……
            const step = Math.pow(10, Math.min(-digits, 100));
            return Math.round(x / step) * step;
        }

        sign (args) {
            return Math.sign(this._n(args, 'X'));
        }

        logBase (args) {
            const x = this._n(args, 'X');
            const base = this._n(args, 'BASE');
            if (x <= 0 || base <= 0 || base === 1) return NaN;
            return Math.log(x) / Math.log(base);
        }

        log10 (args) {
            return Math.log10(this._n(args, 'X'));
        }

        degToRad (args) {
            return (this._n(args, 'D') * Math.PI) / 180;
        }

        radToDeg (args) {
            return (this._n(args, 'R') * 180) / Math.PI;
        }

        sinh (args) {
            return Math.sinh(this._n(args, 'X'));
        }

        cosh (args) {
            return Math.cosh(this._n(args, 'X'));
        }

        tanh (args) {
            return Math.tanh(this._n(args, 'X'));
        }

        hypot (args) {
            return Math.hypot(this._n(args, 'A'), this._n(args, 'B'));
        }

        // ============ 随机与常量 ============

        randomFloat (args) {
            let a = this._n(args, 'A');
            let b = this._n(args, 'B');
            if (a > b) { const tmp = a; a = b; b = tmp; }
            return a + Math.random() * (b - a);
        }

        randomInt (args) {
            const lo = Math.min(this._n(args, 'A'), this._n(args, 'B'));
            const hi = Math.max(this._n(args, 'A'), this._n(args, 'B'));
            const lower = Math.ceil(lo);
            const upper = Math.floor(hi);
            if (lower > upper) return NaN; // 区间内没有整数
            return lower + Math.floor(Math.random() * (upper - lower + 1));
        }

        pi () {
            return Math.PI;
        }

        e () {
            return Math.E;
        }

        // ============ 通用文本格式化（复数 / 向量共用） ============

        // 最多保留 12 位有效数字，消除 0.30000000000000004 一类浮点尾差。
        _fmtScalar (x) {
            if (!Number.isFinite(x)) return 'NaN';
            return String(parseFloat(x.toPrecision(12)));
        }

        // 把相对整体极小的残差归零（如 1e-16），避免显示 "-0"。
        _cleanComponent (x, scale) {
            if (!Number.isFinite(x)) return x;
            if (Math.abs(x) < 1e-10 * scale) return 0;
            return x;
        }

        // ============ 复数（"a+bi" 文本） ============

        _parseComplex (value) {
            if (typeof value === 'number') {
                return Number.isFinite(value) ? {re: value, im: 0} : null;
            }
            const s = Cast.toString(value).trim().replace(/\s+/g, '').replace(/I/g, 'i');
            if (s === '') return null;
            // 无整体符号的数字核心；指数部分（e-3）自带的符号由核心吃掉。
            const core = '(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][+-]?\\d+)?';
            let m;

            m = s.match(new RegExp(`^([+-]?${core})$`)); // 纯实数
            if (m) return {re: parseFloat(m[1]), im: 0};

            m = s.match(new RegExp(`^([+-])?(${core})?i$`)); // 纯虚数 i / -4i / +3i
            if (m) {
                const sign = m[1] === '-' ? -1 : 1;
                const coef = m[2] === undefined ? 1 : parseFloat(m[2]);
                return {re: 0, im: sign * coef};
            }

            // 实部 ± 虚部，如 3+4i、-3-4i、3+i
            m = s.match(new RegExp(`^([+-]?${core})([+-])(${core})?i$`));
            if (m) {
                const re = parseFloat(m[1]);
                const sign = m[2] === '-' ? -1 : 1;
                const coef = m[3] === undefined ? 1 : parseFloat(m[3]);
                return {re, im: sign * coef};
            }
            return null;
        }

        _formatComplex (re, im) {
            if (!Number.isFinite(re) || !Number.isFinite(im)) return 'NaN';
            const scale = Math.max(1, Math.abs(re), Math.abs(im));
            re = this._cleanComponent(re, scale);
            im = this._cleanComponent(im, scale);
            if (im === 0) return this._fmtScalar(re);
            const coef = Math.abs(im) === 1 ? '' : this._fmtScalar(Math.abs(im));
            if (re === 0) return `${im < 0 ? '-' : ''}${coef}i`;
            return `${this._fmtScalar(re)}${im < 0 ? '-' : '+'}${coef}i`;
        }

        // 二元复数运算统一入口：解析失败返回空文本，不抛异常。
        _complexBinary (args, fn) {
            const a = this._parseComplex(args.A);
            const b = this._parseComplex(args.B);
            if (!a || !b) return '';
            const r = fn(a, b);
            return this._formatComplex(r.re, r.im);
        }

        cMake (args) {
            return this._formatComplex(this._n(args, 'R'), this._n(args, 'I'));
        }

        cReal (args) {
            const z = this._parseComplex(args.Z);
            return z ? z.re : NaN;
        }

        cImag (args) {
            const z = this._parseComplex(args.Z);
            return z ? z.im : NaN;
        }

        cAdd (args) {
            return this._complexBinary(args, (a, b) => ({re: a.re + b.re, im: a.im + b.im}));
        }

        cSub (args) {
            return this._complexBinary(args, (a, b) => ({re: a.re - b.re, im: a.im - b.im}));
        }

        cMul (args) {
            return this._complexBinary(args, (a, b) => ({
                re: a.re * b.re - a.im * b.im,
                im: a.re * b.im + a.im * b.re
            }));
        }

        cDiv (args) {
            return this._complexBinary(args, (a, b) => {
                const den = b.re * b.re + b.im * b.im;
                if (den === 0) return {re: NaN, im: NaN};
                return {
                    re: (a.re * b.re + a.im * b.im) / den,
                    im: (a.im * b.re - a.re * b.im) / den
                };
            });
        }

        cAbs (args) {
            const z = this._parseComplex(args.Z);
            return z ? Math.hypot(z.re, z.im) : NaN;
        }

        cConj (args) {
            const z = this._parseComplex(args.Z);
            return z ? this._formatComplex(z.re, -z.im) : '';
        }

        cArg (args) {
            const z = this._parseComplex(args.Z);
            if (!z || (z.re === 0 && z.im === 0)) return NaN;
            return (Math.atan2(z.im, z.re) * 180) / Math.PI;
        }

        cSqrt (args) {
            const z = this._parseComplex(args.Z);
            if (!z) return '';
            const {re: a, im: b} = z;
            const r = Math.hypot(a, b);
            let im = Math.sqrt(Math.max(0, (r - a) / 2));
            if (b < 0) im = -im;
            const re = Math.sqrt(Math.max(0, (r + a) / 2));
            return this._formatComplex(re, im);
        }

        cPow (args) {
            const z = this._parseComplex(args.Z);
            if (!z) return '';
            const n = this._n(args, 'N');
            const r = Math.hypot(z.re, z.im);
            if (r === 0) {
                if (n < 0) return 'NaN';
                return this._formatComplex(n === 0 ? 1 : 0, 0);
            }
            const theta = Math.atan2(z.im, z.re);
            const rn = Math.pow(r, n);
            return this._formatComplex(rn * Math.cos(n * theta), rn * Math.sin(n * theta));
        }

        // ============ 二维向量（"x,y" 文本） ============

        _parseVec (value) {
            const parts = Cast.toString(value)
                .split(/[,，;；\s]+/)
                .filter(p => p !== '');
            if (parts.length < 2) return null;
            return {x: Cast.toNumber(parts[0]), y: Cast.toNumber(parts[1])};
        }

        _formatVec (x, y) {
            return `${this._fmtScalar(x)},${this._fmtScalar(y)}`;
        }

        _vectorBinary (args, fn) {
            const a = this._parseVec(args.A);
            const b = this._parseVec(args.B);
            if (!a || !b) return '';
            const r = fn(a, b);
            return typeof r === 'number' ? r : this._formatVec(r.x, r.y);
        }

        vMake (args) {
            return this._formatVec(this._n(args, 'X'), this._n(args, 'Y'));
        }

        vX (args) {
            const v = this._parseVec(args.V);
            return v ? v.x : NaN;
        }

        vY (args) {
            const v = this._parseVec(args.V);
            return v ? v.y : NaN;
        }

        vAdd (args) {
            return this._vectorBinary(args, (a, b) => ({x: a.x + b.x, y: a.y + b.y}));
        }

        vSub (args) {
            return this._vectorBinary(args, (a, b) => ({x: a.x - b.x, y: a.y - b.y}));
        }

        vScale (args) {
            const v = this._parseVec(args.V);
            if (!v) return '';
            const k = this._n(args, 'K');
            return this._formatVec(v.x * k, v.y * k);
        }

        vDot (args) {
            return this._vectorBinary(args, (a, b) => a.x * b.x + a.y * b.y);
        }

        vCross (args) {
            // 二维叉积的标量值（即 z 分量）：a.x*b.y - a.y*b.x
            return this._vectorBinary(args, (a, b) => a.x * b.y - a.y * b.x);
        }

        vLen (args) {
            const v = this._parseVec(args.V);
            return v ? Math.hypot(v.x, v.y) : NaN;
        }

        vAngle (args) {
            const a = this._parseVec(args.A);
            const b = this._parseVec(args.B);
            if (!a || !b) return NaN;
            const la = Math.hypot(a.x, a.y);
            const lb = Math.hypot(b.x, b.y);
            if (la === 0 || lb === 0) return NaN;
            let cos = (a.x * b.x + a.y * b.y) / (la * lb);
            cos = Math.min(1, Math.max(-1, cos)); // 钳制浮点越界
            return (Math.acos(cos) * 180) / Math.PI;
        }

        vNorm (args) {
            const v = this._parseVec(args.V);
            if (!v) return '';
            const len = Math.hypot(v.x, v.y);
            if (len === 0) return this._formatVec(0, 0);
            return this._formatVec(v.x / len, v.y / len);
        }

        vRotate (args) {
            const v = this._parseVec(args.V);
            if (!v) return '';
            const rad = (this._n(args, 'D') * Math.PI) / 180;
            const c = Math.cos(rad);
            const s = Math.sin(rad);
            return this._formatVec(v.x * c - v.y * s, v.x * s + v.y * c);
        }

        // ============ 几何公式 ============

        circleArea (args) {
            const r = this._n(args, 'R');
            return Math.PI * r * r;
        }

        circleCirc (args) {
            return 2 * Math.PI * this._n(args, 'R');
        }

        triArea (args) {
            return 0.5 * this._n(args, 'B') * this._n(args, 'H');
        }

        heron (args) {
            const a = this._n(args, 'A');
            const b = this._n(args, 'B');
            const c = this._n(args, 'C');
            if (a <= 0 || b <= 0 || c <= 0) return NaN;
            // 严格三角不等式；浮点边界留一点容差。
            const eps = 1e-10;
            if (a + b <= c - eps || a + c <= b - eps || b + c <= a - eps) return NaN;
            const s = (a + b + c) / 2;
            const inside = Math.max(0, s * (s - a) * (s - b) * (s - c));
            return Math.sqrt(inside);
        }

        sphereVol (args) {
            const r = this._n(args, 'R');
            return (4 / 3) * Math.PI * r * r * r;
        }

        sphereArea (args) {
            const r = this._n(args, 'R');
            return 4 * Math.PI * r * r;
        }

        // ============ 概率与高级统计 ============

        mode (args) {
            const list = this._numberList(args);
            if (list.length === 0) return '';
            const counts = new Map();
            let best = 0;
            for (const x of list) {
                const c = (counts.get(x) || 0) + 1;
                counts.set(x, c);
                if (c > best) best = c;
            }
            if (best <= 1) return t('noMode', '无重复值'); // 所有值都只出现一次
            const modes = [];
            for (const [x, c] of counts) {
                if (c === best) modes.push(this._fmtScalar(x));
            }
            return modes.join('、'); // 多众数全部列出
        }

        rangeOf (args) {
            const list = this._numberList(args);
            if (list.length === 0) return NaN;
            return Math.max.apply(null, list) - Math.min.apply(null, list);
        }

        geoMean (args) {
            const list = this._numberList(args);
            if (list.length === 0) return NaN;
            if (list.some(x => x <= 0)) return NaN; // 几何平均要求正数
            const logSum = list.reduce((acc, x) => acc + Math.log(x), 0);
            return Math.exp(logSum / list.length); // 用对数求和避免连乘溢出
        }

        harMean (args) {
            const list = this._numberList(args);
            if (list.length === 0) return NaN;
            if (list.some(x => x === 0)) return NaN; // 含 0 时倒数无定义
            const reciprocalSum = list.reduce((acc, x) => acc + 1 / x, 0);
            return list.length / reciprocalSum;
        }

        weightedPick (args) {
            if (typeof Scratch.expandedSlots !== 'function') return '';
            const slots = Scratch.expandedSlots(args);
            if (slots.length === 0) return '';
            const entries = [];
            let total = 0;
            for (const slot of slots) {
                const w = Math.max(0, Cast.toNumber(slot.W)); // 负权重按 0 处理
                entries.push({item: slot.ITEM, w});
                total += w;
            }
            if (total <= 0) return entries[0].item; // 权重全为 0：兜底第一项
            let r = Math.random() * total;
            for (const e of entries) {
                r -= e.w;
                if (r < 0) return e.item; // 返回选项原始值（文本/数字/布尔）
            }
            return entries[entries.length - 1].item;
        }

        gaussian (args) {
            const mean = this._n(args, 'M');
            const sd = Math.abs(this._n(args, 'S'));
            // Box–Muller；u1 极小概率为 0，钳制避免 log(0)。
            const u1 = Math.max(Math.random(), 1e-12);
            const u2 = Math.random();
            const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
            return mean + sd * z;
        }

        exponential (args) {
            const mean = this._n(args, 'M');
            if (mean <= 0) return NaN;
            return -mean * Math.log(1 - Math.random()); // 逆变换采样
        }
    }

    // runtime 仅用于未来扩展；当前版本不挂钩运行时。
    if (runtime) {
        // 预留：需要 Patcher / 存档时在此初始化。
    }

    Scratch.extensions.register(new AdvancedMath());
})(window.Scratch);
