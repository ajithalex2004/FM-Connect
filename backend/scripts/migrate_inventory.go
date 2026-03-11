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

	// 1. Alter Inventory Table
	alterQueries := []string{
		"ALTER TABLE inventory ADD COLUMN IF NOT EXISTS category VARCHAR(100);",
		"ALTER TABLE inventory ADD COLUMN IF NOT EXISTS reorder_level INTEGER DEFAULT 5;",
		"ALTER TABLE inventory ADD COLUMN IF NOT EXISTS location VARCHAR(100);",
		"ALTER TABLE inventory ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;",
		"ALTER TABLE inventory ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;",
	}

	for _, q := range alterQueries {
		if _, err := db.Exec(q); err != nil {
			fmt.Printf("Warning executing query %s: %v\n", q, err)
		} else {
			fmt.Printf("Executed: %s\n", q)
		}
	}

	// 2. Create New Tables
	createQueries := []string{
		`CREATE TABLE IF NOT EXISTS technician_profiles (
			user_id INTEGER PRIMARY KEY REFERENCES users(id),
			specialties TEXT[],
			availability_status VARCHAR(50) DEFAULT 'Available'
		);`,
		`CREATE TABLE IF NOT EXISTS technician_inventory (
			user_id INTEGER REFERENCES users(id),
			inventory_id INTEGER REFERENCES inventory(id),
			quantity INTEGER DEFAULT 0,
			PRIMARY KEY (user_id, inventory_id)
		);`,
		`CREATE TABLE IF NOT EXISTS inventory_transactions (
			id SERIAL PRIMARY KEY,
			inventory_id INTEGER REFERENCES inventory(id),
			user_id INTEGER REFERENCES users(id),
			transaction_type VARCHAR(50),
			quantity INTEGER,
			job_id INTEGER REFERENCES service_requests(id),
			performed_by INTEGER REFERENCES users(id),
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		);`,
	}

	for _, q := range createQueries {
		if _, err := db.Exec(q); err != nil {
			fmt.Printf("Error creating table: %v\n", err)
			os.Exit(1)
		} else {
			fmt.Println("Table created/verified.")
		}
	}

	fmt.Println("Inventory migration completed successfully.")
}
