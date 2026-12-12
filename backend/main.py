import os
from contextlib import contextmanager
from typing import Optional

import psycopg2
import psycopg2.extras
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL is not set. Copy .env.example to .env and fill it in.")

app = FastAPI(title="Our Favourite Movies API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)


@contextmanager
def get_cursor():
    conn = psycopg2.connect(DATABASE_URL)
    try:
        with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
            yield cur
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


@app.on_event("startup")
def create_table():
    with get_cursor() as cur:
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS movies (
                id SERIAL PRIMARY KEY,
                added_by TEXT NOT NULL CHECK (added_by IN ('person1', 'person2')),
                title TEXT NOT NULL,
                genre TEXT,
                year INTEGER,
                rating INTEGER CHECK (rating BETWEEN 1 AND 5),
                notes TEXT,
                created_at TIMESTAMPTZ DEFAULT NOW()
            );
            """
        )


class MovieIn(BaseModel):
    added_by: str = Field(..., pattern="^(person1|person2)$")
    title: str = Field(..., min_length=1, max_length=200)
    genre: Optional[str] = None
    year: Optional[int] = Field(None, ge=1880, le=2100)
    rating: Optional[int] = Field(None, ge=1, le=5)
    notes: Optional[str] = None


FIELDS = "id, added_by, title, genre, year, rating, notes, created_at"


@app.get("/")
def health():
    return {"status": "ok"}


@app.get("/movies")
def list_movies(added_by: Optional[str] = None):
    with get_cursor() as cur:
        if added_by:
            cur.execute(f"SELECT {FIELDS} FROM movies WHERE added_by = %s ORDER BY created_at DESC", (added_by,))
        else:
            cur.execute(f"SELECT {FIELDS} FROM movies ORDER BY created_at DESC")
        return cur.fetchall()


@app.get("/movies/{movie_id}")
def get_movie(movie_id: int):
    with get_cursor() as cur:
        cur.execute(f"SELECT {FIELDS} FROM movies WHERE id = %s", (movie_id,))
        row = cur.fetchone()
    if not row:
        raise HTTPException(404, "Movie not found")
    return row


@app.post("/movies", status_code=201)
def create_movie(movie: MovieIn):
    with get_cursor() as cur:
        cur.execute(
            f"""INSERT INTO movies (added_by, title, genre, year, rating, notes)
                VALUES (%s, %s, %s, %s, %s, %s) RETURNING {FIELDS}""",
            (movie.added_by, movie.title, movie.genre, movie.year, movie.rating, movie.notes),
        )
        return cur.fetchone()


@app.put("/movies/{movie_id}")
def update_movie(movie_id: int, movie: MovieIn):
    with get_cursor() as cur:
        cur.execute(
            f"""UPDATE movies SET added_by=%s, title=%s, genre=%s, year=%s, rating=%s, notes=%s
                WHERE id=%s RETURNING {FIELDS}""",
            (movie.added_by, movie.title, movie.genre, movie.year, movie.rating, movie.notes, movie_id),
        )
        row = cur.fetchone()
    if not row:
        raise HTTPException(404, "Movie not found")
    return row


@app.delete("/movies/{movie_id}")
def delete_movie(movie_id: int):
    with get_cursor() as cur:
        cur.execute("DELETE FROM movies WHERE id = %s RETURNING id", (movie_id,))
        row = cur.fetchone()
    if not row:
        raise HTTPException(404, "Movie not found")
    return {"deleted": movie_id}
