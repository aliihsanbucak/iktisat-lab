"""TÜİK'in Kasım 2026 ek tablolarını uzun biçimli CSV'ye çevirir (değerler ham hassasiyetle, değiştirilmeden).

Çıktılar (dogrulama/resmi/):
  tuik_ozel_kapsamli_2025bazli.csv      B ve C göstergeleri: endeks + dört değişim oranı bloğu
  tuik_tufe_mevsim_arindirilmis.csv     Genel TÜFE, B, C (mevsim etkisinden arındırılmış): endeks + aylık %
  tuik_yiufe_2003bazli.csv              Yİ-ÜFE: endeks + dört değişim oranı bloğu

Bloklar ve satırlar başlık metninden bulunur; sabit satır numarasına güvenilmez.
"""
import csv
from pathlib import Path

import openpyxl
import xlrd

KOK = Path(__file__).with_name("resmi")
AY = {"Ocak": 1, "Şubat": 2, "Mart": 3, "Nisan": 4, "Mayıs": 5, "Haziran": 6, "Temmuz": 7,
      "Ağustos": 8, "Eylül": 9, "Ekim": 10, "Kasım": 11, "Aralık": 12}
BLOK_BASLIK = {"Endeks değerleri": "endeks", "Bir önceki aya göre": "aylik",
               "Bir önceki yılın Aralık": "aralik", "Bir önceki yılın aynı ayına": "yillik",
               "Oniki aylık ortalamalara": "ort12", "On iki aylık ortalamalara": "ort12"}


def yatay_tablo(dosya, satir_etiketleri):
    """Dönemler sütunlarda (yıl satırı + ay satırı), göstergeler satırlarda. {(gosterge, blok): {donem: deger}}"""
    ws = openpyxl.load_workbook(KOK / dosya, read_only=True, data_only=True).worksheets[0]
    rows = [list(r) for r in ws.iter_rows(values_only=True)]
    yil, ay = rows[5], rows[6]
    sutun = {}
    for j in range(3, len(yil)):
        if yil[j] in (None, "") or ay[j] in (None, ""):
            continue
        # Başlıkta "Ocak (r)" (revize) ve "Kasim" (ı yerine i) biçimleri de var
        a = AY.get(str(ay[j]).replace("(r)", "").strip().replace("Kasim", "Kasım"))
        if a:
            sutun[j] = f"{int(str(yil[j]).strip()[:4])}-{a:02d}"
    sonuc, blok = {}, None
    for r in rows:
        c0 = str(r[0] or "").strip()
        for anahtar, ad in BLOK_BASLIK.items():
            if c0.startswith(anahtar):
                blok = ad
        if blok is None:
            continue
        for gosterge, kosul in satir_etiketleri.items():
            if kosul(r):
                d = sonuc.setdefault((gosterge, blok), {})
                for j, donem in sutun.items():
                    v = r[j] if j < len(r) else None
                    if isinstance(v, (int, float)):
                        d[donem] = repr(float(v))
    return sonuc


def yaz(ad, sonuc, gostergeler, bloklar):
    donemler = sorted({d for v in sonuc.values() for d in v})
    basliklar = [f"{g}_{b}" for g in gostergeler for b in bloklar]
    with open(KOK / ad, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["donem", *basliklar])
        for d in donemler:
            w.writerow([d] + [sonuc.get((g, b), {}).get(d, "") for g in gostergeler for b in bloklar])
    print(ad, "satır:", len(donemler), "ilk:", donemler[0], "son:", donemler[-1])
    for g in gostergeler:
        for b in bloklar:
            print("  ", g, b, len(sonuc.get((g, b), {})))


harf = lambda h: (lambda r: str(r[0] or "").strip() == h)

# 1) Özel kapsamlı göstergeler B ve C
ok = yatay_tablo("TUIK_TUFE_ozel_kapsamli_Kasim2026.xlsx", {"B": harf("B"), "C": harf("C")})
yaz("tuik_ozel_kapsamli_2025bazli.csv", ok, ["B", "C"], ["endeks", "aylik", "aralik", "yillik", "ort12"])

