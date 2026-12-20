suppressMessages({library(jsonlite); library(sandwich); library(lmtest)})
v <- fromJSON("js_sonuc.json", simplifyVector = FALSE)
num <- function(x) as.numeric(unlist(lapply(x, function(a) if (is.null(a)) NA else a)))
fark <- function(a, b) { a <- num(a); b <- num(b); ok <- !(is.na(a) & is.na(b)); if (any(is.na(a[ok]) != is.na(b[ok]))) return(Inf); m <- max(abs(a[ok] - b[ok]) / pmax(1, abs(b[ok])), 0, na.rm = TRUE); m }
sonuc <- list()
# ---- EKK
for (k in v$ekk) {
  y <- num(k$y); X <- sapply(k$x, num); if (is.null(dim(X))) X <- matrix(X, ncol = 1)
  m <- lm(y ~ X); s <- summary(m); n <- length(y); df <- m$df.residual
  V <- switch(k$yontem, klasik = vcov(m), hc1 = vcovHC(m, type = "HC1"),
              hac = NeweyWest(m, lag = k$gecikme, prewhite = FALSE, adjust = TRUE))
  sh <- sqrt(diag(V)); tt <- coef(m) / sh; p <- 2 * pt(-abs(tt), df); alt <- coef(m) - qt(.975, df) * sh
  dw <- unname(dwtest(m)$statistic)
  sonuc[[length(sonuc) + 1]] <- data.frame(tur = "EKK", ad = k$ad, ayar = paste(k$yontem, k$gecikme),
    katsayi = fark(k$r$katsayi, coef(m)), sh = fark(k$r$sh, sh), p = fark(k$r$p, p), guven = fark(k$r$alt, alt),
    r2 = fark(k$r$r2, s$r.squared), dr2 = fark(k$r$dr2, s$adj.r.squared), dw = fark(k$r$dw, dw))
}
# ---- ADF: yardımcı regresyon R'ın lm'i ile; gecikme seçimi R'ın AIC/BIC fonksiyonlarıyla
adfR <- function(z, p, trend, bas) {   # bas: 1 tabanlı ilk satır
  i <- bas:length(z); dy <- z[i] - z[i - 1]; lev <- z[i - 1]
  L <- if (p > 0) sapply(1:p, function(j) z[i - j] - z[i - j - 1]) else NULL
  tr <- i
  d <- data.frame(dy = dy, lev = lev); if (p > 0) d <- cbind(d, L); if (trend) d$tr <- tr
  lm(dy ~ ., data = d)
}
for (k in v$adf) {
  if (!is.null(k$hata)) next
  z <- num(k$y); if (isTRUE(k$fark)) z <- diff(z)
  enCok <- k$r$enCok
  if (is.character(k$gecikme)) {
    ic <- sapply(0:enCok, function(j) { m <- adfR(z, j, k$trend, enCok + 2); if (k$gecikme == "bic") BIC(m) else AIC(m) })
    pR <- which.min(ic) - 1
  } else pR <- k$gecikme
  m <- adfR(z, pR, k$trend, pR + 2); st <- summary(m)$coefficients["lev", "t value"]; n <- nobs(m)
  sonuc[[length(sonuc) + 1]] <- data.frame(tur = "ADF", ad = k$ad, ayar = paste(ifelse(k$fark, "fark", "düzey"), ifelse(k$trend, "ct", "c"), k$gecikme),
    katsayi = as.numeric(pR != k$r$p), sh = NA, p = NA, guven = NA, r2 = fark(k$r$istatistik, st), dr2 = as.numeric(n != k$r$n), dw = NA)
}
# ---- KPSS: tanımdan (Kwiatkowski vd. 1992), Bartlett çekirdeği
for (k in v$kpss) {
  if (!is.null(k$hata)) next
  z <- num(k$y); if (isTRUE(k$fark)) z <- diff(z); n <- length(z)
  e <- if (k$trend) resid(lm(z ~ seq_len(n))) else z - mean(z)
  l <- if (identical(k$gecikme, "auto")) trunc(4 * (n / 100)^0.25) else k$gecikme
  s2 <- sum(e^2) / n; if (l > 0) for (j in 1:l) s2 <- s2 + 2 * (1 - j / (l + 1)) * sum(e[(j + 1):n] * e[1:(n - j)]) / n
  st <- sum(cumsum(e)^2) / (n^2 * s2)
  sonuc[[length(sonuc) + 1]] <- data.frame(tur = "KPSS", ad = k$ad, ayar = paste(ifelse(k$fark, "fark", "düzey"), ifelse(k$trend, "ct", "c"), k$gecikme),
    katsayi = as.numeric(l != k$r$p), sh = NA, p = NA, guven = NA, r2 = fark(k$r$istatistik, st), dr2 = NA, dw = NA)
}
d <- do.call(rbind, sonuc)
write.csv(d, "r_karsilastirma.csv", row.names = FALSE, fileEncoding = "UTF-8")
for (t in c("EKK", "ADF", "KPSS")) { x <- d[d$tur == t, ]; cat(t, "vaka:", nrow(x), " en büyük göreli fark:", formatC(max(unlist(x[, c("katsayi","sh","p","guven","r2","dr2","dw")][, if (t=="EKK") 1:7 else 5]), na.rm = TRUE), format = "e", digits = 2), "\n") }
cat("ADF gecikme uyuşmazlığı:", sum(d$katsayi[d$tur == "ADF"]), " gözlem sayısı uyuşmazlığı:", sum(d$dr2[d$tur == "ADF"]), " KPSS bant uyuşmazlığı:", sum(d$katsayi[d$tur == "KPSS"]), "\n")
