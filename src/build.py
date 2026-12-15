#!/usr/bin/env python3
"""Static site generator for ЖК «Феофанія City».

Usage:  python3 src/build.py            (outputs HTML into the repository root)
        python3 src/build.py --only-404 (re-renders 404.html only, e.g. for a sub-path deploy)
Env:    SITE_URL   absolute site URL used for canonical/OG/sitemap (default https://ksm-feofaniya.city/)
        BASE_PATH  absolute path prefix used only by 404.html (default /)
"""
import json, os, re, html, datetime, shutil, subprocess, sys
from jinja2 import Environment, FileSystemLoader, select_autoescape

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.dirname(HERE)
DATA = os.path.join(HERE, 'data')
SITE_URL = os.environ.get('SITE_URL', 'https://ksm-feofaniya.city/')
BASE_PATH = os.environ.get('BASE_PATH', '/')
ONLY_404 = '--only-404' in sys.argv

content = json.load(open(os.path.join(DATA, 'content.json'), encoding='utf-8'))
manifest = json.load(open(os.path.join(DATA, 'manifest.json'), encoding='utf-8'))

site = dict(
    url=SITE_URL, version=datetime.date.today().strftime('%Y%m%d'),
    phone='(044) 334-45-45', phone_tel='+380443344545',
    phone2='(044) 355-55-53', phone2_tel='+380443555553',
    email='ksmfeofaniya.city.sale@gmail.com',
    address='м. Київ, вул. Академіка Заболотного, 152',
    sales_address='м. Київ, вул. Метрологічна, 19а',
    maps_link='https://www.google.com/maps/place/%D1%83%D0%BB.+%D0%90%D0%BA%D0%B0%D0%B4%D0%B5%D0%BC%D0%B8%D0%BA%D0%B0+%D0%97%D0%B0%D0%B1%D0%BE%D0%BB%D0%BE%D1%82%D0%BD%D0%BE%D0%B3%D0%BE,+152,+%D0%9A%D0%B8%D0%B5%D0%B2,+02000/@50.3543928,30.4825367,17z',
    instagram='https://www.instagram.com/feofaniyacity/',
    facebook='https://www.facebook.com/FeofaniyaCity/',
)

nav = [
    dict(id='about', label='Про комплекс', href='index.html#about'),
    dict(id='flats', label='Квартири', href='kvartyry.html'),
    dict(id='terms', label='Умови покупки', href='umovy.html'),
    dict(id='progress', label='Хід будівництва', href='budivnytstvo.html'),
    dict(id='news', label='Новини', href='novyny.html'),
    dict(id='contacts', label='Контакти', href='kontakty.html'),
]

# ---- content taken from the original site ----
advantages = [
    dict(title='Новий квартал завтрашнього дня', text='Панорамні квартири в серці паркової Феофанії', img='quarter-dusk'),
    dict(title='Міське середовище нового формату', text='Новий вимір життя — в гармонії сучасного та природи', img='promenade'),
    dict(title='Власний парк', text='До власного парку не треба їхати — достатньо просто вийти з будинку', img='park'),
    dict(title='Квартал преміального рівня', text='Висока якість у кожній деталі', img='premium'),
    dict(title='Квартири особливих форматів', text='Квартири, які підкреслять ваш статус', img='formats'),
    dict(title='Інфраструктура в європейському стилі', text='Все, що потрібно і важливо, — у будинку чи поруч з ним', img='infra'),
    dict(title='Життя на природі', text='Справжній зелений оазис посеред мегаполісу', img='nature'),
    dict(title='Закриті безпечні двори', text='Безпека — один з пріоритетів комплексу', img='yards'),
    dict(title='Вхідні групи', text='Для особливого життя в особливому місті', img='entrance'),
    dict(title='Паркінг', text='Для комфорту та безпеки запроєктовано паркінг у стилобаті будинків №1, 3, 4, 5 та багаторівневий наземний паркінг.', img='parking'),
]