# 2) Mevsim etkisinden arındırılmış: Genel TÜFE, B, C
genel = lambda r: str(r[0] or "").strip().startswith("1. Genel TÜFE")
ma = yatay_tablo("TUIK_TUFE_mevsimsellikten_arindirilmis_Kasim2026.xlsx", {"genel": genel, "B": harf("B"), "C": harf("C")})
yaz("tuik_tufe_mevsim_arindirilmis.csv", ma, ["genel", "B", "C"], ["endeks", "aylik"])

# 3) Yİ-ÜFE (yıllar satırda, aylar sütunda; bloklar satır başlığından)
sh = xlrd.open_workbook(KOK / "TUIK_YIUFE_endeks_degisim_Kasim2026.xls").sheet_by_index(0)
YBLOK = {"Endeks": "endeks", "Bir önceki aya göre": "aylik", "Bir önceki yılın Aralık": "aralik",
         "Yıllık değişim": "yillik", "On iki aylık ortalamalara": "ort12"}
yi, blok = {}, None
for r in range(sh.nrows):
    c0 = sh.cell_value(r, 0)
    metin = " ".join(str(x) for x in sh.row_values(r) if x != "").strip()
    if not isinstance(c0, float):
        for anahtar, ad in YBLOK.items():
            if metin.startswith(anahtar):
                blok = ad
        continue
    if blok and 1990 < c0 < 2100:
        for a in range(1, 13):
            v = sh.cell_value(r, a)
            if v != "":
                yi.setdefault(("yiufe", blok), {})[f"{int(c0)}-{a:02d}"] = repr(float(v))
yaz("tuik_yiufe_2003bazli.csv", yi, ["yiufe"], ["endeks", "aylik", "aralik", "yillik", "ort12"])

# 4) TÜFE ana harcama grupları (COICOP 2018, 13 grup) endeks zaman serisi: "Düzey 2" sayfası
ws = openpyxl.load_workbook(KOK / "TUIK_TUFE_harcama_gruplari_endeks_Kasim2026.xlsx", read_only=True, data_only=True)["Düzey 2"]
rows = [list(r) for r in ws.iter_rows(values_only=True)]
kodlar, adlar = rows[4], rows[5]
sut = [j for j in range(3, len(kodlar)) if kodlar[j] not in (None, "")]
hg = {}
for r in rows:
    y = str(r[0] or "").strip()
    a = AY.get(str(r[1] or "").replace("(r)", "").strip().replace("Kasim", "Kasım"))
    if not (y[:4].isdigit() and a):
        continue
    for j in sut:
        if isinstance(r[j], (int, float)):
            hg.setdefault(f"{int(y[:4])}-{a:02d}", {})[str(kodlar[j]).strip()] = repr(float(r[j]))
kod_list = [str(kodlar[j]).strip() for j in sut]
with open(KOK / "tuik_tufe_harcama_gruplari_2025bazli.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(["donem", *[f"g{k}" for k in kod_list]])
    for d in sorted(hg):
        w.writerow([d] + [hg[d].get(k, "") for k in kod_list])
with open(KOK / "tuik_tufe_harcama_gruplari_adlar.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(["kod", "ad"])
    for j in sut:
        w.writerow([str(kodlar[j]).strip(), " ".join(str(adlar[j]).split())])
print("tuik_tufe_harcama_gruplari_2025bazli.csv satır:", len(hg), "ilk:", min(hg), "son:", max(hg), "grup:", len(kod_list))

# 5) Kasım 2026 kesiti (13 grup: ağırlık, dört oran, endeks) — gömülü grup serilerinin sınanması için
sh = xlrd.open_workbook(KOK / "TUIK_TUFE_ana_harcama_gruplari_Kasim2026.xls").sheet_by_index(0)
with open(KOK / "tuik_tufe_ana_gruplar_kesit_Kasim2026.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(["sira", "ad_tablo", "agirlik", "aylik", "aralik", "yillik", "ort12", "endeks"])
    sira = 0
    for r in range(sh.nrows):
        v = sh.row_values(r)
        if isinstance(v[1], float) and isinstance(v[6], float):
            w.writerow([f"{sira:02d}" if sira else "0", " ".join(str(v[0]).split()), *[repr(float(x)) for x in v[1:7]]])
            sira += 1
print("tuik_tufe_ana_gruplar_kesit_Kasim2026.csv satır:", sira)
