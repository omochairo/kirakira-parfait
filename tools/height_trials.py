"""たかさチャレンジで 12 こ落としたときの高さを、落とす位置のずれ（px）ごと・画面の幅ごとに測る。
引数: URL [ずれ px ...]（既定 0 20 40）。ずれは左右交互に付ける。12 こ目の後の自動の記録の値を読む"""
import sys
from playwright.sync_api import sync_playwright
url = sys.argv[1]
offsets = [int(x) for x in sys.argv[2:]] or [0, 20, 40]
with sync_playwright() as p:
    b = p.chromium.launch()
    for (w, h) in [(375, 740), (1280, 800)]:
        for off in offsets:
            res = []
            for trial in range(2):
                pg = b.new_page(viewport={'width': w, 'height': h}); pg.goto(url); pg.wait_for_timeout(700)
                pg.evaluate("localStorage.clear()")
                pg.click('#btn-start-height'); pg.wait_for_timeout(500)
                box = pg.query_selector('#physics-stage-wrap').bounding_box()
                btns = pg.query_selector_all('#palette .ing-btn')
                for i in range(12):
                    btns[i % 10].click()
                    target = off if i % 2 == 0 else -off
                    for _ in range(600):
                        if abs(pg.evaluate(f"currentSpoonX()-cupGeom.cx-({target})")) < 4:
                            pg.mouse.click(box['x'] + box['width'] / 2, box['y'] + 40); break
                        pg.wait_for_timeout(3)
                    pg.wait_for_timeout(1300)
                pg.wait_for_timeout(3000)
                res.append((pg.inner_text("#result-score"), pg.evaluate("bodies.filter(b=>b.inCup).length"), pg.evaluate("bodies.length")))
                pg.close()
            print(w, 'ずれ', off, res, flush=True)
    b.close()
