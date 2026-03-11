package models

import (
	"time"

	"github.com/trip-xl/fm-connect/backend/db"
)

type Asset struct {
	ID             int       `json:"id"`
	Name           string    `json:"name"`
	Category       string    `json:"category"`
	Location       string    `json:"location"`
	SerialNumber   string    `json:"serial_number"`
	Status         string    `json:"status"`
	PurchaseDate   time.Time `json:"purchase_date"`
	WarrantyExpiry time.Time `json:"warranty_expiry"`
	Latitude       float64   `json:"latitude"`
	Longitude      float64   `json:"longitude"`
	GeofenceRadius int       `json:"geofence_radius"`
	QRCode         string    `json:"qr_code"`
	RFIDTag        string    `json:"rfid_tag"`
	BLETag         string    `json:"ble_tag"`
	CreatedAt      time.Time `json:"created_at"`
	UpdatedAt      time.Time `json:"updated_at"`
}

func GetAllAssets() ([]Asset, error) {
	query := `
		SELECT id, name, COALESCE(category, ''), COALESCE(location, ''), COALESCE(serial_number, ''), status, COALESCE(purchase_date, created_at), COALESCE(warranty_expiry, created_at), COALESCE(latitude, 0), COALESCE(longitude, 0), COALESCE(geofence_radius, 50), COALESCE(qr_code, ''), COALESCE(rfid_tag, ''), COALESCE(ble_tag, ''), created_at, updated_at
		FROM assets
		ORDER BY name ASC
	`
	rows, err := db.DB.Query(query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var assets []Asset
	for rows.Next() {
		var a Asset
		if err := rows.Scan(&a.ID, &a.Name, &a.Category, &a.Location, &a.SerialNumber, &a.Status, &a.PurchaseDate, &a.WarrantyExpiry, &a.Latitude, &a.Longitude, &a.GeofenceRadius, &a.QRCode, &a.RFIDTag, &a.BLETag, &a.CreatedAt, &a.UpdatedAt); err != nil {
			return nil, err
		}
		assets = append(assets, a)
	}
	return assets, nil
}

func GetAssetByID(id int) (*Asset, error) {
	query := `
		SELECT id, name, COALESCE(category, ''), COALESCE(location, ''), COALESCE(serial_number, ''), status, COALESCE(purchase_date, created_at), COALESCE(warranty_expiry, created_at), COALESCE(latitude, 0), COALESCE(longitude, 0), COALESCE(geofence_radius, 50), COALESCE(qr_code, ''), COALESCE(rfid_tag, ''), COALESCE(ble_tag, ''), created_at, updated_at
		FROM assets
		WHERE id = $1
	`
	var a Asset
	err := db.DB.QueryRow(query, id).Scan(&a.ID, &a.Name, &a.Category, &a.Location, &a.SerialNumber, &a.Status, &a.PurchaseDate, &a.WarrantyExpiry, &a.Latitude, &a.Longitude, &a.GeofenceRadius, &a.QRCode, &a.RFIDTag, &a.BLETag, &a.CreatedAt, &a.UpdatedAt)
	if err != nil {
		return nil, err
	}
	return &a, nil
}

func CreateAsset(name, category, location, serialNumber, status string, purchaseDate, warrantyExpiry time.Time, lat, long float64, radius int, qr, rfid, ble string) (*Asset, error) {
	query := `
		INSERT INTO assets (name, category, location, serial_number, status, purchase_date, warranty_expiry, latitude, longitude, geofence_radius, qr_code, rfid_tag, ble_tag)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
		RETURNING id, created_at, updated_at
	`
	a := &Asset{
		Name:           name,
		Category:       category,
		Location:       location,
		SerialNumber:   serialNumber,
		Status:         status,
		PurchaseDate:   purchaseDate,
		WarrantyExpiry: warrantyExpiry,
		Latitude:       lat,
		Longitude:      long,
		GeofenceRadius: radius,
		QRCode:         qr,
		RFIDTag:        rfid,
		BLETag:         ble,
	}
	err := db.DB.QueryRow(query, name, category, location, serialNumber, status, purchaseDate, warrantyExpiry, lat, long, radius, qr, rfid, ble).Scan(&a.ID, &a.CreatedAt, &a.UpdatedAt)
	if err != nil {
		return nil, err
	}
	return a, nil
}

func UpdateAssetLocation(id int, lat, long float64, radius int, location string) error {
	_, err := db.DB.Exec("UPDATE assets SET latitude = $1, longitude = $2, geofence_radius = $3, location = $4, updated_at = NOW() WHERE id = $5", lat, long, radius, location, id)
	return err
}

func UpdateAssetTags(id int, qr, rfid, ble string) error {
	_, err := db.DB.Exec("UPDATE assets SET qr_code = $1, rfid_tag = $2, ble_tag = $3, updated_at = NOW() WHERE id = $4", qr, rfid, ble, id)
	return err
}
