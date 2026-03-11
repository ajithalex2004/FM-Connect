package main

import (
	"fmt"
	"log"

	"github.com/joho/godotenv"
	"github.com/trip-xl/fm-connect/backend/db"
	"github.com/trip-xl/fm-connect/backend/models"
)

func main() {
	if err := godotenv.Load(); err != nil {
		fmt.Println("Warning: .env file not found")
	}

	if err := db.Connect(); err != nil {
		log.Fatalf("Database connection failed: %v", err)
	}

	skillSets, err := models.GetAllSkillSets()
	if err != nil {
		log.Fatalf("Failed to fetch skill sets: %v", err)
	}

	fmt.Printf("Found %d skill sets:\n", len(skillSets))
	for _, s := range skillSets {
		fmt.Printf("- ID: %d, Name: %s, Category: %s\n", s.ID, s.Name, s.Category)
	}
}
