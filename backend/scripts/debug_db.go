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
	// Load .env
	if err := godotenv.Load(); err != nil {
		fmt.Println("Warning: .env file not found")
	}

	connStr := os.Getenv("DATABASE_URL")
	if connStr == "" {
		// Fallback to default if not set
		connStr = "postgres://postgres:password@localhost:5432/fm_connect?sslmode=disable"
		fmt.Println("Using default connection string:", connStr)
	}

	db, err := sql.Open("postgres", connStr)
	if err != nil {
		log.Fatal(err)
	}
	defer db.Close()

	if err := db.Ping(); err != nil {
		log.Fatal("Cannot connect to DB:", err)
	}
	fmt.Println("Connected to Database.")

	// Check Users
	rows, err := db.Query("SELECT id, name, email, role FROM users ORDER BY id")
	if err != nil {
		log.Fatal(err)
	}
	defer rows.Close()
	fmt.Println("Users:")
	for rows.Next() {
		var id int
		var name, email, role string
		rows.Scan(&id, &name, &email, &role)
		fmt.Printf("- [%d] %s (%s) - Role: %s\n", id, name, email, role)
	}

	// List them
	// (Always list users)
	// ... logic already prints in the loop above ...
	// Cleaning up the block structure
	fmt.Println("--- User List End ---")

	// Check Profiles
	var profileCount int
	err = db.QueryRow("SELECT COUNT(*) FROM technician_profiles").Scan(&profileCount)
	if err != nil {
		log.Fatal("Error counting profiles:", err)
	}
	fmt.Printf("Total technician_profiles: %d\n", profileCount)
}
