"""app.src.js(최신 문법) → app.js(구형 iPad / iOS 9 Safari용 ES5) 변환.

사용법:  pip install dukpy   (처음 한 번)
         python build.py
"""
import os

import dukpy
from dukpy.evaljs import evaljs

HERE = os.path.dirname(os.path.abspath(__file__))
BABEL = os.path.join(os.path.dirname(dukpy.__file__), "jsmodules", "babel-6.26.0.min.js")

with open(os.path.join(HERE, "app.src.js"), encoding="utf-8") as f:
    src = f.read()
with open(BABEL, encoding="utf-8") as f:
    babel = f.read()

code = evaljs(
    (babel, "var r = Babel.transform(dukpy.src, {presets: ['es2015']}).code;", "r"),
    src=src,
)

with open(os.path.join(HERE, "app.js"), "w", encoding="utf-8", newline="\n") as f:
    f.write("/* 자동 생성 파일 — 직접 고치지 말고 app.src.js 를 고친 뒤 `python build.py` */\n")
    f.write(code)
    f.write("\n")

print("app.js written (%d bytes)" % len(code.encode("utf-8")))
