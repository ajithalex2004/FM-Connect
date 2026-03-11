package middleware

import (
	"context"
	"fmt"
	"net/http"
	"strings"

	"github.com/trip-xl/fm-connect/backend/utils"
)

type contextKey string

const UserIDKey contextKey = "user_id"
const RoleKey contextKey = "role"

func AuthMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		authHeader := r.Header.Get("Authorization")
		if authHeader == "" {
			http.Error(w, "Authorization header required", http.StatusUnauthorized)
			return
		}

		tokenString := strings.TrimPrefix(authHeader, "Bearer ")
		if tokenString == authHeader {
			http.Error(w, "Invalid token format", http.StatusUnauthorized)
			return
		}

		claims, err := utils.ValidateToken(tokenString)
		if err != nil {
			fmt.Printf("[AuthMiddleware] Validation Error: %v\n", err) // Log it
			http.Error(w, "Invalid or expired token: "+err.Error(), http.StatusUnauthorized)
			return
		}

		userIDFloat, ok := claims["user_id"].(float64)
		if !ok {
			http.Error(w, "Invalid token claims", http.StatusUnauthorized)
			return
		}

		role, _ := claims["role"].(string)
		// Debug logging
		// fmt.Printf("[AuthMiddleware] Token Valid. User: %v, Role: %s\n", userIDFloat, role)
		fmt.Printf("[AuthMiddleware] UserID: %v, Role: %s, URL: %s\n", userIDFloat, role, r.URL.Path)

		ctx := context.WithValue(r.Context(), UserIDKey, int(userIDFloat))
		ctx = context.WithValue(ctx, RoleKey, role)
		next.ServeHTTP(w, r.WithContext(ctx))
	})
}
