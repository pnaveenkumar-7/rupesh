import os
from sqlalchemy import text
from app.database import engine, Base
from app.models import NetworkLog

Base.metadata.create_all(bind=engine)

with engine.connect() as conn:
    try:
        conn.execute(text("ALTER TABLE network_logs ADD COLUMN source_type VARCHAR(30) DEFAULT 'simulation'"))
        conn.commit()
        print("Successfully added column source_type to network_logs")
    except Exception as e:
        print("Column already present or note:", e)

    try:
        conn.execute(text("UPDATE network_logs SET source_type = 'simulation' WHERE source_type IS NULL"))
        conn.commit()
        print("Updated NULL source_type values to 'simulation'")
    except Exception as e:
        print("Update note:", e)

print("Migration check complete.")
