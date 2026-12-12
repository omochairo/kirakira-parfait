const ParfaitGameLogic = (function () {
  'use strict';

  const INGREDIENTS = [
    { id: 'vanilla',    name: 'バニラ',   icon: '🍨', radius: 28, isNeta: false },
    { id: 'choco',      name: 'チョコ',   icon: '🍫', radius: 26, isNeta: false },
    { id: 'strawberry', name: 'いちご',   icon: '🍓', radius: 25, isNeta: false },
    { id: 'melon',      name: 'メロン',   icon: '🍈', radius: 29, isNeta: false },
    { id: 'cherry',     name: 'チェリー', icon: '🍒', radius: 24, isNeta: false },
    { id: 'banana',     name: 'バナナ',   icon: '🍌', radius: 26, isNeta: false },
    { id: 'pudding',    name: 'プリン',   icon: '🍮', radius: 29, isNeta: false },
    { id: 'cookie',     name: 'クッキー', icon: '🍪', radius: 27, isNeta: false },
    { id: 'whip',       name: 'ホイップ', icon: '🧁', radius: 28, isNeta: false },
    { id: 'star',       name: 'キラ星',   icon: '⭐', radius: 25, isNeta: false },
    { id: 'takoyaki',   name: 'たこやき', icon: '🐙', radius: 27, isNeta: true  },
    { id: 'curry',      name: 'カレー',   icon: '🍛', radius: 28, isNeta: true  }
  ];

  const CUPS = [
    {
      id: 'cup1',
      name: 'ちいさな プチカップ',
      shortName: 'プチカップ',
      icon: '🍨',
      unlocked: true,
      reqClear: 0,
      desc: '3〜4こ のせると もうグラグラ！',
      topWidth: 150,
      bottomWidth: 90,
      cupHeight: 120,
      stemHeight: 40,
      baseWidth: 90,
      glassColor: 'rgba(180, 235, 255, 0.45)',
      rimColor: '#8ee0ff'
    },
    {
      id: 'cup2',
      name: 'まほうの パフェグラス',
      shortName: 'パフェグラス',
      icon: '🍧',
      unlocked: false,
      reqClear: 1,
      desc: 'すこし おおきくて あんていするよ！',
      topWidth: 200,
      bottomWidth: 110,
      cupHeight: 145,
      stemHeight: 45,
      baseWidth: 110,
      glassColor: 'rgba(255, 195, 230, 0.45)',
      rimColor: '#ff94c2'
    },
    {
      id: 'cup3',
      name: 'メガもり ビッグボウル',
      shortName: 'メガボウル',
      icon: '🥣',
      unlocked: false,
      reqClear: 2,
      desc: 'ひろびろ！ たくさんのせられる！',
      topWidth: 250,
      bottomWidth: 140,
      cupHeight: 165,
      stemHeight: 35,
      baseWidth: 130,
      glassColor: 'rgba(180, 255, 225, 0.45)',
      rimColor: '#6deab2'
    },
    {
      id: 'cup4',
      name: 'おうごんの 王冠カップ',
      shortName: 'おうごんカップ',
      icon: '👑',
      unlocked: false,
      reqClear: 3,
      desc: 'キラキラ！ ちょう巨大タワーも作れる！',
      topWidth: 280,
      bottomWidth: 160,
      cupHeight: 180,
      stemHeight: 40,
      baseWidth: 150,
      glassColor: 'rgba(255, 235, 140, 0.55)',
      rimColor: '#ffd700'
    }
  ];

  const CUSTOMERS = [
    { name: 'うさぎさん', avatar: '🐰' },
    { name: 'くまさん',   avatar: '🐻' },
    { name: 'ねこさん',   avatar: '🐱' },
    { name: 'ぱんださん', avatar: '🐼' }
  ];

  /**
   * 注文レシピの生成（ネタ食材は含まない）
   */
  function generateOrder(customerTurn, ingredients = INGREDIENTS, count = null, options = {}) {
    const normalIngs = ingredients.filter(i => !i.isNeta);
    const recipeLen = count !== null ? count : (3 + (customerTurn === 3 ? 1 : 0));
    const order = [];
    const counts = {};
    for (let i = 0; i < recipeLen; i++) {
      // 同じ材料ばかりの注文にならないよう、各種2個までにする（候補が尽きたら全体から選ぶ）
      let candidates = normalIngs.filter(ing => (counts[ing.id] || 0) < 2);
      if (candidates.length === 0) candidates = normalIngs;
      const rand = candidates[Math.floor(Math.random() * candidates.length)];
      order.push(rand.id);
      counts[rand.id] = (counts[rand.id] || 0) + 1;
    }
    // へんてこ注文: ネタ食材を 1 つ、いちばん上以外のどこかに入れる（材料の数は変えない）
    const netaIngs = ingredients.filter(i => i.isNeta);
    if (options && options.netaCount > 0 && netaIngs.length > 0 && order.length >= 2) {
      const neta = netaIngs[Math.floor(Math.random() * netaIngs.length)];
      const pos = Math.floor(Math.random() * (order.length - 1));
      order[pos] = neta.id;
    }
    return order;
  }

  /**
   * おみせやさんの「日」ごとの設定（注文の長さ・スプーンの往復の速さ・へんてこ注文の出やすさ）
   */
  function getDayConfig(day) {
    const d = Math.max(1, Math.floor(Number(day) || 1));
    const orderLen = Math.min(5, 2 + d);
    const basePeriods = [2400, 2100, 1800];
    const spoonPeriodMs = d <= 3 ? basePeriods[d - 1] : Math.max(1200, 1800 - (d - 3) * 150);
    return {
      day: d,
      orderLen,
      spoonPeriodMs,
      customers: 3,
      netaChance: d === 1 ? 0 : 0.35
    };
  }

  /**
   * ゆらゆらスプーンの x 座標（中央から左右に正弦波で往復する）
   */
  function getSpoonX(elapsedMs, centerX, amplitude, periodMs) {
    if (!(periodMs > 0)) return centerX;
    return centerX + amplitude * Math.sin((2 * Math.PI * elapsedMs) / periodMs);
  }

  /**
   * スプーンの往復の半分の幅（カップの上端より少し外まで動く＝こぼす失敗もありえる）
   */
  function getSpoonAmplitude(cupTopWidth) {
    return cupTopWidth / 2 + 18;
  }

  /**
   * 材料の落ちはじめの y: カップの上端とタワーのいちばん上の、高いほうから一定の距離。
   * 画面の大きさで落ちる距離も、積める高さの天井も変わらないようにする（画面の外になったら描画で引いて見せる）
   */
  function getSpawnY(cupTopY, towerTopY = Infinity, gap = 110) {
    const base = Number.isFinite(towerTopY) ? Math.min(cupTopY, towerTopY) : cupTopY;
    return base - gap;
  }

  /**
   * カップの中で着地・静止している材料のいちばん上の y（無ければ Infinity）
   */
  function getTowerTopY(bodies) {
    let top = Infinity;
    for (const b of bodies || []) {
      if (b.inCup && (b.isGrounded || b.isSettled)) top = Math.min(top, b.y - b.radius);
    }
    return top;
  }

  /**
   * タワーが高くなったときに画面を引く倍率（pivotY を軸に縮める）
   * いちばん上が画面の上から topMarginRatio より上に来たら、ちょうどその位置に収まるよう縮める
   */
  function getViewScale(highestTopY, pivotY, stageHeight, minScale = 0.5, topMarginRatio = 0.15) {
    const targetY = stageHeight * topMarginRatio;
    if (!(highestTopY < targetY)) return 1;
    const need = pivotY - highestTopY;
    if (!(need > 0)) return 1;
    const scale = (pivotY - targetY) / need;
    return Math.max(minScale, Math.min(1, scale));
  }

  /**
   * 1 日の点から星（1〜3）
   */
  function getDayStars(dayScore, maxScore) {
    if (!(maxScore > 0)) return 1;
    const r = dayScore / maxScore;
    if (r >= 0.9) return 3;
    if (r >= 0.65) return 2;
    return 1;
  }

  /**
   * カップ内に着地・静止している剛体を「したから」の層（レイヤー）順に並べたID配列を返す。
   * 同じ高さの層（横並び）にある剛体同士は、投入順（配列順）を維持する。
   */
  function getSettledOrderIds(currentBodies) {
    const settledWithIdx = [];
    for (let i = 0; i < currentBodies.length; i++) {
      const b = currentBodies[i];
      if (b.inCup && (b.isGrounded || b.isSettled)) {
        settledWithIdx.push({ body: b, idx: i });
      }
    }
    if (settledWithIdx.length === 0) return [];

    // y座標の大きい（下にある）順にソート
    settledWithIdx.sort((a, b) => (b.body.y || 0) - (a.body.y || 0));

    const avgRadius = settledWithIdx.reduce((sum, item) => sum + (item.body.radius || 28), 0) / settledWithIdx.length;
    const layerThreshold = 0.8 * avgRadius;

    let currentLayer = [settledWithIdx[0]];
    const layers = [currentLayer];
    for (let i = 1; i < settledWithIdx.length; i++) {
      const item = settledWithIdx[i];
      const firstY = currentLayer[0].body.y || 0;
      const itemY = item.body.y || 0;
      if (firstY - itemY < layerThreshold) {
        currentLayer.push(item);
      } else {
        currentLayer = [item];
        layers.push(currentLayer);
      }
    }

    const resultIds = [];
    for (let i = 0; i < layers.length; i++) {
      const layer = layers[i];
      layer.sort((a, b) => a.idx - b.idx);
      for (let j = 0; j < layer.length; j++) {
        resultIds.push(layer[j].body.id);
      }
    }
    return resultIds;
  }

  /**
   * パフェの完成・判定
   */
  function evaluateParfait(order, currentBodies) {
    // 落下中（空中）のトッピングがあるかチェック
    const hasFalling = currentBodies.some(b => b.inCup && !(b.isGrounded || b.isSettled));
    if (hasFalling) {
      return {
        status: 'falling',
        score: 0,
        message: 'おちてくるのを まってね！🍨',
        reactionType: 'none',
        soundType: 'none'
      };
    }

    // カップ内に着地・静止している剛体のみを対象にする
    const settledBodies = currentBodies.filter(b => b.inCup && (b.isGrounded || b.isSettled));

    if (settledBodies.length === 0) {
      return {
        status: 'empty',
        score: 0,
        message: 'パフェをつくってね！🍓',
        reactionType: 'none',
        soundType: 'none'
      };
    }

    // 注文は「したから」の順なので、層（レイヤー）ベースの順序リストで比較する
    const playerIds = getSettledOrderIds(currentBodies);
    const hasNeta = settledBodies.some(b => b.isNeta);

    // 1. 完全一致（順番と個数がピッタリ）
    const isPerfect = order.length === playerIds.length &&
                      order.every((val, idx) => val === playerIds[idx]);

    if (isPerfect) {
      return {
        status: 'perfect',
        score: 100,
        message: 'だいせいこう！ 100てん！🌟',
        reactionType: 'bounce',
        soundType: 'success'
      };
    }

    // 2. おしい判定（ネタ食材なし、かつ材料の多くが一致）
    const orderCounts = {};
    const playerCounts = {};
    order.forEach(id => { orderCounts[id] = (orderCounts[id] || 0) + 1; });
    playerIds.forEach(id => { playerCounts[id] = (playerCounts[id] || 0) + 1; });

    let matchCount = 0;
    for (const id in orderCounts) {
      matchCount += Math.min(orderCounts[id], playerCounts[id] || 0);
    }

    // 余分な材料を大量に入れた「ごまかし」は おしい にならないよう、個数にも上限を設ける
    const hasReasonableCount = playerIds.length <= order.length + 1;
    const isGood = !hasNeta && hasReasonableCount && matchCount >= order.length - 1;

    if (isGood) {
      return {
        status: 'good',
        score: 70,
        message: 'おしい！ おいしい！ 70てん！😊',
        reactionType: 'bounce',
        soundType: 'good'
      };
    }

    // 3. へんてこ・びっくり判定
    const message = hasNeta ? 'びっくり！へんてこ！50てん！🐙' : 'ふしぎなあじ！ 50てん！😋';
    return {
      status: 'funny',
      score: 50,
      message,
      reactionType: 'dizzy',
      soundType: 'funny'
    };
  }

  /**
   * 新しいカップの解放判定
   */
  function checkCupUnlock(totalClears, cups = CUPS) {
    let newlyUnlocked = null;
    cups.forEach(cup => {
      if (!cup.unlocked && totalClears >= cup.reqClear) {
        cup.unlocked = true;
        newlyUnlocked = cup;
      }
    });
    return newlyUnlocked;
  }

  /**
   * お店屋さんモードのランク称号取得
   */
  function getShopRank(totalScore) {
    if (totalScore >= 300) {
      return {
        stars: '⭐⭐⭐',
        title: 'でんせつの パフェマスター！✨'
      };
    } else if (totalScore >= 200) {
      return {
        stars: '⭐⭐',
        title: 'にんきものの パフェしょくにん！👏'
      };
    }
    return {
      stars: '⭐',
      title: 'おもしろ パティシエさん！🥳'
    };
  }

  /**
   * じゆうにつくるモードの称号取得
   */
  function getFreeResult(itemCount) {
    return {
      stars: '✨🍨✨',
      scoreText: `${itemCount}こ のったよ！`,
      title: 'せかいに ひとつだけの パフェタワー！'
    };
  }

  /**
   * 現在のパフェの高さをcm単位で計算（着地・安定している剛体のみ）
   */
  function calculateHeight(bodies, cupBottomY, pxPerCm = 6) {
    // カップ内にあり、かつ接地または静止しており、かつ下向きに高速落下中でない剛体
    const settled = bodies.filter(b => b.inCup && (b.isGrounded || b.isSettled) && (b.vy === undefined || b.vy < 2.5));
    if (settled.length === 0) return 0;

    let highestY = cupBottomY;
    for (let i = 0; i < settled.length; i++) {
      const topY = settled[i].y - settled[i].radius;
      if (topY < highestY) {
        highestY = topY;
      }
    }

    const diffPx = cupBottomY - highestY;
    return Math.max(0, Math.round(diffPx / pxPerCm));
  }

  /**
   * 新記録更新判定
   */
  function checkNewRecord(currentHeight, bestRecord) {
    const best = bestRecord !== undefined && bestRecord !== null ? bestRecord : 0;
    return currentHeight > best;
  }

  // たかさチャレンジは 1 回 12 こまで。真ん中にそろえると 100cm ほど、ずれるほど低くなる
  const HEIGHT_DROPS = 12;
  const HEIGHT_RANK_CLOUD = 75;
  const HEIGHT_RANK_TOP = 95;

  /**
   * たかさチャレンジのスプーンの往復の速さ（落とした数が増えるほど速くなる。2400ms → 1200ms）
   */
  function getHeightSpoonPeriod(dropsUsed) {
    const n = Math.min(HEIGHT_DROPS, Math.max(0, Math.floor(Number(dropsUsed) || 0)));
    return Math.round(2400 - (1200 * n) / HEIGHT_DROPS);
  }

  /**
   * 高さチャレンジの称号取得
   */
  function getHeightRank(heightCm) {
    if (heightCm >= HEIGHT_RANK_TOP) {
      return {
        stars: '🌈👑⭐⭐⭐',
        title: 'うちゅうまで とどく！ きせきの パフェタワー！🚀'
      };
    } else if (heightCm >= HEIGHT_RANK_CLOUD) {
      return {
        stars: '👑👑⭐⭐⭐',
        title: 'くもの うえまで！ ちょうでんせつの パフェタワー！☁️'
      };
    } else if (heightCm >= 50) {
      return {
        stars: '👑⭐⭐⭐',
        title: 'そらまで とどく！ でんせつの パフェタワー！🌌'
      };
    } else if (heightCm >= 35) {
      return {
        stars: '⭐⭐⭐',
        title: 'すごい！ デカもり メガパフェタワー！🗼'
      };
    } else if (heightCm >= 20) {
      return {
        stars: '⭐⭐',
        title: 'たか〜い！ たのしい パフェタワー！✨'
      };
    }
    return {
      stars: '⭐',
      title: 'かわいい プチパフェタワー！🍨'
    };
  }

  const PROGRESS_KEY = 'parfait_progress';

  function normalizeProgress(parsed) {
    const p = parsed && typeof parsed === 'object' ? parsed : {};
    const toInt = (v, min) => {
      const n = Math.floor(Number(v));
      return Number.isFinite(n) && n >= min ? n : min;
    };
    const dayStars = {};
    if (p.dayStars && typeof p.dayStars === 'object') {
      for (const k in p.dayStars) {
        const v = toInt(p.dayStars[k], 0);
        if (/^\d+$/.test(k) && v >= 1 && v <= 3) dayStars[k] = v;
      }
    }
    const bestByCup = {};
    if (p.bestByCup && typeof p.bestByCup === 'object') {
      for (const k in p.bestByCup) {
        const v = toInt(p.bestByCup[k], 0);
        if (v > 0) bestByCup[k] = v;
      }
    }
    return {
      totalClears: toInt(p.totalClears, 0),
      selectedCupId: typeof p.selectedCupId === 'string' && p.selectedCupId ? p.selectedCupId : null,
      maxDay: toInt(p.maxDay, 1),
      dayStars,
      bestByCup
    };
  }

  /**
   * 進行状況（クリア回数・選択中カップ・開いた日・日ごとの星・カップごとのベスト）の保存
   * storage は localStorage 互換オブジェクト（getItem/setItem）
   */
  function saveProgress(storage, progress) {
    try {
      storage.setItem(PROGRESS_KEY, JSON.stringify(normalizeProgress(progress)));
    } catch (e) {
      // プライベートブラウズ等で保存できない環境では、ゲーム続行を優先して黙って諦める
    }
  }

  /**
   * 進行状況の読み込み（未保存・壊れたデータ・旧形 { totalClears, selectedCupId } も読める）
   */
  function loadProgress(storage) {
    try {
      const raw = storage.getItem(PROGRESS_KEY);
      if (!raw) return normalizeProgress(null);
      return normalizeProgress(JSON.parse(raw));
    } catch (e) {
      return normalizeProgress(null);
    }
  }

  /**
   * 旧キー parfait_best_height の記録を、そのカップのベストがまだ無いときだけ引き継ぐ
   */
  function migrateBestHeight(oldBest, cupId, bestByCup) {
    const out = Object.assign({}, bestByCup || {});
    const v = Math.floor(Number(oldBest));
    if (cupId && Number.isFinite(v) && v > 0 && !(out[cupId] > 0)) out[cupId] = v;
    return out;
  }

  /**
   * その日の星を記録し、星 2 以上なら次の日を開く
   */
  function recordDayResult(progress, day, stars) {
    const p = normalizeProgress(progress);
    const key = String(day);
    if (!(p.dayStars[key] >= stars)) p.dayStars[key] = stars;
    if (stars >= 2 && day >= p.maxDay) p.maxDay = day + 1;
    return p;
  }

  return {
    INGREDIENTS,
    CUPS,
    CUSTOMERS,
    PROGRESS_KEY,
    generateOrder,
    getSettledOrderIds,
    evaluateParfait,
    checkCupUnlock,
    getShopRank,
    getFreeResult,
    calculateHeight,
    checkNewRecord,
    getHeightRank,
    HEIGHT_DROPS,
    getHeightSpoonPeriod,
    saveProgress,
    loadProgress,
    normalizeProgress,
    migrateBestHeight,
    recordDayResult,
    getDayConfig,
    getSpoonX,
    getSpoonAmplitude,
    getSpawnY,
    getTowerTopY,
    getViewScale,
    getDayStars
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = ParfaitGameLogic;
}
