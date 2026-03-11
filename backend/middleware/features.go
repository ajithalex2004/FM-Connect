package middleware

import (
	"fmt"
	"net/http"

	"github.com/trip-xl/fm-connect/backend/models"
)

// RequireFeature returns a middleware that checks if the logged-in user's corporate license
// includes the specified feature (e.g., "AIMS", "FM").
func RequireFeature(feature string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {

			// 1. Get UserID from Context (Set by AuthMiddleware)
			userID, ok := r.Context().Value(UserIDKey).(int)
			if !ok {
				http.Error(w, "Unauthorized: No user ID in context", http.StatusUnauthorized)
				return
			}

			// 2. Fetch User to get CorporateID
			// Optimization: We could cache this in the context in AuthMiddleware if we modify it,
			// but for now, we fetch it.
			user, err := models.GetUserByID(userID)
			if err != nil {
				http.Error(w, "Unauthorized: User not found", http.StatusUnauthorized)
				return
			}

			if user.CorporateID == nil {
				// If user has no corporate (e.g. Super Admin or Unbound), we might allow or deny.
				// For now, let's assume Super Admins (no Corp) have access to everything,
				// or stricter: they need a Corp.
				// Let's go strict: No Corp = No Features.
				// UNLESS they are 'manager' role with specific system-wide access?
				// Let's assume for now: No Corp = 403 for feature-gated routes.
				http.Error(w, "Forbidden: User not associated with a Corporate License", http.StatusForbidden)
				return
			}

			// 3. Fetch Corporate to get LicenseFeatures
			corp, err := models.GetCorporateByID(*user.CorporateID)
			if err != nil {
				http.Error(w, "Forbidden: Corporate license not found", http.StatusForbidden)
				return
			}

			// 4. Check Feature
			if !corp.HasFeature(feature) {
				fmt.Printf("[RequireFeature] Access Denied. CorpID=%d needs feature '%s' but has '%s'\n",
					corp.ID, feature, corp.LicenseFeatures)
				http.Error(w, fmt.Sprintf("Forbidden: This feature (%s) is not enabled for your license.", feature), http.StatusForbidden)
				return
			}

			// 5. Allow
			next.ServeHTTP(w, r)
		})
	}
}
