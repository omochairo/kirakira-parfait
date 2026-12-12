// 2026-12-13 の改良（ゆらゆらスプーン・落とす高さ・画面を引く・日・へんてこ注文・ランク・保存）の判定のテスト
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../src/game-logic.js');

test('getSpoonX: 中央から左右に往復する', () => {
  assert.equal(L.getSpoonX(0, 200, 100, 2000), 200);
  assert.ok(Math.abs(L.getSpoonX(500, 200, 100, 2000) - 300) < 1e-9);
  assert.ok(Math.abs(L.getSpoonX(1500, 200, 100, 2000) - 100) < 1e-9);
  assert.ok(Math.abs(L.getSpoonX(2000, 200, 100, 2000) - 200) < 1e-9);
  // 周期が不正なら中央
  assert.equal(L.getSpoonX(500, 200, 100, 0), 200);
});

test('getSpoonAmplitude: カップの上端より少し外まで動く', () => {
  assert.equal(L.getSpoonAmplitude(150), 93);
  assert.ok(L.getSpoonAmplitude(280) > 140);
});

test('getSpawnY: カップかタワーの高いほうから一定の距離（画面の大きさに依らない・天井を作らない）', () => {
  // タワーが無いとき: カップの上端から 110
  assert.equal(L.getSpawnY(225), 115);
  assert.equal(L.getSpawnY(142), 32);
  // タワーがカップより高いとき: タワーのいちばん上から 110（画面の上より上にもなる）
  assert.equal(L.getSpawnY(142, 40), -70);
  // タワーがカップより低いときはカップの上端が基準
  assert.equal(L.getSpawnY(142, 200), 32);
});

test('getTowerTopY: 着地した材料のいちばん上', () => {
  assert.equal(L.getTowerTopY([]), Infinity);
  assert.equal(L.getTowerTopY([
    { inCup: true, isGrounded: true, y: 300, radius: 20 },
    { inCup: true, isGrounded: false, y: 50, radius: 20 },
    { inCup: false, isGrounded: true, y: 10, radius: 20 },
    { inCup: true, isSettled: true, y: 200, radius: 25 }
  ]), 175);
});

test('getViewScale: 低いタワーは 1・高いタワーで縮む・下限 0.5', () => {
  const H = 600;
  const pivot = 580;
  assert.equal(L.getViewScale(300, pivot, H), 1);
  assert.equal(L.getViewScale(H * 0.15, pivot, H), 1);
  const s = L.getViewScale(0, pivot, H);
  assert.ok(s < 1 && s >= 0.5);
  // 縮めた後、いちばん上はちょうど上から 15% の位置に来る
  const shownTop = pivot - (pivot - 0) * s;
  assert.ok(Math.abs(shownTop - H * 0.15) < 1e-9);
  assert.equal(L.getViewScale(-5000, pivot, H), 0.5);
});

test('getDayConfig: 日ごとに注文が長く・スプーンが速くなる（上限・下限あり）', () => {
  assert.deepEqual([1, 2, 3, 4, 9].map(d => L.getDayConfig(d).orderLen), [3, 4, 5, 5, 5]);
  assert.deepEqual([1, 2, 3, 4].map(d => L.getDayConfig(d).spoonPeriodMs), [2400, 2100, 1800, 1650]);
  assert.equal(L.getDayConfig(50).spoonPeriodMs, 1200);
  assert.equal(L.getDayConfig(1).netaChance, 0);
  assert.ok(L.getDayConfig(2).netaChance > 0);
  // 不正な値は 1 日目
  assert.equal(L.getDayConfig(undefined).day, 1);
  assert.equal(L.getDayConfig(0).day, 1);
});

test('getDayStars: 1 日の点から星 1〜3', () => {
  assert.equal(L.getDayStars(300, 300), 3);
  assert.equal(L.getDayStars(270, 300), 3);
  assert.equal(L.getDayStars(269, 300), 2);
  assert.equal(L.getDayStars(195, 300), 2);
  assert.equal(L.getDayStars(194, 300), 1);
  assert.equal(L.getDayStars(150, 0), 1);
});

test('generateOrder netaCount: ネタ食材がちょうど 1 つ・いちばん上ではない・長さは変わらない', () => {
  const netaIds = L.INGREDIENTS.filter(i => i.isNeta).map(i => i.id);
  for (let k = 0; k < 200; k++) {
    const order = L.generateOrder(1, L.INGREDIENTS, 4, { netaCount: 1 });
    assert.equal(order.length, 4);
    assert.equal(order.filter(id => netaIds.includes(id)).length, 1);
    assert.ok(!netaIds.includes(order[order.length - 1]));
  }
  // 既存の呼び方ではネタ食材が入らない
  for (let k = 0; k < 50; k++) {
    assert.ok(L.generateOrder(2).every(id => !netaIds.includes(id)));
  }
});

