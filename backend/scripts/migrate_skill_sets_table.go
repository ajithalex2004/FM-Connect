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

	fmt.Println("Running migration: Create skill_sets table...")

	// Create skill_sets table
	_, err := db.DB.Exec(`
		CREATE TABLE IF NOT EXISTS skill_sets (
			id SERIAL PRIMARY KEY,
			name VARCHAR(100) NOT NULL UNIQUE,
			category VARCHAR(50),
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		);
	`)
	if err != nil {
		log.Fatalf("Migration failed: %v", err)
	}

	fmt.Println("✓ Successfully created skill_sets table")

	// Insert some default skill sets
	fmt.Println("Inserting default skill sets...")
	defaultSkills := []struct {
		name     string
		category string
	}{
		{"HVAC", "Technical"},
		{"Plumbing", "Technical"},
		{"Electrical", "Technical"},
		{"Carpentry", "Technical"},
		{"Welding", "Technical"},
		{"Painting", "Technical"},
		{"Cleaning", "General"},
		{"Preventive Maintenance", "Maintenance"},
	}

	for _, skill := range defaultSkills {
		_, err := db.DB.Exec(`
			INSERT INTO skill_sets (name, category) VALUES ($1, $2)
			ON CONFLICT (name) DO NOTHING
		`, skill.name, skill.category)
		if err != nil {
			fmt.Printf("Warning: Failed to insert %s: %v\n", skill.name, err)
		}
	}

	fmt.Println("✓ Successfully inserted default skill sets")
}
