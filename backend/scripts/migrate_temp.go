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

	query := `
	CREATE TABLE IF NOT EXISTS request_status_logs (
		id SERIAL PRIMARY KEY,
		request_id INTEGER REFERENCES service_requests(id),
		status VARCHAR(50) NOT NULL,
		changed_by INTEGER REFERENCES users(id),
		changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		notes TEXT
	);
	`

	_, err = db.Exec(query)
	if err != nil {
		log.Fatalf("Failed to create table: %v", err)
	}

	fmt.Println("Successfully created request_status_logs table")
}
