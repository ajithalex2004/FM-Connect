package main

import (
	"fmt"
	"log"
	"os"

	"github.com/joho/godotenv"
	"github.com/trip-xl/fm-connect/backend/aims"
	"github.com/trip-xl/fm-connect/backend/db"
)

func main() {
	godotenv.Load()
	if err := db.Connect(); err != nil {
		log.Fatalf("DB Connect Error: %v", err)
	}

	// Mock Incident from Frontend
	i := aims.Incident{
		Title:       "Debug Incident",
		Description: "Testing from script",
		Status:      "New",
		Severity:    "Critical",
		Type:        "Medical",
		Location:    "25.123,55.123",
		Address:     "Debug Address",
		Channel:     "Debug",
		RequesterID: 1,
		CorporateID: 1, // Explicitly set to 1
	}

	fmt.Println("Attempting to Create Incident...")
	err := aims.CreateIncident(&i)
	if err != nil {
		fmt.Printf("FAIL: %v\n", err)
		os.Exit(1)
	} else {
		fmt.Printf("SUCCESS: Created Incident ID %d at %v\n", i.ID, i.CreatedAt)
	}
}
