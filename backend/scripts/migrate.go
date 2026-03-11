package main

import (
	"database/sql"
	"fmt"
	"os"
	"path/filepath"

	_ "github.com/jackc/pgx/v5/stdlib"
	"github.com/joho/godotenv"
)

func main() {
	// Load .env
	if err := godotenv.Load(); err != nil {
		fmt.Println("Warning: .env file not found")
	}

	connStr := os.Getenv("DATABASE_URL")
	if connStr == "" {
		fmt.Println("Error: DATABASE_URL not set")
		os.Exit(1)
	}

	db, err := sql.Open("pgx", connStr)
	if err != nil {
		fmt.Printf("Error connecting to DB: %v\n", err)
		os.Exit(1)
	}
	defer db.Close()

	if err := db.Ping(); err != nil {
		fmt.Printf("Error pinging DB: %v\n", err)
		os.Exit(1)
	}

	// Read schema.sql
	// Assuming running from backend/ directory, schema is in ../schema.sql
	schemaPath := filepath.Join("..", "schema.sql")
	content, err := os.ReadFile(schemaPath)
	if err != nil {
		fmt.Printf("Error reading schema.sql: %v\n", err)
		os.Exit(1)
	}

	_, err = db.Exec(string(content))
	if err != nil {
		fmt.Printf("Error executing schema: %v\n", err)
		os.Exit(1)
	}

	fmt.Println("Migration successful: Tables created.")
}
