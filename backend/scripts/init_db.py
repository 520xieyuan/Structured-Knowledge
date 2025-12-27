import os
import psycopg2
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT

def create_database():
    db_url = os.getenv("DATABASE_URL")
    # Parse URL - simplistic parsing or split
    # url: postgresql://user:pass@host:port/dbname
    try:
        prefix, suffix = db_url.split("://")
        creds, path = suffix.split("@")
        user, password = creds.split(":")
        host_port, dbname = path.split("/")
        if ":" in host_port:
            host, port = host_port.split(":")
        else:
            host = host_port
            port = "5432"
        
        # Connect to 'postgres' database to create the new one
        conn = psycopg2.connect(
            user=user, 
            password=password, 
            host=host, 
            port=port, 
            database='postgres'
        )
        conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
        cur = conn.cursor()
        
        # Check if exists
        cur.execute(f"SELECT 1 FROM pg_catalog.pg_database WHERE datname = '{dbname}'")
        exists = cur.fetchone()
        
        if not exists:
            print(f"Database '{dbname}' does not exist. Creating...")
            cur.execute(f"CREATE DATABASE {dbname}")
            print(f"Database '{dbname}' created successfully.")
        else:
            print(f"Database '{dbname}' already exists.")
            
        cur.close()
        conn.close()
    except Exception as e:
        print(f"DB Creation Check Failed: {e}")
        print("Assuming database exists or connection failed intentionally.")

if __name__ == "__main__":
    create_database()
