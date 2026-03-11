package handlers

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/trip-xl/fm-connect/backend/models"
)

// ListCorporatesHandler GET /corporates
func ListCorporatesHandler(w http.ResponseWriter, r *http.Request) {
	corps, err := models.GetAllCorporates()
	if err != nil {
		http.Error(w, "Failed to fetch corporates", http.StatusInternalServerError)
		return
	}
	json.NewEncoder(w).Encode(corps)
}

// CreateCorporateHandler POST /corporates
func CreateCorporateHandler(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Name           string `json:"name"`
		Type           string `json:"type"`
		CorporateIDStr string `json:"corporate_id_str"`
		ContractStart  string `json:"contract_start"`
		ContractEnd    string `json:"contract_end"`
		ContractType   string `json:"contract_type"`
		SLATier        string `json:"sla_tier"`
		BillingMode    string `json:"billing_mode"`
		BillingType    string `json:"billing_type"`
		CostCenter     string `json:"cost_center"`
		ContactName    string `json:"contact_name"`
		ContactPhone   string `json:"contact_phone"`
		ContactEmail   string `json:"contact_email"`
		ApprovalMode   string `json:"approval_mode"`
		Escalation     string `json:"escalation_matrix"`
		ContractDocURL string `json:"contract_doc_url"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid input", http.StatusBadRequest)
		return
	}

	start, _ := time.Parse("2006-01-02", req.ContractStart)
	end, _ := time.Parse("2006-01-02", req.ContractEnd)

	c := &models.Corporate{
		Name:           req.Name,
		Type:           req.Type,
		CorporateIDStr: req.CorporateIDStr,
		ContractType:   req.ContractType,
		ContractStart:  start,
		ContractEnd:    end,
		SLATier:        req.SLATier,
		BillingMode:    req.BillingMode,
		BillingType:    req.BillingType,
		CostCenter:     req.CostCenter,
		ContactName:    req.ContactName,
		ContactPhone:   req.ContactPhone,
		ContactEmail:   req.ContactEmail,
		ApprovalMode:   req.ApprovalMode,
		Escalation:     req.Escalation,
		ContractDocURL: req.ContractDocURL,
	}

	if err := models.CreateCorporate(c); err != nil {
		http.Error(w, "Failed to create corporate", http.StatusInternalServerError)
		return
	}
	json.NewEncoder(w).Encode(c)
}

// UpdateCorporateHandler PUT /corporates/{id}
func UpdateCorporateHandler(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.Atoi(chi.URLParam(r, "id"))

	var req struct {
		Name           string `json:"name"`
		Type           string `json:"type"`
		CorporateIDStr string `json:"corporate_id_str"`
		ContractStart  string `json:"contract_start"`
		ContractEnd    string `json:"contract_end"`
		ContractType   string `json:"contract_type"`
		SLATier        string `json:"sla_tier"`
		BillingMode    string `json:"billing_mode"`
		BillingType    string `json:"billing_type"`
		CostCenter     string `json:"cost_center"`
		ContactName    string `json:"contact_name"`
		ContactPhone   string `json:"contact_phone"`
		ContactEmail   string `json:"contact_email"`
		ApprovalMode   string `json:"approval_mode"`
		Escalation     string `json:"escalation_matrix"`
		ContractDocURL string `json:"contract_doc_url"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid input", http.StatusBadRequest)
		return
	}

	start, _ := time.Parse("2006-01-02", req.ContractStart)
	end, _ := time.Parse("2006-01-02", req.ContractEnd)

	c := &models.Corporate{
		ID:             id,
		Name:           req.Name,
		Type:           req.Type,
		CorporateIDStr: req.CorporateIDStr,
		ContractType:   req.ContractType,
		ContractStart:  start,
		ContractEnd:    end,
		SLATier:        req.SLATier,
		BillingMode:    req.BillingMode,
		BillingType:    req.BillingType,
		CostCenter:     req.CostCenter,
		ContactName:    req.ContactName,
		ContactPhone:   req.ContactPhone,
		ContactEmail:   req.ContactEmail,
		ApprovalMode:   req.ApprovalMode,
		Escalation:     req.Escalation,
		ContractDocURL: req.ContractDocURL,
	}

	if err := models.UpdateCorporate(c); err != nil {
		http.Error(w, "Failed to update corporate", http.StatusInternalServerError)
		return
	}
	json.NewEncoder(w).Encode(c)
}

