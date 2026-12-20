"""TÜİK 'Tüketici fiyat endeksi ve değişim oranları' tablosunu (xls) uzun biçimli CSV'ye çevirir.
Bloklar satır başlığından bulunur (sabit satır numarasına güvenilmez)."""
import csv, sys, xlrd
from pathlib import Path
kaynak = Path(__file__).with_name("resmi") / sys.argv[1] if len(sys.argv)>1 else "TUIK_TUFE_endeks_degisim_Kasim2026.xls"
sh = xlrd.open_workbook(kaynak).sheet_by_index(0)
BLOKLAR = {"Endeks": "endeks", "Bir önceki aya göre": "aylik",
           "Bir önceki yılın Aralık": "aralik", "Bir önceki yılın aynı ayına": "yillik",
           "On iki aylık ortalamalara": "ort12"}
veri, blok = {}, None
for r in range(sh.nrows):
    c0, c1 = sh.cell_value(r, 0), str(sh.cell_value(r, 1))
    if c0 == "":
        for anahtar, ad in BLOKLAR.items():
            if c1.strip().startswith(anahtar): blok = ad
        continue
    if blok and isinstance(c0, float) and 1990 < c0 < 2100:
        for ay in range(1, 13):
            v = sh.cell_value(r, ay)
            if v == "": continue
            veri.setdefault(f"{int(c0)}-{ay:02d}", {})[blok] = repr(float(v))
cikti = Path(__file__).with_name("resmi") / sys.argv[2] if len(sys.argv)>2 else "tuik_tufe_2025bazli.csv"
with open(cikti, "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f); w.writerow(["donem", *BLOKLAR.values()])
    for d in sorted(veri): w.writerow([d] + [veri[d].get(b, "") for b in BLOKLAR.values()])
print("satır:", len(veri), "ilk:", min(veri), "son:", max(veri))
for b in BLOKLAR.values(): print(b, sum(b in v for v in veri.values()))
