package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
	"github.com/trip-xl/fm-connect/backend/middleware"
	"github.com/trip-xl/fm-connect/backend/models"
)

// ListInventory returns all items
func ListInventory(w http.ResponseWriter, r *http.Request) {
	items, err := models.GetAllInventory()
	if err != nil {
		http.Error(w, "Failed to fetch inventory", http.StatusInternalServerError)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(items)
}

// CreateInventory adds a new item
func CreateInventory(w http.ResponseWriter, r *http.Request) {
	var req struct {
		SKU          string  `json:"sku"`
		Name         string  `json:"name"`
		Quantity     int     `json:"quantity"`
		UnitPrice    float64 `json:"unit_price"`
		Category     string  `json:"category"`
		ReorderLevel int     `json:"reorder_level"`
		Location     string  `json:"location"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid input", http.StatusBadRequest)
		return
	}

	if err := models.CreateInventoryItem(req.SKU, req.Name, req.Category, req.Location, req.Quantity, req.ReorderLevel, req.UnitPrice); err != nil {
		http.Error(w, "Failed to create item", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(map[string]string{"message": "Item created"})
}

type AssignInventoryRequest struct {
	InventoryID  int  `json:"inventory_id"`
	TechnicianID int  `json:"technician_id"`
	Quantity     int  `json:"quantity"`
	JobID        *int `json:"job_id,omitempty"`
}

func AssignInventory(w http.ResponseWriter, r *http.Request) {
	adminID, ok := r.Context().Value(middleware.UserIDKey).(int)
	if !ok {
		// Fallback or error
		adminID = 1
	}

	var req AssignInventoryRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid payload", http.StatusBadRequest)
		return
	}

	// Use CreateAssignment (Pending) instead of direct AssignInventoryToTech
	err := models.CreateAssignment(adminID, req.InventoryID, req.TechnicianID, req.Quantity, req.JobID)
	if err != nil {
		http.Error(w, "Error assigning inventory: "+err.Error(), http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusCreated)
	w.Write([]byte(`{"message": "Assignment created (pending acceptance)"}`))
}

func UseJobInventory(w http.ResponseWriter, r *http.Request) {
	// Parse URL params
	jobIDStr := chi.URLParam(r, "id") // job_id from URL
	jobID, err := strconv.Atoi(jobIDStr)
	if err != nil {
		http.Error(w, "Invalid job ID", http.StatusBadRequest)
		return
	}

	// Parse body
	var req struct {
		InventoryID int `json:"inventory_id"`
		Quantity    int `json:"quantity"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid payload", http.StatusBadRequest)
		return
	}

	// Get Tech ID from context
	techID := 1
	if userID, ok := r.Context().Value(middleware.UserIDKey).(int); ok {
		techID = userID
	}

	if err := models.UseInventoryInJob(techID, jobID, req.InventoryID, req.Quantity); err != nil {
		http.Error(w, "Failed to use inventory: "+err.Error(), http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(map[string]string{"message": "Inventory usage recorded"})
}

func GetJobInventoryHandler(w http.ResponseWriter, r *http.Request) {
	jobIDStr := chi.URLParam(r, "id")
	jobID, err := strconv.Atoi(jobIDStr)
	if err != nil {
		http.Error(w, "Invalid job ID", http.StatusBadRequest)
		return
	}

	items, err := models.GetInventoryUsedInJob(jobID)
	if err != nil {
		http.Error(w, "Failed to fetch job inventory", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(items)
}

func ReturnTechInventory(w http.ResponseWriter, r *http.Request) {
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(map[string]string{"message": "Inventory returned (mock)"})
}

func GetTechnicianInventoryHandler(w http.ResponseWriter, r *http.Request) {
	techIDStr := chi.URLParam(r, "id")
	techID, err := strconv.Atoi(techIDStr)
	if err != nil {
		http.Error(w, "Invalid technician ID", http.StatusBadRequest)
		return
	}

	items, err := models.GetTechnicianInventory(techID)
	if err != nil {
		http.Error(w, "Error fetching tech inventory", http.StatusInternalServerError)
		return
	}
	json.NewEncoder(w).Encode(items)
}

func GetInventoryAnalyticsHandler(w http.ResponseWriter, r *http.Request) {
	stats, err := models.GetInventoryAnalytics()
	if err != nil {
		http.Error(w, "Failed to fetch analytics", http.StatusInternalServerError)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(stats)
}

func GetMyPendingAssignments(w http.ResponseWriter, r *http.Request) {
	idStr := chi.URLParam(r, "id")
	id, err := strconv.Atoi(idStr)
	if err != nil {
		http.Error(w, "Invalid technician ID", http.StatusBadRequest)
		return
	}

	items, err := models.GetPendingAssignments(id)
	if err != nil {
		http.Error(w, "Failed to fetch pending assignments", http.StatusInternalServerError)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(items)
}

func AcceptAssignmentHandler(w http.ResponseWriter, r *http.Request) {
	assignmentIDStr := chi.URLParam(r, "assignmentId")
	assignmentID, err := strconv.Atoi(assignmentIDStr)
	if err != nil {
		http.Error(w, "Invalid assignment ID", http.StatusBadRequest)
		return
	}

	techID := 1
	if userID, ok := r.Context().Value(middleware.UserIDKey).(int); ok {
		techID = userID
	}

	if err := models.AcceptAssignment(assignmentID, techID); err != nil {
		http.Error(w, "Failed to accept assignment: "+err.Error(), http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(map[string]string{"message": "Assignment accepted"})
}

type ReturnInventoryRequest struct {
	InventoryID int `json:"inventory_id"`
	Quantity    int `json:"quantity"`
}

func ReturnInventoryHandler(w http.ResponseWriter, r *http.Request) {
	idStr := chi.URLParam(r, "id")
	techID, err := strconv.Atoi(idStr)
	if err != nil {
		http.Error(w, "Invalid technician ID", http.StatusBadRequest)
		return
	}

	var req ReturnInventoryRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid payload", http.StatusBadRequest)
		return
	}

	if err := models.ReturnInventory(techID, req.InventoryID, req.Quantity); err != nil {
		http.Error(w, "Failed to create return request: "+err.Error(), http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(map[string]string{"message": "Return request submitted"})
}

func GetPendingReturnsHandler(w http.ResponseWriter, r *http.Request) {
	items, err := models.GetPendingReturns()
	if err != nil {
		http.Error(w, "Failed to fetch pending returns", http.StatusInternalServerError)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(items)
}

func ApproveReturnRequestHandler(w http.ResponseWriter, r *http.Request) {
	idStr := chi.URLParam(r, "id")
	returnID, err := strconv.Atoi(idStr)
	if err != nil {
		http.Error(w, "Invalid return ID", http.StatusBadRequest)
		return
	}

	// Admin ID from context
	adminID := 1
	if userID, ok := r.Context().Value(middleware.UserIDKey).(int); ok {
		adminID = userID
	}

	if err := models.ApproveReturnRequest(returnID, adminID); err != nil {
		http.Error(w, "Failed to approve return: "+err.Error(), http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(map[string]string{"message": "Return approved"})
}
