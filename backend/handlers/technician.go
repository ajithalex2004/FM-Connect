package handlers

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
	"github.com/trip-xl/fm-connect/backend/models"
)

func ListTechnicians(w http.ResponseWriter, r *http.Request) {
	techs, err := models.GetAllTechnicians()
	if err != nil {
		fmt.Printf("[Technicians Error] GetAllTechnicians: %v\n", err)
		http.Error(w, "Failed to fetch technicians", http.StatusInternalServerError)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(techs)
}

type UpdateTechProfileRequest struct {
	SkillSet           []string `json:"skill_set"`
	AvailabilityStatus string   `json:"availability_status"`
}

func UpdateTechnicianProfile(w http.ResponseWriter, r *http.Request) {
	idStr := chi.URLParam(r, "id")
	id, err := strconv.Atoi(idStr)
	if err != nil {
		http.Error(w, "Invalid technician ID", http.StatusBadRequest)
		return
	}

	var req UpdateTechProfileRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid input", http.StatusBadRequest)
		return
	}

	if err := models.UpdateTechnicianProfile(id, req.SkillSet, req.AvailabilityStatus); err != nil {
		http.Error(w, "Failed to update profile", http.StatusInternalServerError)
		return
	}
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(map[string]string{"message": "Profile updated"})
}

type CreateTechnicianRequest struct {
	Name     string   `json:"name"`
	Email    string   `json:"email"`
	Mobile   string   `json:"mobile"`
	Password string   `json:"password"`
	SkillSet []string `json:"skill_set"`
}

func CreateTechnician(w http.ResponseWriter, r *http.Request) {
	var req CreateTechnicianRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid input", http.StatusBadRequest)
		return
	}

	if req.Password == "" {
		req.Password = "Target123" // Default password if empty, or enforce validation
	}

	tech, err := models.CreateTechnician(req.Name, req.Email, req.Mobile, req.Password, req.SkillSet)
	if err != nil {
		http.Error(w, "Failed to create technician: "+err.Error(), http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(tech)
}
