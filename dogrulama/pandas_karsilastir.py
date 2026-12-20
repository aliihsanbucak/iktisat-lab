"""JS çekirdeğinin çıktısını pandas ile bağımsız olarak yeniden hesaplayıp karşılaştırır.
pandas tarafı tam aylık dizin (PeriodIndex) kurar; eksik aylar NaN olur, shift() tarih bazlıdır."""
import json, math, sys
from pathlib import Path
import pandas as pd

vakalar = json.loads(Path(__file__).with_name("js_ciktisi.json").read_text(encoding="utf-8"))
TOL = 1e-9
hata = karsilastirilan = 0

def tam(seri):
    s = pd.Series({pd.Period(d["donem"], "M"): (d["deger"] if d["deger"] is not None else math.nan) for d in seri})
    return s.reindex(pd.period_range(s.index.min(), s.index.max(), freq="M"))

for i, v in enumerate(vakalar):
    s, p = tam(v["seri"]), tam(v["fiyat"])
    b = pd.Period(v["bazDonem"], "M")
    beklenen = {
        "aylik": (s / s.shift(1) - 1) * 100,
        "yillik": (s / s.shift(12) - 1) * 100,
        "aralik": pd.Series({t: (s[t] / s.get(pd.Period(f"{t.year-1}-12", "M"), math.nan) - 1) * 100 for t in s.index}),
        "ort12": (s.rolling(12, min_periods=12).mean() / s.rolling(12, min_periods=12).mean().shift(12) - 1) * 100,
        "birikimli": pd.Series({t: ((s[t] / s[b] - 1) * 100 if t >= b else math.nan) for t in s.index}),
        "ho3": s.rolling(3, min_periods=3).mean(),
        "reel": s * p[b] / p,
        "baz": s / s[b] * 100,
    }
    for ad, js in v["ciktilar"].items():
        for d in js:
            e = beklenen[ad].get(pd.Period(d["donem"], "M"), math.nan)
            j = d["deger"]
            karsilastirilan += 1
            if (j is None) != (pd.isna(e)):
                hata += 1; print(f"vaka {i} {ad} {d['donem']}: boşluk uyuşmuyor js={j} pandas={e}")
            elif j is not None and abs(j - e) > TOL * max(1, abs(e)):
                hata += 1; print(f"vaka {i} {ad} {d['donem']}: js={j} pandas={e}")

print(f"karşılaştırılan değer: {karsilastirilan}, uyuşmayan: {hata}")
sys.exit(1 if hata else 0)
