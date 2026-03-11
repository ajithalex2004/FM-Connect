package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
)

func main() {
	// 1. Login
	loginPayload := map[string]string{
		"email":    "testadmin@example.com",
		"password": "password",
	}
	body, _ := json.Marshal(loginPayload)
	resp, err := http.Post("http://localhost:8080/auth/login", "application/json", bytes.NewBuffer(body))
	if err != nil {
		fmt.Println("Login failed:", err)
		return
	}
	defer resp.Body.Close()

	if resp.StatusCode != 200 {
		fmt.Println("Login status:", resp.Status)
		io.Copy(os.Stdout, resp.Body)
		return
	}

	var res map[string]interface{}
	json.NewDecoder(resp.Body).Decode(&res)
	token := res["token"].(string)
	fmt.Println("Got Token for debug_user_v2")

	// 2. GET /requests/4/suggestions
	fmt.Println("\nTesting /requests/4/suggestions...")
	req, _ := http.NewRequest("GET", "http://localhost:8080/requests/4/suggestions", nil)
	req.Header.Set("Authorization", "Bearer "+token)

	client := &http.Client{}
	resp2, err := client.Do(req)
	if err != nil {
		fmt.Println("GET suggestions failed:", err)
		return
	}
	defer resp2.Body.Close()

	fmt.Println("GET /suggestions Status:", resp2.Status)
	bodyBytes, _ := io.ReadAll(resp2.Body)
	fmt.Println("Response Body:", string(bodyBytes))

	// 3. GET /technicians
	fmt.Println("\nTesting /technicians...")
	reqTech, _ := http.NewRequest("GET", "http://localhost:8080/technicians", nil)
	reqTech.Header.Set("Authorization", "Bearer "+token)
	resp3, err := client.Do(reqTech)
	if err != nil {
		fmt.Println("GET technicians failed:", err)
		return
	}
	defer resp3.Body.Close()
	fmt.Println("GET /technicians Status:", resp3.Status)
	techBytes, _ := io.ReadAll(resp3.Body)
	fmt.Println("Response Body:", string(techBytes))
}
