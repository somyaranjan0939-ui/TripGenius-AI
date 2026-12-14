import os
import psycopg2
from dotenv import load_dotenv

load_dotenv()


def get_db_connection():
    try:
        connection = psycopg2.connect(
            host=os.getenv("DB_HOST"),
            database=os.getenv("DB_NAME"),
            user=os.getenv("DB_USER"),
            password=os.getenv("DB_PASSWORD"),
            port=int(os.getenv("DB_PORT", "5432")),
            sslmode="require",
            connect_timeout=10
        )

        print("Neon PostgreSQL Connected Successfully!")
        return connection

    except Exception as error:
        print("Database connection failed:", error)
        return None