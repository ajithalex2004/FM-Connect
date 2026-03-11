package handlers

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/trip-xl/fm-connect/backend/models"
	"github.com/trip-xl/fm-connect/backend/utils"
)

func ListAssets(w http.ResponseWriter, r *http.Request) {
	assets, err := models.GetAllAssets()
	if err != nil {
		http.Error(w, "Failed to fetch assets", http.StatusInternalServerError)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(assets)
}

type CreateAssetRequest struct {
	Name           string  `json:"name"`
	Category       string  `json:"category"`
	Location       string  `json:"location"`
	SerialNumber   string  `json:"serial_number"`
	Status         string  `json:"status"`
	PurchaseDate   string  `json:"purchase_date"`
	WarrantyExpiry string  `json:"warranty_expiry"`
	Latitude       float64 `json:"latitude"`
	Longitude      float64 `json:"longitude"`
	GeofenceRadius int     `json:"geofence_radius"`
	QRCode         string  `json:"qr_code"`
	RFIDTag        string  `json:"rfid_tag"`
	BLETag         string  `json:"ble_tag"`
}

func CreateAsset(w http.ResponseWriter, r *http.Request) {
	var req CreateAssetRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid input", http.StatusBadRequest)
		return
	}

	// Parse Dates
	pDate, _ := time.Parse("2006-01-02", req.PurchaseDate)
	wDate, err := time.Parse("2006-01-02", req.WarrantyExpiry)
	if err != nil {
		http.Error(w, "Invalid warranty date format", http.StatusBadRequest)
		return
	}
	if req.Status == "" {
		req.Status = "Active"
	}
	if req.GeofenceRadius == 0 {
		req.GeofenceRadius = 50 // Default 50m
	}

	asset, err := models.CreateAsset(req.Name, req.Category, req.Location, req.SerialNumber, req.Status, pDate, wDate, req.Latitude, req.Longitude, req.GeofenceRadius, req.QRCode, req.RFIDTag, req.BLETag)
	if err != nil {
		http.Error(w, "Failed to create asset: "+err.Error(), http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(asset)
}

func UpdateAsset(w http.ResponseWriter, r *http.Request) {
	// We'll use a map to handle partial updates or a struct with pointers
	// For simplicity, let's use a struct but check for zero values or specific update types
	// Actually, let's look at the implementation plan: we need dedicated endpoints or a smart PUT?
	// Let's go with a smart PUT that checks what's in the body.

	idStr := chi.URLParam(r, "id")
	id, _ := strconv.Atoi(idStr)

	var req struct {
		Latitude       *float64 `json:"latitude"`
		Longitude      *float64 `json:"longitude"`
		GeofenceRadius *int     `json:"geofence_radius"`
		QRCode         *string  `json:"qr_code"`
		RFIDTag        *string  `json:"rfid_tag"`
		BLETag         *string  `json:"ble_tag"`
		Location       *string  `json:"location"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid input", http.StatusBadRequest)
		return
	}

	// Update Location
	if req.Latitude != nil && req.Longitude != nil {
		fmt.Printf("[DEBUG] UpdateAsset for ID %d: Lat=%f, Long=%f, ReqLocation=%v\n", id, *req.Latitude, *req.Longitude, req.Location)
		if req.Location != nil {
			fmt.Printf("[DEBUG] ReqLocation Content: '%s'\n", *req.Location)
		}

		// Fetch existing asset to merge text location if not provided
		existingAsset, err := models.GetAssetByID(id)
		if err != nil {
			http.Error(w, "Asset not found", http.StatusNotFound)
			return
		}

		radius := existingAsset.GeofenceRadius
		if req.GeofenceRadius != nil {
			radius = *req.GeofenceRadius
		}

		location := existingAsset.Location
		if req.Location != nil && *req.Location != "" {
			location = *req.Location
			fmt.Println("[DEBUG] Using Client-provided Location:", location)
		} else {
			// Fallback: Server-side reverse geocoding
			fmt.Println("[DEBUG] No Client Location. Attempting Server-Side Geocoding...")
			if addr, err := utils.ReverseGeocode(*req.Latitude, *req.Longitude); err == nil {
				location = addr
				fmt.Println("[DEBUG] Server-Side Geocoding Success:", location)
			} else {
				fmt.Printf("[DEBUG] Server-side geocoding failed: %v\n", err)
			}
		}

		if err := models.UpdateAssetLocation(id, *req.Latitude, *req.Longitude, radius, location); err != nil {
			http.Error(w, "Failed to update location", http.StatusInternalServerError)
			return
		}
	}

	// Update Tags
	if req.QRCode != nil || req.RFIDTag != nil || req.BLETag != nil {
		// Fetch existing asset to prevent overwriting
		existingAsset, err := models.GetAssetByID(id)
		if err != nil {
			http.Error(w, "Asset not found", http.StatusNotFound)
			return
		}

		qr := existingAsset.QRCode
		rfid := existingAsset.RFIDTag
		ble := existingAsset.BLETag

		if req.QRCode != nil {
			qr = *req.QRCode
		}
		if req.RFIDTag != nil {
			rfid = *req.RFIDTag
		}
		if req.BLETag != nil {
			ble = *req.BLETag
		}

		if err := models.UpdateAssetTags(id, qr, rfid, ble); err != nil {
			http.Error(w, "Failed to update tags", http.StatusInternalServerError)
			return
		}
	}

	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(map[string]string{"message": "Asset updated successfully"})
}
