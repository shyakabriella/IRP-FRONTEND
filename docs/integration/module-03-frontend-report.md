# Module 03 - Frontend Integration

## User management

Protected page:

/users

Features:

- Real account directory
- Search and status filtering
- Server-side pagination
- Account registration
- Password confirmation
- Account details
- Account name editing
- Account suspension
- Account reactivation
- Protected platform account indicators
- First-login password requirement indicators
- Loading, empty and error states
- Responsive layout

## API integration

GET /api/users
POST /api/users
GET /api/users/{id}
PATCH /api/users/{id}
PATCH /api/users/{id}/suspend
PATCH /api/users/{id}/activate

All requests are forwarded to the existing Laravel user
management endpoints through a restricted server-side gateway.

The gateway does not expose authentication tokens or
password hashes to browser JavaScript.

Mutation requests require same-origin validation.

The backend remains responsible for final authorization.

## Navigation authorization

The Users & Access sidebar entry is available only when
the authenticated backend account directory request succeeds.

Direct navigation to /users performs the same authorization
check on the server.

No role names are inferred from email addresses.

## Account lifecycle

New accounts do not receive automatic memberships or roles.

Organization and hotel membership management continues through
the existing Module 01 interfaces.

Platform accounts and the current account cannot be modified
using ordinary account-management actions.

## Existing RBAC functionality

Existing roles, permissions, custom hotel role restrictions
and tenant-scoped membership workflows remain preserved.

## Acceptance requirements

TypeScript, strict ESLint and production build validation.

Authenticated browser testing remains required for:

- Create account
- View account
- Search and filter
- Update account
- Suspend account
- Reactivate account
- Mandatory first-login password change
- Revoked session rejection
- Unauthorized page and API access
- Organization and hotel membership integration

Operational permission mapping is outside this update.
