package main

import (
	"fmt"
	"log"

	"github.com/joho/godotenv"
	"github.com/trip-xl/fm-connect/backend/db"
)

func main() {
	// Load environment variables
	if err := godotenv.Load(); err != nil {
		fmt.Println("Warning: .env file not found")
	}

	// Connect to database
	if err := db.Connect(); err != nil {
		log.Fatalf("Database connection failed: %v", err)
	}

	fmt.Println("Running migration: Rename specialties to skill_set...")

	// Rename column in technician_profiles table
	_, err := db.DB.Exec(`
		ALTER TABLE technician_profiles 
		RENAME COLUMN specialties TO skill_set;
	`)
	if err != nil {
		log.Fatalf("Migration failed: %v", err)
	}

	fmt.Println("✓ Successfully renamed column specialties to skill_set")
}
