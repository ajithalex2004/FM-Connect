package main

import (
	"context"
	"fmt"
	"log"
	"os"

	"github.com/jackc/pgx/v5"
	"github.com/joho/godotenv"
)

func main() {
	if err := godotenv.Load(); err != nil {
		log.Println("No .env file found")
	}
	dbURL := os.Getenv("DATABASE_URL")
	conn, err := pgx.Connect(context.Background(), dbURL)
	if err != nil {
		log.Fatalf("Unable to connect to database: %v", err)
	}
	defer conn.Close(context.Background())

	query := `
		SELECT st.name, rc.name, COALESCE(rsc.name, '')
		FROM service_types st
		JOIN request_categories rc ON st.id = rc.service_type_id
		LEFT JOIN request_sub_categories rsc ON rc.id = rsc.category_id
		WHERE st.name IN ('General Services', 'Integrated Facility Management Services')
		ORDER BY st.name, rc.name, rsc.name
	`
	rows, err := conn.Query(context.Background(), query)
	if err != nil {
		log.Fatal(err)
	}
	defer rows.Close()

	fmt.Println("Service Type | Category | SubCategory")
	fmt.Println("-------------------------------------")
	for rows.Next() {
		var st, cat, sub string
		rows.Scan(&st, &cat, &sub)
		if sub != "" {
			fmt.Printf("%s | %s | %s\n", st, cat, sub)
		} else {
			// Print categories with no subs too
			fmt.Printf("%s | %s | [NO SUBS]\n", st, cat)
		}
	}
}
