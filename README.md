# Secure Cloud-Based Data Proxy System

Spring Boot backend implementing a secure proxy pattern where every protected request flows through:

1. Input validation
2. JWT authentication
3. Role-based authorization
4. Service layer access to the database

## Project Structure

```text
secure-data-proxy/
├── pom.xml
├── src/main/java/com/example/securedataproxy
│   ├── SecureDataProxyApplication.java
│   ├── config
│   │   ├── DataInitializer.java
│   │   └── SecurityConfig.java
│   ├── controller
│   │   ├── AuthController.java
│   │   └── ProxyController.java
│   ├── dto
│   │   ├── LoginRequest.java
│   │   ├── LoginResponse.java
│   │   └── ProxyDataResponse.java
│   ├── exception
│   │   └── GlobalExceptionHandler.java
│   ├── model
│   │   ├── ProxyData.java
│   │   ├── Role.java
│   │   └── User.java
│   ├── repository
│   │   ├── ProxyDataRepository.java
│   │   └── UserRepository.java
│   ├── security
│   │   ├── CustomUserDetailsService.java
│   │   ├── JwtAuthenticationEntryPoint.java
│   │   ├── JwtAuthenticationFilter.java
│   │   └── JwtService.java
│   └── service
│       ├── AuthService.java
│       └── ProxyDataService.java
└── src/main/resources
    └── application.properties
```

## APIs

### POST `/api/auth/login`

```json
{
  "username": "admin",
  "password": "Admin@123"
}
```

### GET `/api/proxy/data?clientRef=CLIENT_1001`

Header:

```text
Authorization: Bearer <jwt-token>
```

## Default Seed Users

- `admin / Admin@123` with `ROLE_ADMIN`
- `user / User@123` with `ROLE_USER`

## Run

```bash
mvn spring-boot:run
```
