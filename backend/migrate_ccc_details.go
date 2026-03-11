package main

import (
	"database/sql"
	"fmt"
	"log"
	"os"

	_ "github.com/jackc/pgx/v5/stdlib"
	"github.com/joho/godotenv"
)

func main() {
	if err := godotenv.Load(); err != nil {
		fmt.Println("No .env file found")
	}

	connStr := os.Getenv("DATABASE_URL")
	if connStr == "" {
		log.Fatal("DATABASE_URL not set")
	}

	db, err := sql.Open("pgx", connStr)
	if err != nil {
		log.Fatal(err)
	}
	defer db.Close()

	// Add missing columns if they don't exist
	queries := []string{
		"ALTER TABLE incidents ADD COLUMN IF NOT EXISTS channel TEXT DEFAULT 'Call Center';",
		"ALTER TABLE incidents ADD COLUMN IF NOT EXISTS caller_name TEXT DEFAULT '';",
		"ALTER TABLE incidents ADD COLUMN IF NOT EXISTS caller_phone TEXT DEFAULT '';",
		"ALTER TABLE incidents ADD COLUMN IF NOT EXISTS caller_language TEXT DEFAULT 'English';",
		"ALTER TABLE incidents ADD COLUMN IF NOT EXISTS patient_count INT DEFAULT 1;",
		"ALTER TABLE incidents ADD COLUMN IF NOT EXISTS special_notes TEXT DEFAULT '';",
		// Ensure medical fields exist too (just in case)
		"ALTER TABLE incidents ADD COLUMN IF NOT EXISTS patient_name TEXT;",
		"ALTER TABLE incidents ADD COLUMN IF NOT EXISTS patient_age INT;",
		"ALTER TABLE incidents ADD COLUMN IF NOT EXISTS patient_gender TEXT;",
		"ALTER TABLE incidents ADD COLUMN IF NOT EXISTS patient_condition TEXT;",
	}

	for _, q := range queries {
		_, err := db.Exec(q)
		if err != nil {
			fmt.Printf("Error executing: %s\nError: %v\n", q, err)
		} else {
			fmt.Printf("Success: %s\n", q)
		}
	}

	fmt.Println("CCC Details Columns Migration Completed.")
}