// DeleteCorporateHandler DELETE /corporates/{id}
func DeleteCorporateHandler(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.Atoi(chi.URLParam(r, "id"))
	if err := models.DeleteCorporate(id); err != nil {
		http.Error(w, "Failed to delete corporate", http.StatusInternalServerError)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

// CreateSiteHandler POST /sites
func CreateSiteHandler(w http.ResponseWriter, r *http.Request) {
	var s models.Site
	if err := json.NewDecoder(r.Body).Decode(&s); err != nil {
		http.Error(w, "Invalid input", http.StatusBadRequest)
		return
	}
	if err := models.CreateSite(&s); err != nil {
		http.Error(w, "Failed to create site", http.StatusInternalServerError)
		return
	}
	json.NewEncoder(w).Encode(s)
}

// ListSitesHandler GET /corporates/{id}/sites
func ListSitesHandler(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.Atoi(chi.URLParam(r, "id"))
	sites, err := models.GetSitesByCorporate(id)
	if err != nil {
		http.Error(w, "Failed to fetch sites", http.StatusInternalServerError)
		return
	}
	json.NewEncoder(w).Encode(sites)
}

// UpdateSiteHandler PUT /sites/{id}
func UpdateSiteHandler(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.Atoi(chi.URLParam(r, "id"))
	var s models.Site
	if err := json.NewDecoder(r.Body).Decode(&s); err != nil {
		http.Error(w, "Invalid input", http.StatusBadRequest)
		return
	}
	s.ID = id
	if err := models.UpdateSite(&s); err != nil {
		http.Error(w, "Failed to update site", http.StatusInternalServerError)
		return
	}
	json.NewEncoder(w).Encode(s)
}

// DeleteSiteHandler DELETE /sites/{id}
func DeleteSiteHandler(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.Atoi(chi.URLParam(r, "id"))
	if err := models.DeleteSite(id); err != nil {
		http.Error(w, "Failed to delete site", http.StatusInternalServerError)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

// CreateBuildingHandler POST /buildings
func CreateBuildingHandler(w http.ResponseWriter, r *http.Request) {
	var b models.Building
	if err := json.NewDecoder(r.Body).Decode(&b); err != nil {
		http.Error(w, "Invalid input", http.StatusBadRequest)
		return
	}
	if err := models.CreateBuilding(&b); err != nil {
		http.Error(w, "Failed to create building", http.StatusInternalServerError)
		return
	}
	json.NewEncoder(w).Encode(b)
}

// ListBuildingsHandler GET /sites/{id}/buildings
func ListBuildingsHandler(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.Atoi(chi.URLParam(r, "id"))
	buildings, err := models.GetBuildingsBySite(id)
	if err != nil {
		http.Error(w, "Failed to fetch buildings", http.StatusInternalServerError)
		return
	}
	json.NewEncoder(w).Encode(buildings)
}

// UpdateBuildingHandler PUT /buildings/{id}
func UpdateBuildingHandler(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.Atoi(chi.URLParam(r, "id"))
	var b models.Building
	if err := json.NewDecoder(r.Body).Decode(&b); err != nil {
		http.Error(w, "Invalid input", http.StatusBadRequest)
		return
	}
	b.ID = id
	if err := models.UpdateBuilding(&b); err != nil {
		http.Error(w, "Failed to update building", http.StatusInternalServerError)
		return
	}
	json.NewEncoder(w).Encode(b)
}

// DeleteBuildingHandler DELETE /buildings/{id}
func DeleteBuildingHandler(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.Atoi(chi.URLParam(r, "id"))
	if err := models.DeleteBuilding(id); err != nil {
		http.Error(w, "Failed to delete building", http.StatusInternalServerError)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

// CreateFloorHandler POST /floors
func CreateFloorHandler(w http.ResponseWriter, r *http.Request) {
	var f models.Floor
	if err := json.NewDecoder(r.Body).Decode(&f); err != nil {
		http.Error(w, "Invalid input", http.StatusBadRequest)
		return
	}
	if err := models.CreateFloor(&f); err != nil {
		http.Error(w, "Failed to create floor", http.StatusInternalServerError)
		return
	}
	json.NewEncoder(w).Encode(f)
}

// ListFloorsHandler GET /buildings/{id}/floors
func ListFloorsHandler(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.Atoi(chi.URLParam(r, "id"))
	floors, err := models.GetFloorsByBuilding(id)
	if err != nil {
		http.Error(w, "Failed to fetch floors", http.StatusInternalServerError)
		return
	}
	json.NewEncoder(w).Encode(floors)
}

// UpdateFloorHandler PUT /floors/{id}
func UpdateFloorHandler(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.Atoi(chi.URLParam(r, "id"))
	var f models.Floor
	if err := json.NewDecoder(r.Body).Decode(&f); err != nil {
		http.Error(w, "Invalid input", http.StatusBadRequest)
		return
	}
	f.ID = id
	if err := models.UpdateFloor(&f); err != nil {
		http.Error(w, "Failed to update floor", http.StatusInternalServerError)
		return
	}
	json.NewEncoder(w).Encode(f)
}

// DeleteFloorHandler DELETE /floors/{id}
func DeleteFloorHandler(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.Atoi(chi.URLParam(r, "id"))
	if err := models.DeleteFloor(id); err != nil {
		http.Error(w, "Failed to delete floor", http.StatusInternalServerError)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

// CreateUnitHandler POST /units
func CreateUnitHandler(w http.ResponseWriter, r *http.Request) {
	var u models.Unit
	if err := json.NewDecoder(r.Body).Decode(&u); err != nil {
		http.Error(w, "Invalid input", http.StatusBadRequest)
		return
	}
	if err := models.CreateUnit(&u); err != nil {
		http.Error(w, "Failed to create unit", http.StatusInternalServerError)
		return
	}
	json.NewEncoder(w).Encode(u)
}

// ListUnitsHandler GET /floors/{id}/units
func ListUnitsHandler(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.Atoi(chi.URLParam(r, "id"))
	units, err := models.GetUnitsByFloor(id)
	if err != nil {
		http.Error(w, "Failed to fetch units", http.StatusInternalServerError)
		return
	}
	json.NewEncoder(w).Encode(units)
}

// UpdateUnitHandler PUT /units/{id}
func UpdateUnitHandler(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.Atoi(chi.URLParam(r, "id"))
	var u models.Unit
	if err := json.NewDecoder(r.Body).Decode(&u); err != nil {
		http.Error(w, "Invalid input", http.StatusBadRequest)
		return
	}
	u.ID = id
	if err := models.UpdateUnit(&u); err != nil {
		http.Error(w, "Failed to update unit", http.StatusInternalServerError)
		return
	}
	json.NewEncoder(w).Encode(u)
}

// DeleteUnitHandler DELETE /units/{id}
func DeleteUnitHandler(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.Atoi(chi.URLParam(r, "id"))
	if err := models.DeleteUnit(id); err != nil {
		http.Error(w, "Failed to delete unit", http.StatusInternalServerError)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

// AnalyzeContractHandler POST /corporates/analyze
func AnalyzeContractHandler(w http.ResponseWriter, r *http.Request) {
	// 1. Limit file size (e.g., 10MB)
	r.ParseMultipartForm(10 << 20)

	file, handler, err := r.FormFile("contract")
	if err != nil {
		http.Error(w, "Error retrieving file", http.StatusBadRequest)
		return
	}
	defer file.Close()

	// 2. Save File (Mock)
	fmt.Printf("Uploaded File: %+v\n", handler.Filename)
	fmt.Printf("File Size: %+v\n", handler.Size)
	fmt.Printf("MIME Header: %+v\n", handler.Header)

	mockFilePath := "/uploads/contracts/" + handler.Filename

	// 3. AI Analysis (Mock)
	mockResult := map[string]interface{}{
		"success":   true,
		"file_path": mockFilePath,
		"data": map[string]string{
			"name":             "Global Tech Park",
			"contract_start":   "2025-01-01",
			"contract_end":     "2026-12-31",
			"contract_type":    "SLA",
			"sla_tier":         "Platinum",
			"billing_mode":     "Tenant-wise",
			"billing_type":     "Contract",
			"cost_center":      "CC-MOCK-999",
			"contact_name":     "AI Extracted Manager",
			"contact_email":    "ai.manager@globaltech.com",
			"contact_phone":    "+971555123456",
			"corporate_id_str": "CORP-AI-001",
		},
		"message": "Contract analyzed successfully (AI Mock Mode)",
	}

	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(mockResult)
}
