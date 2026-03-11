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

	// PPM Schedules Table
	queries := []string{
		`CREATE TABLE IF NOT EXISTS ppm_schedules (
			id SERIAL PRIMARY KEY,
			asset_id INTEGER REFERENCES assets(id),
			title VARCHAR(255) NOT NULL,
			frequency_days INTEGER NOT NULL, -- e.g. 90 for quarterly
			next_run_date DATE NOT NULL,
			last_run_date DATE,
			assigned_to INTEGER REFERENCES users(id), -- Optional: Default tech
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
			updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		);`,
	}

	for _, q := range queries {
		if _, err := db.Exec(q); err != nil {
			fmt.Printf("Error executing query: %v\n", err)
		} else {
			fmt.Printf("Executed: %s\n", q)
		}
	}

	fmt.Println("PPM migration completed.")
}