flats = [
    dict(type='1л', area='26,52', cat='1', kind='Смарт · 1 кімната', img='1l', offer='Сучасне планування. Готові квартири від 1,8 млн грн за програмою єОселя.', tags=['Готова', 'єОселя']),
    dict(type='1н1', area='36,90', cat='1', kind='1-кімнатна', img='1n1', offer='1-кімнатна від 2,56 млн грн. Будинок №1 введено. 50/50 на 12 місяців або єОселя.', tags=['Будинок №1', '50/50 на 12 міс.', 'єОселя']),
    dict(type='1д2', area='35,55', cat='1', kind='1-кімнатна', img='1d2', offer='Від 65 500 грн/м². Розстрочка на 24 місяці від KSM-GROUP.', tags=['Розстрочка 24 міс.']),
    dict(type='2д3', area='56,92', cat='2', kind='2-кімнатна', img='2d3', offer='Панорама на Голосієво. 65 500 грн/м². Поруч з променадом.', tags=['Панорама', 'Біля променаду']),
    dict(type='2г1', area='61,01', cat='2', kind='2-кімнатна', img='2g1', offer='Простора 2-кімнатна за 4,24 млн грн. 70/30 без здорожчання на 18 місяців. Будинок введено.', tags=['Будинок введено', '70/30 на 18 міс.']),
    dict(type='2ж3', area='72,68', cat='2', kind='2-кімнатна', img='2zh3', offer='Родинна квартира за 65 000 грн/м². Розстрочка на 24 місяці.', tags=['Розстрочка 24 міс.']),
    dict(type='3в*', area='94,52', cat='level', kind='Дворівнева', img='3v', offer='Будь в центрі подій. Дворівнева квартира з виходом на променад.', tags=['2 рівні', 'На променад']),
    dict(type='3ж*', area='77,43', cat='level', kind='Дворівнева', img='3zh', offer='Панорама на Голосієво. Розтермінування на 6 місяців 50/50.', tags=['2 рівні', '50/50 на 6 міс.']),
    dict(type='3л*', area='93,60', cat='level', kind='Дворівнева', img='3l', offer='69 000 грн/м². Дворівнева квартира з терасою та каміном.', tags=['2 рівні', 'Тераса', 'Камін']),
]

projects = [
    dict(name='ЖК Дніпровський', caption='dniprovsky.kiev.ua', url='https://dniprovsky.kiev.ua/', img='dev-dniprovskyi'),
    dict(name='Дарницький міст', caption='м. Київ', url=None, img='dev-darnytskyi'),
    dict(name='ЖК Авеню 42', caption='avenu42.kiev.ua', url='https://avenu42.kiev.ua/', img='dev-avenue'),
    dict(name='ЖК Кришталеві джерела', caption='dzerela.kiev.ua', url='https://dzerela.kiev.ua/', img='dev-dzherela'),
]

# status per house — summarised from the latest construction report (November 2026)
houses = [
    dict(no=1, done=True, status='Введено в експлуатацію', text='Будинок введено в експлуатацію та присвоєно поштову адресу: вул. Святоджерельна, 19.'),
    dict(no=2, done=False, status='Благоустрій', text='Благоустрій прибудинкової території та комунікації, тривають внутрішні роботи.'),
    dict(no=3, done=False, status='Фасад і паркінг', text='Завершуються фасадні роботи, благоустрій на стилобаті, облаштування підземного паркінгу.'),
    dict(no=4, done=False, status='Монолітні роботи', text='Бетонування поверхів, мурування та скління по секціях 1–9, армування підлоги паркінгу.'),
    dict(no=7, done=False, status='Благоустрій', text='Бруківка на тротуарі, озеленення, підведення комунікацій, внутрішні роботи. Старт продажу секції 2.'),
]

faq = [
    dict(q='Чи можна купити квартиру за програмою єОселя?', a='Так. Будинок №1 акредитовано для участі в державній програмі іпотечного кредитування «єОселя» від будь-якого банку. Умови — кредит на 20 років під 3% та 7%, перший внесок від 20%. Кредитують ПРИВАТ, ОЩАДБАНК, SENSE BANK та інші.'),
    dict(q='Чи є в продажу готові квартири?', a='Так. Будинок №1 введено в експлуатацію та присвоєно поштову адресу: м. Київ, вул. Святоджерельна, 19. У продажу готові квартири з документами: смарт від 1,8 млн грн, 1-кімнатні від 2,5 млн грн, дворівневі від 2,7 млн грн.'),
    dict(q='Які умови розстрочки від забудовника?', a='Діють програми «12», «18» та «24»: перший внесок 50% (або 70% для акційної програми «18»), залишок сплачується протягом 12, 18 або 24 місяців. Програми «12» та акційна «18» (70/30) — за ціною 100% оплати. <a href="umovy.html#installment" style="text-decoration:underline">Детальніше про умови</a>'),
    dict(q='Як оформлюється купівля квартири?', a='Продаж квартир здійснюється за Договором переуступки прав учасника фонду фінансування будівництва, створеного ТОВ «ФК СІСТЕМІНВЕСТ». Детальніше про процес придбання розповість менеджер відділу продажу.'),
    dict(q='Чи передбачено паркінг?', a='Так. Для комфорту та безпеки запроєктовано паркінг у стилобаті будинків №1, 3, 4, 5 та багаторівневий наземний паркінг. Також у продажу є паркомісця, комори та комерційні приміщення.'),
    dict(q='Де знаходиться відділ продажу і який графік роботи?', a='Центральний відділ продажу: м. Київ, вул. Метрологічна, 19а. Пн–Пт: 9:00–18:00, Сб–Нд: 10:00–17:00. Телефон: (044) 334-45-45.'),
]

