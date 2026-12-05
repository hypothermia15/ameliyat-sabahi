> [!TIP]
> **Canlı Uygulama (GitHub Pages):** [**Rehberi Doğrudan Aç →**](https://hypothermia15.github.io/ameliyat-sabahi/) · **Tüm 27 Rehber:** [GitHub Ana Sayfa](https://github.com/hypothermia15#rehberler) *(12 Aralık 2026 itibarıyla [miracbarisusta.com](https://miracbarisusta.com/rehberler/)'da da yayında)*

# Ameliyat Sabahı

Psikotrop ilaç kullanan hastada ameliyat öncesi yönetim için eğitim sayfası. Hekimler ve asistanlar içindir.

Canlı sayfa: https://hypothermia15.github.io/ameliyat-sabahi/

![Önizleme](og-image.png)

Yazar: Doç. Dr. Miraç Barış Usta (çocuk ve ergen psikiyatrisi), 2026.

## Bölümler

| Sekme | Ne yapar |
|---|---|
| Ameliyat sabahı | Kurgusal hasta. 1) Her ilaç için sabah kararı: ver, verme, 72 saat önce kes. 2) Anestezi tepsisine ilaç ekledikçe belgedeki etkileşim uyarıları ve risk etiketleri görünür. 3) Konsültasyon notu oluşur. |
| Sürdür mü, kes mi? | 40 kartlık hızlı tur (39 ilaç; lityum minör ve majör işlem için ayrı kart). Klavye: 1, 2, 3, Enter. |
| Not üretici | İlaçları ve işlem türünü seçin, konsültasyon notu oluşsun. |

## İçerik nereden geliyor

Bütün klinik cümleler yazarın "Psikotrop İlaçların Preoperatif Yönetimi" adlı konsültasyon şablonu belgesinden **değiştirilmeden** alınmıştır. Belgenin dayanağı:

Oprea AD, Keshock MC, O'Glasser AY, ve ark. Preoperative Management of Medications for Psychiatric Diseases: Society for Perioperative Assessment and Quality Improvement (SPAQI) Consensus Statement. Mayo Clin Proc. 2022;97(2):397-416. doi:10.1016/j.mayocp.2021.11.011 (künye PubMed kaydıyla doğrulandı; bildirgenin tam metni bu sayfa hazırlanırken okunmadı, şablonlar yazarın belgesinden alındı).

`veri.js`, `uret.py` ile belgenin metninden üretilir (`python3 uret.py belge.txt`). Belgenin kendisi depoda değildir.

## Otomatik türetilenler (belgede yazmayan, sayfanın eklediği)

- **Sabah kararı:** her şablonun birinci maddesindeki ifadeden okunur ("devam edilmesi" → ver, "verilmemesi" → verme, "72 saat önce kesilmesi" → 72 saat önce kes).
- **Anestezi tepsisi eşleşmeleri:** `uret.py` içindeki `TEPSI` tablosu, her ajan için belgedeki cümlelerde aranacak sözcükleri tanımlar (örneğin fentanil ve morfin, "opioidler ve diğer SSS depresanları" cümleleriyle eşleşir). Eşleşen tümce olduğu gibi gösterilir.
- **Risk etiketleri:** eşleşen tümcenin içindeki sözcüklerden (`ETIKET` tablosu).
- **"Belgenin önerdiği seçenek":** tümcede o ajan için "tercih edilmesi" ya da "ile sürdürülmesi" geçiyorsa.
- **Not birleştirme:** birden çok ilaçta aynı cümle bir kez yazılır; giriş cümlesindeki ilaç listesi seçilen ilaçlarla doldurulur.

Sözcük eşleştirmesi bir kolaylıktır, klinik bir etkileşim veritabanı değildir. Bir ajan için uyarı çıkmaması, etkileşim olmadığını göstermez: yalnızca belgede o ajanın adının geçmediğini gösterir.

## Sınırlar

- Öneriler uzman uzlaşısıdır, bağlayıcı kılavuz değildir; bildirge erişkin (18 yaş ve üzeri) literatürüne dayanır.
- Vakalar kurgusaldır. İki vakada ergen yaşı kullanılmıştır; pediatrik veri sınırlıdır ve aynı ilkeler klinik yargıyla uygulanır.
- Sayfa hasta bilgisi istemez; nottaki köşeli ayraçlar kayıt sisteminde doldurulur. Hiçbir veri kaydedilmez ya da gönderilmez.
- Ticari adlar ve belgenin ayrıntılı öneriler bölümü sayfaya alınmadı.

## Lisans

© 2026 Miraç Barış Usta. Tüm hakları saklıdır; ayrıntılar için [LICENSE](LICENSE).

---

## About (English)

**Ameliyat Sabahı** (*Surgery Morning*) is a Turkish teaching page for physicians and residents on the preoperative management of psychotropic medicines. It has three tabs: a fictional patient case (a morning decision for each drug, an anaesthesia tray that surfaces interaction warnings, and a draft consultation note), a 40-card continue-or-stop drill, and a stand-alone consultation-note builder. The clinical sentences come unchanged from the author's consultation template, which is based on the SPAQI consensus statement (Oprea et al., *Mayo Clin Proc* 2022). Keyword matching is a convenience, not an interaction database, and the page stores no patient data. Created by Assoc. Prof. Miraç Barış Usta (Ondokuz Mayıs University). Live site: [hypothermia15.github.io/ameliyat-sabahi](https://hypothermia15.github.io/ameliyat-sabahi/).
