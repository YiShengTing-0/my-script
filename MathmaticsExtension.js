/*
 * ============================================================================
 *  数学宇宙 MathVerse  —— Gandi 3.0 / Scratch 3.0 自定义扩展
 * ----------------------------------------------------------------------------
 *  一套自包含的数学实验室：
 *    · BigInt 高精度十进制：任意位四则 / 开方 / 幂 / exp / ln / sin / cos / π
 *    · 表达式引擎：+ - * / ^ %、隐式乘法、常用函数、常量 pi/e、变量 x 与命名变量
 *    · 高等数学：自适应辛普森积分、中心差分导数、牛顿求根、求和 / 求积
 *    · 统计回归：可扩展数据集（➕➖）求和 / 均值 / 标准差 / 一元线性回归
 *    · 数论：gcd / lcm / 质数判定(Miller-Rabin) / 分解 / 斐波那契 / 组合数 / 模幂
 *    · 复数、计算历史、作品存档、数据面板、舞台函数图像、遍历循环、异步事件
 *
 *  不依赖任何第三方库，只使用平台公开的 Scratch.* 与可选的 Scratch.gandi.*。
 *
 *  安装：扩展库 → 自定义扩展 → 安装 → 填本文件 URL。
 *        本地开发：python3 -m http.server 5181 后填
 *        http://localhost:5181/mathverse-extension.js
 * ============================================================================
 */
