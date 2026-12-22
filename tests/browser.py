"""Uji integrasi paket statis di Chromium."""
import argparse
import csv
import io
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def exercise(browser, screenshots):
    page=browser.new_page(viewport={"width":1366,"height":768})
    errors, network=[],[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.on("request",lambda req:network.append(req.url) if req.url.startswith(("http:","https:")) else None)
    sample=page.get_by_role("button",name="Coba Contoh")
    run=page.get_by_role("button",name="Susun potongan")
    status=page.get_by_role("status")
    cards=page.locator("#plans li")
    export=page.get_by_role("button",name="Unduh CSV")

    def capture(name):
        if screenshots:
            page.screenshot(path=screenshots/f"{name}.png",animations="disabled")

    def download():
        with page.expect_download() as p:
            export.click()
        assert p.value.suggested_filename=="susunpotong-rencana.csv"
        return p.value.path().read_bytes()

    page.goto((ROOT/"index.html").as_uri())
    expect(page.get_by_text("Belum ada rencana")).to_be_visible()
    expect(export).to_be_disabled()
    capture("kosong")
    page.evaluate("""() => {
      const el=document.getElementById('notice');window.log=[];
      new MutationObserver(()=>window.log.push([el.textContent,document.getElementById('form').getAttribute('aria-busy')]))
        .observe(el,{childList:true});
    }""")
    page.keyboard.press("Tab")
    expect(sample).to_be_focused()
    page.keyboard.press("Enter")
    expect(page.locator("#headline")).to_have_text("2 batang · minimum terbukti")
    expect(cards).to_have_count(2)
    expect(page.locator("#total-kerf")).to_have_text("18 mm")
    expect(page.locator("#total-left")).to_have_text("0 mm")
    assert page.evaluate("() => window.log.some(([s,b])=>s.includes('Menyusun')&&b==='true')")
    capture("hasil")
    print("LULUS 1: kosong, keyboard, keadaan menghitung, dan contoh 2 batang")

    original=download()
    rows=list(csv.DictReader(io.StringIO(original.decode())))
    assert len(rows)==6
    for branch in ("1","2"):
        offset=0
        cuts=[r for r in rows if r["batang"]==branch]
        for r in cuts:
            assert int(r["awal_mm"])==offset
            offset+=int(r["panjang_mm"])+int(r["kerf_mm"])
        assert offset+int(cuts[-1]["sisa_batang_mm"])==1000
    run.click()
    expect(status).to_have_text("Rencana siap dilihat dan diunduh.")
    assert download()==original
    print("LULUS 2: urutan CSV tepat, neraca panjang, proses ulang identik")

    page.locator("#pieces").fill("Terlalu panjang;998;1")
    run.click()
    expect(status).to_contain_text("panjang + mata gergaji harus muat")
    expect(cards).to_have_count(2)
    capture("gagal")
    assert download()==original
    print("LULUS 3: potongan bersama kerf tidak muat, hasil lama tetap identik")

    page.locator("#stock").fill("1200")
    page.locator("#pieces").fill("Penguat baru;400;2")
    run.click()
    expect(page.locator("#headline")).to_have_text("1 batang · minimum terbukti")
    expect(page.locator("#total-left")).to_have_text("394 mm")
    expect(page.get_by_text("Penguat baru 400 mm")).to_have_count(2)
    first=page.locator("#plans summary").first
    first.press("Enter")
    expect(page.locator("#plans .breakdown").first).to_be_hidden()
    first.press("Enter")
    expect(page.locator("#plans .breakdown").first).to_be_visible()
    capture("sendiri")
    print("LULUS 4: input sendiri, sisa material, dan rincian batang lewat keyboard")
    page.set_viewport_size({"width":390,"height":844})
    assert page.locator("body").evaluate("el => el.scrollWidth===document.documentElement.clientWidth")
    assert not errors and not network, (errors,network)
    print("LULUS 5: layar 390 px, tanpa error JavaScript atau permintaan internet")
    page.close()


if __name__ == "__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--screenshots",type=Path)
    args=p.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as driver:
        browser=driver.chromium.launch(executable_path=os.getenv("SUSUNPOTONG_CHROMIUM") or None,
                                       args=["--no-sandbox","--disable-dev-shm-usage"])
        try:
            exercise(browser,args.screenshots)
        finally:
            browser.close()
