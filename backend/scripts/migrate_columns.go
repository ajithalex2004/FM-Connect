package main

import (
	"database/sql"
	"fmt"
	"log"

	_ "github.com/jackc/pgx/v5/stdlib"
)

func main() {
	connStr := "postgres://postgres:password@localhost:5432/fm_connect?sslmode=disable"
	db, err := sql.Open("pgx", connStr)
	if err != nil {
		log.Fatalf("Unable to connect to database: %v", err)
	}
	defer db.Close()

	if err = db.Ping(); err != nil {
		log.Fatalf("Unable to ping database: %v", err)
	}

	queries := []string{
		`ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(20);`,
		`ALTER TABLE service_requests ADD COLUMN IF NOT EXISTS category VARCHAR(100);`,
		`ALTER TABLE service_requests ADD COLUMN IF NOT EXISTS priority VARCHAR(20);`,
		`ALTER TABLE service_requests ADD COLUMN IF NOT EXISTS service_needed TIMESTAMP;`,
		`ALTER TABLE service_requests ADD COLUMN IF NOT EXISTS requester_name VARCHAR(100);`,
		`ALTER TABLE service_requests ADD COLUMN IF NOT EXISTS requester_contact VARCHAR(100);`,
	}

	for _, query := range queries {
		_, err := db.Exec(query)
		if err != nil {
			log.Printf("Warning: Failed to execute query '%s': %v\n", query, err)
		} else {
			fmt.Printf("Successfully executed: %s\n", query)
		}
	}

	fmt.Println("Schema migration completed.")
}
