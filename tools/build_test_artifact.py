#!/usr/bin/env python3
"""Збирає артефакт «LiderWork Telegram» (тестова версія без сервера) у build/test-artifact.

app.js, prod.js і report.js копіюються як є, тож виправлення з артефакту
переносяться в бота простим копіюванням цих файлів назад.
"""
import pathlib, re, shutil

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "build" / "test-artifact"
TG = '<script src="https://telegram.org/js/telegram-web-app.js"></script>\n'


def page(src, dst):
    s = (ROOT / src).read_text()
    s = s.replace(TG, "")
    s, n = re.subn(r'<script src="boot\.js[^"]*"></script>', '<script src="tboot.js"></script>', s)
    assert n == 1, src
    (OUT / dst).write_text(s)


def weekend():
    s = (ROOT / "weekend.html").read_text()
    a = s.index("<script>\n/* Lider Work: дані Magazyn weekend")
    b = s.index("</script>", a) + len("</script>")
    mw = """<script>
/* Тест: дані Magazyn weekend тільки в цьому браузері, окремо для кожного акаунта магазину */
const MW=(()=>{
let acc='m1-1';try{acc=localStorage.getItem('lwt_acc')||acc}catch(e){}
const m=document.getElementById('mwmsg');
if(!/^m[12]-/.test(acc)){m.textContent='Magazyn weekend доступний лише лідерам магазину 1 і 2.';return{key:'x',push(){},flush(){}}}
m.hidden=true;
setTimeout(()=>{const s=document.createElement('script');s.textContent=document.getElementById('mwmain').textContent;document.body.appendChild(s)},0);
return{get key(){return 'magazyn-weekend-v3_'+acc},push(){},flush(){}};
})();
</script>"""
    (OUT / "weekend.html").write_text(s[:a] + mw + s[b:])


def main():
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir(parents=True)
    page("index.html", "lw.html")
    page("produkcja.html", "prod.html")
    weekend()
    for f in ("app.js", "prod.js", "report.js"):
        shutil.copy(ROOT / f, OUT / f)
    shutil.copy(ROOT / "tools" / "tboot.js", OUT / "tboot.js")
    shutil.copy(ROOT / "tools" / "test-shell.html", OUT / "index.html")
    print("built", OUT)


main()
