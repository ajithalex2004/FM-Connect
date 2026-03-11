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
	dir, _ := os.Getwd()
	fmt.Println("Current working directory:", dir)

	// Try loading from .env in current directory
	if err := godotenv.Load(); err != nil {
		fmt.Println("Error loading .env from CWD:", err)
		// Try parent
		if err := godotenv.Load("../.env"); err != nil {
			fmt.Println("Error loading ../.env:", err)
			log.Fatal("Could not load .env file")
		}
	}
	fmt.Println("Loaded .env successfully")

	fmt.Println("Loaded .env successfully")

	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		log.Fatal("DATABASE_URL not found in .env")
	}

	db, err := sql.Open("postgres", dbURL)
	if err != nil {
		log.Fatal(err)
	}
	defer db.Close()

	if err = db.Ping(); err != nil {
		log.Fatal(err)
	}

	fmt.Println("Successfully connected to the database!")

	// Add BLE Tag Column
	_, err = db.Exec("ALTER TABLE assets ADD COLUMN IF NOT EXISTS ble_tag TEXT DEFAULT ''")
	if err != nil {
		log.Fatalf("Failed to add ble_tag column: %v", err)
	}

	fmt.Println("Successfully added ble_tag column to assets table.")
}
