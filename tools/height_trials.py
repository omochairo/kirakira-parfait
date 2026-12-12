"""たかさチャレンジで、真ん中に 12 個落としたときの高さを 375px と 1280px で 3 回ずつ測る。引数: URL"""
import sys
from playwright.sync_api import sync_playwright
url=sys.argv[1]
with sync_playwright() as p:
    b = p.chromium.launch()
    for (w,h) in [(375,740),(1280,800)]:
        res=[]
        for trial in range(3):
            pg=b.new_page(viewport={'width':w,'height':h}); pg.goto(url); pg.wait_for_timeout(700)
            pg.evaluate("localStorage.clear()")
            pg.click('#btn-start-height'); pg.wait_for_timeout(500)
            box=pg.query_selector('#physics-stage-wrap').bounding_box()
            btns=pg.query_selector_all('#palette .ing-btn')
            for i in range(12):
                btns[i%10].click()
                if pg.evaluate("typeof spoon!=='undefined' && !!spoon"):
                    for _ in range(400):
                        if abs(pg.evaluate("currentSpoonX()-cupGeom.cx"))<4:
                            pg.mouse.click(box['x']+box['width']/2, box['y']+40); break
                        pg.wait_for_timeout(3)
                pg.wait_for_timeout(1300)
            pg.wait_for_timeout(1500)
            res.append(pg.evaluate("currentHeightCm")); pg.close()
        print(w, res)
    b.close()
