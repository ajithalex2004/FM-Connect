package main

import (
	"fmt"
	"os"

	_ "github.com/jackc/pgx/v5/stdlib"
	"github.com/joho/godotenv"
	"github.com/trip-xl/fm-connect/backend/db"
	"github.com/trip-xl/fm-connect/backend/models"
)

func main() {
	if err := godotenv.Load(); err != nil {
		fmt.Println("Warning: .env file not found")
	}

	if err := db.Connect(); err != nil {
		fmt.Printf("Failed to connect to DB: %v\n", err)
		os.Exit(1)
	}

	items := []struct {
		SKU          string
		Name         string
		Category     string
		Location     string
		Quantity     int
		ReorderLevel int
		Price        float64
	}{
		{"SKU-EL-001", "LED Panel Light 40W", "Electrical", "Main Warehouse – Mussafah", 120, 10, 120.00},
		{"SKU-HV-014", "Split AC PCB Board", "HVAC", "AC Store – Al Reem", 2, 5, 950.00},
		{"SKU-PL-022", "GI Pipe 1 inch (6m)", "Plumbing", "Site Store – Yas Island", 40, 10, 85.00},
		{"SKU-EL-045", "MCB 32A Single Pole", "Electrical", "Technician Van – TCH-07", 3, 5, 35.00},
		{"SKU-FM-101", "Cleaning Chemical – 5L", "Housekeeping", "Central Store – Khalifa City", 65, 10, 55.00},
		{"SKU-HV-033", "AC Copper Pipe ¾”", "HVAC", "Main Warehouse – Mussafah", 18, 10, 210.00},
		{"SKU-EL-078", "Emergency Exit Light", "Electrical", "Technician Van – TCH-12", 1, 5, 180.00},
		{"SKU-PL-056", "Angle Valve – Chrome", "Plumbing", "Site Store – Saadiyat", 25, 10, 45.00},
	}

	fmt.Println("Seeding Inventory...")
	for _, item := range items {
		err := models.CreateInventoryItem(item.SKU, item.Name, item.Category, item.Location, item.Quantity, item.ReorderLevel, item.Price)
		if err != nil {
			fmt.Printf("Error creating %s: %v\n", item.SKU, err)
		} else {
			fmt.Printf("Created %s\n", item.SKU)
		}
	}
	fmt.Println("Done.")
}