# ---- assets: concatenate + minify (esbuild via npx when available) ----
def build_assets():
    A = os.path.join(OUT, 'assets')
    css_src = open(os.path.join(A, 'css/fonts.css'), encoding='utf-8').read() + '\n' + open(os.path.join(A, 'css/main.css'), encoding='utf-8').read()
    open(os.path.join(A, 'css/site.css'), 'w', encoding='utf-8').write(css_src)
    def minify(src, dst, loader):
        try:
            subprocess.run(['npx', '-y', 'esbuild@0.24', src, '--minify', f'--outfile={dst}', '--log-level=error'] + (['--target=es2017'] if loader == 'js' else []), check=True, timeout=120)
        except Exception as e:
            print('esbuild unavailable, copying unminified:', e); shutil.copy(src, dst)
    minify(os.path.join(A, 'css/site.css'), os.path.join(A, 'css/site.min.css'), 'css')
    minify(os.path.join(A, 'js/main.js'), os.path.join(A, 'js/site.min.js'), 'js')
    os.remove(os.path.join(A, 'css/site.css'))
if not ONLY_404:
    build_assets()

# ---- news ----
def iso(d):
    dd, mm, yy = d.split('.')
    return f'{yy}-{mm}-{dd}'

news = content['news']
for n in news:
    n['iso'] = iso(n['date'])
    n['img'] = manifest['news'].get(n['id'])
    b = n['body']
    b = re.sub(r'^(\s*<br>)+|(<br>\s*)+$', '', b)
    if not b.startswith('<p') and not b.startswith('<ul'):
        b = '<p>' + re.sub(r'(?:\s*<br>\s*)+', '</p><p>', b) + '</p>'
    n['body'] = b
years = sorted({n['date'][-4:] for n in news}, reverse=True)

months = content['months']
hb = {str(k): v for k, v in manifest['hb'].items()}

# ---- cookies ----
raw = open(os.path.join(DATA, 'cookies.html'), encoding='utf-8').read()
parts = [p.strip() for p in re.split(r'\s*<br>\s*', raw) if p.strip()]
ck = []
for p in parts:
    plain = re.sub('<[^>]+>', '', p)
    if len(plain) < 90 and plain.count('.') <= 1 and not plain.startswith(('Дізнаватись', 'Запитувати', 'Визначити', 'Вимагати')):
        ck.append(f'<h2 class="h4" style="margin-top:1.6em">{p}</h2>')
    else:
        ck.append(f'<p>{p}</p>')
cookies = '\n'.join(ck)

# ---- schema.org ----
org_schema = json.dumps({
    "@context": "https://schema.org", "@type": "ApartmentComplex", "name": "ЖК Феофанія City",
    "description": "Житловий комплекс у Голосіївському районі Києва, поруч з ландшафтним парком Феофанія. Девелопер KSM-GROUP.",
    "url": SITE_URL, "telephone": "+380443344545", "email": site['email'],
    "image": SITE_URL + "assets/img/hero-1280.webp",
    "address": {"@type": "PostalAddress", "streetAddress": "вул. Академіка Заболотного, 152", "addressLocality": "Київ", "addressCountry": "UA"},
    "geo": {"@type": "GeoCoordinates", "latitude": 50.3543894, "longitude": 30.4847254},
    "sameAs": [site['instagram'], site['facebook']],
}, ensure_ascii=False)

env = Environment(loader=FileSystemLoader(os.path.join(HERE, 'templates')), autoescape=select_autoescape(['html']), trim_blocks=True, lstrip_blocks=True)
common = dict(site=site, nav=nav, manifest=manifest, advantages=advantages, flats=flats, projects=projects,
              houses=houses, faq=faq, news=news, years=years, months=months, hb=hb, cookies=cookies)

def render(tpl, out, page, root='', **extra):
    ctx = dict(common, page=page, root=root, **extra)
    html_out = env.get_template(tpl).render(**ctx)
    html_out = re.sub(r'\n\s*\n+', '\n', html_out)
    path = os.path.join(OUT, out)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, 'w', encoding='utf-8').write(html_out)
    return out

pages = []
P = lambda **k: dict(dict(light_header=False, og_image=None, og_title=None), **k)
render('pages/404.html', '404.html', P(id='404', nav='', path='404.html', title='Сторінку не знайдено — ЖК Феофанія City', description='Сторінку не знайдено.'), root=BASE_PATH)
if ONLY_404:
    print('Built 404.html with BASE_PATH', BASE_PATH); sys.exit(0)
