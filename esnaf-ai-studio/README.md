# Esnaf AI Studio

Çerkezköy'deki esnafı bulan, araştıran, sektöre ve pakete özel web sitesi demosu hazırlayan, WhatsApp görüşmelerini ve satışları takip eden kişisel ajans paneli. Online ödeme yoktur; ödemeler IBAN ile alınır ve durumu elle işaretlenir.

## Kurulum

1. **Supabase projesi açın.** SQL Editor'de `supabase/migrations/20261229000001_init.sql` dosyasının tamamını bir kez çalıştırın.
2. Authentication → Sign In / Providers bölümünden **Allow new users to sign up** seçeneğini kapatın. Hesabınız ilk kurulum ekranından açılır.
3. `.env.example` dosyasını `.env` olarak kopyalayıp doldurun:

| Değişken | Nereden |
|---|---|
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` | Supabase → Project Settings → API |
| `APP_ENCRYPTION_KEY` | `openssl rand -hex 32`. Kaybederseniz API anahtarlarını yeniden girmeniz gerekir |
| `SETUP_CODE` | Kendi belirlediğiniz kod; ilk hesabı yalnızca bunu bilen açabilir |
| `PUBLIC_URL` | Sitenin internet adresi. Müşteriye giden demo bağlantıları bununla oluşur |

4. `npm ci && npm run build && npm start`, ardından `http://127.0.0.1:8787`.

Geliştirme: `npm run dev`. İnternete açmak için `render.yaml` hazırdır (Render → New → Blueprint, dosya yolu `esnaf-ai-studio/render.yaml`).

## API anahtarları

Hepsi panelde **API Ayarları** bölümünden girilir, sunucuda AES-256-GCM ile şifrelenir ve tarayıcıya geri gönderilmez.

- **Google Places API (New):** esnaf keşfi için gerekir. Anahtar yoksa arama çalışmaz; uydurma sonuç gösterilmez. İşletmeleri elle de ekleyebilirsiniz.
- **Anthropic:** araştırma, işletmeye özel tasarım, mesaj ve serbest soru için. Anahtar yoksa demolar 48 hazır sektör tasarımıyla üretilir.
- **Pexels:** demolara ek gerçek fotoğraf aramak için, ücretsiz.
- **WhatsApp Business Platform:** isteğe bağlı. Webhook adresi ve doğrulama kodu, anahtar kaydedilince aynı ekranda çıkar.

## Bilmeniz gereken kurallar

- **Google verisi:** Google Maps Platform koşulları işletme adı, telefon, puan gibi bilgilerin süresiz saklanmasına izin vermez; yalnızca yer kimliği süresiz tutulabilir. Panel 30 gün dolmadan yenileme uyarısı verir, ancak müşteriye dönüşen işletmenin bilgilerini kendisinden alıp elle kaydedin.
- **Ticari ileti:** Tacir ve esnafa önceden onay almadan ileti gönderilebilen durumlar vardır, ancak reddetme hakkı ve İYS yükümlülükleri sürer. Panel toplu gönderim yapmaz, her mesaj sizin onayınızla çıkar, RET diyene mesajı engeller ve API ile gönderimde izin kaydı ister. Kendi durumunuz için bir hukukçuya danışın.
- **Yayına alma:** Müşteri onayı kaydı ve gerçek içerik olmadan site yayınlanmaz. Alan adı satın alınmaz; siz alıp sunucuya yönlendirir ve sunucu sağlayıcınıza özel alan adı olarak eklersiniz.

## Yapı

| Klasör | İçerik |
|---|---|
| `src/` | Yönetim paneli (React, Tailwind) |
| `server/` | API, demo sunumu, entegrasyonlar (Hono) |
| `engine/` | Site motoru: 16 sektör × 3 paket, paket sınırları, randevu ve müşteri paneli |
| `public-site/` | Üretilen sitelerin stil, betik ve fotoğrafları (Unsplash ve Pexels) |
| `supabase/migrations/` | Tablolar, RLS kuralları ve iş kuralları |

## Testler

```bash
npm test                    # birim testleri
npm run supabase:local      # Docker ile yerel Supabase, .env.local-supabase üretir
npm run test:integration    # sunucu 8787'de açıkken
```

Uçtan uca test yerel veritabanını sıfırlar ve dış servisleri taklit eder:

```bash
PORT=8790 PUBLIC_URL=http://127.0.0.1:8790 node --env-file=.env.local-supabase --import tsx --import ./tests/e2e/sahte-servisler.mjs server/index.ts &
PLAYWRIGHT=/yol/node_modules/playwright node --env-file=.env.local-supabase tests/e2e/panel.mjs
node --env-file=.env.local-supabase tests/e2e/whatsapp.mjs
```
