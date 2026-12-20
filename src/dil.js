// Saf modüller Node testlerinde Türkçe, tarayıcıda seçilen dilde çalışır.
export const en = typeof document !== "undefined" && document.documentElement?.lang === "en";
export const dil = en ? "en-GB" : "tr-TR";
export const t = (tr,eng)=>en?eng:tr;
