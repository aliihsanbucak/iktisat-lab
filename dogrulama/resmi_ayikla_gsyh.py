"""TÜİK 'GSYH, harcama yöntemiyle zincirlenmiş hacim, endeks ve değişim oranları (2009=100)' tablosunu
uzun biçimli CSV'ye çevirir (değerler ham hassasiyetle, değiştirilmeden).

Çıktı: dogrulama/resmi/tuik_gsyh_harcama_zincirlenmis.csv
Sütunlar: bilesen, donem (YYYY-Qn), hacim_bin_tl, endeks, yillik_degisim
Bileşen satırı Türkçe adın geçtiği satırdır; yıl satırları altındaki satırlardır (sabit satır numarasına güvenilmez).
"""
import csv
import re
from pathlib import Path

import xlrd

KOK = Path(__file__).with_name("resmi")
sh = xlrd.open_workbook(KOK / "TUIK_GSYH_harcama_zincirlenmis_hacim_2026Q3.xls").sheet_by_index(0)

# Sütun düzeni başlık satırlarından: "Hacim", "Endeks", "Bir önceki yılın aynı çeyreği" bloklarının I–IV sütunları
bas = [str(sh.cell_value(3, c)) for c in range(sh.ncols)]
cey = [str(sh.cell_value(5, c)).strip() for c in range(sh.ncols)]
def blok(anahtar):
    s = next(c for c, v in enumerate(bas) if v.startswith(anahtar))
    return {["I", "II", "III", "IV"].index(cey[c]) + 1: c for c in range(s, min(s + 6, sh.ncols)) if cey[c] in ("I", "II", "III", "IV")}
HACIM, ENDEKS, YILLIK = blok("Hacim"), blok("Endeks"), blok("Bir önceki yılın")

TURKCE = {"Gayrisafi yurt içi hasıla": "GSYH", "Yerleşik hanehalklarının tüketimi": "Hanehalkı tüketimi",
          "Hanehalkına hizmet eden kar amacı olmayan kuruluşların tüketimi": "HHKAOK tüketimi",
          "Devletin nihai tüketim harcamaları": "Devlet tüketimi", "Gayrisafi sabit sermaye oluşumu": "Sabit sermaye yatırımı",
          "Stoktaki değişiklikler": "Stok değişimi", "Mal ve hizmet ihracatı": "İhracat", "(Eksi) Mal ve hizmet ithalatı": "İthalat"}
satirlar, bilesen = [], None
for r in range(6, sh.nrows):
    ad = re.sub(r"\s+", " ", str(sh.cell_value(r, 0))).strip()
    if ad in TURKCE:
        bilesen = TURKCE[ad]
    yil = re.match(r"(\d{4})", str(sh.cell_value(r, 1)).strip())
    if not (bilesen and yil):
        continue
    y = int(yil.group(1))
    for q in range(1, 5):
        h, e, d = (sh.cell_value(r, B[q]) for B in (HACIM, ENDEKS, YILLIK))
        if h == "" or h == "-":
            continue
        satirlar.append([bilesen, f"{y}-Q{q}", repr(float(h)), repr(float(e)) if e not in ("", "-") else "",
                         repr(float(d)) if d not in ("", "-") else ""])

with open(KOK / "tuik_gsyh_harcama_zincirlenmis.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(["bilesen", "donem", "hacim_bin_tl", "endeks", "yillik_degisim"])
    w.writerows(satirlar)
from collections import Counter
print("satır:", len(satirlar), Counter(s[0] for s in satirlar))