pages.append(render('pages/index.html', 'index.html', P(id='home', nav='', path='', title='ЖК Феофанія City — квартири біля парку Феофанія в Києві від KSM-GROUP',
    description='Квартири в ЖК «Феофанія City» у Голосіївському районі Києва поруч з парком Феофанія. Будинок №1 введено в експлуатацію: готові квартири від 1,8 млн грн, єОселя, розстрочка до 24 місяців.'), schema=org_schema))
pages.append(render('pages/kvartyry.html', 'kvartyry.html', P(id='flats', nav='flats', path='kvartyry.html', title='Вибір квартир і планування — ЖК Феофанія City',
    description='Планування квартир у ЖК «Феофанія City»: смарти, 1- та 2-кімнатні, дворівневі квартири з терасою. Ціна від 54 900 грн/м². Підбір 3–4 варіантів за 15 хвилин.', og_image='houses-front-1280.webp')))
pages.append(render('pages/umovy.html', 'umovy.html', P(id='terms', nav='terms', path='umovy.html', title='Умови придбання: розстрочка, єОселя, кредит — ЖК Феофанія City',
    description='Умови купівлі квартири в ЖК «Феофанія City»: 100% оплата, розстрочка від забудовника до 24 місяців, державна програма єОселя під 3% та 7%, кредит OTP банку. Калькулятор розстрочки.')))
pages.append(render('pages/budivnytstvo.html', 'budivnytstvo.html', P(id='progress', nav='progress', path='budivnytstvo.html', title='Хід будівництва — ЖК Феофанія City',
    description='Щомісячні фотозвіти з будівельного майданчика ЖК «Феофанія City». Будинок №1 введено в експлуатацію.', og_image='complex-street-1920.webp')))
pages.append(render('pages/novyny.html', 'novyny.html', P(id='news', nav='news', path='novyny.html', title='Новини та акції — ЖК Феофанія City',
    description='Новини ЖК «Феофанія City»: акції та знижки, старт продажу, звіти з будівництва, події комплексу.')))
pages.append(render('pages/kontakty.html', 'kontakty.html', P(id='contacts', nav='contacts', path='kontakty.html', title='Контакти відділу продажу — ЖК Феофанія City',
    description='Відділ продажу ЖК «Феофанія City»: м. Київ, вул. Метрологічна, 19а. Телефон (044) 334-45-45. Пн–Пт 9:00–18:00, Сб–Нд 10:00–17:00.')))
pages.append(render('pages/cookies.html', 'cookies.html', P(id='cookies', nav='', path='cookies.html', title='Політика cookies — ЖК Феофанія City',
    description='Політика використання файлів cookie та обробки персональних даних на сайті ЖК «Феофанія City».')))

for i, n in enumerate(news):
    others = [o for o in news if o['id'] != n['id']][:4]
    plain = re.sub(r'\s+', ' ', html.unescape(re.sub('<[^>]+>', ' ', n['body']))).strip()
    desc = (n['anons'] or plain)[:200]
    art_schema = json.dumps({"@context": "https://schema.org", "@type": "NewsArticle", "headline": n['title'], "datePublished": n['iso'],
        "image": [SITE_URL + 'assets/img/news/' + n['img']['f']] if n['img'] else [], "publisher": {"@type": "Organization", "name": "KSM-GROUP"}}, ensure_ascii=False)
    pages.append(render('pages/article.html', f'novyny/{n["id"]}.html', P(id='article', nav='news', path=f'novyny/{n["id"]}.html', title=f'{n["title"]} — ЖК Феофанія City',
        description=desc, og_image=('news/' + n['img']['f']) if n['img'] else None), root='../', n=n, others=others,
        next=news[i + 1] if i + 1 < len(news) else None, schema=art_schema))

# sitemap + robots + manifest
today = datetime.date.today().isoformat()
sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
for p in pages:
    loc = SITE_URL + ('' if p == 'index.html' else p)
    sm.append(f'  <url><loc>{loc}</loc><lastmod>{today}</lastmod></url>')
sm.append('</urlset>')
open(os.path.join(OUT, 'sitemap.xml'), 'w').write('\n'.join(sm) + '\n')
open(os.path.join(OUT, 'robots.txt'), 'w').write(f'User-agent: *\nAllow: /\nSitemap: {SITE_URL}sitemap.xml\n')
json.dump({"name": "ЖК Феофанія City", "short_name": "Феофанія City", "start_url": "./index.html", "display": "standalone",
           "background_color": "#112d43", "theme_color": "#112d43",
           "icons": [{"src": "assets/img/icon-192.png", "sizes": "192x192", "type": "image/png"}]},
          open(os.path.join(OUT, 'site.webmanifest'), 'w'), ensure_ascii=False)
print(f'Built {len(pages) + 1} pages')
