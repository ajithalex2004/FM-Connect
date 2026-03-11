package main

import (
	"log"

	"github.com/trip-xl/fm-connect/backend/db"
)

func main() {
	if err := db.Connect(); err != nil {
		log.Fatal(err)
	}
	// defer db.Close() // Not exposed

	queries := []string{
		// Add new columns if they don't exist
		`ALTER TABLE incidents ADD COLUMN IF NOT EXISTS channel TEXT DEFAULT 'Call Center';`,
		`ALTER TABLE incidents ADD COLUMN IF NOT EXISTS caller_name TEXT;`,
		`ALTER TABLE incidents ADD COLUMN IF NOT EXISTS caller_phone TEXT;`,
		`ALTER TABLE incidents ADD COLUMN IF NOT EXISTS patient_count INT DEFAULT 1;`,
		`ALTER TABLE incidents ADD COLUMN IF NOT EXISTS special_notes TEXT;`,

		// Ensure Type column supports new enum values conceptually (it's text, so fine)
	}

	for _, q := range queries {
		if _, err := db.DB.Exec(q); err != nil {
			log.Printf("Error executing query: %s\nError: %v", q, err)
		} else {
			log.Printf("Successfully executed: %s", q)
		}
	}
	log.Println("CCC Schema Enhancements Migration Completed.")
}
