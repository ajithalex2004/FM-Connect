curl -X POST http://localhost:8080/auth/register -H "Content-Type: application/json" -d "{\"name\":\"Admin User\",\"email\":\"admin@example.com\",\"password\":\"securepassword\",\"role\":\"manager\"}"
curl -X POST http://localhost:8080/auth/register -H "Content-Type: application/json" -d "{\"name\":\"Tenant User\",\"email\":\"tenant@example.com\",\"password\":\"tenantpassword\",\"role\":\"tenant\"}"
curl -X POST http://localhost:8080/auth/login -H "Content-Type: application/json" -d "{\"email\":\"admin@example.com\",\"password\":\"securepassword\"}"
