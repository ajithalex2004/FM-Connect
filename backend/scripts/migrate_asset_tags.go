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
		log.Println("No .env file found")
	}

	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		log.Fatal("DATABASE_URL is not set")
	}

	db, err := sql.Open("pgx", dbURL)
	if err != nil {
		log.Fatalf("Unable to connect to database: %v", err)
	}
	defer db.Close()

	queries := []string{
		`ALTER TABLE assets ADD COLUMN IF NOT EXISTS latitude FLOAT DEFAULT 0;`,
		`ALTER TABLE assets ADD COLUMN IF NOT EXISTS longitude FLOAT DEFAULT 0;`,
		`ALTER TABLE assets ADD COLUMN IF NOT EXISTS geofence_radius INT DEFAULT 50;`,
		`ALTER TABLE assets ADD COLUMN IF NOT EXISTS qr_code TEXT UNIQUE;`,
		`ALTER TABLE assets ADD COLUMN IF NOT EXISTS rfid_tag TEXT;`,
	}

	for _, query := range queries {
		if _, err := db.Exec(query); err != nil {
			log.Printf("Error executing query: %s\nError: %v", query, err)
		} else {
			fmt.Println("Successfully executed:", query)
		}
	}

	fmt.Println("Migration complete.")
}
