
import os
import sqlite3
from pathlib import Path
from contextlib import contextmanager

from dotenv import load_dotenv


# --------------------------------------------------
# 1. DATABASE CONFIGURATION
# --------------------------------------------------

load_dotenv()

BACKEND_DIR = Path(__file__).resolve().parents[1]

configured_path = Path(
    os.getenv("DB_PATH", "support.db")
)

if not configured_path.is_absolute():
    DB_PATH = BACKEND_DIR / configured_path
else:
    DB_PATH = configured_path

DB_PATH.parent.mkdir(parents=True, exist_ok=True)


# --------------------------------------------------
# 2. DATABASE CONNECTION
# --------------------------------------------------

@contextmanager
def connect():

    conn = sqlite3.connect(DB_PATH, timeout=30)

    conn.row_factory = sqlite3.Row

    try:
        conn.execute("PRAGMA foreign_keys = ON")
        conn.execute("PRAGMA busy_timeout = 30000")

        yield conn

        conn.commit()

    except Exception:
        conn.rollback()
        raise

    finally:
        conn.close()


# --------------------------------------------------
# 3. SAFE DATABASE MIGRATIONS
# --------------------------------------------------

def migrate_database(conn):

    columns = {
        row["name"]
        for row in conn.execute(
            "PRAGMA table_info(tickets)"
        ).fetchall()
    }

    new_columns = {
        "human_review_required":
            "INTEGER DEFAULT 0",

        "verification_status":
            "TEXT DEFAULT 'pending'",

        "updated_at":
            "TEXT"
    }

    for column, definition in new_columns.items():

        if column not in columns:

            conn.execute(
                f"ALTER TABLE tickets ADD COLUMN {column} {definition}"
            )


# --------------------------------------------------
# 4. INITIALIZE DATABASE TABLES
# --------------------------------------------------

def init_db():

    with connect() as c:

        c.executescript("""

        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            role TEXT DEFAULT 'customer'
        );


        CREATE TABLE IF NOT EXISTS tickets (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            customer_name TEXT NOT NULL,
            email TEXT NOT NULL,
            order_id TEXT,
            complaint TEXT NOT NULL,
            category TEXT,
            priority TEXT,
            sentiment TEXT,
            summary TEXT,
            suggested_response TEXT,
            status TEXT DEFAULT 'Open',
            verified INTEGER DEFAULT 0,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );


        CREATE TABLE IF NOT EXISTS model_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            ticket_id INTEGER,
            provider TEXT,
            stage TEXT,
            tokens INTEGER DEFAULT 0,
            estimated_cost REAL DEFAULT 0,
            status TEXT,
            details TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );


        CREATE TABLE IF NOT EXISTS audit_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            ticket_id INTEGER,
            action TEXT,
            details TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );


        CREATE TABLE IF NOT EXISTS evaluations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            test_name TEXT,
            passed INTEGER,
            expected TEXT,
            actual TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        """)

        # Add new fields without deleting existing records.
        migrate_database(c)

        # Improve database search performance.
        c.executescript("""

        CREATE INDEX IF NOT EXISTS idx_tickets_email
        ON tickets(email);

        CREATE INDEX IF NOT EXISTS idx_tickets_status
        ON tickets(status);

        CREATE INDEX IF NOT EXISTS idx_tickets_created
        ON tickets(created_at);

        CREATE INDEX IF NOT EXISTS idx_model_logs_ticket
        ON model_logs(ticket_id);

        CREATE INDEX IF NOT EXISTS idx_audit_logs_ticket
        ON audit_logs(ticket_id);

        CREATE INDEX IF NOT EXISTS idx_evaluations_test
        ON evaluations(test_name);

        """)

    return {
        "status": "success",
        "database": str(DB_PATH),
        "message": "Database initialized successfully"
    }
