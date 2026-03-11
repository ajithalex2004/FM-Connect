package db

import (
	"database/sql"
	"fmt"
	"os"

	_ "github.com/jackc/pgx/v5/stdlib"
)

var DB *sql.DB

func Connect() error {
	// Load .env if present (ignore error in production)
	// godotenv.Load() is typically called in main, but we can access env here directly.

	connStr := os.Getenv("DATABASE_URL")
	if connStr == "" {
		return fmt.Errorf("DATABASE_URL environment variable is not set")
	}

	var err error
	DB, err = sql.Open("pgx", connStr)
	if err != nil {
		return fmt.Errorf("unable to connect to database: %v", err)
	}

	if err = DB.Ping(); err != nil {
		return fmt.Errorf("unable to ping database: %v", err)
	}

	fmt.Println("Successfully connected to database")
	return nil
}
