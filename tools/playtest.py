"""どうぶつのパフェやさんを公開版で最後まで遊ぶ（3 モード）。引数: URL 幅 高さ 出力フォルダ"""
import sys, time, json, os
from playwright.sync_api import sync_playwright

url, w, h, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
os.makedirs(out, exist_ok=True)
log = []
def note(*a):
    s = ' '.join(str(x) for x in a); print(s, flush=True); log.append(s)

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': w, 'height': h}, has_touch=(w < 768), is_mobile=(w < 768), device_scale_factor=1)
    pg = ctx.new_page()
    errs = []
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.goto(url); pg.wait_for_timeout(1500)
    sw = pg.evaluate('document.documentElement.scrollWidth'); note('横幅', sw, '/', w)
    pg.screenshot(path=f'{out}/00_title.png')

    def toast():
        return pg.evaluate("(document.getElementById('stage-toast')||{}).textContent||''").strip()

    def palette_click(icon):
        btns = pg.query_selector_all('#palette .ing-btn')
        for bt in btns:
            if bt.query_selector('.icon').inner_text().strip() == icon:
                bt.click(); return True
        return False

    # おみせやさん
    t0 = time.time()
    pg.click('#btn-start-shop'); pg.wait_for_timeout(800)
    for turn in range(3):
        cust = pg.inner_text('#customer-name')
        order = [c.inner_text().strip() for c in pg.query_selector_all('#order-items .order-item-chip')]
        note(f'客{turn+1}', cust, '注文', order)
        for ic in order:
            palette_click(ic); pg.wait_for_timeout(1800)
        pg.wait_for_timeout(1500)
        done = len(pg.query_selector_all('#order-items .order-item-chip.done'))
        pg.screenshot(path=f'{out}/shop_{turn+1}_before.png')
        pg.click('#btn-serve'); pg.wait_for_timeout(300)
        note('  ✓の数', done, '/', len(order), '提出の反応', toast())
        pg.wait_for_timeout(1800)
    pg.wait_for_timeout(500)
    note('結果', pg.inner_text('#screen-result').replace('\n', ' / ')[:200])
    note('おみせやさん所要', round(time.time() - t0, 1), '秒')
    pg.screenshot(path=f'{out}/shop_result.png')

    # たかさチャレンジ（材料を順に 20 個）
    pg.click('#btn-result-home'); pg.wait_for_timeout(600)
    pg.click('#btn-start-height'); pg.wait_for_timeout(800)
    icons = [bt.query_selector('.icon').inner_text().strip() for bt in pg.query_selector_all('#palette .ing-btn')]
    hist = []
    for i in range(20):
        palette_click(icons[i % 10]); pg.wait_for_timeout(1300)
        hist.append(pg.inner_text('#live-height-text'))
    note('高さの推移', hist)
    pg.screenshot(path=f'{out}/height_tower.png')
    pg.click('#btn-serve'); pg.wait_for_timeout(1200)
    note('高さ結果', pg.inner_text('#screen-result').replace('\n', ' / ')[:200])
    pg.screenshot(path=f'{out}/height_result.png')

    # じゆうにつくる（ネタ食材も）
    pg.click('#btn-result-home'); pg.wait_for_timeout(600)
    pg.click('#btn-start-free'); pg.wait_for_timeout(800)
    for ic in icons[-2:] + icons[:3]:
        palette_click(ic); pg.wait_for_timeout(1200)
        note('  落とした', ic, 'トースト', toast())
    pg.click('#btn-serve'); pg.wait_for_timeout(2000)
    note('自由結果', pg.inner_text('#screen-result').replace('\n', ' / ')[:200])
    pg.screenshot(path=f'{out}/free_result.png')
    note('保存', pg.evaluate('JSON.stringify(Object.fromEntries(Object.entries(localStorage)))'))
    note('エラー', errs)
    b.close()
open(f'{out}/log.txt', 'w', encoding='utf-8').write('\n'.join(log))
