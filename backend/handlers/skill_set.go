package handlers

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
	"github.com/trip-xl/fm-connect/backend/models"
)

func ListSkillSets(w http.ResponseWriter, r *http.Request) {
	skillSets, err := models.GetAllSkillSets()
	if err != nil {
		http.Error(w, "Failed to fetch skill sets", http.StatusInternalServerError)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(skillSets)
}

type CreateSkillSetRequest struct {
	Name     string `json:"name"`
	Category string `json:"category"`
}

func CreateSkillSet(w http.ResponseWriter, r *http.Request) {
	var req CreateSkillSetRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		fmt.Printf("Failed to decode request body: %v\n", err)
		http.Error(w, "Invalid input", http.StatusBadRequest)
		return
	}

	fmt.Printf("Creating skill set: name=%s, category=%s\n", req.Name, req.Category)

	skillSet, err := models.CreateSkillSet(req.Name, req.Category)
	if err != nil {
		fmt.Printf("Failed to create skill set in database: %v\n", err)
		http.Error(w, fmt.Sprintf("Failed to create skill set: %v", err), http.StatusInternalServerError)
		return
	}

	fmt.Printf("Successfully created skill set with ID: %d\n", skillSet.ID)
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(skillSet)
}

func DeleteSkillSet(w http.ResponseWriter, r *http.Request) {
	idStr := chi.URLParam(r, "id")
	id, err := strconv.Atoi(idStr)
	if err != nil {
		http.Error(w, "Invalid ID", http.StatusBadRequest)
		return
	}

	if err := models.DeleteSkillSet(id); err != nil {
		http.Error(w, "Failed to delete skill set", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(map[string]string{"message": "Skill set deleted"})
}