(function (Scratch) {
    'use strict';

    // 闭包住这一份 Scratch：加载器之后可能替换全局，运行时读 window.Scratch 会串。
    const {ArgumentType, BlockType, Cast} = Scratch;
    const runtime = Scratch.vm.runtime;

    const ID = 'mathverse';

    // 中型 i18n 方案：中文是 t() 里的默认原文，英文集中在 EN。
    const EN = {
        name: 'MathVerse: Precision & Higher Math',
        warning: 'Supports + - * / ^, implicit multiplication, sin cos tan exp ln sqrt abs, constants pi e and variable x. High precision results are returned as text.',
        evalExpr: 'evaluate [EXPR] at x = [X]',
        hpEval: 'high-precision [EXPR], [D] digits',
        integrate: 'integral of [EXPR] from [A] to [B]',
        derivative: 'derivative of [EXPR] at x = [X]',
        solveRoot: 'root of [EXPR] = 0 near [G]',
        plotFn: 'plot [EXPR] for x in [XMIN] to [XMAX], color [COLOR]',
        clearPlot: 'clear graphs',
        setDigits: 'set default precision to [N] digits',

        gHP: 'High precision constants & variables',
        hpPi: 'pi to [N] digits',
        hpE: 'e to [N] digits',
        hpSqrt: 'square root of [X] ([N] digits)',
        hpFact: 'factorial [N]! (exact integer)',
        hpPow: '[A] to the power [B] ([N] digits)',
        hpStore: 'store [EXPR] ([D] digits) as variable [NAME]',
        hpVar: 'high-precision variable [NAME]',

        gSeries: 'Sums, loops & async events',
        sumRange: 'sum of [EXPR], x from [A] to [B]',
        productRange: 'product of [EXPR], x from [A] to [B]',
        forX: 'for [X] from [A] to [B] step [H]',
        computeAsync: 'compute [EXPR] ([D] digits) in background, then fire event',
        whenComputed: 'when computation finishes (result [RESULT])',

        gStats: 'Data sets & regression',
        dataSum: 'sum of data [EXPAND]',
        dataMean: 'mean of data [EXPAND]',
        dataStd: 'standard deviation of [EXPAND]',
        linReg: 'linear regression [WHICH], points [EXPAND]',
        regSlope: 'slope',
        regIntercept: 'intercept',
        regR2: 'R-squared',

        gNumber: 'Number theory',
        gcd: 'gcd of [A] and [B]',
        lcm: 'lcm of [A] and [B]',
        isPrime: 'is [N] prime?',
        factor: 'prime factors of [N]',
        fib: 'Fibonacci number F([N])',
        comb: 'combination [N] choose [K]',
        modPow: 'modular power [A]^[E] mod [M]',

        gComplex: 'Complex numbers (a+bi)',
        complexMake: 'complex real [A] imaginary [B]',
        cBinary: '[Z1] [OP] [Z2]',
        cAdd: '+',
        cSub: '-',
        cMul: '×',
        cDiv: '÷',
        cAbs: 'magnitude of [Z]',

        gSystem: 'History, save & system',
        history: 'recent [N] calculations',
        lastAnswer: 'last result',
        resetAll: 'clear history, variables and graphs',
        isGandi: 'stage graph & data panels available?',

        dataName: 'MathVerse',
        valDigits: 'precision digits',
        valLast: 'last result',
        valHistory: 'history entries',
        valVars: 'stored variables',
        valPlots: 'graph curves'
    };

    Scratch.translate.setup({
        'zh-cn': {},
        en: Object.fromEntries(Object.entries(EN).map(([k, v]) => [`${ID}.${k}`, v]))
    });
    const t = (key, zh) => Scratch.translate({id: `${ID}.${key}`, default: zh});

    const ICON = "data:image/svg+xml," + encodeURIComponent(
        "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'>" +
        "<rect width='64' height='64' rx='14' fill='#5B6EE1'/>" +
        "<text x='32' y='45' font-size='40' text-anchor='middle' fill='white' " +
        "font-family='Georgia,serif' font-style='italic'>π</text></svg>"
    );

    // ========================================================================
    //  一、高精度十进制数 D（值 = m * 10^e，m 为带符号 BigInt）
    // ========================================================================

    const GUARD = 8; // 内部运算多保留的保护位

    function digitsOf (m) {
        return m < 0n ? (-m).toString().length : m.toString().length;
    }

    class D {
        constructor (m, e = 0) {
            this.m = typeof m === 'bigint' ? m : BigInt(m);
            this.e = e | 0;
            this._norm();
        }

        _norm () {
            if (this.m === 0n) {
                this.e = 0;
                return;
            }
            while (this.m % 10n === 0n) {
                this.m /= 10n;
                this.e++;
            }
        }

        static from (v) {
            if (v instanceof D) return v;
            if (typeof v === 'bigint') return new D(v, 0);
            let s = String(v).trim();
            if (s === '') return new D(0n, 0);
            let exp = 0;
            const em = s.match(/[eE]([+-]?\d+)$/);
            if (em) {
                exp = parseInt(em[1], 10) || 0;
                s = s.slice(0, em.index);
            }
            let neg = false;
            if (s[0] === '-') { neg = true; s = s.slice(1); }
            else if (s[0] === '+') { s = s.slice(1); }
            const dot = s.indexOf('.');
            if (dot >= 0) {
                exp -= s.length - dot - 1;
                s = s.replace('.', '');
            }
            s = s.replace(/^0+(?=\d)/, '');
            if (!/^\d+$/.test(s) || s === '') return new D(0n, 0);
            let m = BigInt(s);
            if (neg) m = -m;
            return new D(m, exp);
        }

        static int (n) { return new D(BigInt(n | 0), 0); }

        isZero () { return this.m === 0n; }
        isNeg () { return this.m < 0n; }
        abs () { return this.m < 0n ? new D(-this.m, this.e) : this; }
        neg () { return new D(-this.m, this.e); }

        /** 最高位所在的 10 的幂数量级，例如 123.4 → 2 */
        mag () { return this.isZero() ? -Infinity : this.e + digitsOf(this.m) - 1; }

        cmp (o) {
            o = D.from(o);
            if (this.m === 0n && o.m === 0n) return 0;
            if (this.m === 0n) return o.m > 0n ? -1 : 1;
            if (o.m === 0n) return this.m > 0n ? 1 : -1;
            if (this.m < 0n !== o.m < 0n) return this.m < 0n ? -1 : 1;
            // 同号：数量级相差悬殊时不必对齐巨大指数
            const ma = this.mag(), mb = o.mag();
            if (Math.abs(ma - mb) > 64) {
                const bigger = ma > mb ? this : o;
                const sign = this.m < 0n ? -1 : 1;
                return (bigger === this ? 1 : -1) * sign;
            }
            const e = Math.min(this.e, o.e);
            const a = this.m * 10n ** BigInt(this.e - e);
            const b = o.m * 10n ** BigInt(o.e - e);
            return a < b ? -1 : a > b ? 1 : 0;
        }

        add (o, sig) {
            sig = sig || 48;
            o = D.from(o);
            if (this.isZero()) return o.round(sig);
            if (o.isZero()) return this.round(sig);
            // 数量级差超过精度时，小项在当前有效位下可忽略
            if (Math.abs(this.mag() - o.mag()) > sig + 2) {
                return (this.mag() > o.mag() ? this : o).round(sig);
            }
            const e = Math.min(this.e, o.e);
            const m = this.m * 10n ** BigInt(this.e - e) +
                      o.m * 10n ** BigInt(o.e - e);
            return new D(m, e).round(sig);
        }

        sub (o, sig) {
            sig = sig || 48;
            return this.add(D.from(o).neg(), sig);
        }

        mul (o, sig) {
            sig = sig || 48;
            o = D.from(o);
            if (this.isZero() || o.isZero()) return new D(0n, 0);
            return new D(this.m * o.m, this.e + o.e).round(sig);
        }

        div (o, sig) {
            sig = sig || 48;
            o = D.from(o);
            if (o.isZero()) throw new Error('除数为零');
            if (this.isZero()) return new D(0n, 0);
            const da = digitsOf(this.m), db = digitsOf(o.m);
            // 让商系数多出 sig+2 位（含保护位），用整数除法截断
            const k = Math.max(0, sig + db - da + 2);
            const q = (this.m * 10n ** BigInt(k)) / o.m;
            return new D(q, this.e - o.e - k).round(sig);
        }

        /** 四舍五入到 sig 位有效数字 */
        round (sig) {
            if (this.isZero()) return this;
            const neg = this.m < 0n;
            const am = neg ? -this.m : this.m;
            const d = digitsOf(am);
            if (d <= sig) return this;
            const cut = 10n ** BigInt(d - sig);
            let q = am / cut;
            const rem = am % cut;
            if (rem * 2n >= cut) q += 1n; // half-up
            let e = this.e + (d - sig);
            if (neg) q = -q;
            return new D(q, e); // 进位产生的尾零由 _norm 处理
        }

        /** 四舍五入到小数点后 n 位（n 为小数位数） */
        roundDecimals (n) {
            if (this.isZero() || this.e >= -n) return this;
            const cutPow = -n - this.e; // 需要砍掉的系数位数
            const cut = 10n ** BigInt(cutPow);
            const neg = this.m < 0n;
            const am = neg ? -this.m : this.m;
            let q = am / cut;
            const rem = am % cut;
            if (rem * 2n >= cut) q += 1n; // half-up
            if (neg) q = -q;
            return new D(q, this.e + cutPow);
        }

        /** 四舍五入到整数，返回 BigInt */
        toBigInt () {
            if (this.e >= 0) return this.m * 10n ** BigInt(this.e);
            const cut = 10n ** BigInt(-this.e);
            const neg = this.m < 0n;
            let q = this.m / cut; // BigInt 除法向零截断
            const rem = (this.m < 0n ? -this.m : this.m) % cut;
            if (rem * 2n >= cut) q += neg ? -1n : 1n;
            return q;
        }

        sqrt (sig) {
            sig = sig || 48;
            if (this.isNeg()) throw new Error('负数不能开平方');
            if (this.isZero()) return new D(0n, 0);
            // 按数量级给初值，避免 Number 溢出
            const halfMag = Math.floor(this.mag() / 2);
            let y = new D(10n ** BigInt(Math.abs(halfMag)), halfMag < 0 ? halfMag : 0);
            if (halfMag < 0) y = new D(1n, halfMag);
            const target = sig + GUARD;
            for (let i = 0; i < 200; i++) {
                const yn = y.add(this.div(y, target), target).div(D.int(2), target);
                if (yn.round(sig).cmp(y.round(sig)) === 0) { y = yn; break; }
                y = yn;
            }
            return y.round(sig);
        }

        // ---- 超越函数 ----

        /** exp：先把参数除以 2^k 缩小，级数求和后再平方 k 次 */
        exp (sig) {
            sig = sig || 48;
            if (this.isZero()) return D.int(1);
            let k = 0;
            let y = this;
            const half = D.from('0.5');
            while (y.abs().cmp(half) > 0 && k < 20000) {
                y = y.div(D.int(2), sig + GUARD);
                k++;
            }
            const g = sig + GUARD;
            const thr = D.from('1e-' + (g + 2));
            let term = D.int(1), sum = D.int(1);
            for (let n = 1; n < 200000; n++) {
                term = term.mul(y, g).div(D.int(n), g);
                sum = sum.add(term, g);
                if (term.abs().cmp(thr) <= 0) break;
            }
            for (let i = 0; i < k; i++) sum = sum.mul(sum, g);
            return sum.round(sig);
        }

        /** 内部 ln：要求 x>0；反复开平方使底数接近 1，再用 atanh 级数 */
        _lnCore (sig) {
            const g = sig + GUARD;
            let y = this;
            let r = 0;
            const near = D.from('1.2');
            while (y.cmp(near) > 0 && r < 40) {
                y = y.sqrt(g + 4);
                r++;
            }
            const z = y.sub(D.int(1), g).div(y.add(D.int(1), g), g);
            const z2 = z.mul(z, g);
            let powZ = z, sum = z;
            const thr = D.from('1e-' + (g + 2));
            for (let n = 1; n < 200000; n++) {
                powZ = powZ.mul(z2, g);
                const term = powZ.div(D.int(2 * n + 1), g);
                sum = sum.add(term, g);
                if (term.abs().cmp(thr) <= 0) break;
            }
            let result = sum.mul(D.int(2), g);
            for (let i = 0; i < r; i++) result = result.mul(D.int(2), g);
            return result;
        }

        ln (sig) {
            sig = sig || 48;
            if (this.cmp(0) <= 0) throw new Error('ln 的参数必须为正');
            const g = sig + GUARD;
            const d = digitsOf(this.m < 0n ? -this.m : this.m);
            const p = this.e + d - 1;                 // 10^p 数量级
            const mant = new D(this.m < 0n ? -this.m : this.m, 1 - d); // 1 ≤ m < 10
            let result = mant._lnCore(g);
            if (p !== 0) {
                result = result.add(D.ln10(g).mul(D.from(p), g), g);
            }
            return result.round(sig);
        }

        log10 (sig) {
            sig = sig || 48;
            return this.ln(sig + GUARD).div(D.ln10(sig + GUARD), sig + GUARD).round(sig);
        }

        sin (sig) {
            sig = sig || 48;
            const g = sig + GUARD;
            const pi = D.pi(g + 4);
            const k = this.div(pi, g).toBigInt();
            let r = this.sub(pi.mul(D.from(k), g), g);
            const r2 = r.mul(r, g);
            let term = r, sum = r;
            const thr = D.from('1e-' + (g + 2));
            for (let n = 1; n < 200000; n++) {
                term = term.mul(r2, g).div(D.int(2 * n * (2 * n + 1)), g);
                if (n % 2 === 1) sum = sum.sub(term, g);
                else sum = sum.add(term, g);
                if (term.abs().cmp(thr) <= 0) break;
            }
            if (k % 2n !== 0n) sum = sum.neg();
            return sum.round(sig);
        }

        cos (sig) {
            const g = (sig || 48) + GUARD;
            return D.pi(g + 4).div(D.int(2), g).sub(this, g).sin(sig);
        }

        tan (sig) {
            sig = sig || 48;
            const g = sig + GUARD;
            const c = this.cos(g);
            if (c.isZero()) throw new Error('tan 在该点无定义');
            return this.sin(g).div(c, g).round(sig);
        }

        /** 反正切级数，仅适合 |x|≤1（Machin 公式使用） */
        _atanSeries (sig) {
            const g = sig + GUARD;
            const x2 = this.mul(this, g);
            let powX = this, sum = this;
            const thr = D.from('1e-' + (g + 2));
            for (let n = 1; n < 200000; n++) {
                powX = powX.mul(x2, g);
                const term = powX.div(D.int(2 * n + 1), g);
                if (n % 2 === 1) sum = sum.sub(term, g);
                else sum = sum.add(term, g);
                if (term.abs().cmp(thr) <= 0) break;
            }
            return sum;
        }

        pow (b, sig) {
            sig = sig || 48;
            b = D.from(b);
            // 指数为整数：快速幂
            if (b.e >= 0) {
                const k = b.toBigInt();
                if (k >= -100000n && k <= 100000n) {
                    if (k < 0n) {
                        return D.int(1).div(this._intPow(-k, sig + GUARD), sig + GUARD).round(sig);
                    }
                    return this._intPow(k, sig + GUARD).round(sig);
                }
            }
            if (this.cmp(0) <= 0) throw new Error('非整数指数要求底数为正');
            const g = sig + GUARD;
            return b.mul(this.ln(g), g).exp(g).round(sig);
        }

        _intPow (k, g) {
            let base = this, result = D.int(1);
            while (k > 0n) {
                if (k & 1n) result = result.mul(base, g);
                k >>= 1n;
                if (k > 0n) base = base.mul(base, g);
            }
            return result;
        }

        floor () {
            if (this.e >= 0) return new D(this.m, this.e);
            const cut = 10n ** BigInt(-this.e);
            let q = this.m / cut; // 向零截断
            if (this.m < 0n && this.m % cut !== 0n) q -= 1n; // 负数向 -∞
            return new D(q, 0);
        }

        toNumber () { return Number(this.toString()); }

        toString () {
            if (this.m === 0n) return '0';
            const neg = this.m < 0n;
            const s = (neg ? -this.m : this.m).toString();
            const intDigits = s.length + this.e; // 整数部分位数（可为负）
            let body;
            // 整数位极多或前导零极多时用科学计数，避免生成巨型字符串
            if (intDigits > 40 || intDigits < -12) {
                const exp = intDigits - 1;
                const mant = s.length > 1 ? `${s[0]}.${s.slice(1)}` : s[0];
                body = `${mant}e${exp >= 0 ? '+' : ''}${exp}`;
            } else if (this.e >= 0) {
                body = s + '0'.repeat(this.e);
            } else if (intDigits > 0) {
                body = `${s.slice(0, intDigits)}.${s.slice(intDigits)}`;
            } else {
                body = `0.${'0'.repeat(-intDigits)}${s}`;
            }
            return (neg ? '-' : '') + body;
        }
    }

    // 缓存的高精度常量（按请求精度按需重算）
    D._piCache = {digits: 0, value: null};
    D._ln10Cache = {digits: 0, value: null};
    D._eCache = {digits: 0, value: null};

    D.pi = function (sig) {
        sig = sig || 48;
        if (D._piCache.digits >= sig) return D._piCache.value.round(sig);
        const g = sig + GUARD;
        // Machin: π/4 = 4 atan(1/5) - atan(1/239)
        const a5 = D.from('0.2')._atanSeries(g);
        const a239 = D.from(1).div(D.int(239), g)._atanSeries(g);
        const pi = a5.mul(D.int(4), g).sub(a239, g).mul(D.int(4), g);
        D._piCache = {digits: g, value: pi};
        return pi.round(sig);
    };

    D.ln10 = function (sig) {
        sig = sig || 48;
        if (D._ln10Cache.digits >= sig) return D._ln10Cache.value.round(sig);
        const v = D.int(10)._lnCore(sig + GUARD);
        D._ln10Cache = {digits: sig + GUARD, value: v};
        return v.round(sig);
    };

    D.e = function (sig) {
        sig = sig || 48;
        if (D._eCache.digits >= sig) return D._eCache.value.round(sig);
        const v = D.int(1).exp(sig + GUARD);
        D._eCache = {digits: sig + GUARD, value: v};
        return v.round(sig);
    };

    // ========================================================================
    //  二、表达式解析器（递归下降 AST，Number / D 两套运算后端）
    // ========================================================================

    const NUMBER_FUNCS = {
        sin: Math.sin, cos: Math.cos, tan: Math.tan,
        asin: Math.asin, acos: Math.acos, atan: Math.atan,
        sinh: Math.sinh, cosh: Math.cosh, exp: Math.exp,
        ln: Math.log, log: Math.log, log10: Math.log10,
        sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs,
        floor: Math.floor, ceil: Math.ceil, round: Math.round
    };

    function tokenize (src) {
        const s = String(src);
        const tokens = [];
        let i = 0;
        while (i < s.length) {
            const c = s[i];
            if (/\s/.test(c)) { i++; continue; }
            let m;
            if ((m = s.slice(i).match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/))) {
                tokens.push({type: 'num', value: m[0]});
                i += m[0].length;
            } else if ((m = s.slice(i).match(/^[A-Za-z_][A-Za-z0-9_]*/))) {
                tokens.push({type: 'ident', value: m[0]});
                i += m[0].length;
            } else if ('+-*/^%(),'.includes(c)) {
                tokens.push({type: c});
                i++;
            } else {
                throw new Error(`无法识别的符号「${c}」`);
            }
        }
        // 插入隐式乘号：2x、3(...)、)( 等；但 ident 后接 ( 视为函数调用，不插。
        const out = [];
        for (let j = 0; j < tokens.length; j++) {
            const cur = tokens[j];
            const next = tokens[j + 1];
            out.push(cur);
            if (next) {
                const endsValue = cur.type === 'num' || cur.type === ')' ||
                    (cur.type === 'ident' && !(j + 1 < tokens.length && tokens[j + 1].type === '('));
                const startsValue = next.type === 'num' || next.type === 'ident' || next.type === '(';
                if (endsValue && startsValue) out.push({type: '*'});
            }
        }
        return out;
    }

    function parseExpression (src) {
        const tokens = tokenize(src);
        let pos = 0;
        const peek = () => tokens[pos];
        const next = () => tokens[pos++];
        const expect = type => {
            const tk = next();
            if (!tk || tk.type !== type) throw new Error('表达式括号或运算符不完整');
        };

        function parseExpr () {
            let node = parseTerm();
            while (peek() && (peek().type === '+' || peek().type === '-')) {
                const op = next().type;
                node = [op, node, parseTerm()];
            }
            return node;
        }
        function parseTerm () {
            let node = parseUnary();
            while (peek() && (peek().type === '*' || peek().type === '/' || peek().type === '%')) {
                const op = next().type;
                node = [op, node, parseUnary()];
            }
            return node;
        }
        function parseUnary () {
            if (peek() && peek().type === '-') { next(); return ['neg', parseUnary()]; }
            if (peek() && peek().type === '+') { next(); return parseUnary(); }
            return parsePower();
        }
        function parsePower () {
            const base = parsePrimary();
            if (peek() && peek().type === '^') {
                next();
                return ['^', base, parseUnary()]; // 右结合
            }
            return base;
        }
        function parsePrimary () {
            const tk = next();
            if (!tk) throw new Error('表达式不完整');
            if (tk.type === 'num') return ['num', tk.value];
            if (tk.type === '(') {
                const node = parseExpr();
                expect(')');
                return node;
            }
            if (tk.type === 'ident') {
                if (peek() && peek().type === '(') {
                    next();
                    const args = [];
                    if (peek() && peek().type !== ')') {
                        args.push(parseExpr());
                        while (peek() && peek().type === ',') { next(); args.push(parseExpr()); }
                    }
                    expect(')');
                    return ['call', tk.value.toLowerCase(), args];
                }
                return ['var', tk.value];
            }
            throw new Error('表达式语法错误');
        }

        const ast = parseExpr();
        if (pos < tokens.length) throw new Error('表达式有多余内容');
        return ast;
    }

    function evalAST (node, ops, x, vars) {
        switch (node[0]) {
            case 'num': return ops.num(node[1]);
            case 'var': {
                const name = node[1];
                if (name === 'x') return ops.x(x);
                if (vars && Object.prototype.hasOwnProperty.call(vars, name)) {
                    return ops.named(vars[name]);
                }
                if (ops.consts && Object.prototype.hasOwnProperty.call(ops.consts, name.toLowerCase())) {
                    return ops.consts[name.toLowerCase()];
                }
                throw new Error(`未知变量「${name}」（可用 x 或已保存的命名变量）`);
            }
            case 'neg': return ops.neg(evalAST(node[1], ops, x, vars));
            case 'call': {
                const fn = ops.funcs[node[1]];
                if (!fn) throw new Error(`未知函数「${node[1]}」`);
                return fn.apply(null, node[2].map(a => evalAST(a, ops, x, vars)));
            }
            default: {
                const a = evalAST(node[1], ops, x, vars);
                const b = evalAST(node[2], ops, x, vars);
                switch (node[0]) {
                    case '+': return ops.add(a, b);
                    case '-': return ops.sub(a, b);
                    case '*': return ops.mul(a, b);
                    case '/': return ops.div(a, b);
                    case '%': return ops.mod(a, b);
                    case '^': return ops.pow(a, b);
                }
            }
        }
        throw new Error('AST 解析失败');
    }

    // Number 后端
    const numberOps = {
        num: s => Number(s),
        x: v => v,
        named: s => Number(s),
        neg: a => -a,
        add: (a, b) => a + b,
        sub: (a, b) => a - b,
        mul: (a, b) => a * b,
        div: (a, b) => a / b,
        mod: (a, b) => a % b,
        pow: (a, b) => Math.pow(a, b),
        consts: {pi: Math.PI, e: Math.E},
        funcs: NUMBER_FUNCS
    };

    // 高精度后端（sig 由调用方闭包注入）
    function decimalOps (sig, vars) {
        return {
            num: s => D.from(s),
            x: v => D.from(v),
            named: s => D.from(s),
            neg: a => a.neg(),
            add: (a, b) => a.add(b, sig),
            sub: (a, b) => a.sub(b, sig),
            mul: (a, b) => a.mul(b, sig),
            div: (a, b) => a.div(b, sig),
            mod: (a, b) => {
                const q = a.div(b, sig).floor();
                return a.sub(b.mul(q, sig), sig);
            },
            pow: (a, b) => a.pow(b, sig),
            consts: {pi: D.pi(sig), e: D.e(sig)},
            funcs: {
                sin: a => a.sin(sig), cos: a => a.cos(sig), tan: a => a.tan(sig),
                exp: a => a.exp(sig), ln: a => a.ln(sig), log: a => a.ln(sig),
                log10: a => a.log10(sig), sqrt: a => a.sqrt(sig), abs: a => a.abs(),
                floor: a => a.floor(), ceil: a => a.neg().floor().neg()
            }
        };
    }

    // AST 缓存：同一表达式反复求值（积分、绘图、循环）不重复解析
    const astCache = new Map();
    function compileAST (expr) {
        const key = String(expr);
        if (astCache.has(key)) return astCache.get(key);
        const ast = parseExpression(key);
        if (astCache.size > 200) astCache.clear();
        astCache.set(key, ast);
        return ast;
    }

    // ========================================================================
    //  三、数值方法（Number 后端）
    // ========================================================================

    function makeFunction (expr, vars) {
        const ast = compileAST(expr);
        return x => evalAST(ast, numberOps, x, vars);
    }

    /** 自适应辛普森积分 */
    function adaptiveSimpson (f, a, b, eps) {
        eps = eps || 1e-10;
        const simp = (l, r, fl, fm, fr) =>
            (r - l) / 6 * (fl + 4 * fm + fr);
        function rec (l, r, fl, fm, fr, whole, e, depth) {
            const m = (l + r) / 2;
            const lm = (l + m) / 2, rm = (m + r) / 2;
            const flm = f(lm), frm = f(rm);
            const left = simp(l, m, fl, flm, fm);
            const right = simp(m, r, fm, frm, fr);
            const delta = left + right - whole;
            if (depth <= 0 || Math.abs(delta) <= 15 * e) {
                return left + right + delta / 15;
            }
            return rec(l, m, fl, flm, fm, left, e / 2, depth - 1) +
                   rec(m, r, fm, frm, fr, right, e / 2, depth - 1);
        }
        const m = (a + b) / 2;
        const whole = simp(a, b, f(a), f(m), f(b));
        return rec(a, b, f(a), f(m), f(b), whole, eps, 22);
    }

    function numericalDerivative (f, x) {
        const h = 1e-6 * Math.max(1, Math.abs(x));
        return (f(x + h) - f(x - h)) / (2 * h);
    }

    function newtonRoot (f, guess) {
        let x = guess;
        for (let i = 0; i < 60; i++) {
            const fx = f(x);
            if (!isFinite(fx)) break;
            const dx = numericalDerivative(f, x);
            if (!isFinite(dx) || Math.abs(dx) < 1e-14) break;
            const nx = x - fx / dx;
            if (!isFinite(nx)) break;
            if (Math.abs(nx - x) < 1e-12 * Math.max(1, Math.abs(nx))) return nx;
            x = nx;
        }
        return NaN;
    }

    // ========================================================================
    //  四、数论工具（BigInt）
    // ========================================================================

    function bigArg (v) {
        let s = Cast.toString(v).trim();
        if (/^[+-]?\d+\.\d*$/.test(s)) s = s.split('.')[0];
        if (!/^[+-]?\d+$/.test(s)) throw new Error(`「${s}」不是整数`);
        return BigInt(s);
    }

    function gcdBig (a, b) {
        a = a < 0n ? -a : a;
        b = b < 0n ? -b : b;
        while (b) { [a, b] = [b, a % b]; }
        return a;
    }

    function modPowBig (base, exp, mod) {
        let result = 1n;
        base = ((base % mod) + mod) % mod;
        while (exp > 0n) {
            if (exp & 1n) result = result * base % mod;
            exp >>= 1n;
            base = base * base % mod;
        }
        return result;
    }

    /** 64 位确定性 Miller-Rabin */
    function isPrimeBig (n) {
        if (n < 2n) return false;
        const small = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n];
        for (const p of small) {
            if (n === p) return true;
            if (n % p === 0n) return false;
        }
        let d = n - 1n, r = 0n;
        while ((d & 1n) === 0n) { d >>= 1n; r++; }
        const bases = [2n, 325n, 9375n, 28178n, 450775n, 9780504n, 1795265022n];
        for (let a of bases) {
            if (a % n === 0n) continue;
            let x = modPowBig(a % n, d, n);
            if (x === 1n || x === n - 1n) continue;
            let composite = true;
            for (let i = 1n; i < r; i++) {
                x = x * x % n;
                if (x === n - 1n) { composite = false; break; }
            }
            if (composite) return false;
        }
        return true;
    }

    function factorBig (n) {
        n = n < 0n ? -n : n;
        if (n < 2n) return n.toString();
        const factors = new Map();
        const take = p => {
            let c = 0;
            while (n % p === 0n) { n /= p; c++; }
            if (c) factors.set(p.toString(), c);
        };
        for (let p = 2n; p <= 97n; p++) take(p);
        let d = 101n;
        let guard = 0;
        while (n > 1n && !isPrimeBig(n) && guard < 200000) {
            if (n % d === 0n) {
                let c = 0;
                while (n % d === 0n) { n /= d; c++; }
                factors.set(d.toString(), c);
            }
            d += 2n;
            guard++;
        }
        if (n > 1n) {
            if (isPrimeBig(n)) factors.set(n.toString(), (factors.get(n.toString()) || 0) + 1);
            else return null; // 迭代上限：可能含很大的质因数
        }
        return [...factors.entries()]
            .map(([p, c]) => c > 1 ? `${p}^${c}` : p)
            .join(' × ');
    }

    function fibBig (n) {
        if (n < 0n) throw new Error('斐波那契项数不能为负');
        let a = 0n, b = 1n;
        for (let bit = n.toString(2); bit.length; bit = bit.slice(1)) {
            // 快速倍增
            const c = a * (2n * b - a);
            const d = a * a + b * b;
            if (bit[0] === '1') { a = d; b = c + d; }
            else { a = c; b = d; }
        }
        return a;
    }

    function combBig (n, k) {
        if (k < 0n || k > n) return 0n;
        if (k > n - k) k = n - k;
        let result = 1n;
        for (let i = 1n; i <= k; i++) {
            result = result * (n - k + i) / i;
        }
        return result;
    }

    // ========================================================================
    //  五、复数（字符串 a+bi）
    // ========================================================================

    function parseComplex (v) {
        let s = Cast.toString(v).replace(/\s+/g, '');
        if (s === '') throw new Error('复数为空');
        const coef = t => {
            if (t === '+' || t === '') return 1;
            if (t === '-') return -1;
            return Number(t);
        };
        if (!s.endsWith('i')) {
            const r = Number(s);
            if (!isFinite(r)) throw new Error(`无法解析复数「${v}」`);
            return {r, i: 0};
        }
        const body = s.slice(0, -1);
        let split = -1;
        for (let j = body.length - 1; j >= 1; j--) {
            if (body[j] === '+' || body[j] === '-') { split = j; break; }
        }
        if (split === -1) {
            return {r: 0, i: coef(body)};
        }
        const r = Number(body.slice(0, split));
        const i = coef(body.slice(split));
        if (!isFinite(r) || !isFinite(i)) throw new Error(`无法解析复数「${v}」`);
        return {r, i};
    }

    function formatComplex (r, i) {
        const clean = x => {
            const q = Math.round(x * 1e10) / 1e10;
            return Object.is(q, -0) ? 0 : q;
        };
        r = clean(r); i = clean(i);
        if (i === 0) return String(r);
        const isign = i < 0 ? '-' : '+';
        const imagPart = Math.abs(i) === 1 ? 'i' : `${Math.abs(i)}i`;
        if (r === 0) return `${i < 0 ? '-' : ''}${imagPart}`;
        return `${r}${isign}${imagPart}`;
    }

    // ========================================================================
    //  六、扩展主体
    // ========================================================================

    class MathVerse {
        constructor () {
            this.digits = 40;
            this.records = [];
            this.answer = '';
            this.vars = new Map();
            this.plots = [];
            this.layer = null;
            this.canvas = null;

            this._load();

            // 数据面板（可选能力，缺失时静默跳过）
            if (Scratch.gandi && Scratch.gandi.data &&
                typeof Scratch.gandi.data.registerProvider === 'function') {
                try {
                    this.dataReg = Scratch.gandi.data.registerProvider({
                        id: ID,
                        name: t('dataName', '数学宇宙'),
                        fields: [],
                        values: () => [
                            {id: 'digits', label: t('valDigits', '高精度位数'), value: this.digits},
                            {id: 'last', label: t('valLast', '上次结果'), value: String(this.answer).slice(0, 80)},
                            {id: 'history', label: t('valHistory', '历史条数'), value: this.records.length},
                            {id: 'vars', label: t('valVars', '变量数'), value: this.vars.size},
                            {id: 'plots', label: t('valPlots', '曲线数'), value: this.plots.length}
                        ]
                    });
                } catch (e) { /* 面板注册失败不影响积木 */ }
            }
        }

        // ---------- 存档 ----------

        _load () {
            try {
                const saved = runtime.extensionStorage[ID];
                if (saved && typeof saved === 'object') {
                    if (Number.isFinite(saved.digits)) this.digits = saved.digits;
                    if (Array.isArray(saved.history)) this.records = saved.history.slice(0, 50);
                    if (saved.vars && typeof saved.vars === 'object') {
                        this.vars = new Map(Object.entries(saved.vars));
                    }
                    this.answer = saved.lastAnswer || '';
                }
            } catch (e) { /* 存档不可读时用默认值 */ }
        }

        _save () {
            try {
                runtime.extensionStorage[ID] = {
                    digits: this.digits,
                    history: this.records.slice(0, 50),
                    vars: Object.fromEntries(this.vars),
                    lastAnswer: String(this.answer).slice(0, 500)
                };
            } catch (e) { /* 存储失败忽略 */ }
        }

        _record (expr, result) {
            const line = `${expr} = ${result}`;
            this.records.unshift(line);
            if (this.records.length > 50) this.records.length = 50;
            this.answer = String(result);
            this._save();
        }

        _digitsArg (v, fallback) {
            let n = Math.round(Cast.toNumber(v));
            if (!Number.isFinite(n) || n <= 0) n = fallback || this.digits;
            return Math.max(10, Math.min(500, n));
        }

        /** 内部运算有效精度：小数位 + 整数位余量 + 保护位 */
        _sig (d) {
            return d + 96 + GUARD;
        }

        /** 按「保留 d 位小数」格式化；整数部分过大时退化为 d 位有效数字 */
        _formatD (value, d) {
            if (!value.isZero() && Number.isFinite(value.mag()) && value.mag() >= d + 120) {
                return value.round(d).toString();
            }
            return value.roundDecimals(d).toString();
        }

        /** 高精度求值的内部实现，返回 D 对象 */
        _evalDecimal (expr, d) {
            const ast = compileAST(expr);
            const vars = {};
            for (const [k, val] of this.vars) vars[k] = val;
            return evalAST(ast, decimalOps(this._sig(d), vars), D.from(0), vars);
        }

        /** 高精度求值并格式化为字符串 */
        _hpEval (expr, digits) {
            const d = digits || this.digits;
            return this._formatD(this._evalDecimal(expr, d), d);
        }

        // ====================================================================
        //  getInfo
        // ====================================================================

        getInfo () {
            return {
                id: ID,
                name: t('name', '数学宇宙：高精度与高等数学'),
                color1: '#5B6EE1',
                color2: '#4657C9',
                color3: '#3A48A8',
                colorGradient: '#7A5BD9',
                menuIconURI: ICON,
                blockIconURI: ICON,
                warningTipText: t('warning',
                    '表达式支持 + - * / ^、隐式乘法、sin cos tan exp ln sqrt abs，常量 pi e，变量 x；高精度结果以文本返回。'),
                blocks: [
                    // ---------- 最常用：核心计算 ----------
                    {
                        opcode: 'evalExpr',
                        blockType: BlockType.REPORTER,
                        text: t('evalExpr', '计算 [EXPR]（x = [X]）'),
                        arguments: {
                            EXPR: {type: ArgumentType.STRING, defaultValue: 'sin(x) * x^2'},
                            X: {type: ArgumentType.NUMBER, defaultValue: 1}
                        }
                    },
                    {
                        opcode: 'hpEval',
                        blockType: BlockType.REPORTER,
                        text: t('hpEval', '高精度计算 [EXPR]，保留 [D] 位'),
                        arguments: {
                            EXPR: {type: ArgumentType.STRING, defaultValue: 'sqrt(2) + pi'},
                            D: {type: ArgumentType.NUMBER, defaultValue: 40}
                        }
                    },
                    {
                        opcode: 'integrate',
                        blockType: BlockType.REPORTER,
                        text: t('integrate', '定积分 [EXPR] 从 [A] 到 [B]'),
                        arguments: {
                            EXPR: {type: ArgumentType.STRING, defaultValue: 'x^2'},
                            A: {type: ArgumentType.NUMBER, defaultValue: 0},
                            B: {type: ArgumentType.NUMBER, defaultValue: 1}
                        }
                    },
                    {
                        opcode: 'derivative',
                        blockType: BlockType.REPORTER,
                        text: t('derivative', '导数 [EXPR] 在 x = [X]'),
                        arguments: {
                            EXPR: {type: ArgumentType.STRING, defaultValue: 'x^3 - 2x'},
                            X: {type: ArgumentType.NUMBER, defaultValue: 2}
                        }
                    },
                    {
                        opcode: 'solveRoot',
                        blockType: BlockType.REPORTER,
                        text: t('solveRoot', '求方程 [EXPR] = 0 在 [G] 附近的根'),
                        arguments: {
                            EXPR: {type: ArgumentType.STRING, defaultValue: 'x^2 - 2'},
                            G: {type: ArgumentType.NUMBER, defaultValue: 1}
                        }
                    },
                    {
                        opcode: 'plotFn',
                        blockType: BlockType.COMMAND,
                        text: t('plotFn', '画出 [EXPR] 在 x 从 [XMIN] 到 [XMAX] 的图像，颜色 [COLOR]'),
                        arguments: {
                            EXPR: {type: ArgumentType.STRING, defaultValue: 'sin(x)'},
                            XMIN: {type: ArgumentType.NUMBER, defaultValue: -10},
                            XMAX: {type: ArgumentType.NUMBER, defaultValue: 10},
                            COLOR: {type: ArgumentType.COLOR, defaultValue: '#5B6EE1'}
                        }
                    },
                    {
                        opcode: 'clearPlot',
                        blockType: BlockType.COMMAND,
                        text: t('clearPlot', '清除图像')
                    },
                    {
                        opcode: 'setDigits',
                        blockType: BlockType.COMMAND,
                        text: t('setDigits', '把高精度默认位数设为 [N]'),
                        arguments: {N: {type: ArgumentType.NUMBER, defaultValue: 40}}
                    },

                    // ---------- 高精度 ----------
                    '---' + t('gHP', '高精度常数与变量') + '|fold',
                    {
                        opcode: 'hpPi',
                        blockType: BlockType.REPORTER,
                        text: t('hpPi', '圆周率 π（[N] 位）'),
                        arguments: {N: {type: ArgumentType.NUMBER, defaultValue: 60}}
                    },
                    {
                        opcode: 'hpE',
                        blockType: BlockType.REPORTER,
                        text: t('hpE', '自然常数 e（[N] 位）'),
                        arguments: {N: {type: ArgumentType.NUMBER, defaultValue: 60}}
                    },
                    {
                        opcode: 'hpSqrt',
                        blockType: BlockType.REPORTER,
                        text: t('hpSqrt', '平方根 [X]（[N] 位）'),
                        arguments: {
                            X: {type: ArgumentType.STRING, defaultValue: '2'},
                            N: {type: ArgumentType.NUMBER, defaultValue: 50}
                        }
                    },
                    {
                        opcode: 'hpFact',
                        blockType: BlockType.REPORTER,
                        text: t('hpFact', '阶乘 [N]（精确整数）'),
                        arguments: {N: {type: ArgumentType.NUMBER, defaultValue: 50}}
                    },
                    {
                        opcode: 'hpPow',
                        blockType: BlockType.REPORTER,
                        text: t('hpPow', '[A] 的 [B] 次方（[N] 位）'),
                        arguments: {
                            A: {type: ArgumentType.STRING, defaultValue: '1.01'},
                            B: {type: ArgumentType.STRING, defaultValue: '365'},
                            N: {type: ArgumentType.NUMBER, defaultValue: 40}
                        }
                    },
                    {
                        opcode: 'hpStore',
                        blockType: BlockType.COMMAND,
                        text: t('hpStore', '把 [EXPR]（[D] 位）存入变量 [NAME]'),
                        arguments: {
                            EXPR: {type: ArgumentType.STRING, defaultValue: 'pi * 2'},
                            D: {type: ArgumentType.NUMBER, defaultValue: 40},
                            NAME: {type: ArgumentType.STRING, defaultValue: 'tau'}
                        }
                    },
                    {
                        opcode: 'hpVar',
                        blockType: BlockType.REPORTER,
                        text: t('hpVar', '高精度变量 [NAME]'),
                        arguments: {NAME: {type: ArgumentType.STRING, defaultValue: 'tau'}}
                    },

                    // ---------- 求和 / 循环 / 异步 ----------
                    '---' + t('gSeries', '求和、遍历与异步事件') + '|fold',
                    {
                        opcode: 'sumRange',
                        blockType: BlockType.REPORTER,
                        text: t('sumRange', '求和 Σ [EXPR]，x 从 [A] 到 [B]'),
                        arguments: {
                            EXPR: {type: ArgumentType.STRING, defaultValue: '1/x^2'},
                            A: {type: ArgumentType.NUMBER, defaultValue: 1},
                            B: {type: ArgumentType.NUMBER, defaultValue: 100}
                        }
                    },
                    {
                        opcode: 'productRange',
                        blockType: BlockType.REPORTER,
                        text: t('productRange', '求积 Π [EXPR]，x 从 [A] 到 [B]'),
                        arguments: {
                            EXPR: {type: ArgumentType.STRING, defaultValue: '1 + 1/x'},
                            A: {type: ArgumentType.NUMBER, defaultValue: 1},
                            B: {type: ArgumentType.NUMBER, defaultValue: 10}
                        }
                    },
                    {
                        opcode: 'forX',
                        blockType: BlockType.LOOP,
                        text: t('forX', '对 [X] 从 [A] 到 [B] 步长 [H] 循环'),
                        arguments: {
                            X: {type: ArgumentType.CCW_HAT_PARAMETER},
                            A: {type: ArgumentType.NUMBER, defaultValue: 0},
                            B: {type: ArgumentType.NUMBER, defaultValue: 10},
                            H: {type: ArgumentType.NUMBER, defaultValue: 1}
                        }
                    },
                    {
                        opcode: 'computeAsync',
                        blockType: BlockType.COMMAND,
                        text: t('computeAsync', '后台计算 [EXPR]（[D] 位），完成时触发事件'),
                        arguments: {
                            EXPR: {type: ArgumentType.STRING, defaultValue: 'pi'},
                            D: {type: ArgumentType.NUMBER, defaultValue: 200}
                        }
                    },
                    {
                        opcode: 'whenComputed',
                        blockType: BlockType.EVENT,
                        isEdgeActivated: false,
                        shouldRestartExistingThreads: true,
                        text: t('whenComputed', '当高精度计算完成（结果 [RESULT]）'),
                        arguments: {RESULT: {type: ArgumentType.CCW_HAT_PARAMETER}}
                    },

                    // ---------- 统计 ----------
                    '---' + t('gStats', '数据集统计与回归') + '|fold',
                    {
                        opcode: 'dataSum',
                        blockType: BlockType.REPORTER,
                        text: t('dataSum', '数据之和 [EXPAND]'),
                        expandable: {
                            slot: [{name: 'V', type: ArgumentType.NUMBER, defaultValue: i => i}],
                            between: '，', min: 1, max: 24, start: 3,
                            addTooltip: '+', removeTooltip: '−'
                        }
                    },
                    {
                        opcode: 'dataMean',
                        blockType: BlockType.REPORTER,
                        text: t('dataMean', '平均值 [EXPAND]'),
                        expandable: {
                            slot: [{name: 'V', type: ArgumentType.NUMBER, defaultValue: i => i}],
                            between: '，', min: 1, max: 24, start: 3
                        }
                    },
                    {
                        opcode: 'dataStd',
                        blockType: BlockType.REPORTER,
                        text: t('dataStd', '总体标准差 [EXPAND]'),
                        expandable: {
                            slot: [{name: 'V', type: ArgumentType.NUMBER, defaultValue: i => i}],
                            between: '，', min: 1, max: 24, start: 4
                        }
                    },
                    {
                        opcode: 'linReg',
                        blockType: BlockType.REPORTER,
                        text: t('linReg', '线性回归 [WHICH]，数据点 [EXPAND]'),
                        arguments: {
                            WHICH: {type: ArgumentType.STRING, menu: 'regMode', defaultValue: 'slope'}
                        },
                        expandable: {
                            slot: [
                                {name: 'PX', type: ArgumentType.NUMBER, defaultValue: i => i},
                                {text: ','},
                                {name: 'PY', type: ArgumentType.NUMBER, defaultValue: i => 2 * i + 1}
                            ],
                            between: '；', min: 2, max: 24, start: 3,
                            addTooltip: '+', removeTooltip: '−'
                        }
                    },

                    // ---------- 数论 ----------
                    '---' + t('gNumber', '整数与数论') + '|fold-closed',
                    {
                        opcode: 'gcd',
                        blockType: BlockType.REPORTER,
                        text: t('gcd', '最大公约数 [A] 和 [B]'),
                        arguments: {
                            A: {type: ArgumentType.STRING, defaultValue: '48'},
                            B: {type: ArgumentType.STRING, defaultValue: '36'}
                        }
                    },
                    {
                        opcode: 'lcm',
                        blockType: BlockType.REPORTER,
                        text: t('lcm', '最小公倍数 [A] 和 [B]'),
                        arguments: {
                            A: {type: ArgumentType.STRING, defaultValue: '4'},
                            B: {type: ArgumentType.STRING, defaultValue: '6'}
                        }
                    },
                    {
                        opcode: 'isPrime',
                        blockType: BlockType.BOOLEAN,
                        text: t('isPrime', '[N] 是质数吗？'),
                        arguments: {N: {type: ArgumentType.STRING, defaultValue: '97'}}
                    },
                    {
                        opcode: 'factor',
                        blockType: BlockType.REPORTER,
                        text: t('factor', '分解质因数 [N]'),
                        arguments: {N: {type: ArgumentType.STRING, defaultValue: '360'}}
                    },
                    {
                        opcode: 'fib',
                        blockType: BlockType.REPORTER,
                        text: t('fib', '斐波那契数第 [N] 项'),
                        arguments: {N: {type: ArgumentType.NUMBER, defaultValue: 10}}
                    },
                    {
                        opcode: 'comb',
                        blockType: BlockType.REPORTER,
                        text: t('comb', '组合数 [N] 选 [K]'),
                        arguments: {
                            N: {type: ArgumentType.NUMBER, defaultValue: 10},
                            K: {type: ArgumentType.NUMBER, defaultValue: 3}
                        }
                    },
                    {
                        opcode: 'modPow',
                        blockType: BlockType.REPORTER,
                        text: t('modPow', '模幂 [A] 的 [E] 次方 mod [M]'),
                        arguments: {
                            A: {type: ArgumentType.STRING, defaultValue: '2'},
                            E: {type: ArgumentType.STRING, defaultValue: '100000'},
                            M: {type: ArgumentType.STRING, defaultValue: '1000000007'}
                        }
                    },

                    // ---------- 复数 ----------
                    '---' + t('gComplex', '复数运算（a+bi 文本）') + '|fold-closed',
                    {
                        opcode: 'complexMake',
                        blockType: BlockType.REPORTER,
                        text: t('complexMake', '构造复数 实部 [A] 虚部 [B]'),
                        arguments: {
                            A: {type: ArgumentType.NUMBER, defaultValue: 3},
                            B: {type: ArgumentType.NUMBER, defaultValue: 4}
                        }
                    },
                    {
                        opcode: 'cBinary',
                        blockType: BlockType.REPORTER,
                        text: t('cBinary', '复数 [Z1] [OP] [Z2]'),
                        arguments: {
                            Z1: {type: ArgumentType.STRING, defaultValue: '3+4i'},
                            OP: {type: ArgumentType.STRING, menu: 'cOp', defaultValue: 'add'},
                            Z2: {type: ArgumentType.STRING, defaultValue: '1-2i'}
                        }
                    },
                    {
                        opcode: 'cAbs',
                        blockType: BlockType.REPORTER,
                        text: t('cAbs', '复数 [Z] 的模长'),
                        arguments: {Z: {type: ArgumentType.STRING, defaultValue: '3+4i'}}
                    },

                    // ---------- 系统 ----------
                    '---' + t('gSystem', '历史、存档与系统') + '|fold-closed',
                    {
                        opcode: 'history',
                        blockType: BlockType.REPORTER,
                        text: t('history', '最近 [N] 条计算记录'),
                        arguments: {N: {type: ArgumentType.NUMBER, defaultValue: 10}}
                    },
                    {
                        opcode: 'lastAnswer',
                        blockType: BlockType.REPORTER,
                        text: t('lastAnswer', '上次计算结果')
                    },
                    {
                        opcode: 'resetAll',
                        blockType: BlockType.COMMAND,
                        text: t('resetAll', '清空历史、变量与图像')
                    },
                    {
                        opcode: 'isGandi',
                        blockType: BlockType.BOOLEAN,
                        text: t('isGandi', '支持舞台绘图与数据面板吗？')
                    }
                ],
                menus: {
                    regMode: {
                        acceptReporters: true,
                        items: [
                            {text: t('regSlope', '斜率'), value: 'slope'},
                            {text: t('regIntercept', '截距'), value: 'intercept'},
                            {text: t('regR2', '决定系数 R²'), value: 'r2'}
                        ]
                    },
                    cOp: {
                        acceptReporters: true,
                        items: [
                            {text: t('cAdd', '+'), value: 'add'},
                            {text: t('cSub', '−'), value: 'sub'},
                            {text: t('cMul', '×'), value: 'mul'},
                            {text: t('cDiv', '÷'), value: 'div'}
                        ]
                    }
                }
            };
        }

        // ====================================================================
        //  核心计算实现
        // ====================================================================

        evalExpr (args) {
            const expr = Cast.toString(args.EXPR);
            const x = Cast.toNumber(args.X);
            try {
                const vars = {};
                for (const [k, v] of this.vars) vars[k] = Number(v);
                const result = makeFunction(expr, vars)(x);
                if (typeof result === 'number' && !Number.isFinite(result)) {
                    return result.toString(); // "NaN" / "Infinity"
                }
                this._record(expr, result);
                return result;
            } catch (e) {
                return `错误：${e.message}`;
            }
        }

        hpEval (args) {
            const expr = Cast.toString(args.EXPR);
            const d = this._digitsArg(args.D, this.digits);
            try {
                const result = this._hpEval(expr, d);
                this._record(expr, result);
                return result;
            } catch (e) {
                return `错误：${e.message}`;
            }
        }

        integrate (args) {
            const expr = Cast.toString(args.EXPR);
            const a = Cast.toNumber(args.A);
            const b = Cast.toNumber(args.B);
            try {
                const vars = {};
                for (const [k, v] of this.vars) vars[k] = Number(v);
                const f = makeFunction(expr, vars);
                const result = adaptiveSimpson(f, a, b, 1e-10);
                if (!Number.isFinite(result)) throw new Error('积分不收敛（可能有奇点或区间过大）');
                this._record(`∫(${expr})`, result);
                return Math.round(result * 1e10) / 1e10;
            } catch (e) {
                return `错误：${e.message}`;
            }
        }

        derivative (args) {
            const expr = Cast.toString(args.EXPR);
            const x = Cast.toNumber(args.X);
            try {
                const vars = {};
                for (const [k, v] of this.vars) vars[k] = Number(v);
                const result = numericalDerivative(makeFunction(expr, vars), x);
                return Math.round(result * 1e8) / 1e8;
            } catch (e) {
                return `错误：${e.message}`;
            }
        }

        solveRoot (args) {
            const expr = Cast.toString(args.EXPR);
            const g = Cast.toNumber(args.G);
            try {
                const vars = {};
                for (const [k, v] of this.vars) vars[k] = Number(v);
                const root = newtonRoot(makeFunction(expr, vars), g);
                if (Number.isNaN(root)) return '未找到根（换一个初始猜测试试）';
                const rounded = Math.round(root * 1e10) / 1e10;
                this._record(`root(${expr})`, rounded);
                return rounded;
            } catch (e) {
                return `错误：${e.message}`;
            }
        }

        setDigits (args) {
            this.digits = this._digitsArg(args.N, 40);
            this._save();
        }

        // ====================================================================
        //  高精度积木
        // ====================================================================

        hpPi (args) {
            const d = this._digitsArg(args.N, 60);
            try { return this._formatD(D.pi(this._sig(d)), d); }
            catch (e) { return `错误：${e.message}`; }
        }

        hpE (args) {
            const d = this._digitsArg(args.N, 60);
            try { return this._formatD(D.e(this._sig(d)), d); }
            catch (e) { return `错误：${e.message}`; }
        }

        hpSqrt (args) {
            const d = this._digitsArg(args.N, 50);
            try {
                return this._formatD(
                    D.from(Cast.toString(args.X)).sqrt(this._sig(d)), d);
            } catch (e) { return `错误：${e.message}`; }
        }

        hpFact (args) {
            try {
                let n = bigArg(args.N);
                if (n < 0n) return '错误：阶乘需要非负整数';
                if (n > 5000n) return '错误：最多计算 5000!';
                let r = 1n;
                for (let i = 2n; i <= n; i++) r *= i;
                return r.toString();
            } catch (e) { return `错误：${e.message}`; }
        }

        hpPow (args) {
            const d = this._digitsArg(args.N, 40);
            try {
                const a = D.from(Cast.toString(args.A));
                const b = D.from(Cast.toString(args.B));
                return this._formatD(a.pow(b, this._sig(d)), d);
            } catch (e) { return `错误：${e.message}`; }
        }

        hpStore (args) {
            const name = Cast.toString(args.NAME).trim().replace(/\s+/g, '_').slice(0, 24);
            if (!name || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) {
                this.answer = '错误：变量名需以字母或下划线开头';
                return;
            }
            const d = this._digitsArg(args.D, this.digits);
            try {
                const value = this._formatD(this._evalDecimal(Cast.toString(args.EXPR), d), d);
                this.vars.set(name, value);
                this._record(`${name} = ${Cast.toString(args.EXPR)}`, value);
                this._save();
            } catch (e) {
                this.answer = `错误：${e.message}`;
            }
        }

        hpVar (args) {
            const name = Cast.toString(args.NAME).trim();
            if (this.vars.has(name)) return this.vars.get(name);
            return `错误：未存储变量「${name}」`;
        }

        // ====================================================================
        //  求和 / 求积 / 遍历循环 / 异步事件
        // ====================================================================

        sumRange (args) {
            return this._rangeReduce(args, true);
        }

        productRange (args) {
            return this._rangeReduce(args, false);
        }

        _rangeReduce (args, isSum) {
            const expr = Cast.toString(args.EXPR);
            const a = Math.round(Cast.toNumber(args.A));
            const b = Math.round(Cast.toNumber(args.B));
            try {
                if (!Number.isFinite(a) || !Number.isFinite(b)) throw new Error('区间必须是整数');
                if (Math.abs(b - a) > 2000000) throw new Error('区间过大（最多 200 万项）');
                const vars = {};
                for (const [k, v] of this.vars) vars[k] = Number(v);
                const f = makeFunction(expr, vars);
                let result = isSum ? 0 : 1;
                const step = a <= b ? 1 : -1;
                for (let x = a; step > 0 ? x <= b : x >= b; x += step) {
                    const y = f(x);
                    result = isSum ? result + y : result * y;
                    if (!Number.isFinite(result)) throw new Error('结果溢出或表达式无定义');
                }
                return Math.round(result * 1e10) / 1e10;
            } catch (e) {
                return `错误：${e.message}`;
            }
        }

        forX (args, util) {
            const f = util.stackFrame;
            if (typeof f.x === 'undefined') {
                const a = Cast.toNumber(args.A);
                const b = Cast.toNumber(args.B);
                let h = Cast.toNumber(args.H);
                if (!Number.isFinite(a) || !Number.isFinite(b)) return;
                if (!Number.isFinite(h) || h === 0) h = a <= b ? 1 : -1;
                if (a <= b && h < 0) h = -h;
                if (a > b && h > 0) h = -h;
                f.x = a; f.b = b; f.h = h;
            }
            const eps = Math.abs(f.h) * 1e-9 + 1e-12;
            const alive = f.h > 0 ? f.x <= f.b + eps : f.x >= f.b - eps;
            if (!alive) return;
            const current = f.x;
            f.x += f.h;
            util.startBranch(1, true, {X: current});
        }

        async computeAsync (args, util) {
            const expr = Cast.toString(args.EXPR);
            const d = this._digitsArg(args.D, 100);
            // 让出一帧，让编辑器先响应点击
            await new Promise(resolve => setTimeout(resolve, 30));
            let result;
            try {
                result = this._hpEval(expr, d);
            } catch (e) {
                result = `错误：${e.message}`;
            }
            this._record(expr, result);
            this._save();
            try {
                util.startHatsWithParams(`${ID}_whenComputed`, {parameters: {RESULT: result}});
            } catch (e) { /* 无 hat 时忽略 */ }
        }

        whenComputed () {
            // EVENT 帽由 startHatsWithParams 触发，无需轮询条件。
        }

        // ====================================================================
        //  统计与回归
        // ====================================================================

        _expandedNumbers (args, slot) {
            return Scratch.expandedValues(args, slot).map(v => Cast.toNumber(v));
        }

        dataSum (args) {
            const xs = this._expandedNumbers(args, 'V');
            return xs.reduce((a, b) => a + b, 0);
        }

        dataMean (args) {
            const xs = this._expandedNumbers(args, 'V');
            if (!xs.length) return 0;
            return xs.reduce((a, b) => a + b, 0) / xs.length;
        }

        dataStd (args) {
            const xs = this._expandedNumbers(args, 'V');
            if (xs.length < 2) return 0;
            const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
            const variance = xs.reduce((s, x) => s + (x - mean) ** 2, 0) / xs.length;
            return Math.sqrt(variance);
        }

        linReg (args) {
            const mode = Cast.toString(args.WHICH);
            const xs = [], ys = [];
            try {
                for (const slot of Scratch.expandedSlots(args)) {
                    xs.push(Cast.toNumber(slot.PX));
                    ys.push(Cast.toNumber(slot.PY));
                }
            } catch (e) {
                return '错误：数据点读取失败';
            }
            const n = xs.length;
            if (n < 2) return '错误：至少需要 2 个点';
            const mx = xs.reduce((a, b) => a + b, 0) / n;
            const my = ys.reduce((a, b) => a + b, 0) / n;
            let sxx = 0, sxy = 0, syy = 0;
            for (let i = 0; i < n; i++) {
                const dx = xs[i] - mx, dy = ys[i] - my;
                sxx += dx * dx;
                sxy += dx * dy;
                syy += dy * dy;
            }
            if (sxx === 0) return '错误：x 全部相同，无法回归';
            const slope = sxy / sxx;
            const intercept = my - slope * mx;
            if (mode === 'intercept') return Math.round(intercept * 1e10) / 1e10;
            if (mode === 'r2') {
                if (syy === 0) return 1;
                const r2 = (sxy * sxy) / (sxx * syy);
                return Math.round(r2 * 1e10) / 1e10;
            }
            return Math.round(slope * 1e10) / 1e10;
        }

        // ====================================================================
        //  数论
        // ====================================================================

        gcd (args) {
            try { return gcdBig(bigArg(args.A), bigArg(args.B)).toString(); }
            catch (e) { return `错误：${e.message}`; }
        }

        lcm (args) {
            try {
                const a = bigArg(args.A), b = bigArg(args.B);
                if (a === 0n || b === 0n) return '0';
                return (a / gcdBig(a, b) * b).toString();
            } catch (e) { return `错误：${e.message}`; }
        }

        isPrime (args) {
            try { return isPrimeBig(bigArg(args.N)); }
            catch (e) { return false; }
        }

        factor (args) {
            try {
                const n = bigArg(args.N);
                if (n < 2n) return n.toString();
                if (n > 10n ** 30n) return '错误：数字过大（最多 30 位）';
                const result = factorBig(n);
                if (result === null) return '错误：含很大的质因数，试除超时';
                return result;
            } catch (e) { return `错误：${e.message}`; }
        }

        fib (args) {
            try {
                const n = bigArg(args.N);
                if (n < 0n || n > 5000n) return '错误：项数需在 0~5000';
                return fibBig(n).toString();
            } catch (e) { return `错误：${e.message}`; }
        }

        comb (args) {
            try {
                const n = bigArg(args.N), k = bigArg(args.K);
                if (n < 0n || k < 0n || k > n) return '错误：需要 0 ≤ K ≤ N';
                if (n > 5000n) return '错误：N 最大 5000';
                return combBig(n, k).toString();
            } catch (e) { return `错误：${e.message}`; }
        }

        modPow (args) {
            try {
                const a = bigArg(args.A), e = bigArg(args.E), m = bigArg(args.M);
                if (m <= 0n) return '错误：模数必须为正';
                if (e < 0n) return '错误：暂不支持负指数';
                return modPowBig(a, e, m).toString();
            } catch (err) { return `错误：${err.message}`; }
        }

        // ====================================================================
        //  复数
        // ====================================================================

        complexMake (args) {
            return formatComplex(Cast.toNumber(args.A), Cast.toNumber(args.B));
        }

        cBinary (args) {
            try {
                const z1 = parseComplex(args.Z1);
                const z2 = parseComplex(args.Z2);
                const op = Cast.toString(args.OP);
                let r, i;
                switch (op) {
                    case 'add': r = z1.r + z2.r; i = z1.i + z2.i; break;
                    case 'sub': r = z1.r - z2.r; i = z1.i - z2.i; break;
                    case 'mul':
                        r = z1.r * z2.r - z1.i * z2.i;
                        i = z1.r * z2.i + z1.i * z2.r;
                        break;
                    case 'div': {
                        const den = z2.r * z2.r + z2.i * z2.i;
                        if (den === 0) return '错误：除以零';
                        r = (z1.r * z2.r + z1.i * z2.i) / den;
                        i = (z1.i * z2.r - z1.r * z2.i) / den;
                        break;
                    }
                    default: return '错误：未知运算';
                }
                return formatComplex(r, i);
            } catch (e) { return `错误：${e.message}`; }
        }

        cAbs (args) {
            try {
                const z = parseComplex(args.Z);
                return Math.round(Math.hypot(z.r, z.i) * 1e10) / 1e10;
            } catch (e) { return `错误：${e.message}`; }
        }

        // ====================================================================
        //  历史 / 系统
        // ====================================================================

        history (args) {
            const n = Math.max(1, Math.min(50, Math.round(Cast.toNumber(args.N) || 10)));
            return this.records.slice(0, n).join('\n');
        }

        lastAnswer () {
            return this.answer;
        }

        resetAll () {
            this.records = [];
            this.answer = '';
            this.vars.clear();
            this._save();
            this.clearPlot();
        }

        isGandi () {
            return Boolean(Scratch.gandi &&
                (Scratch.gandi.stage || Scratch.gandi.data));
        }

        // ====================================================================
        //  舞台函数图像（Scratch.gandi.stage 覆盖层，可选能力）
        // ====================================================================

        _ensureLayer () {
            const stage = Scratch.gandi && Scratch.gandi.stage;
            if (!stage || typeof stage.addOverlay !== 'function') return null;
            if (!this.layer) {
                try {
                    this.layer = stage.addOverlay({
                        scale: true,
                        interactive: false,
                        name: ID
                    });
                    if (this.layer) {
                        this.canvas = document.createElement('canvas');
                        this.canvas.width = 960;
                        this.canvas.height = 720;
                        this.canvas.style.width = '100%';
                        this.canvas.style.height = '100%';
                        this.layer.appendChild(this.canvas);
                    }
                } catch (e) {
                    this.layer = null;
                }
            }
            return this.layer;
        }

        plotFn (args) {
            const expr = Cast.toString(args.EXPR);
            const xmin = Cast.toNumber(args.XMIN);
            const xmax = Cast.toNumber(args.XMAX);
            const color = Cast.toString(args.COLOR) || '#5B6EE1';
            if (!(xmax > xmin)) {
                this._drawPlots(`错误：x 范围无效（${xmin} ~ ${xmax}）`);
                return;
            }
            let fn;
            try {
                const vars = {};
                for (const [k, v] of this.vars) vars[k] = Number(v);
                fn = makeFunction(expr, vars);
                // 先试一个点，提前暴露表达式错误
                fn((xmin + xmax) / 2);
            } catch (e) {
                this._drawPlots(`表达式错误：${e.message}`);
                return;
            }
            this.plots.push({expr, xmin, xmax, color, fn});
            if (this.plots.length > 8) this.plots.shift();
            this._drawPlots();
        }

        clearPlot () {
            const stage = Scratch.gandi && Scratch.gandi.stage;
            if (this.layer && stage && typeof stage.removeOverlay === 'function') {
                try { stage.removeOverlay(this.layer); } catch (e) { /* 已移除 */ }
            }
            this.layer = null;
            this.canvas = null;
            this.plots = [];
        }

        _drawPlots (errorMsg) {
            const layer = this._ensureLayer();
            if (!layer || !this.canvas) return; // 非 Gandi 宿主静默降级
            const ctx = this.canvas.getContext('2d');
            const W = 480, H = 360; // scale:true 下使用舞台逻辑坐标
            ctx.setTransform(2, 0, 0, 2, 0, 0); // 2x 像素密度
            ctx.clearRect(0, 0, W, H);

            // 面板底
            ctx.fillStyle = 'rgba(255,255,255,0.88)';
            ctx.fillRect(0, 0, W, H);

            const padL = 42, padR = 14, padT = 30, padB = 28;
            const pw = W - padL - padR, ph = H - padT - padB;

            if (errorMsg) {
                ctx.fillStyle = '#C0392B';
                ctx.font = '13px sans-serif';
                this._wrapText(ctx, errorMsg, padL, 60, W - padL - padR, 18);
                return;
            }
            if (!this.plots.length) return;

            // 合并所有曲线的 y 范围
            let ymin = Infinity, ymax = -Infinity;
            const SAMPLES = 480;
            const sampled = this.plots.map(p => {
                const pts = [];
                for (let i = 0; i <= SAMPLES; i++) {
                    const x = p.xmin + (p.xmax - p.xmin) * i / SAMPLES;
                    let y;
                    try { y = p.fn(x); } catch (e) { y = NaN; }
                    if (Number.isFinite(y) && Math.abs(y) < 1e12) {
                        ymin = Math.min(ymin, y);
                        ymax = Math.max(ymax, y);
                    }
                    pts.push([x, y]);
                }
                return pts;
            });
            if (!Number.isFinite(ymin)) { ymin = -1; ymax = 1; }
            if (ymax - ymin < 1e-9) { ymin -= 1; ymax += 1; }
            const yPad = (ymax - ymin) * 0.1;
            ymin -= yPad; ymax += yPad;

            const xToPx = x => padL + (x - this.plots[0].xmin) /
                (this.plots[0].xmax - this.plots[0].xmin) * pw;
            const yToPx = y => padT + (ymax - y) / (ymax - ymin) * ph;

            // 网格与刻度
            ctx.strokeStyle = '#E3E6F0';
            ctx.fillStyle = '#7A8099';
            ctx.lineWidth = 1;
            ctx.font = '10px sans-serif';
            ctx.textAlign = 'center';
            for (let i = 0; i <= 5; i++) {
                const x = this.plots[0].xmin +
                    (this.plots[0].xmax - this.plots[0].xmin) * i / 5;
                const px = padL + pw * i / 5;
                ctx.beginPath(); ctx.moveTo(px, padT); ctx.lineTo(px, padT + ph); ctx.stroke();
                ctx.fillText(this._fmtTick(x), px, padT + ph + 14);
            }
            ctx.textAlign = 'right';
            for (let i = 0; i <= 4; i++) {
                const y = ymin + (ymax - ymin) * i / 4;
                const py = padT + ph - ph * i / 4;
                ctx.beginPath(); ctx.moveTo(padL, py); ctx.lineTo(padL + pw, py); ctx.stroke();
                ctx.fillText(this._fmtTick(y), padL - 5, py + 3);
            }

            // 零轴
            ctx.strokeStyle = '#AAB0C6';
            ctx.lineWidth = 1.2;
            if (ymin < 0 && ymax > 0) {
                const py = yToPx(0);
                ctx.beginPath(); ctx.moveTo(padL, py); ctx.lineTo(padL + pw, py); ctx.stroke();
            }
            if (this.plots[0].xmin < 0 && this.plots[0].xmax > 0) {
                const px = xToPx(0);
                ctx.beginPath(); ctx.moveTo(px, padT); ctx.lineTo(px, padT + ph); ctx.stroke();
            }

            // 曲线（检测奇点跳变，断开连线）
            this.plots.forEach((p, idx) => {
                const pts = sampled[idx];
                ctx.strokeStyle = p.color;
                ctx.lineWidth = 2;
                ctx.beginPath();
                let pen = false;
                let prevPy = null;
                for (const [x, y] of pts) {
                    if (!Number.isFinite(y) || y < ymin - (ymax - ymin) * 2 ||
                        y > ymax + (ymax - ymin) * 2) {
                        pen = false; prevPy = null;
                        continue;
                    }
                    const px = xToPx(x), py = yToPx(y);
                    if (!pen || (prevPy !== null && Math.abs(py - prevPy) > ph * 1.5)) {
                        ctx.moveTo(px, py);
                        pen = true;
                    } else {
                        ctx.lineTo(px, py);
                    }
                    prevPy = py;
                }
                ctx.stroke();
            });

            // 图例标题
            ctx.font = '11px sans-serif';
            ctx.textAlign = 'left';
            this.plots.forEach((p, i) => {
                const y = 14 + i * 14;
                ctx.fillStyle = p.color;
                ctx.fillRect(padL, y - 8, 10, 3);
                ctx.fillStyle = '#3A4060';
                const label = `y = ${p.expr}`.slice(0, 46);
                ctx.fillText(label, padL + 14, y - 3);
            });
        }

        _fmtTick (v) {
            if (Math.abs(v) < 1e-9) return '0';
            if (Math.abs(v) >= 1e5 || Math.abs(v) < 1e-4) return v.toExponential(1);
            return String(Math.round(v * 100) / 100);
        }

        _wrapText (ctx, text, x, y, maxWidth, lineHeight) {
            let line = '';
            for (const ch of String(text)) {
                if (ctx.measureText(line + ch).width > maxWidth) {
                    ctx.fillText(line, x, y);
                    line = ch;
                    y += lineHeight;
                } else {
                    line += ch;
                }
            }
            if (line) ctx.fillText(line, x, y);
        }
    }

    Scratch.extensions.register(new MathVerse());
})(window.Scratch);
