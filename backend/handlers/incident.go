package handlers

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"
	"strings"

	"github.com/go-chi/chi/v5"
	"github.com/trip-xl/fm-connect/backend/aims"
	"github.com/trip-xl/fm-connect/backend/db"
)

// CreateIncidentHandler creates a new incident
func CreateIncidentHandler(w http.ResponseWriter, r *http.Request) {
	var incident aims.Incident
	if err := json.NewDecoder(r.Body).Decode(&incident); err != nil {
		http.Error(w, "Invalid input", http.StatusBadRequest)
		return
	}

	// Default requester to 1 if not set (for MVP)
	if incident.RequesterID == 0 {
		incident.RequesterID = 1
	}
	if incident.CorporateID == 0 {
		incident.CorporateID = 1
	}

	// Smart Feature: Auto-Priority & Classification
	// (Logic moved from aims/handlers.go)
	if incident.Description != "" {
		descriptionLower := strings.ToLower(incident.Description)

		// Auto-Escalate Severity
		if incident.Severity == "" || incident.Severity == "Medium" || incident.Severity == "Low" {
			if strings.Contains(descriptionLower, "cardiac") || strings.Contains(descriptionLower, "fire") || strings.Contains(descriptionLower, "unconscious") || strings.Contains(descriptionLower, "accident") {
				incident.Severity = "Critical"
				incident.SpecialNotes += " [Auto-Escalated]"
			}
		}

		// Auto-Classify Type
		if incident.Type == "" || incident.Type == "Medical" { // Default is often Medical, so check if we can be more specific
			if strings.Contains(descriptionLower, "fire") {
				incident.Type = "Fire"
			} else if strings.Contains(descriptionLower, "crash") || strings.Contains(descriptionLower, "accident") {
				incident.Type = "Trauma"
			}
		}
	}

	if err := aims.CreateIncident(&incident); err != nil {
		fmt.Printf("Error creating incident: %v\n", err)
		http.Error(w, "Failed to create incident: "+err.Error(), http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(incident)
}

// GetIncidentHandler fetches a single incident
func GetIncidentHandler(w http.ResponseWriter, r *http.Request) {
	idStr := chi.URLParam(r, "id")
	id, err := strconv.Atoi(idStr)
	if err != nil {
		http.Error(w, "Invalid ID", http.StatusBadRequest)
		return
	}

	incident, err := aims.GetIncidentByID(id)
	if err != nil {
		http.Error(w, "Incident not found", http.StatusNotFound)
		return
	}

	json.NewEncoder(w).Encode(incident)
}

// ListIncidentsHandler lists all incidents (Simple fetch all for MVP)
func ListIncidentsHandler(w http.ResponseWriter, r *http.Request) {
	// Note: aims.models doesn't have GetAllIncidents yet, so I'll write the query here or Mock it to return []
	// Actually, asking for SQL query in handler is okay for quick MVP or I should add to model.
	// Let's add simple query here for speed, or better, add to model in next step if needed.
	// I will write query directly here for now to save a step, as I can access db.DB
	// Wait, I can't access db.DB easily if it's in another package unless exported. It is exported.

	rows, err := db.DB.Query(`
        SELECT id, title, description, status, severity, type, location, address, channel, caller_name, caller_phone, patient_condition, created_at 
        FROM incidents ORDER BY created_at DESC
    `)
	if err != nil {
		http.Error(w, "Failed to fetch incidents", http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	var incidents []aims.Incident
	for rows.Next() {
		var i aims.Incident
		if err := rows.Scan(&i.ID, &i.Title, &i.Description, &i.Status, &i.Severity, &i.Type, &i.Location, &i.Address, &i.Channel, &i.CallerName, &i.CallerPhone, &i.PatientCondition, &i.CreatedAt); err != nil {
			continue
		}
		incidents = append(incidents, i)
	}

	json.NewEncoder(w).Encode(incidents)
}

// GetCandidateVehiclesHandler mocks candidate vehicles for dispatch
func GetCandidateVehiclesHandler(w http.ResponseWriter, r *http.Request) {
	// Mock response matching Frontend expectations
	// Frontend expects: []{ vehicle: {id, make, model, license_plate, status}, score, eta, distance }

	mockResponse := []map[string]interface{}{
		{
			"vehicle": map[string]string{
				"id":            "A101",
				"make":          "Toyota",
				"model":         "Hiace",
				"license_plate": "DXB 12345",
				"status":        "Available",
			},
			"score":    98,
			"eta":      "4 mins",
			"distance": "2.1 km",
		},
		{
			"vehicle": map[string]string{
				"id":            "A105",
				"make":          "Ford",
				"model":         "Transit",
				"license_plate": "DXB 99887",
				"status":        "Available",
			},
			"score":    85,
			"eta":      "9 mins",
			"distance": "5.4 km",
		},
	}

	json.NewEncoder(w).Encode(mockResponse)
}

// AssignIncidentHandler assigns a vehicle
func AssignIncidentHandler(w http.ResponseWriter, r *http.Request) {
	idStr := chi.URLParam(r, "id")
	id, _ := strconv.Atoi(idStr)

	var payload struct {
		VehicleID string `json:"vehicle_id"`
		CrewIDs   string `json:"crew_ids"`
	}
	json.NewDecoder(r.Body).Decode(&payload)

	if err := aims.AssignResources(id, payload.VehicleID, payload.CrewIDs, 1); err != nil {
		http.Error(w, "Assignment Failed", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
}

// UpdateIncidentStatusHandler updates the status
func UpdateIncidentStatusHandler(w http.ResponseWriter, r *http.Request) {
	idStr := chi.URLParam(r, "id")
	id, _ := strconv.Atoi(idStr)

	var payload struct {
		Status string `json:"status"`
	}
	json.NewDecoder(r.Body).Decode(&payload)

	if err := aims.UpdateIncidentStatus(id, payload.Status, 1); err != nil {
		http.Error(w, "Update Failed", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
}

// GetIncidentLogsHandler fetches logs for an incident
func GetIncidentLogsHandler(w http.ResponseWriter, r *http.Request) {
	idStr := chi.URLParam(r, "id")
	id, _ := strconv.Atoi(idStr)

	logs, err := aims.GetIncidentLogs(id)
	if err != nil {
		http.Error(w, "Failed to fetch logs", http.StatusInternalServerError)
		return
	}

	json.NewEncoder(w).Encode(logs)
}
