# Module 05 - Settings Management Frontend

## Page

/settings

## Supported categories

- General
- Restaurant
- Kitchen
- Bar
- Notifications
- Billing
- Payments
- Inventory
- HR
- Payroll
- Security
- Branding

Visible categories and update permissions come from
the authenticated Laravel configuration service.

## API gateway

GET /api/settings/configuration/defaults

GET /api/settings/hotels/{hotel}/configuration

GET /api/settings/hotels/{hotel}/configuration/categories

GET /api/settings/hotels/{hotel}/configuration/{category}

PATCH /api/settings/hotels/{hotel}/configuration/{category}

POST /api/settings/hotels/{hotel}/configuration/{category}/reset

## Update request

Updates use the existing settings object contract.

Only modified fields are submitted.

Backend validation remains authoritative.

## Security

- HTTP-only authentication session
- Server-side bearer token forwarding
- Restricted endpoint allowlist
- Same-origin mutation protection
- Mandatory password change enforcement
- Property-specific settings
- Category-specific update controls
- Sensitive-looking fields excluded from the generic editor

The backend must independently prevent exposure of credentials.
Client-side field exclusion is not a substitute for API security.

## User interface

- Responsive property selection
- Dynamic category navigation
- Boolean switches
- Numeric and text fields
- Structured JSON configuration
- Read-only permissions
- Partial updates
- Confirmed category reset
- Unsaved changes warnings
- Validation and error feedback

## Acceptance

TypeScript and strict ESLint are required.

Production build may be deferred to the consolidated
application build.

Authenticated category reads, updates, resets,
permission restrictions and tenant isolation require
live acceptance testing.

