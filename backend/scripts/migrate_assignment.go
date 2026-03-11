package main

import (
	"database/sql"
	"fmt"
	"os"

	_ "github.com/jackc/pgx/v5/stdlib"
	"github.com/joho/godotenv"
)

func main() {
	if err := godotenv.Load(); err != nil {
		fmt.Println("Warning: .env file not found")
	}

	connStr := os.Getenv("DATABASE_URL")
	if connStr == "" {
		fmt.Println("Error: DATABASE_URL not set")
		os.Exit(1)
	}

	db, err := sql.Open("pgx", connStr)
	if err != nil {
		fmt.Printf("Error connecting to DB: %v\n", err)
		os.Exit(1)
	}
	defer db.Close()

	// Add assignment columns
	queries := []string{
		"ALTER TABLE service_requests ADD COLUMN IF NOT EXISTS assigned_to INTEGER REFERENCES users(id);",
		"ALTER TABLE service_requests ADD COLUMN IF NOT EXISTS assigned_by INTEGER REFERENCES users(id);",
		"ALTER TABLE service_requests ADD COLUMN IF NOT EXISTS assigned_at TIMESTAMP;",
	}

	for _, q := range queries {
		if _, err := db.Exec(q); err != nil {
			fmt.Printf("Warning executing query %s: %v\n", q, err)
		} else {
			fmt.Printf("Executed: %s\n", q)
		}
	}

	fmt.Println("Assignment migration completed.")
}
