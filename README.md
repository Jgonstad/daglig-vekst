# 🌱 Daglig Vekst

Et stilig habit-tracker dashboard bygget med Flask og SQLite.

## Funksjoner
- ✅ **Kjernemål** – absolutte daglige mål (skritt, trening, læring, rydding)
- 🎯 **Valgfrie mål** – Anki, søvn, vann, skjermtid
- 📊 **Statistikk** – daglig, ukentlig (søylediagram) og månedlig (heatmap)
- 🔥 **Streak-teller** – motiverer til å holde streak gående
- 💾 **SQLite** – all data lagres lokalt

## Kom i gang

```bash
# 1. Installer avhengigheter
pip install -r requirements.txt

# 2. Start appen
python app.py

# 3. Åpne i nettleseren
# http://localhost:5000
```

## Prosjektstruktur

```
daglig-vekst/
├── app.py              # Flask-ruter og API
├── database.py         # SQLite-oppsett
├── requirements.txt
├── data.db             # Opprettes automatisk
├── templates/
│   └── index.html
└── static/
    ├── css/style.css
    └── js/
        ├── goals.js    # Mål-definisjon og kortrendring
        ├── stats.js    # Daglig / ukentlig / månedlig statistikk
        └── main.js     # Init og sammensying
```

## Deploy (Render / Railway)

1. Push til GitHub
2. Koble til Render.com eller Railway.app
3. Set build command: `pip install -r requirements.txt`
4. Set start command: `gunicorn app:app`
5. Add `gunicorn` to requirements.txt
