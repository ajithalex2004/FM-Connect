package main

import (
	"fmt"
	"net/http"
	"os"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/joho/godotenv"
	"github.com/trip-xl/fm-connect/backend/db"
	"github.com/trip-xl/fm-connect/backend/handlers"
	customMiddleware "github.com/trip-xl/fm-connect/backend/middleware"
)

func main() {
	// Load environment variables
	if err := godotenv.Load(); err != nil {
		fmt.Println("Warning: .env file not found")
	}

	r := chi.NewRouter()
	// CORS Middleware - Must be first to handle OPTIONS
	r.Use(func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			fmt.Printf("CORS Middleware Hit: %s %s Origin: %s\n", r.Method, r.URL.Path, r.Header.Get("Origin"))

			origin := r.Header.Get("Origin")
			if origin == "" {
				origin = "*"
			}
			w.Header().Set("Access-Control-Allow-Origin", origin)
			w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
			w.Header().Set("Access-Control-Allow-Headers", "Accept, Authorization, Content-Type, X-CSRF-Token")
			w.Header().Set("Access-Control-Allow-Credentials", "true")

			if r.Method == "OPTIONS" {
				fmt.Println("Handling OPTIONS Preflight")
				w.WriteHeader(http.StatusOK)
				return
			}
			next.ServeHTTP(w, r)
		})
	})

	r.Use(middleware.Logger)
	r.Use(middleware.Recoverer)

	// Connect to database
	if err := db.Connect(); err != nil {
		fmt.Printf("Warning: Database connection failed: %v\n", err)
	}

	// Vehicle Routes
	r.Route("/vehicles", func(r chi.Router) {
		r.Get("/", handlers.GetAllVehicles)
		r.Get("/suggestions/{requestId}", handlers.GetVehicleSuggestions)
	})

	// Skill Set Routes (Public for reading, protected for modification)
	r.Get("/skill-sets", handlers.ListSkillSets)
	r.Group(func(r chi.Router) {
		r.Use(customMiddleware.AuthMiddleware)
		r.Use(customMiddleware.RoleMiddleware("manager", "admin"))
		r.Post("/skill-sets", handlers.CreateSkillSet)
		r.Delete("/skill-sets/{id}", handlers.DeleteSkillSet)
	})

	r.Get("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Write([]byte("Backend is healthy"))
	})

	// Auth Routes
	r.Route("/auth", func(r chi.Router) {
		r.Post("/register", handlers.Register)
		r.Post("/login", handlers.Login)

		// Protected Auth Routes
		r.Group(func(r chi.Router) {
			r.Use(customMiddleware.AuthMiddleware)
			r.Get("/me", handlers.GetMe)
		})
	})

	// AIMS / Command Center Routes
	r.Route("/aims", func(r chi.Router) {
		r.Post("/incidents", handlers.CreateIncidentHandler)
		r.Get("/incidents", handlers.ListIncidentsHandler)
		r.Get("/incidents/{id}", handlers.GetIncidentHandler)
		r.Get("/incidents/{id}/candidates", handlers.GetCandidateVehiclesHandler)
		r.Post("/incidents/{id}/assign", handlers.AssignIncidentHandler)
		r.Put("/incidents/{id}/status", handlers.UpdateIncidentStatusHandler)
		r.Get("/incidents/{id}/logs", handlers.GetIncidentLogsHandler) // New Route // New Route
	})

	// Protected Routes
	r.Group(func(r chi.Router) {
		r.Use(customMiddleware.AuthMiddleware)
		r.Get("/requests", handlers.ListServiceRequests)
		r.Post("/requests", handlers.CreateServiceRequest)
		r.Get("/dashboard/stats", handlers.GetDashboardStats)
		r.Put("/requests/{id}/status", handlers.UpdateStatus)
		r.Post("/requests/{id}/assign", handlers.AssignRequest)

		// Inventory Routes
		r.Get("/inventory", handlers.ListInventory)
		r.Post("/inventory", handlers.CreateInventory)
		r.Post("/inventory/assign", handlers.AssignInventory)
		r.Get("/inventory/analytics", handlers.GetInventoryAnalyticsHandler)

		r.Post("/technicians/{id}/inventory/return", handlers.ReturnInventoryHandler)
		r.Get("/inventory/returns/pending", handlers.GetPendingReturnsHandler)
		r.Post("/inventory/returns/{id}/approve", handlers.ApproveReturnRequestHandler)
		r.Post("/jobs/{id}/inventory", handlers.UseJobInventory)
		r.Get("/requests/{id}/inventory", handlers.GetJobInventoryHandler)
		r.Post("/technicians/{id}/return-inventory", handlers.ReturnTechInventory)
		r.Get("/technicians/{id}/inventory", handlers.GetTechnicianInventoryHandler)
		r.Get("/technicians/{id}/inventory/pending", handlers.GetMyPendingAssignments)
		r.Post("/inventory/assignments/{assignmentId}/accept", handlers.AcceptAssignmentHandler)

		// Public / Shared Routes (Authenticated)
		r.Get("/requests", handlers.ListServiceRequests)
		r.Get("/requests/{id}", handlers.GetRequest)
		r.Post("/requests", handlers.CreateServiceRequest)
		r.Put("/requests/{id}/status", handlers.UpdateStatus)
		r.Get("/requests/{id}/logs", handlers.GetRequestLogsHandler)

		// Manager/Admin Only Routes
		r.Group(func(r chi.Router) {
			r.Use(customMiddleware.RoleMiddleware("manager", "admin"))
			r.Get("/technicians", handlers.ListTechnicians)
			r.Post("/technicians", handlers.CreateTechnician)
			r.Put("/technicians/{id}", handlers.UpdateTechnicianProfile)

			r.Post("/ppm", handlers.CreatePPMSchedule)
			r.Post("/ppm/trigger", handlers.TriggerPPMScheduler)

			r.Post("/requests/{id}/invoice", handlers.GenerateInvoice)
			r.Get("/invoices", handlers.ListInvoices)
			r.Get("/invoices/{id}", handlers.GetInvoice)
			r.Put("/invoices/{id}/status", handlers.UpdateInvoiceStatus)

			r.Post("/requests/{id}/assign", handlers.AssignRequest)
			r.Get("/requests/{id}/suggestions", handlers.GetSuggestedTechnicians)

			// Service Master Routes
			r.Get("/master/service-types", handlers.GetServiceTypes)
			r.Post("/master/service-types", handlers.CreateServiceType)
			r.Put("/master/service-types/{id}", handlers.UpdateServiceType)
			r.Delete("/master/service-types/{id}", handlers.DeleteServiceType)

			r.Get("/master/categories", handlers.GetCategories)
			r.Post("/master/categories", handlers.CreateCategory)
			r.Put("/master/categories/{id}", handlers.UpdateCategory)
			r.Delete("/master/categories/{id}", handlers.DeleteCategory)

			r.Get("/master/sub-categories", handlers.GetSubCategories)
			r.Post("/master/sub-categories", handlers.CreateSubCategory)
			r.Put("/master/sub-categories/{id}", handlers.UpdateSubCategory)
			r.Delete("/master/sub-categories/{id}", handlers.DeleteSubCategory)

			// Corporate & Hierarchy Routes
			r.Get("/corporates", handlers.ListCorporatesHandler)
			r.Post("/corporates", handlers.CreateCorporateHandler)
			r.Put("/corporates/{id}", handlers.UpdateCorporateHandler)
			r.Delete("/corporates/{id}", handlers.DeleteCorporateHandler)
			r.Post("/corporates/analyze", handlers.AnalyzeContractHandler)

			r.Post("/sites", handlers.CreateSiteHandler)
			r.Get("/corporates/{id}/sites", handlers.ListSitesHandler)
			r.Put("/sites/{id}", handlers.UpdateSiteHandler)
			r.Delete("/sites/{id}", handlers.DeleteSiteHandler)

			r.Get("/sites/{id}/buildings", handlers.ListBuildingsHandler)
			r.Post("/buildings", handlers.CreateBuildingHandler)
			r.Put("/buildings/{id}", handlers.UpdateBuildingHandler)
			r.Delete("/buildings/{id}", handlers.DeleteBuildingHandler)

			r.Get("/buildings/{id}/floors", handlers.ListFloorsHandler)
			r.Post("/floors", handlers.CreateFloorHandler)
			r.Put("/floors/{id}", handlers.UpdateFloorHandler)
			r.Delete("/floors/{id}", handlers.DeleteFloorHandler)

			r.Get("/floors/{id}/units", handlers.ListUnitsHandler)
			r.Post("/units", handlers.CreateUnitHandler)
			r.Put("/units/{id}", handlers.UpdateUnitHandler)
			r.Delete("/units/{id}", handlers.DeleteUnitHandler)
		})

		// Manager/Admin/Technician Routes
		r.Group(func(r chi.Router) {
			r.Use(customMiddleware.RoleMiddleware("manager", "admin", "technician"))
			r.Get("/assets", handlers.ListAssets)
			r.Post("/assets", handlers.CreateAsset)
			r.Put("/assets/{id}", handlers.UpdateAsset) // New route
			r.Get("/ppm", handlers.ListPPMSchedules)    // Read Only for all
		})
	})

	port := os.Getenv("PORT")
	if port == "" {
		port = "8081" // Changed to 8081 to avoid zombie processes on 8080
	}

	fmt.Printf("Server starting on port %s\n", port)
	if err := http.ListenAndServe(":"+port, r); err != nil {
		fmt.Printf("Server failed to start: %v\n", err)
	}
}
