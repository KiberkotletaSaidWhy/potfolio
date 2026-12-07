# Что нового в этом обновлении
Замените index.html, assets/styles/style.css, scripts/main.js. Папку data/ и свои картинки не трогайте.

## Главная работа на первом экране
В data/artworks.json добавьте нужной работе поле "featured": true. Если не добавить, покажется первая в списке.

## Лёгкие картинки для карточек
1. Один раз: pip install pillow
2. Каждый раз после добавления рисунков: python make_thumbs.py
Скрипт сам создаст WebP в assets/images/thumbs/ и впишет thumbnail, width, height в artworks.json
(старая версия файла сохранится как artworks.backup.json). Большая картинка грузится только в просмотрщике.

## Название вкладки и контакты (data/site.json)
"title": "Игорь Демидчук | Концепт-художник" - название вкладки.
Резюме добавьте в links: { "label": "Резюме (PDF)", "url": "assets/resume.pdf" } и положите файл в assets/.
