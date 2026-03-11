package main

import (
	"database/sql"
	"fmt"
	"log"
	"os"

	"github.com/joho/godotenv"
	_ "github.com/lib/pq"
)

func main() {
	// Load environment variables
	if err := godotenv.Load("../.env"); err != nil {
		fmt.Println("Warning: Could not load .env file from parent")
		godotenv.Load() // Try current
	}

	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		log.Fatal("DATABASE_URL not found")
	}

	db, err := sql.Open("postgres", dbURL)
	if err != nil {
		log.Fatal(err)
	}
	defer db.Close()

	if err := db.Ping(); err != nil {
		log.Fatal("Failed to connect to database:", err)
	}

	// Add Missing Columns
	queries := []string{
		"ALTER TABLE corporates ADD COLUMN IF NOT EXISTS corporate_id_str TEXT DEFAULT ''",     // Avoid conflict with internal ID
		"ALTER TABLE corporates ADD COLUMN IF NOT EXISTS contract_type TEXT DEFAULT 'AMC'",     // AMC / SLA / On Demand
		"ALTER TABLE corporates ADD COLUMN IF NOT EXISTS billing_type TEXT DEFAULT 'Contract'", // Contract / Chargeable
		"ALTER TABLE corporates ADD COLUMN IF NOT EXISTS cost_center TEXT DEFAULT ''",
		"ALTER TABLE corporates ADD COLUMN IF NOT EXISTS contact_phone TEXT DEFAULT ''",
		"ALTER TABLE corporates ADD COLUMN IF NOT EXISTS approval_mode TEXT DEFAULT 'Manual'", // Auto / Manual
		"ALTER TABLE corporates ADD COLUMN IF NOT EXISTS escalation_matrix TEXT DEFAULT ''",
	}

	for _, q := range queries {
		_, err = db.Exec(q)
		if err != nil {
			log.Printf("Failed to execute query: %s\nError: %v", q, err)
		} else {
			fmt.Println("Executed:", q)
		}
	}

	fmt.Println("Successfully added missing columns to corporates table.")
}
