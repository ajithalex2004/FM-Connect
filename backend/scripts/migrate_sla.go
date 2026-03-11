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

	// SLA Columns
	queries := []string{
		`ALTER TABLE service_requests ADD COLUMN IF NOT EXISTS sla_deadline TIMESTAMP;`,
	}

	for _, q := range queries {
		if _, err := db.Exec(q); err != nil {
			fmt.Printf("Error executing query: %v\n", err)
		} else {
			fmt.Printf("Executed: %s\n", q)
		}
	}

	fmt.Println("SLA migration completed.")
}
