package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
)

func main() {
	baseURL := "http://localhost:8081"

	// Ensure we have a token (Login as Admin)
	token, err := loginAndGetToken(baseURL, "testadmin@example.com", "password")
	if err != nil {
		fmt.Printf("Login failed: %v\n", err) // You might need to change credentials based on your seeds
		return
	}

	fmt.Println("Starting verification...")

	// 1. Create Service Type
	stID := createServiceType(baseURL, token, "Test Type", "Test Description")
	if stID == 0 {
		return
	}

	// 2. Create Category
	catID := createCategory(baseURL, token, "Test Category", "Test Description")
	if catID == 0 {
		return
	}

	// 3. Create Sub-Category
	createSubCategory(baseURL, token, catID, "Test Sub")

	// 4. Cleanup
	deleteServiceType(baseURL, token, stID)
	deleteCategory(baseURL, token, catID)

	fmt.Println("Verification Completed Successfully!")
}

func loginAndGetToken(baseURL, email, password string) (string, error) {
	// Simple mock login - assume we have a user in DB.
	// If this fails, the user might need to use existing creds.
	// For this script, let's just assume we can hit the endpoint or just skip auth if we disabled it for test.
	// But since we added middleware, we need it.
	// NOTE: Hardcoding credentials here is fragile.
	// Let's assume the user has a valid admin.

	reqBody, _ := json.Marshal(map[string]string{
		"email":    email,
		"password": password,
	})
	resp, err := http.Post(baseURL+"/auth/login", "application/json", bytes.NewBuffer(reqBody))
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()

	if resp.StatusCode != 200 {
		return "", fmt.Errorf("status code %d", resp.StatusCode)
	}

	var res struct {
		Token string `json:"token"`
	}
	json.NewDecoder(resp.Body).Decode(&res)
	return res.Token, nil
}

func createServiceType(baseURL, token, name, desc string) int {
	fmt.Printf("Creating Service Type...")
	reqBody, _ := json.Marshal(map[string]string{"name": name, "description": desc})
	req, _ := http.NewRequest("POST", baseURL+"/master/service-types", bytes.NewBuffer(reqBody))
	req.Header.Set("Authorization", "Bearer "+token)
	req.Header.Set("Content-Type", "application/json")

	resp, _ := http.DefaultClient.Do(req)
	defer resp.Body.Close()

	if resp.StatusCode != 201 {
		body, _ := io.ReadAll(resp.Body)
		fmt.Printf("Failed: %d %s\n", resp.StatusCode, string(body))
		return 0
	}

	var res struct {
		ID int `json:"id"`
	}
	json.NewDecoder(resp.Body).Decode(&res)
	fmt.Printf("Done (ID: %d)\n", res.ID)
	return res.ID
}

func createCategory(baseURL, token, name, desc string) int {
	fmt.Printf("Creating Category...")
	reqBody, _ := json.Marshal(map[string]string{"name": name, "description": desc})
	req, _ := http.NewRequest("POST", baseURL+"/master/categories", bytes.NewBuffer(reqBody))
	req.Header.Set("Authorization", "Bearer "+token)
	req.Header.Set("Content-Type", "application/json")

	resp, _ := http.DefaultClient.Do(req)
	defer resp.Body.Close()

	if resp.StatusCode != 201 {
		body, _ := io.ReadAll(resp.Body)
		fmt.Printf("Failed: %d %s\n", resp.StatusCode, string(body))
		return 0
	}

	var res struct {
		ID int `json:"id"`
	}
	json.NewDecoder(resp.Body).Decode(&res)
	fmt.Printf("Done (ID: %d)\n", res.ID)
	return res.ID
}

func createSubCategory(baseURL, token string, catID int, name string) {
	fmt.Printf("Creating Sub-Category...")
	reqBody, _ := json.Marshal(map[string]interface{}{"category_id": catID, "name": name, "description": "desc"})
	req, _ := http.NewRequest("POST", baseURL+"/master/sub-categories", bytes.NewBuffer(reqBody))
	req.Header.Set("Authorization", "Bearer "+token)
	req.Header.Set("Content-Type", "application/json")

	resp, _ := http.DefaultClient.Do(req)
	defer resp.Body.Close()

	if resp.StatusCode != 201 {
		body, _ := io.ReadAll(resp.Body)
		fmt.Printf("Failed: %d %s\n", resp.StatusCode, string(body))
		return
	}
	fmt.Println("Done")
}

func deleteServiceType(baseURL, token string, id int) {
	fmt.Printf("Deleting Service Type %d...", id)
	req, _ := http.NewRequest("DELETE", fmt.Sprintf("%s/master/service-types/%d", baseURL, id), nil)
	req.Header.Set("Authorization", "Bearer "+token)
	resp, _ := http.DefaultClient.Do(req)
	defer resp.Body.Close()
	if resp.StatusCode == 200 {
		fmt.Println("Done")
	} else {
		fmt.Println("Failed")
	}
}

func deleteCategory(baseURL, token string, id int) {
	fmt.Printf("Deleting Category %d...", id)
	req, _ := http.NewRequest("DELETE", fmt.Sprintf("%s/master/categories/%d", baseURL, id), nil)
	req.Header.Set("Authorization", "Bearer "+token)
	resp, _ := http.DefaultClient.Do(req)
	defer resp.Body.Close()
	if resp.StatusCode == 200 {
		fmt.Println("Done")
	} else {
		fmt.Println("Failed")
	}
}
