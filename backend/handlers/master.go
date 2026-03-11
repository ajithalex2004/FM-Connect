package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
	"github.com/trip-xl/fm-connect/backend/models"
)

// Service Types
func GetServiceTypes(w http.ResponseWriter, r *http.Request) {
	types, err := models.GetAllServiceTypes()
	if err != nil {
		http.Error(w, "Failed to fetch service types", http.StatusInternalServerError)
		return
	}
	json.NewEncoder(w).Encode(types)
}

func CreateServiceType(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Name        string `json:"name"`
		Description string `json:"description"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	st, err := models.CreateServiceType(req.Name, req.Description)
	if err != nil {
		http.Error(w, "Failed to create service type", http.StatusInternalServerError)
		return
	}
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(st)
}

func DeleteServiceType(w http.ResponseWriter, r *http.Request) {
	idStr := chi.URLParam(r, "id")
	id, err := strconv.Atoi(idStr)
	if err != nil {
		http.Error(w, "Invalid ID", http.StatusBadRequest)
		return
	}

	if err := models.DeleteServiceType(id); err != nil {
		http.Error(w, "Failed to delete service type", http.StatusInternalServerError)
		return
	}
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(map[string]string{"message": "Deleted successfully"})
}

func UpdateServiceType(w http.ResponseWriter, r *http.Request) {
	idStr := chi.URLParam(r, "id")
	id, err := strconv.Atoi(idStr)
	if err != nil {
		http.Error(w, "Invalid ID", http.StatusBadRequest)
		return
	}

	var req struct {
		Name        string `json:"name"`
		Description string `json:"description"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	st, err := models.UpdateServiceType(id, req.Name, req.Description)
	if err != nil {
		http.Error(w, "Failed to update service type", http.StatusInternalServerError)
		return
	}
	json.NewEncoder(w).Encode(st)
}

// Categories
func GetCategories(w http.ResponseWriter, r *http.Request) {
	categories, err := models.GetAllCategories()
	if err != nil {
		http.Error(w, "Failed to fetch categories", http.StatusInternalServerError)
		return
	}
	json.NewEncoder(w).Encode(categories)
}

func CreateCategory(w http.ResponseWriter, r *http.Request) {
	var req struct {
		ServiceTypeID *int   `json:"service_type_id"`
		Name          string `json:"name"`
		Description   string `json:"description"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	c, err := models.CreateCategory(req.Name, req.Description, req.ServiceTypeID)
	if err != nil {
		http.Error(w, "Failed to create category", http.StatusInternalServerError)
		return
	}
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(c)
}

func UpdateCategory(w http.ResponseWriter, r *http.Request) {
	idStr := chi.URLParam(r, "id")
	id, err := strconv.Atoi(idStr)
	if err != nil {
		http.Error(w, "Invalid ID", http.StatusBadRequest)
		return
	}

	var req struct {
		ServiceTypeID *int   `json:"service_type_id"`
		Name          string `json:"name"`
		Description   string `json:"description"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	c, err := models.UpdateCategory(id, req.Name, req.Description, req.ServiceTypeID)
	if err != nil {
		http.Error(w, "Failed to update category", http.StatusInternalServerError)
		return
	}
	json.NewEncoder(w).Encode(c)
}

func DeleteCategory(w http.ResponseWriter, r *http.Request) {
	idStr := chi.URLParam(r, "id")
	id, err := strconv.Atoi(idStr)
	if err != nil {
		http.Error(w, "Invalid ID", http.StatusBadRequest)
		return
	}

	if err := models.DeleteCategory(id); err != nil {
		http.Error(w, "Failed to delete category", http.StatusInternalServerError)
		return
	}
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(map[string]string{"message": "Deleted successfully"})
}

// Sub Categories
func GetSubCategories(w http.ResponseWriter, r *http.Request) {
	categoryIDStr := r.URL.Query().Get("category_id")
	var subCategories []models.RequestSubCategory
	var err error

	if categoryIDStr != "" {
		categoryID, _ := strconv.Atoi(categoryIDStr)
		subCategories, err = models.GetSubCategoriesByCategoryID(categoryID)
	} else {
		subCategories, err = models.GetAllSubCategories()
	}

	if err != nil {
		http.Error(w, "Failed to fetch sub-categories", http.StatusInternalServerError)
		return
	}
	json.NewEncoder(w).Encode(subCategories)
}

func CreateSubCategory(w http.ResponseWriter, r *http.Request) {
	var req struct {
		CategoryID  int    `json:"category_id"`
		Name        string `json:"name"`
		Description string `json:"description"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	s, err := models.CreateSubCategory(req.CategoryID, req.Name, req.Description)
	if err != nil {
		http.Error(w, "Failed to create sub-category", http.StatusInternalServerError)
		return
	}
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(s)
}

func UpdateSubCategory(w http.ResponseWriter, r *http.Request) {
	idStr := chi.URLParam(r, "id")
	id, err := strconv.Atoi(idStr)
	if err != nil {
		http.Error(w, "Invalid ID", http.StatusBadRequest)
		return
	}

	var req struct {
		CategoryID  int    `json:"category_id"`
		Name        string `json:"name"`
		Description string `json:"description"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	s, err := models.UpdateSubCategory(id, req.CategoryID, req.Name, req.Description)
	if err != nil {
		http.Error(w, "Failed to update sub-category", http.StatusInternalServerError)
		return
	}
	json.NewEncoder(w).Encode(s)
}

func DeleteSubCategory(w http.ResponseWriter, r *http.Request) {
	idStr := chi.URLParam(r, "id")
	id, err := strconv.Atoi(idStr)
	if err != nil {
		http.Error(w, "Invalid ID", http.StatusBadRequest)
		return
	}

	if err := models.DeleteSubCategory(id); err != nil {
		http.Error(w, "Failed to delete sub-category", http.StatusInternalServerError)
		return
	}
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(map[string]string{"message": "Deleted successfully"})
}
