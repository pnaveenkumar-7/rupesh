import os
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from dotenv import load_dotenv

load_dotenv()

# MySQL configuration with SQLite fallback
MYSQL_USER = os.getenv("MYSQL_USER", "root")
MYSQL_PASSWORD = os.getenv("MYSQL_PASSWORD", "root")
MYSQL_HOST = os.getenv("MYSQL_HOST", "localhost")
MYSQL_PORT = os.getenv("MYSQL_PORT", "3306")
MYSQL_DB = os.getenv("MYSQL_DATABASE", "network_security_db")

MYSQL_URL = f"mysql+pymysql://{MYSQL_USER}:{MYSQL_PASSWORD}@{MYSQL_HOST}:{MYSQL_PORT}/{MYSQL_DB}"
SQLITE_URL = "sqlite:///./network_security.db"

engine = None
USE_SQLITE = False

# Try connecting to MySQL; if unavailable or access fails, fall back to SQLite seamlessly
try:
    test_engine = create_engine(MYSQL_URL, pool_recycle=3600, pool_pre_ping=True)
    with test_engine.connect() as conn:
        pass
    engine = test_engine
    print(f"[+] Successfully connected to MySQL database: {MYSQL_DB} on {MYSQL_HOST}:{MYSQL_PORT}")
except Exception as e:
    print(f"[!] MySQL connection failed ({e}). Falling back to local SQLite database: network_security.db")
    engine = create_engine(SQLITE_URL, connect_args={"check_same_thread": False, "timeout": 30.0})
    USE_SQLITE = True
    # Enable WAL mode for high concurrency SQLite reads/writes without lockups
    try:
        from sqlalchemy import text
        with engine.connect() as conn:
            conn.execute(text("PRAGMA journal_mode=WAL;"))
            conn.execute(text("PRAGMA synchronous=NORMAL;"))
    except Exception as pragma_err:
        print(f"Warning setting WAL pragma: {pragma_err}")

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
