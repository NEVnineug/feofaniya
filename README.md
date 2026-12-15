# ЖК «Феофанія City» — новий сайт

Статичний багатосторінковий сайт для ЖК «Феофанія City» (KSM-GROUP). Він генерується з шаблонів Jinja2.
Увесь контент узятий з оригінального сайту ksm-feofaniya.city: тексти, ціни, умови, новини та хід будівництва.

## Структура

| Сторінка | Файл | Стара адреса |
|---|---|---|
| Головна | `index.html` | `/ua/` |
| Квартири | `kvartyry.html` | `/ua/kvartiry/` |
| Умови покупки | `umovy.html` | `/ua/umovi/` |
| Хід будівництва | `budivnytstvo.html` | `/ua/hidbud/` |
| Новини | `novyny.html` | `/ua/news/` |
| Новина | `novyny/{id}.html` | `/ua/news/{id}/` |
| Контакти | `kontakty.html` | (на старому сайті — блок на головній) |
| Політика cookies | `cookies.html` | `/ua/cookies` |
| 404 | `404.html` | — |

Під час заміни старого сайту варто налаштувати 301-редиректи зі старих адрес на нові (таблиця вище).

## Збірка

```bash
pip install jinja2 pillow
python3 src/build.py
```

- `src/templates/` — шаблони: `base.html`, `macros.html`, `pages/`, `partials/`.
- `src/data/` — новини та місяці будівництва (`content.json`), карта зображень (`manifest.json`), текст політики cookies.
- `assets/css/main.css`, `assets/js/main.js` — вихідні файли. Збірка мінімізує їх у `site.min.css` / `site.min.js` через `npx esbuild`; якщо esbuild недоступний, файли просто копіюються.
- Змінні середовища: `SITE_URL` (canonical, sitemap; типово `https://ksm-feofaniya.city/`) і `BASE_PATH` (корінь для сторінки 404; типово `/`).

Превʼю на GitHub Pages збирає `.github/workflows/static.yml` після кожного пушу в гілку. Сайт працює з підшляху `/<repo>/`, тому workflow перед публікацією перерендерює лише `404.html`: `BASE_PATH=/<repo>/ python src/build.py --only-404`. Решта сторінок використовує відносні посилання й працює без змін.

Локальний перегляд:

```bash
python3 -m http.server 8000
```

## Форми та аналітика

- Усі форми (герой, модальні вікна, квіз, підбір, контакти) надсилають заявку GET-запитом на ендпоінт оригінального сайту `/applications/_ajax/call_back.php`. Передаються ті самі параметри: `name`, `tel`, `email`, `forma_name`, `type`, `url`, `utm_*`.
- Ендпоінт і прод-домени задаються в `window.FEO_CONFIG` (`src/templates/base.html`).
- На будь-якому іншому домені (локально, превʼю) форми працюють у **режимі перегляду**: показують успіх і пишуть payload у `console.info`, нічого не надсилаючи.
- GA4 (`G-XD1KQXXQ6W`) і GTM (`GTM-PXP4JMRL`) підключаються лише на прод-домені. Після успішної заявки в `dataLayer` пушиться подія `formSubmission`.
