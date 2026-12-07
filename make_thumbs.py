"""Make light WebP thumbnails for the gallery cards.

For every work in data/artworks.json this script:
  1. saves a small WebP copy to assets/images/thumbs/
  2. writes "thumbnail", "width" and "height" into the JSON

Run it after you add new pictures:  python make_thumbs.py
First time only:  pip install pillow
"""
import json
import os
import shutil

from PIL import Image, ImageOps

THUMB_WIDTH = 800   # width of the card image in pixels
QUALITY = 80        # WebP quality, 1-100

root = os.path.dirname(os.path.abspath(__file__))
json_path = os.path.join(root, 'data', 'artworks.json')
thumbs_dir = os.path.join(root, 'assets', 'images', 'thumbs')
os.makedirs(thumbs_dir, exist_ok=True)

# Keep a backup copy of the JSON, just in case
shutil.copy(json_path, json_path.replace('.json', '.backup.json'))

with open(json_path, encoding='utf-8') as f:
    works = json.load(f)

for w in works:
    src = os.path.join(root, w.get('image', ''))
    if not os.path.isfile(src):
        print('Файл не найден:', w.get('image'))
        continue
    try:
        im = ImageOps.exif_transpose(Image.open(src))  # respect photo rotation
    except Exception:
        print('Пропускаю (не растровая картинка):', w['image'])
        continue
    if im.mode not in ('RGB', 'RGBA'):
        im = im.convert('RGB')
    w['width'], w['height'] = im.size
    if im.width > THUMB_WIDTH:
        im = im.resize((THUMB_WIDTH, round(im.height * THUMB_WIDTH / im.width)), Image.LANCZOS)
    name = os.path.splitext(os.path.basename(w['image']))[0] + '.webp'
    im.save(os.path.join(thumbs_dir, name), 'WEBP', quality=QUALITY)
    w['thumbnail'] = 'assets/images/thumbs/' + name
    print('Готово:', w['image'])

with open(json_path, 'w', encoding='utf-8') as f:
    json.dump(works, f, ensure_ascii=False, indent=2)
print('artworks.json обновлён.')
