package main

import (
	"fmt"
	"log"

	"github.com/joho/godotenv"
	"github.com/trip-xl/fm-connect/backend/db"
)

func main() {
	if err := godotenv.Load(); err != nil {
		fmt.Println("Warning: .env file not found")
	}

	if err := db.Connect(); err != nil {
		log.Fatal(err)
	}

	var count int
	err := db.DB.QueryRow("SELECT count(*) FROM users WHERE email = 'kumar@tripxl.ai'").Scan(&count)
	if err != nil {
		log.Fatal(err)
	}

	if count > 0 {
		fmt.Println("User 'kumar@tripxl.ai' ALREADY EXISTS.")
	} else {
		fmt.Println("User 'kumar@tripxl.ai' DOES NOT EXIST.")
	}
}
