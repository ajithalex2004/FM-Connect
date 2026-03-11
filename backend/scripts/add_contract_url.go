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

	// Add contract_doc_url Column
	_, err = db.Exec("ALTER TABLE corporates ADD COLUMN IF NOT EXISTS contract_doc_url TEXT DEFAULT ''")
	if err != nil {
		log.Fatalf("Failed to execute query: %v", err)
	}

	fmt.Println("Successfully added contract_doc_url column to corporates table.")
}
