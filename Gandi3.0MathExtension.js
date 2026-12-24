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
        removeNum: 'remove a number'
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
    }

    // runtime 仅用于未来扩展；当前版本不挂钩运行时。
    if (runtime) {
        // 预留：需要 Patcher / 存档时在此初始化。
    }

    Scratch.extensions.register(new AdvancedMath());
})(window.Scratch);
