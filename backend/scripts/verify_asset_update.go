package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"time"
)

func main() {
	baseURL := "http://localhost:8081"

	fmt.Println("Starting Asset Update Verification...")
	// 1. Login
	token, err := loginAndGetToken(baseURL, "testadmin@example.com", "password")
	if err != nil {
		fmt.Printf("Login failed: %v\n", err)
		return
	}

	// 2. Create Asset
	assetID := createTestAsset(baseURL, token)
	if assetID == 0 {
		return
	}

	// 3. Update Location
	fmt.Println("Testing Location Update...")
	updateLocation(baseURL, token, assetID, 25.123, 55.456)
	asset := getAsset(baseURL, token, assetID)
	if asset.Latitude != 25.123 || asset.Longitude != 55.456 {
		fmt.Printf("FAIL: Location mismatch. Got %f, %f\n", asset.Latitude, asset.Longitude)
	} else {
		fmt.Println("PASS: Location update verified.")
	}

	// 4. Update QR Code (Partial)
	fmt.Println("Testing Tag Update (QR Only)...")
	updateTags(baseURL, token, assetID, "QR-TEST-1", "")
	asset = getAsset(baseURL, token, assetID)
	if asset.QRCode != "QR-TEST-1" {
		fmt.Printf("FAIL: QR Code not updated. Got %s\n", asset.QRCode)
	} else {
		fmt.Println("PASS: QR Code update verified.")
	}

	// 5. Update RFID Tag (Partial - check if QR preserved)
	fmt.Println("Testing Tag Update (RFID Only)...")
	updateTags(baseURL, token, assetID, "", "RFID-TEST-1")
	asset = getAsset(baseURL, token, assetID)
	if asset.RFIDTag != "RFID-TEST-1" {
		fmt.Printf("FAIL: RFID Tag not updated. Got %s\n", asset.RFIDTag)
	} else if asset.QRCode != "QR-TEST-1" {
		fmt.Printf("FAIL: QR Code wiped out! Got %s\n", asset.QRCode)
	} else {
		fmt.Println("PASS: RFID updated and QR preserved.")
	}

	fmt.Println("Verification Completed.")
}

// Helpers (Reusing similar logic from verify_master.go)

func loginAndGetToken(baseURL, email, password string) (string, error) {
	reqBody, _ := json.Marshal(map[string]string{"email": email, "password": password})
	resp, err := http.Post(baseURL+"/auth/login", "application/json", bytes.NewBuffer(reqBody))
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()
	if resp.StatusCode != 200 {
		return "", fmt.Errorf("status %d", resp.StatusCode)
	}
	var res struct {
		Token string `json:"token"`
	}
	json.NewDecoder(resp.Body).Decode(&res)
	return res.Token, nil
}

func createTestAsset(baseURL, token string) int {
	reqBody, _ := json.Marshal(map[string]interface{}{
		"name":          "Verify Asset",
		"category":      "Test",
		"location":      "Test Lab",
		"serial_number": fmt.Sprintf("SN-%d", time.Now().Unix()),
		"status":        "Active",
		"latitude":      0,
		"longitude":     0,
		"qr_code":       fmt.Sprintf("QR-TEST-%d", time.Now().Unix()),
	})
	req, _ := http.NewRequest("POST", baseURL+"/assets", bytes.NewBuffer(reqBody))
	req.Header.Set("Authorization", "Bearer "+token)
	req.Header.Set("Content-Type", "application/json")
	resp, _ := http.DefaultClient.Do(req)
	defer resp.Body.Close()
	if resp.StatusCode != 201 {
		body, _ := io.ReadAll(resp.Body)
		fmt.Printf("Create Asset Failed: %d %s\n", resp.StatusCode, string(body))
		return 0
	}
	var res struct {
		ID int `json:"id"`
	}
	json.NewDecoder(resp.Body).Decode(&res)
	return res.ID
}

func getAsset(baseURL, token string, id int) Asset {
	// Note: We don't have GetAssetByID endpoint, but ListAssets returns all.
	// For efficiency in test, we just list and find. Or if we added GET /assets/{id}, use that.
	// Current handler only has ListAssets, CreateAsset, UpdateAsset.
	// So we must List and Find.
	req, _ := http.NewRequest("GET", baseURL+"/assets", nil)
	req.Header.Set("Authorization", "Bearer "+token)
	resp, _ := http.DefaultClient.Do(req)
	defer resp.Body.Close()
	var assets []Asset
	json.NewDecoder(resp.Body).Decode(&assets)
	for _, a := range assets {
		if a.ID == id {
			return a
		}
	}
	return Asset{}
}

func updateLocation(baseURL, token string, id int, lat, long float64) {
	reqBody, _ := json.Marshal(map[string]interface{}{"latitude": lat, "longitude": long})
	req, _ := http.NewRequest("PUT", fmt.Sprintf("%s/assets/%d", baseURL, id), bytes.NewBuffer(reqBody))
	req.Header.Set("Authorization", "Bearer "+token)
	req.Header.Set("Content-Type", "application/json")
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		fmt.Printf("Update Loc Request Failed: %v\n", err)
		return
	}
	defer resp.Body.Close()
	if resp.StatusCode != 200 {
		body, _ := io.ReadAll(resp.Body)
		fmt.Printf("Update Loc Failed: %d %s\n", resp.StatusCode, string(body))
	} else {
		fmt.Println("Update Loc Request Sent (200 OK)")
	}
}

func updateTags(baseURL, token string, id int, qr, rfid string) {
	data := map[string]interface{}{}
	if qr != "" {
		data["qr_code"] = qr
	}
	if rfid != "" {
		data["rfid_tag"] = rfid
	}
	reqBody, _ := json.Marshal(data)
	req, _ := http.NewRequest("PUT", fmt.Sprintf("%s/assets/%d", baseURL, id), bytes.NewBuffer(reqBody))
	req.Header.Set("Authorization", "Bearer "+token)
	req.Header.Set("Content-Type", "application/json")
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		fmt.Printf("Update Tag Request Failed: %v\n", err)
		return
	}
	defer resp.Body.Close()
	if resp.StatusCode != 200 {
		body, _ := io.ReadAll(resp.Body)
		fmt.Printf("Update Tag Failed: %d %s\n", resp.StatusCode, string(body))
	} else {
		fmt.Println("Update Tag Request Sent (200 OK)")
	}
}

type Asset struct {
	ID        int     `json:"id"`
	Latitude  float64 `json:"latitude"`
	Longitude float64 `json:"longitude"`
	QRCode    string  `json:"qr_code"`
	RFIDTag   string  `json:"rfid_tag"`
}
