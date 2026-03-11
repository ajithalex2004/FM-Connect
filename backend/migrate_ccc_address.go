package main

import (
	"log"

	"github.com/trip-xl/fm-connect/backend/db"
)

func main() {
	if err := db.Connect(); err != nil {
		log.Fatal(err)
	}

	queries := []string{
		`ALTER TABLE incidents ADD COLUMN IF NOT EXISTS address TEXT;`,
	}

	for _, q := range queries {
		if _, err := db.DB.Exec(q); err != nil {
			log.Printf("Error executing query: %s\nError: %v", q, err)
		} else {
			log.Printf("Successfully executed: %s", q)
		}
	}
	log.Println("CCC Address Field Migration Completed.")
}
