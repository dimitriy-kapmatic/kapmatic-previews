# Stock photo bank

Photos the preview templates use, by business type: `yoga/`, `pilates/`, `dance/` (also gymnastics), `gym/` (also martial arts, CrossFit), `spa/` (also med spa, massage, salon), `tattoo/`. Eight per type. Each has a 1600 px original and an 800 px `-sm` copy.

- **Source and license:** Unsplash, free-license photos only (Unsplash+ excluded), under the Unsplash License (https://unsplash.com/license): free commercial use, no attribution required. `manifest.json` records each photo's photographer and original URL. Downloaded 2026-11-02.
- **How they're used:** `build.py` picks a hero photo and 3 gallery photos per lead from that lead's type, by lead id, so neighbors differ and no AI is involved. A full-path `site.json` may name specific ones with `"images": {"hero": "spa/spa-03.jpg", "gallery": [...]}`, or turn them off with `"images": "none"`.
- **Honesty:** every photo shows a "Stock photo" tag, and the gallery says "Stock photos for this preview. Your own photos go here." Never present them as the business's own studio, staff or work. Never use the business's own photos or logo.
- **Adding photos:** add the files (1600 px and `-sm` 800 px), add a manifest entry with photographer and URL, and look at them before committing. A type needs at least 4 photos, or its previews show no photos.
