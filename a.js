'use strict';

// ---------- Base conversion to BigInt ----------
function parseBaseToBigInt(str, base) {
  base = BigInt(base);
  const s = String(str).toLowerCase();
  let val = 0n;
  for (const ch of s) {
    let digit;
    if (ch >= '0' && ch <= '9') digit = BigInt(ch.charCodeAt(0) - 48);
    else if (ch >= 'a' && ch <= 'z') digit = BigInt(ch.charCodeAt(0) - 87);
    else throw new Error(`Invalid digit '${ch}' for base ${base}`);
    if (digit >= base) throw new Error(`Digit '${ch}' out of range for base ${base}`);
    val = val * base + digit;
  }
  return val;
}

// ---------- Rational arithmetic with BigInt ----------
function absBig(n) { return n < 0n ? -n : n; }
function gcdBig(a, b) {
  a = absBig(a); b = absBig(b);
  while (b !== 0n) { const t = a % b; a = b; b = t; }
  return a;
}
function makeRat(num, den = 1n) {
  if (den === 0n) throw new Error("Zero denominator");
  if (den < 0n) { num = -num; den = -den; }
  const g = gcdBig(num, den);
  return { num: num / g, den: den / g };
}
function addRat(a, b) {
  return makeRat(a.num * b.den + b.num * a.den, a.den * b.den);
}
function mulRat(a, b) {
  return makeRat(a.num * b.num, a.den * b.den);
}

// ---------- Lagrange interpolation at x = 0 ----------
function lagrangeAtZero(points) {
  const k = points.length;
  let sum = makeRat(0n, 1n);
  for (let i = 0; i < k; i++) {
    const xi = points[i].x;
    const yi = points[i].y;
    let li = makeRat(1n, 1n);
    for (let j = 0; j < k; j++) {
      if (j === i) continue;
      const xj = points[j].x;
      li = mulRat(li, makeRat(-xj, xi - xj));
    }
    sum = addRat(sum, mulRat(makeRat(yi, 1n), li));
  }
  if (sum.den !== 1n) {
    if (sum.num % sum.den !== 0n) {
      throw new Error(`Non-integer result: ${sum.num}/${sum.den}`);
    }
    return sum.num / sum.den;
  }
  return sum.num;
}

// ---------- General Lagrange evaluation (rational) for verification ----------
function lagrangeAt(points, X) {
  const k = points.length;
  let sum = makeRat(0n, 1n);
  for (let i = 0; i < k; i++) {
    const xi = points[i].x;
    const yi = points[i].y;
    let li = makeRat(1n, 1n);
    for (let j = 0; j < k; j++) {
      if (j === i) continue;
      const xj = points[j].x;
      li = mulRat(li, makeRat(X - xj, xi - xj));
    }
    sum = addRat(sum, mulRat(makeRat(yi, 1n), li));
  }
  return sum; // rational {num, den}
}

// ---------- Extract points ----------
function extractPoints(input) {
  const { n, k } = input.keys;
  const entries = Object.entries(input)
    .filter(([key]) => /^\d+$/.test(key))
    .map(([key, obj]) => ({
      x: BigInt(key),
      y: parseBaseToBigInt(obj.value, parseInt(obj.base))
    }))
    .sort((a, b) => (a.x < b.x ? -1 : a.x > b.x ? 1 : 0));
  return entries.slice(0, k);
}

// ---------- Compute c and verify ----------
function computeConstantC(input, doVerify = true) {
  const points = extractPoints(input);
  console.log('Points used (x, y):');
  for (const p of points) console.log(`  x=${p.x.toString()}, y=${p.y.toString()}`);

  const c = lagrangeAtZero(points);

  // Force a clear signed string representation (works even if environment acted strangely)
  const cStr = (c < 0n) ? '-' + ((-c).toString()) : c.toString();

  console.log('\nComputed constant c =', cStr);

  if (doVerify) {
    console.log('\nVerifying polynomial at each x:');
    let ok = true;
    for (const p of points) {
      const evalR = lagrangeAt(points, p.x);
      if (evalR.den !== 1n || evalR.num !== p.y) {
        ok = false;
        console.log(`  x=${p.x.toString()}: FAIL → P(x) = ${evalR.num.toString()}/${evalR.den.toString()}  expected ${p.y.toString()}`);
      } else {
        console.log(`  x=${p.x.toString()}: OK → P(x) = ${evalR.num.toString()}`);
      }
    }
    console.log('\nVerification', ok ? 'PASSED' : 'FAILED');
  }

  return c;
}

// ---------- Test case 2 ----------
const test2 = {
  "keys": { "n": 10, "k": 7 },
  "1": { "base": "6",  "value": "13444211440455345511" },
  "2": { "base": "15", "value": "aed7015a346d635" },
  "3": { "base": "15", "value": "6aeeb69631c227c" },
  "4": { "base": "16", "value": "e1b5e05623d881f" },
  "5": { "base": "8",  "value": "316034514573652620673" },
  "6": { "base": "3",  "value": "2122212201122002221120200210011020220200" },
  "7": { "base": "3",  "value": "20120221122211000100210021102001201112121" },
  "8": { "base": "6",  "value": "20220554335330240002224253" },
  "9": { "base": "12", "value": "45153788322a1255483" },
  "10": { "base": "7", "value": "1101613130313526312514143" }
};

try {
  computeConstantC(test2, true);
} catch (e) {
  console.error('Error:', e && e.message ? e.message : e);
  process.exitCode = 1;
}
