(function (Scratch) {
  'use strict';
  const { ArgumentType, BlockType, Cast, Color } = Scratch;
  const runtime = Scratch.vm.runtime;
  const ID = 'mathGandiEnhance';

  const EN = {
    name: 'Enhanced Math for Gandi3',
    warning: 'Powerful math extension for Gandi 3.0 ✨',
    sqrt: '√ [N]',
    cbrt: 'cube root of [N]',
    square: '[N] squared',
    cube: '[N] cubed',
    factorial: 'factorial of [N]',
    abs: 'absolute of [N]',
    sign: 'sign of [N]',
    ceil: 'ceil [N]',
    floor: 'floor [N]',
    roundTrunc: 'truncate [N]',
    sinDeg: 'sin [ANG]',
    cosDeg: 'cos [ANG]',
    tanDeg: 'tan [ANG]',
    asinDeg: 'arcsin [V]',
    acosDeg: 'arccos [V]',
    atanDeg: 'arctan [V]',
    ln: 'ln [N]',
    log10: 'log₁₀ [N]',
    powE: 'e ^ [N]',
    pow10: '10 ^ [N]',
    pi: 'π',
    eConst: 'e',
    isOdd: '[N] is odd?',
    isEven: '[N] is even?',
    isPrime: '[N] is prime?',
    gcd: 'gcd of [A] and [B]',
    lcm: 'lcm of [A] and [B]',
    maxList: 'max of [EXPAND]',
    minList: 'min of [EXPAND]',
    randomFloat: 'random float between [LOW] and [HIGH]',
    normalRandom: 'simple normal random, mean [M] sigma [S]',
    mathGroupBasic: 'Basic advanced math',
    mathGroupRound: 'Rounding',
    mathGroupTrig: 'Trigonometry (degree)',
    mathGroupLog: 'Log & Exponent',
    mathGroupConst: 'Math constants',
    mathGroupLogic: 'Number check',
    mathGroupNumberTheory: 'Number theory',
    mathGroupBatch: 'Batch values',
    mathGroupRandom: 'Enhanced random'
  };

  const translate = Scratch.translate;
  translate.setup({
    'zh-cn': {},
    en: Object.fromEntries(Object.entries(EN).map(([k, v]) => [`${ID}.${k}`, v]))
  });
  const t = (key, zh) => translate({ id: `${ID}.${key}`, default: zh });

  const svgIcon = (fill, stroke) => `data:image/svg+xml;base64,${btoa(
    '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40">' +
    `<rect x="4" y="4" width="32" height="32" rx="8" fill="${fill}" opacity=".92"/>` +
    `<text x="20" y="26" text-anchor="middle" font-size="18" fill="${stroke}" font-weight="bold">∑</text>` +
    '</svg>'
  )}`;
  const ICON = svgIcon('#fff', '#27ae60');

  class MathGandiEnhance {
    constructor() {}

    getInfo() {
      return {
        id: ID,
        name: t('name', 'Gandi3 超级数学增强'),
        color1: '#27ae60',
        color2: '#1e8449',
        color3: '#145a32',
        colorGradient: '#3498db',
        menuIconURI: ICON,
        blockIconURI: ICON,
        warningTipText: t('warning', '超多好用的数学积木！Gandi3 专属优化，支持编译✨'),
        docsURI: 'https://gandi.kuke.ink/docs/extension-api',
        blocks: [
          `---${t('mathGroupConst', '数学常数')}|fold-closed`,
          {
            opcode: 'getPi',
            blockType: BlockType.REPORTER,
            text: t('pi', 'π'),
            compile: { returns: 'number', pure: true, js: 'Math.PI' }
          },
          {
            opcode: 'getE',
            blockType: BlockType.REPORTER,
            text: t('eConst', '自然常数 e'),
            compile: { returns: 'number', pure: true, js: 'Math.E' }
          },

          `---${t('mathGroupBasic', '基础高级运算')}|fold-closed`,
          {
            opcode: 'sqrtN',
            blockType: BlockType.REPORTER,
            text: t('sqrt', '√ [N]'),
            arguments: { N: { type: ArgumentType.NUMBER, defaultValue: 4 } },
            compile: { returns: 'number', pure: true, js: 'Math.sqrt($N)' }
          },
          {
            opcode: 'cbrtN',
            blockType: BlockType.REPORTER,
            text: t('cbrt', '[N] 的立方根'),
            arguments: { N: { type: ArgumentType.NUMBER, defaultValue: 8 } },
            compile: { returns: 'number', pure: true, js: 'Math.cbrt($N)' }
          },
          {
            opcode: 'squareN',
            blockType: BlockType.REPORTER,
            text: t('square', '[N] 的平方'),
            arguments: { N: { type: ArgumentType.NUMBER, defaultValue: 5 } },
            compile: { returns: 'number', pure: true, js: '$N * $N' }
          },
          {
            opcode: 'cubeN',
            blockType: BlockType.REPORTER,
            text: t('cube', '[N] 的立方'),
            arguments: { N: { type: ArgumentType.NUMBER, defaultValue: 3 } },
            compile: { returns: 'number', pure: true, js: '$N * $N * $N' }
          },
          {
            opcode: 'absN',
            blockType: BlockType.REPORTER,
            text: t('abs', '[N] 的绝对值'),
            arguments: { N: { type: ArgumentType.NUMBER, defaultValue: -9 } },
            compile: { returns: 'number', pure: true, js: 'Math.abs($N)' }
          },
          {
            opcode: 'signN',
            blockType: BlockType.REPORTER,
            text: t('sign', '[N] 的符号'),
            arguments: { N: { type: ArgumentType.NUMBER, defaultValue: -5 } },
            compile: { returns: 'number', pure: true, js: 'Math.sign($N)' }
          },
          {
            opcode: 'factorialN',
            blockType: BlockType.REPORTER,
            text: t('factorial', '[N] 的阶乘'),
            arguments: { N: { type: ArgumentType.NUMBER, defaultValue: 5 } }
          },

          `---${t('mathGroupRound', '取整')}|fold-closed`,
          {
            opcode: 'ceilN',
            blockType: BlockType.REPORTER,
            text: t('ceil', '向上取整 [N]'),
            arguments: { N: { type: ArgumentType.NUMBER, defaultValue: 2.1 } },
            compile: { returns: 'number', pure: true, js: 'Math.ceil($N)' }
          },
          {
            opcode: 'floorN',
            blockType: BlockType.REPORTER,
            text: t('floor', '向下取整 [N]'),
            arguments: { N: { type: ArgumentType.NUMBER, defaultValue: 2.9 } },
            compile: { returns: 'number', pure: true, js: 'Math.floor($N)' }
          },
          {
            opcode: 'truncN',
            blockType: BlockType.REPORTER,
            text: t('roundTrunc', '截断取整 [N]'),
            arguments: { N: { type: ArgumentType.NUMBER, defaultValue: -2.9 } },
            compile: { returns: 'number', pure: true, js: 'Math.trunc($N)' }
          },

          `---${t('mathGroupTrig', '三角函数（角度制）')}|fold-closed`,
          {
            opcode: 'sinDeg',
            blockType: BlockType.REPORTER,
            text: t('sinDeg', 'sin [ANG]'),
            arguments: { ANG: { type: ArgumentType.NUMBER, defaultValue: 30 } }
          },
          {
            opcode: 'cosDeg',
            blockType: BlockType.REPORTER,
            text: t('cosDeg', 'cos [ANG]'),
            arguments: { ANG: { type: ArgumentType.NUMBER, defaultValue: 60 } }
          },
          {
            opcode: 'tanDeg',
            blockType: BlockType.REPORTER,
            text: t('tanDeg', 'tan [ANG]'),
            arguments: { ANG: { type: ArgumentType.NUMBER, defaultValue: 45 } }
          },
          {
            opcode: 'asinDeg',
            blockType: BlockType.REPORTER,
            text: t('asinDeg', 'arcsin [V]'),
            arguments: { V: { type: ArgumentType.NUMBER, defaultValue: 0.5 } }
          },
          {
            opcode: 'acosDeg',
            blockType: BlockType.REPORTER,
            text: t('acosDeg', 'arccos [V]'),
            arguments: { V: { type: ArgumentType.NUMBER, defaultValue: 0.5 } }
          },
          {
            opcode: 'atanDeg',
            blockType: BlockType.REPORTER,
            text: t('atanDeg', 'arctan [V]'),
            arguments: { V: { type: ArgumentType.NUMBER, defaultValue: 1 } }
          },

          `---${t('mathGroupLog', '对数 & 指数')}|fold-closed`,
          {
            opcode: 'lnN',
            blockType: BlockType.REPORTER,
            text: t('ln', 'ln [N]'),
            arguments: { N: { type: ArgumentType.NUMBER, defaultValue: Math.E } },
            compile: { returns: 'number', pure: true, js: 'Math.log($N)' }
          },
          {
            opcode: 'log10N',
            blockType: BlockType.REPORTER,
            text: t('log10', 'log₁₀ [N]'),
            arguments: { N: { type: ArgumentType.NUMBER, defaultValue: 100 } },
            compile: { returns: 'number', pure: true, js: 'Math.log10($N)' }
          },
          {
            opcode: 'powEN',
            blockType: BlockType.REPORTER,
            text: t('powE', 'e 的 [N] 次方'),
            arguments: { N: { type: ArgumentType.NUMBER, defaultValue: 2 } },
            compile: { returns: 'number', pure: true, js: 'Math.exp($N)' }
          },
          {
            opcode: 'pow10N',
            blockType: BlockType.REPORTER,
            text: t('pow10', '10 的 [N] 次方'),
            arguments: { N: { type: ArgumentType.NUMBER, defaultValue: 3 } },
            compile: { returns: 'number', pure: true, js: 'Math.pow(10,$N)' }
          },

          `---${t('mathGroupLogic', '数字判断')}|fold-closed`,
          {
            opcode: 'isEven',
            blockType: BlockType.BOOLEAN,
            text: t('isEven', '[N] 是偶数？'),
            arguments: { N: { type: ArgumentType.NUMBER, defaultValue: 4 } }
          },
          {
            opcode: 'isOdd',
            blockType: BlockType.BOOLEAN,
            text: t('isOdd', '[N] 是奇数？'),
            arguments: { N: { type: ArgumentType.NUMBER, defaultValue: 3 } }
          },
          {
            opcode: 'isPrime',
            blockType: BlockType.BOOLEAN,
            text: t('isPrime', '[N] 是质数？'),
            arguments: { N: { type: ArgumentType.NUMBER, defaultValue: 7 } }
          },

          `---${t('mathGroupNumberTheory', '数论')}|fold-closed`,
          {
            opcode: 'gcdAB',
            blockType: BlockType.REPORTER,
            text: t('gcd', '[A] 和 [B] 的最大公约数'),
            arguments: {
              A: { type: ArgumentType.NUMBER, defaultValue: 12 },
              B: { type: ArgumentType.NUMBER, defaultValue: 18 }
            }
          },
          {
            opcode: 'lcmAB',
            blockType: BlockType.REPORTER,
            text: t('lcm', '[A] 和 [B] 的最小公倍数'),
            arguments: {
              A: { type: ArgumentType.NUMBER, defaultValue: 4 },
              B: { type: ArgumentType.NUMBER, defaultValue: 6 }
            }
          },

          `---${t('mathGroupBatch', '批量计算（➕➖）')}|fold-closed`,
          {
            opcode: 'maxBatch',
            blockType: BlockType.REPORTER,
            text: t('maxList', '[EXPAND] 的最大值'),
            expandable: {
              slot: [{ name: 'VAL', type: ArgumentType.NUMBER, defaultValue: i => i }],
              between: '、',
              min: 1,
              max: 16,
              start: 1
            }
          },
          {
            opcode: 'minBatch',
            blockType: BlockType.REPORTER,
            text: t('minList', '[EXPAND] 的最小值'),
            expandable: {
              slot: [{ name: 'VAL', type: ArgumentType.NUMBER, defaultValue: i => i }],
              between: '、',
              min: 1,
              max: 16,
              start: 1
            }
          },

          `---${t('mathGroupRandom', '增强随机')}|fold-closed`,
          {
            opcode: 'randomFloatRange',
            blockType: BlockType.REPORTER,
            text: t('randomFloat', '[LOW] 到 [HIGH] 之间随机小数'),
            arguments: {
              LOW: { type: ArgumentType.NUMBER, defaultValue: 0 },
              HIGH: { type: ArgumentType.NUMBER, defaultValue: 1 }
            }
          },
          {
            opcode: 'randomNormal',
            blockType: BlockType.REPORTER,
            text: t('normalRandom', '正态随机，均值 [M] 标准差 [S]'),
            arguments: {
              M: { type: ArgumentType.NUMBER, defaultValue: 0 },
              S: { type: ArgumentType.NUMBER, defaultValue: 1 }
            }
          }
        ]
      };
    }

    getPi() { return Math.PI; }
    getE() { return Math.E; }
    sqrtN(n) { return Math.sqrt(Cast.toNumber(n.N)); }
    cbrtN(n) { return Math.cbrt(Cast.toNumber(n.N)); }
    squareN(n) { const v = Cast.toNumber(n.N); return v * v; }
    cubeN(n) { const v = Cast.toNumber(n.N); return v * v * v; }
    absN(n) { return Math.abs(Cast.toNumber(n.N)); }
    signN(n) { return Math.sign(Cast.toNumber(n.N)); }

    factorialN(args) {
      let n = Math.floor(Cast.toNumber(args.N));
      if (n < 0) return NaN;
      let res = 1;
      for (let i = 2; i <= n; i++) res *= i;
      return res;
    }

    ceilN(n) { return Math.ceil(Cast.toNumber(n.N)); }
    floorN(n) { return Math.floor(Cast.toNumber(n.N)); }
    truncN(n) { return Math.trunc(Cast.toNumber(n.N)); }

    _degRad(d) { return Cast.toNumber(d) * Math.PI / 180; }
    _radDeg(r) { return r * 180 / Math.PI; }
    sinDeg(a) { return Math.sin(this._degRad(a.ANG)); }
    cosDeg(a) { return Math.cos(this._degRad(a.ANG)); }
    tanDeg(a) { return Math.tan(this._degRad(a.ANG)); }
    asinDeg(v) { return this._radDeg(Math.asin(Cast.toNumber(v.V))); }
    acosDeg(v) { return this._radDeg(Math.acos(Cast.toNumber(v.V))); }
    atanDeg(v) { return this._radDeg(Math.atan(Cast.toNumber(v.V))); }

    lnN(n) { return Math.log(Cast.toNumber(n.N)); }
    log10N(n) { return Math.log10(Cast.toNumber(n.N)); }
    powEN(n) { return Math.exp(Cast.toNumber(n.N)); }
    pow10N(n) { return Math.pow(10, Cast.toNumber(n.N)); }

    isEven(n) { return Cast.toNumber(n.N) % 2 === 0; }
    isOdd(n) { return Cast.toNumber(n.N) % 2 !== 0; }
    isPrime(args) {
      let num = Math.floor(Cast.toNumber(args.N));
      if (num <= 1) return false;
      if (num === 2) return true;
      if (num % 2 === 0) return false;
      for (let i = 3; i * i <= num; i += 2) {
        if (num % i === 0) return false;
      }
      return true;
    }

    gcdAB(args) {
      let a = Math.abs(Cast.toNumber(args.A));
      let b = Math.abs(Cast.toNumber(args.B));
      while (b) [a, b] = [b, a % b];
      return a;
    }
    lcmAB(args) {
      const a = Cast.toNumber(args.A);
      const b = Cast.toNumber(args.B);
      const g = this.gcdAB({ A: a, B: b });
      if (g === 0) return 0;
      return Math.abs(a * b) / g;
    }

    maxBatch(args) {
      const arr = Scratch.expandedValues(args, 'VAL').map(x => Cast.toNumber(x));
      return Math.max(...arr);
    }
    minBatch(args) {
      const arr = Scratch.expandedValues(args, 'VAL').map(x => Cast.toNumber(x));
      return Math.min(...arr);
    }

    randomFloatRange(args) {
      const low = Cast.toNumber(args.LOW);
      const high = Cast.toNumber(args.HIGH);
      return low + Math.random() * (high - low);
    }
    randomNormal(args) {
      // Box-Muller 简易正态随机
      const m = Cast.toNumber(args.M);
      const s = Cast.toNumber(args.S);
      const u1 = Math.random();
      const u2 = Math.random();
      const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      return m + z * s;
    }
  }

  const extension = new MathGandiEnhance();
  Scratch.extensions.register(extension);
})(window.Scratch);
