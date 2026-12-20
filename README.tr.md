# Avarcon

[English](README.md) · **Türkçe**

Türk aksanlı, yuvarlak hatlı 557 çizgi ikon. Sepet, zil ve pil burada. Dolmuş, simit ve çay da.

**[İkonlara göz at, ara ve indir](https://egdmte.github.io/avarcon/tr/)**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/overview-dark.svg">
  <img src="docs/overview-light.svg" alt="557 Avarcon ikonunun tamamı">
</picture>

## Bir ikonu kullan

Her ikon, [`icons/`](icons) klasöründe sade bir SVG dosyasıdır. Kodunu sayfana kopyala:

```html
<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none">…</svg>
```

- **Renk:** ikonlar `currentColor` kullanır, yani çevrelerindeki yazının CSS `color` değerini alırlar. Bu, sayfaya yapıştırılan SVG kodunda çalışır; `<img>` ile yüklenen dosyalarda çalışmaz.
- **Boyut:** 32 piksele göre çizildiler, 24 ve 16 pikselde de net görünürler. `width` ve `height` değerlerini değiştirmen yeterli.
- **Erişilebilirlik:** yanında yazı olan ikona `aria-hidden="true"` ekle. İkon bir düğmede tek başınaysa düğmeye `aria-label` ver.

İkon adları İngilizcedir, çünkü aynı zamanda dosya adlarıdır. Web sitesinde Türkçe arayabilirsin.

## İçindekiler

| Kategori | İkon |
| --- | ---: |
| Arayüz | 66 |
| Oklar | 16 |
| Yerleşim | 17 |
| Cihaz | 61 |
| Medya | 26 |
| Dosya ve düzenleme | 62 |
| İletişim | 42 |
| Alışveriş | 47 |
| Ulaşım | 36 |
| Şehir | 39 |
| Devlet | 23 |
| Spor | 20 |
| Yüzler | 24 |
| Yiyecek ve içecek | 27 |
| Hava durumu | 22 |
| Sağlık | 17 |
| Yazılım | 6 |
| Kültür | 6 |

## Nasıl çizildiler

- 32 × 32 tuval, her kenarda 2 piksel boşluk
- Uçları ve köşeleri yuvarlak, 2 piksellik çizgiler
- Artı ekler, tik onaylar, eğik çizgi kapatır; hepsi aynı tarzda

## Web sitesi

`site/` klasöründeki web sitesi Türkçe ve İngilizcedir. [Node.js](https://nodejs.org) 22.2 veya daha yeni bir sürümle çalışır, başka bir şey kurman gerekmez:

```
npm run site
```

Ardından http://localhost:4828/tr/ adresini aç. Arama kelimeleri [`site/tags.txt`](site/tags.txt), sayfa metinleri [`site/text.json`](site/text.json) dosyasında.

## Katkıda bulun

Eksik ikonlar ve daha iyi arama kelimeleri için [GitHub’da bir konu aç](https://github.com/egdmte/avarcon/issues). İkonlar Figma’da çiziliyor ve bu klasöre [Avarcon Bridge](bridge/README.md) ile aktarılıyor. Bu yüzden bir çizimi değiştirmek istersen SVG dosyasını düzenlemek yerine bize yaz. Çizim kuralları [`DESIGN.md`](DESIGN.md) dosyasında (İngilizce).

Bir değişiklik eklenmeden önce `npm run check` tüm ikonları denetler: 32 × 32 çerçeve, 2 px yuvarlak çizgiler, yalnızca `currentColor`, kenardan en az 2 px içeride kalan çizim, her ikon için arama kelimeleri, bu dosyadaki sayılar ve başka bir ikona çok benzeyen ikonlar. GitHub bunu her gönderimde ve çekme isteğinde çalıştırır, web sitesi de yalnızca denetim geçerse yayımlanır. Bilerek birbirine benzeyen ikonlar [`scripts/similar-ok.txt`](scripts/similar-ok.txt) dosyasında.

## Lisans

[MIT](LICENSE). İkonları ticari işler dahil her yerde kullanabilirsin. İkon dosyalarının kendisini paylaşırsan lisans metnini de yanına ekle.

Web sitesinde kullanılan [Public Sans](https://github.com/uswds/public-sans) yazı tipinin kendi [açık lisansı](site/fonts/OFL.txt) var.
