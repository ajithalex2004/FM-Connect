package main

import (
	"context"
	"fmt"
	"log"
	"os"

	"github.com/jackc/pgx/v5"
	"github.com/joho/godotenv"
)

type Category struct {
	Name string
	Subs []string
}

type ServiceType struct {
	Name       string
	Categories []Category
}

func main() {
	// Load .env
	if err := godotenv.Load(); err != nil {
		log.Println("No .env file found")
	}

	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		log.Fatal("DATABASE_URL is not set")
	}

	conn, err := pgx.Connect(context.Background(), dbURL)
	if err != nil {
		log.Fatalf("Unable to connect to database: %v", err)
	}
	defer conn.Close(context.Background())

	// Data Definition
	data := []ServiceType{
		{
			Name: "Home Care - Medical Services",
			Categories: []Category{
				{Name: "Personal Care (Non-Medical)"},
				{Name: "Homemaking / Housekeeping"},
				{Name: "Skilled Nursing Care (Medical)"},
				{Name: "Physical Therapy at Home"},
				{Name: "Occupational Therapy"},
				{Name: "Speech Therapy"},
				{Name: "Palliative Care"},
				{Name: "Hospice Care"},
				{Name: "Medication Management"},
				{Name: "Respite Care"},
				{Name: "Live-in Care"},
				{Name: "Post-Surgical Care"},
			},
		},
		{
			Name: "Medical Services",
			Categories: []Category{
				{Name: "Ambulance Services"},
				{Name: "Rehabilitation & Physical Therapy"},
				{Name: "Geriatrics"},
				{Name: "Home Health Care"},
			},
		},
		{
			Name: "Hospitality Services",
			Categories: []Category{
				{Name: "Food & Beverage Services"},
				{Name: "Events & Banquet Services"},
				{Name: "Concierge Services"},
				{Name: "VIP & Executive Support"},
				{Name: "House Keeping Services"},
				{Name: "Safety & Security Services"},
				{Name: "Butler & Personalized Services"},
			},
		},
		{
			Name: "Integrated Facility Management Services",
			Categories: []Category{
				{Name: "HVAC Services"},
				{Name: "Electrical System Services"},
				{Name: "Plumbing & Water Systems"},
				{Name: "Fire & Safety Systems"},
				{Name: "Elevators & Escalator Services"},
				{Name: "Access Control & Security Systems"},
				{Name: "Housekeeping & Janitorial"},
				{Name: "Landscaping & Gardening"},
				{Name: "Pest Control"},
				{Name: "Waste Management"},
				{Name: "Security Personnel"},
				{Name: "Concierge & Helpdesk Services"},
				{Name: "Reception & Front Desk"},
			},
		},
		{
			Name: "General Services",
			Categories: []Category{
				{Name: "Move In/Move Out Services"},
				{Name: "IT Services"},
				{Name: "Smart Home Services"},
				{
					Name: "Housekeeping & Janitorial",
					Subs: []string{"General Cleaning", "Façade / Glass Cleaning", "Deep Cleaning", "Post-Construction Cleaning", "Carpet & Upholstery Cleaning", "Waste Management", "Pest Control"},
				},
				{
					Name: "Civil/MEP Services",
					Subs: []string{"Electrical Systems Maintenance", "HVAC Systems Maintenance", "Plumbing & Drainage", "Fire Fighting & Fire Alarm Systems", "BMS / IBMS", "CCTV", "Access Control", "Painting", "Tiling", "Masonry Works", "Carpentry"},
				},
				{
					Name: "Landscaping Services",
					Subs: []string{"Soft Landscaping (Plants, Lawns)", "Hard Landscaping (Pavers, Kerbs)", "Irrigation Systems", "Tree Pruning & Trimming", "Seasonal Planting", "Pest Control for Green Areas", "Water Feature Maintenance"},
				},
				{
					Name: "Pest Control",
					Subs: []string{"General Pest Control", "Rodent Control", "Termite Treatment", "Mosquito & Fly Control", "Bed Bug Treatment", "Disinfection & Sanitization"},
				},
				{
					Name: "Concierge Services",
					Subs: []string{"Visitor Management", "Helpdesk & Call Handling", "Meeting Room Coordination", "Courier & Mail Management", "Key Management", "Tenant Liaison Services", "Move-In / Move-Out Coordination"},
				},
			},
		},
		{
			Name: "Maintenance Services",
			Categories: []Category{
				{
					Name: "HVAC Services",
					Subs: []string{"Split, Package & Chiller Maintenance", "AHU/FAHU", "Ventilation Systems", "Duct Cleaning"},
				},
				{
					Name: "Electrical System Services",
					Subs: []string{"Power Distribution", "Lighting Systems", "UPS & Generators", "Earthing & Lightning Protection", "Switchgear and Panels"},
				},
				{
					Name: "Plumbing & Water Systems",
					Subs: []string{"Water Supply", "Drainage & Sewage", "Sanitary Fixtures", "Water Heaters"},
				},
				{
					Name: "Civil & Carpentry",
					Subs: []string{"Painting", "Tiling", "Doors", "Windows Furniture Repairs", "Masonry Works"},
				},
				{
					Name: "MEP Services",
					Subs: []string{"Pumps & Motors", "Lifts & Escalators", "Building Automation", "CCTV & Access Control"},
				},
				{
					Name: "Fire & Safety Systems",
					Subs: []string{"Fire Alarm Systems", "Fire Fighting Systems", "Emergency Lighting", "Fire Extinguishers", "Civil Defence Compliance"},
				},
				{
					Name: "Elevators & Escalator Services",
					Subs: []string{},
				},
				{
					Name: "Access Control & Security Systems",
					Subs: []string{"CCTV", "Access Card Control", "Gate Barriers"},
				},
			},
		},
	}

	// Transaction
	tx, err := conn.Begin(context.Background())
	if err != nil {
		log.Fatalf("Error starting transaction: %v", err)
	}
	defer tx.Rollback(context.Background())

	// Clear existing (CASCADE likely required)
	// Truncate cascade
	_, err = tx.Exec(context.Background(), "TRUNCATE service_types CASCADE")
	// If truncate fails due to permissions or other tables (e.g. constraints not cascading correctly), try delete
	if err != nil {
		log.Printf("Truncate failed, trying Delete: %v", err)
		_, err = tx.Exec(context.Background(), "DELETE FROM request_sub_categories")
		if err != nil {
			log.Fatalf("Error deleting sub categories: %v", err)
		}
		_, err = tx.Exec(context.Background(), "DELETE FROM request_categories")
		if err != nil {
			log.Fatalf("Error deleting categories: %v", err)
		}
		_, err = tx.Exec(context.Background(), "DELETE FROM service_types")
		if err != nil {
			log.Fatalf("Error deleting service types: %v", err)
		}
	}

	// Insert Data
	for _, svc := range data {
		var svcID int
		err := tx.QueryRow(context.Background(), "INSERT INTO service_types (name, description) VALUES ($1, '') RETURNING id", svc.Name).Scan(&svcID)
		if err != nil {
			log.Fatalf("Error inserting service type %s: %v", svc.Name, err)
		}
		fmt.Printf("Created Service Type: %s\n", svc.Name)

		for _, cat := range svc.Categories {
			var catID int
			err := tx.QueryRow(context.Background(), "INSERT INTO request_categories (service_type_id, name, description) VALUES ($1, $2, '') RETURNING id", svcID, cat.Name).Scan(&catID)
			if err != nil {
				log.Fatalf("Error inserting category %s: %v", cat.Name, err)
			}

			for _, sub := range cat.Subs {
				_, err := tx.Exec(context.Background(), "INSERT INTO request_sub_categories (category_id, name, description) VALUES ($1, $2, '')", catID, sub)
				if err != nil {
					log.Fatalf("Error inserting sub-category %s: %v", sub, err)
				}
			}
		}
	}

	if err := tx.Commit(context.Background()); err != nil {
		log.Fatalf("Error committing transaction: %v", err)
	}

	fmt.Println("Successfully populated Service Master Data")
}
