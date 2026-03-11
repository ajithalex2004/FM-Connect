package utils

import (
	"encoding/json"
	"fmt"
	"net/http"
	"time"
)

type ValidatedAddress struct {
	DisplayName string `json:"display_name"`
}

func ReverseGeocode(lat, long float64) (string, error) {
	url := fmt.Sprintf("https://nominatim.openstreetmap.org/reverse?format=json&lat=%f&lon=%f&zoom=18&addressdetails=1", lat, long)

	client := http.Client{
		Timeout: 5 * time.Second,
	}

	req, err := http.NewRequest("GET", url, nil)
	if err != nil {
		return "", err
	}
	// Nominatim requires a User-Agent
	req.Header.Set("User-Agent", "FMConnectTech/1.0")

	resp, err := client.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return "", fmt.Errorf("nominatim API returned invalid status code: %d", resp.StatusCode)
	}

	var result ValidatedAddress
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return "", err
	}

	return result.DisplayName, nil
}