test('evaluateParfait: ネタ食材入りの注文どおりなら だいせいこう', () => {
  const order = ['vanilla', 'takoyaki', 'cherry'];
  const bodies = [
    { id: 'vanilla', inCup: true, isGrounded: true, y: 500, radius: 28 },
    { id: 'takoyaki', inCup: true, isGrounded: true, isNeta: true, y: 450, radius: 27 },
    { id: 'cherry', inCup: true, isGrounded: true, y: 400, radius: 24 }
  ];
  const res = L.evaluateParfait(order, bodies);
  assert.equal(res.status, 'perfect');
  assert.equal(res.score, 100);
});

test('getHeightRank: 75cm・95cm の段が増え、50cm の称号は残る', () => {
  assert.ok(L.getHeightRank(95).title.includes('うちゅう'));
  assert.ok(L.getHeightRank(94).title.includes('くも'));
  assert.ok(L.getHeightRank(75).title.includes('くも'));
  assert.ok(L.getHeightRank(74).title.includes('そらまで'));
  assert.ok(L.getHeightRank(50).title.includes('そらまで'));
});

test('loadProgress: 旧形のデータを読んで新しい形で返す', () => {
  const store = { parfait_progress: '{"totalClears":4,"selectedCupId":"cup4"}' };
  const storage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
  assert.deepEqual(L.loadProgress(storage), {
    totalClears: 4, selectedCupId: 'cup4', maxDay: 1, dayStars: {}, bestByCup: {}
  });
});

test('saveProgress / loadProgress: 新しい項目の往復と、おかしな値の除外', () => {
  const store = {};
  const storage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
  L.saveProgress(storage, {
    totalClears: 2, selectedCupId: 'cup2', maxDay: 3,
    dayStars: { 1: 3, 2: 2, x: 3, 3: 9 }, bestByCup: { cup1: 41, cup2: -1 }
  });
  assert.deepEqual(L.loadProgress(storage), {
    totalClears: 2, selectedCupId: 'cup2', maxDay: 3, dayStars: { 1: 3, 2: 2 }, bestByCup: { cup1: 41 }
  });
});

test('migrateBestHeight: 旧ベストは、そのカップに記録が無いときだけ入る', () => {
  assert.deepEqual(L.migrateBestHeight('58', 'cup1', {}), { cup1: 58 });
  assert.deepEqual(L.migrateBestHeight('58', 'cup1', { cup1: 30 }), { cup1: 30 });
  assert.deepEqual(L.migrateBestHeight('0', 'cup1', {}), {});
  assert.deepEqual(L.migrateBestHeight(null, 'cup1', { cup2: 5 }), { cup2: 5 });
});

test('recordDayResult: 星 2 以上で次の日が開き、星は良いほうを残す', () => {
  let p = L.normalizeProgress(null);
  p = L.recordDayResult(p, 1, 1);
  assert.equal(p.maxDay, 1);
  assert.equal(p.dayStars['1'], 1);
  p = L.recordDayResult(p, 1, 3);
  assert.equal(p.maxDay, 2);
  assert.equal(p.dayStars['1'], 3);
  p = L.recordDayResult(p, 1, 2);
  assert.equal(p.dayStars['1'], 3);
  assert.equal(p.maxDay, 2);
  // 前の日をやり直しても、開いた日は戻らない
  p = L.recordDayResult(p, 2, 2);
  assert.equal(p.maxDay, 3);
  p = L.recordDayResult(p, 1, 1);
  assert.equal(p.maxDay, 3);
});

test('たかさチャレンジ: 12 こまで・落とすほどスプーンが速くなる', () => {
  assert.strictEqual(L.HEIGHT_DROPS, 12);
  assert.strictEqual(L.getHeightSpoonPeriod(0), 2400);
  assert.strictEqual(L.getHeightSpoonPeriod(12), 1200);
  assert.strictEqual(L.getHeightSpoonPeriod(99), 1200);
  assert.ok(L.getHeightSpoonPeriod(6) < L.getHeightSpoonPeriod(5));
  assert.strictEqual(L.getHeightSpoonPeriod('x'), 2400);
});
