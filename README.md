# 🎬 Our Favourite Movies

A small app for a couple to keep their favourite movies. Each person adds their own picks, and both can create, view, edit and delete movies.

- **backend/**: FastAPI + PostgreSQL (Supabase)
- **frontend/**: plain HTML, CSS and JavaScript

```
couple-movies/
├── backend/
│   ├── main.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── script.js
└── README.md
```

---

## 1. Get your Supabase connection string

1. Open your Supabase project.
2. Go to **Project Settings → Database → Connection string → URI**.
3. Copy it and replace `[YOUR-PASSWORD]` with your database password.
   (If the direct connection doesn't work on your network, use the **Session pooler** string.)

The `movies` table is **created automatically** the first time the backend starts. You don't need to run any SQL.

---

## 2. Run the backend

```bash
cd backend

# create a virtual environment
python -m venv venv

# activate it
# Windows (PowerShell / CMD):
venv\Scripts\activate
# macOS / Linux:
source venv/bin/activate

# install the requirements
pip install -r requirements.txt

# create your .env file
# Windows:
copy .env.example .env
# macOS / Linux:
cp .env.example .env
# then open .env and paste your Supabase DATABASE_URL

# start the server
uvicorn main:app --reload
```

The API runs at **http://127.0.0.1:8000**.
Interactive API docs are at **http://127.0.0.1:8000/docs**.

---

## 3. Run the frontend

Open a second terminal:

```bash
cd frontend
python -m http.server 5500
```

Then open **http://localhost:5500** in your browser.
(You can also just double-click `index.html`.)

If your backend is on a different URL, change `API_URL` at the top of `frontend/script.js`.

---

## API endpoints

| Method | Endpoint | What it does |
|--------|----------|--------------|
| GET | `/movies` | List all movies (`?added_by=person1` or `person2` to filter) |
| GET | `/movies/{id}` | Get one movie |
| POST | `/movies` | Add a movie |
| PUT | `/movies/{id}` | Update a movie |
| DELETE | `/movies/{id}` | Delete a movie |

Example body for POST / PUT:

```json
{
  "added_by": "person1",
  "title": "Interstellar",
  "genre": "Sci-Fi",
  "year": 2014,
  "rating": 5,
  "notes": "Cried every time."
}
```

## Tips

- Type your names into the two boxes at the top of the page. They're saved in your browser.
- Click the stars to rate a movie. Click the same star again to clear the rating.
- Use the filter chips to see everyone's movies or just one person's.
