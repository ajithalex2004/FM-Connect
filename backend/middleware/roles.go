package middleware

import (
	"encoding/json"
	"net/http"
)

// RoleMiddleware creates a middleware that checks if the user has one of the allowed roles
func RoleMiddleware(allowedRoles ...string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			// Extract role from context (set by AuthMiddleware)
			userRole, ok := r.Context().Value(RoleKey).(string)
			if !ok {
				http.Error(w, "Unauthorized: Role not found", http.StatusUnauthorized)
				return
			}

			// Check if userRole is in allowedRoles
			// fmt.Printf("[RoleMiddleware] Checking Role: %s against Allowed: %v\n", userRole, allowedRoles)
			allowed := false
			for _, role := range allowedRoles {
				if role == userRole {
					allowed = true
					break
				}
			}

			if !allowed {
				http.Error(w, "Forbidden: Insufficient permissions", http.StatusForbidden)
				json.NewEncoder(w).Encode(map[string]string{"error": "Insufficient permissions"})
				return
			}

			next.ServeHTTP(w, r)
		})
	}
}
