"""SQLite persistence layer for BriefReady Round 3."""

from __future__ import annotations

import json
import os
import sqlite3
import uuid
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterator

DEFAULT_DB_PATH = Path(__file__).resolve().parent / "briefready.db"


def _utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def get_db_path() -> Path:
    env_path = os.getenv("BRIEFREADY_DB_PATH", "").strip()
    if env_path:
        return Path(env_path)
    return DEFAULT_DB_PATH


@contextmanager
def get_connection() -> Iterator[sqlite3.Connection]:
    db_path = get_db_path()
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path), timeout=30.0, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA journal_mode = WAL;")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    """Create tables and indexes if they do not exist."""
    with get_connection() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS briefs (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                client_name TEXT,
                original_brief TEXT NOT NULL,
                latest_version INTEGER NOT NULL DEFAULT 1,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS brief_versions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                brief_id TEXT NOT NULL,
                version INTEGER NOT NULL,
                answers_json TEXT NOT NULL DEFAULT '{}',
                analysis_json TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (brief_id) REFERENCES briefs(id) ON DELETE CASCADE,
                UNIQUE (brief_id, version)
            );

            CREATE TABLE IF NOT EXISTS email_drafts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                brief_id TEXT NOT NULL,
                version INTEGER NOT NULL,
                subject TEXT NOT NULL DEFAULT '',
                body TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (brief_id) REFERENCES briefs(id) ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_briefs_updated_at
                ON briefs(updated_at DESC);

            CREATE INDEX IF NOT EXISTS idx_versions_brief_version
                ON brief_versions(brief_id, version DESC);

            CREATE INDEX IF NOT EXISTS idx_drafts_brief_version
                ON email_drafts(brief_id, version DESC);
            """
        )


def _derive_title(original_brief: str, analysis: dict[str, Any], client_name: str | None) -> str:
    for key in ("project_title", "title", "summary"):
        val = analysis.get(key)
        if isinstance(val, str) and val.strip():
            return val.strip()[:120]
    if client_name and client_name.strip():
        return f"Brief — {client_name.strip()[:80]}"
    first_line = next((line.strip() for line in original_brief.splitlines() if line.strip()), "Untitled Brief")
    return first_line[:120]


