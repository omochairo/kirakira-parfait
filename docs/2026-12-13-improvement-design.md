# どうぶつのパフェやさん — 改良の設計（2026-12-13）

要件: `docs/2026-12-13-improvement-requirements.md` の A〜G。
方針: 計算はすべて `src/game-logic.js` の純粋な関数に置き、`test/` で確かめる。`index.html` はそれを呼んで描くだけにする。物理（`src/physics.js`）の座標系は変えない。

## 1. 新しい純粋な関数（src/game-logic.js）

| 関数 | 役目 | 要件 |
|---|---|---|
| `getDayConfig(day)` | 日ごとの `{ orderLen, spoonPeriodMs, customers, netaChance }`。1 日目 3 個・2400ms、2 日目 4 個・2100ms、3 日目 5 個・1800ms、4 日目以降 5 個で 150ms ずつ短く、下限 1200ms。customers は 3。netaChance は 1 日目 0、2 日目以降 0.35（1 日に 1 人まで） | A・D・E |
| `getSpoonX(elapsedMs, centerX, amplitude, periodMs)` | スプーンの x。`centerX + amplitude * sin(2π t / period)` | A |
| `getSpoonAmplitude(cupTopWidth)` | 往復の半分の幅 = 上端の幅の半分 + 18px（外へこぼす失敗もありえる） | A |
| `getSpawnY(cupTopY, minY = 30, gap = 190)` | 落ちはじめの y = `max(minY, cupTopY - gap)` | B |
| `getViewScale(highestTopY, pivotY, stageHeight, minScale = 0.5)` | タワーのいちばん上が画面の上から 15% より上に来たら、`pivotY`（カップの台座）を軸に縮める倍率。1 を超えない・minScale を下回らない | C |
| `getDayStars(dayScore, maxScore)` | 1 日の点で星 1〜3（満点の 90% 以上で 3・65% 以上で 2・それ以外 1） | D |
| `generateOrder(turn, ings, count, { netaCount })` | 既存の引数はそのまま。4 つ目でネタ食材を入れる数（0 か 1）。入れる位置はいちばん上以外のどこか | E |
| `getHeightRank(cm)` | 70cm・90cm の段を足す（50cm 以上の今の称号は 50〜69cm に残す） | G |
| `loadProgress` / `saveProgress` | 旧形 `{ totalClears, selectedCupId }` を読んで、新しい形 `{ totalClears, selectedCupId, maxDay, dayStars, bestByCup }` を返す。欠けた項目は初期値。壊れたデータは初期値 | D・G |
| `migrateBestHeight(oldBest, cupId, bestByCup)` | 旧 `parfait_best_height` を、`bestByCup` にそのカップの値が無いときだけ入れる | G |

カップの解放は**今のままクリア回数（`totalClears`）で決める**（旧データの解放を確実に保つため）。星は「何日目まで開くか」に使う: その日で星 2 以上なら次の日が開く。

## 2. 画面（index.html）

- **スプーン（A）**: 状態 `spoon = { ingId, startedAt }`。おみせやさん・たかさチャレンジで材料のボタンを押すと `spoon` を入れる（落とさない）。描画で `getSpoonX` の位置にスプーンと材料を描く。ステージのタップと「おとす」ボタンで `spawnIngredient(ingId, x)` を呼び `spoon = null`。じゆうにつくるは今の `spawnIngredient(ingId)`（真ん中 ±20px）のまま。ステージのタップは今 `touchend` に別の役目（ズーム防止）があるので、`pointerup` で受けて既存の処理とぶつからないか確かめる
- **落とす高さ（B）**: `spawnIngredient` の `startY` を `getSpawnY(cupGeom.topY)` に。おみせやさんの「落ちてくるのを待ってね」の判定は変えない
- **画面を引く（C）**: `drawStage` の頭で `getViewScale` を求め、`translate(cx, pivotY) → scale(s) → translate(-cx, -pivotY)` を掛けてから、ものさし・カップ・材料・スプーンを描く。倍率は急に変えず毎フレーム 10% ずつ近づける。物理とタップの x は描画の倍率で割り戻す（タップの x は使わず、スプーンの x を使うので割り戻しは不要）
- **日（D）**: タイトルの「おみせやさん」を押すと、開いている最後の日から始める（日を選ぶ小さなボタンを横に並べる。1〜maxDay）。バッジは「おみせやさん 2にちめ (1/3)」。結果画面に星と「つぎの日が ひらいたよ！」
- **へんてこ注文（E）**: その日にまだ出ていなければ `netaChance` で 1 人だけ、お客さんを「おばけさん 👻」にしてネタ食材入りの注文にする
- **こぼれ（F）**: `stepSimulation` の `spilledCount` を 1 人ごとに足す。結果画面に「こぼれちゃった ○こ」（0 なら出さない）
- **ランク・ベスト（G）**: ベストの表示と保存を `bestByCup[selectedCup.id]` に。旧キー `parfait_best_height` は読むだけ（消さない。元に戻したとき困らない）

## 3. テスト（test/）

- `getSpoonX`: t=0 で中央・1/4 周期で右端・3/4 で左端
- `getSpawnY`: 背の高い画面でもカップからの距離が一定・小さい画面では 30 で止まる
- `getViewScale`: 低いタワーは 1・高いタワーで 1 未満・下限 0.5
- `getDayConfig`: 1〜3 日目の個数・4 日目以降の周期の下限
- `getDayStars`: 境目（270/300・195/300）
- `generateOrder` の netaCount: ネタ食材がちょうど 1 つ・いちばん上ではない・既存の呼び方の結果の形が変わらない
- `evaluateParfait`: ネタ食材入りの注文どおりなら 100 点
- `loadProgress`: 旧形・新形・壊れたデータ・空
- `migrateBestHeight`: 既にあれば上書きしない
- 画面の確かめ（`tools/playtest.py` を直す）: 375px と 1280px で同じ x に落としたときの高さの差 ±3cm・高く積んでもいちばん上が画面の中・全モード最後まで・エラー 0
