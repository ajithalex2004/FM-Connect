package main

import (
	"fmt"
	"log"

	"github.com/joho/godotenv"
	"github.com/trip-xl/fm-connect/backend/db"
)

func main() {
	godotenv.Load()
	if err := db.Connect(); err != nil {
		log.Fatalf("DB Connect Error: %v", err)
	}

	fmt.Println("Seeding Vehicles...")
	// Insert A101
	_, err := db.DB.Exec(`
        INSERT INTO vehicles (id, make, model, license_plate, type, status, year, current_mileage)
        VALUES ('A101', 'Toyota', 'Hiace', 'DXB 12345', 'Ambulance', 'Available', 2023, 10000)
        ON CONFLICT (id) DO NOTHING
    `)
	if err != nil {
		fmt.Printf("Error A101: %v\n", err)
	}

	// Insert A105
	_, err = db.DB.Exec(`
        INSERT INTO vehicles (id, make, model, license_plate, type, status, year, current_mileage)
        VALUES ('A105', 'Ford', 'Transit', 'DXB 99887', 'Ambulance', 'Available', 2022, 50000)
        ON CONFLICT (id) DO NOTHING
    `)
	if err != nil {
		fmt.Printf("Error A105: %v\n", err)
	}

	fmt.Println("Seeding Complete.")
}