def create_brief_version(
    *,
    original_brief: str,
    analysis: dict[str, Any],
    brief_id: str | None = None,
    client_name: str | None = None,
    answers: dict[str, str] | None = None,
    email_draft: dict[str, str] | str | None = None,
) -> dict[str, Any]:
    now = _utc_now()
    answers_payload = answers or {}
    title = _derive_title(original_brief, analysis, client_name)

    with get_connection() as conn:
        if brief_id:
            row = conn.execute(
                "SELECT id, latest_version, client_name FROM briefs WHERE id = ?",
                (brief_id,),
            ).fetchone()
            if row is None:
                raise KeyError(f"Brief '{brief_id}' not found")
            next_version = int(row["latest_version"]) + 1
            resolved_client = client_name if client_name is not None else row["client_name"]
            conn.execute(
                """
                UPDATE briefs
                SET title = ?, client_name = ?, latest_version = ?, updated_at = ?
                WHERE id = ?
                """,
                (title, resolved_client, next_version, now, brief_id),
            )
        else:
            brief_id = str(uuid.uuid4())
            next_version = 1
            conn.execute(
                """
                INSERT INTO briefs (id, title, client_name, original_brief, latest_version, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (brief_id, title, client_name, original_brief, next_version, now, now),
            )

        analysis_with_meta = {
            **analysis,
            "brief_id": brief_id,
            "version": next_version,
            "version_label": f"v{next_version}",
        }

        conn.execute(
            """
            INSERT INTO brief_versions (brief_id, version, answers_json, analysis_json, created_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (
                brief_id,
                next_version,
                json.dumps(answers_payload, ensure_ascii=False),
                json.dumps(analysis_with_meta, ensure_ascii=False),
                now,
            ),
        )

        if email_draft is not None:
            if isinstance(email_draft, str):
                subject, body = "", email_draft
            else:
                subject = str(email_draft.get("subject", "") or "")
                body = str(email_draft.get("body", "") or "")
            if body.strip():
                conn.execute(
                    """
                    INSERT INTO email_drafts (brief_id, version, subject, body, created_at)
                    VALUES (?, ?, ?, ?, ?)
                    """,
                    (brief_id, next_version, subject, body, now),
                )

    return {
        "brief_id": brief_id,
        "title": title,
        "version": next_version,
        "version_label": f"v{next_version}",
        "created_at": now,
        "updated_at": now,
    }


def list_briefs(limit: int = 50, offset: int = 0) -> list[dict[str, Any]]:
    safe_limit = max(1, min(int(limit), 200))
    safe_offset = max(0, int(offset))

    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT
                b.id,
                b.title,
                b.client_name,
                b.latest_version,
                b.created_at,
                b.updated_at,
                (SELECT COUNT(*) FROM brief_versions bv WHERE bv.brief_id = b.id) AS version_count,
                (SELECT COUNT(*) FROM email_drafts ed WHERE ed.brief_id = b.id) AS draft_count
            FROM briefs b
            ORDER BY b.updated_at DESC
            LIMIT ? OFFSET ?
            """,
            (safe_limit, safe_offset),
        ).fetchall()

    return [
        {
            "id": r["id"],
            "title": r["title"],
            "client_name": r["client_name"],
            "latest_version": r["latest_version"],
            "version_label": f"v{r['latest_version']}",
            "version_count": r["version_count"],
            "draft_count": r["draft_count"],
            "created_at": r["created_at"],
            "updated_at": r["updated_at"],
        }
        for r in rows
    ]


def get_brief(brief_id: str) -> dict[str, Any] | None:
    with get_connection() as conn:
        brief_row = conn.execute(
            """
            SELECT id, title, client_name, original_brief, latest_version, created_at, updated_at
            FROM briefs
            WHERE id = ?
            """,
            (brief_id,),
        ).fetchone()
        if brief_row is None:
            return None

        version_rows = conn.execute(
            """
            SELECT id, version, answers_json, analysis_json, created_at
            FROM brief_versions
            WHERE brief_id = ?
            ORDER BY version ASC
            """,
            (brief_id,),
        ).fetchall()

        draft_rows = conn.execute(
            """
            SELECT id, version, subject, body, created_at
            FROM email_drafts
            WHERE brief_id = ?
            ORDER BY version ASC, id ASC
            """,
            (brief_id,),
        ).fetchall()

    versions = [
        {
            "version": vr["version"],
            "version_label": f"v{vr['version']}",
            "answers": json.loads(vr["answers_json"] or "{}"),
            "analysis": json.loads(vr["analysis_json"] or "{}"),
            "created_at": vr["created_at"],
        }
        for vr in version_rows
    ]

    drafts = [
        {
            "id": dr["id"],
            "version": dr["version"],
            "version_label": f"v{dr['version']}",
            "subject": dr["subject"],
            "body": dr["body"],
            "created_at": dr["created_at"],
        }
        for dr in draft_rows
    ]

    latest_analysis = versions[-1]["analysis"] if versions else {}

    return {
        "id": brief_row["id"],
        "title": brief_row["title"],
        "client_name": brief_row["client_name"],
        "original_brief": brief_row["original_brief"],
        "latest_version": brief_row["latest_version"],
        "version_label": f"v{brief_row['latest_version']}",
        "created_at": brief_row["created_at"],
        "updated_at": brief_row["updated_at"],
        "latest_analysis": latest_analysis,
        "versions": versions,
        "email_drafts": drafts,
    }


def delete_brief(brief_id: str) -> bool:
    with get_connection() as conn:
        cur = conn.execute("DELETE FROM briefs WHERE id = ?", (brief_id,))
        return cur.rowcount > 0