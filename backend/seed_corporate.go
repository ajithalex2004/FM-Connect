package main

import (
	"fmt"
	"log"
	"os"

	"github.com/joho/godotenv"
	"github.com/trip-xl/fm-connect/backend/db"
)

func main() {
	godotenv.Load()
	if err := db.Connect(); err != nil {
		log.Fatalf("DB Connect Error: %v", err)
	}

	// Insert Default Corporate (ID 1)
	fmt.Println("Ensuring Corporate 1 exists...")
	_, err := db.DB.Exec(`
        INSERT INTO corporates (id, name, type, license_features, contract_start, contract_end) 
        VALUES (1, 'System Owner', 'HQ', '["FM", "AIMS"]', NOW(), NOW() + interval '365 days')
        ON CONFLICT (id) DO NOTHING
    `)
	if err != nil {
		fmt.Printf("Error ensuring Corporate 1: %v\n", err)
		os.Exit(1)
	}
	fmt.Println("Corporate 1 ensured.")
}
