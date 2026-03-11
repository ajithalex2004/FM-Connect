package handlers

import (
	"encoding/json"
	"net/http"

	"strings"

	"github.com/trip-xl/fm-connect/backend/middleware"
	"github.com/trip-xl/fm-connect/backend/models"
	"github.com/trip-xl/fm-connect/backend/utils"
)

type RegisterRequest struct {
	Name     string `json:"name"`
	Email    string `json:"email"`
	Mobile   string `json:"mobile"`
	Password string `json:"password"`
	Role     string `json:"role"`
}

type LoginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type AuthResponse struct {
	Token string       `json:"token"`
	User  *models.User `json:"user"`
}

func Register(w http.ResponseWriter, r *http.Request) {
	var req RegisterRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid request payload", http.StatusBadRequest)
		return
	}

	if req.Role == "" {
		req.Role = "tenant" // Default role
	}

	// Logic: Check Authorization List
	var status string = "Pending"
	var corpID *int
	var unitID *int

	// Only check for tenants/requestors
	if req.Role == "tenant" || req.Role == "requestor" {
		authReq, err := models.GetAuthorizedRequestor(req.Mobile, req.Email)
		if err == nil && authReq != nil {
			// Found in list - Check Domain Validation
			corp, err := models.GetCorporateByID(authReq.CorporateID)
			if err == nil && corp.AllowedDomains != "" {
				// Validate Domain
				parts := strings.Split(req.Email, "@")
				if len(parts) == 2 {
					domain := parts[1]
					allowed := false
					for _, d := range strings.Split(corp.AllowedDomains, ",") {
						if strings.TrimSpace(d) == domain {
							allowed = true
							break
						}
					}
					if !allowed {
						http.Error(w, "Email domain not allowed for this corporate", http.StatusForbidden)
						return
					}
				}
			}

			status = "Approved"
			val := authReq.CorporateID
			corpID = &val
			unitID = authReq.UnitID
		}
	} else {
		// Admin/Manager/Technician might need manual approval or different flow
		// keeping them as pending or approved depends on policy.
		// For now, let's keep them as Pending unless manual override
		status = "Pending"
		if req.Role == "admin" {
			status = "Approved"
		} // Dev only
	}

	user, err := models.CreateUser(req.Name, req.Email, req.Mobile, req.Password, req.Role, status, corpID, unitID)
	if err != nil {
		http.Error(w, "Error creating user: "+err.Error(), http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(user)
}

func Login(w http.ResponseWriter, r *http.Request) {
	var req LoginRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid request payload", http.StatusBadRequest)
		return
	}

	user, err := models.GetUserByEmail(req.Email)
	if err != nil {
		http.Error(w, "Invalid email or password", http.StatusUnauthorized)
		return
	}

	if err := models.CheckPassword(user.Password, req.Password); err != nil {
		http.Error(w, "Invalid email or password", http.StatusUnauthorized)
		return
	}

	token, err := utils.GenerateToken(user.ID, user.Email, user.Role)
	if err != nil {
		http.Error(w, "Error generating token", http.StatusInternalServerError)
		return
	}

	response := AuthResponse{
		Token: token,
		User:  user,
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

func GetMe(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value(middleware.UserIDKey).(int)
	if !ok {
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
		return
	}

	user, err := models.GetUserByID(userID)
	if err != nil {
		http.Error(w, "User not found", http.StatusNotFound)
		return
	}

	var corp *models.Corporate
	if user.CorporateID != nil {
		corp, _ = models.GetCorporateByID(*user.CorporateID)
	}

	var address *models.ResolvedAddress
	if user.UnitID != nil {
		address, _ = models.GetAddressByUnitID(*user.UnitID)
	}

	response := map[string]interface{}{
		"user":      user,
		"corporate": corp,
		"address":   address,
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}
