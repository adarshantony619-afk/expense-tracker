# Expense Tracker API

A RESTful Expense Tracker API built using Node.js and Express.js. The application allows users to create, view, update, delete, filter, search, import, export and summarize expenses using JSON-based file storage without a database.

## Features

- Create, retrieve, update and delete expenses.
- Filter expenses by category, date range and amount range.
- Case-insensitive expense title search.
- Sorting and pagination.
- Expense, query parameter and ID validation.
- Centralized error handling.
- API key authentication.
- JSON-based persistent storage.
- Atomic file writes using temporary files.
- Write queue for concurrent requests.
- Automatic UUID generation and timestamps.
- Initial seed data across three months.
- Event-driven audit logging using EventEmitter.
- Streaming CSV import and export.
- CSV row-level validation and error reporting.
- Monthly expense summaries with daily averages.
- Command-line monthly reports with top three expenses.
- HTTP request logging.
- Public health check endpoint.
- Graceful server shutdown.
- 25 automated tests using node:test and Supertest.

## Technologies Used

- Node.js
- Express.js
- dotenv
- Nodemon
- Node.js File System (fs/promises)
- EventEmitter
- Node.js Streams
- Node.js Readline
- Node.js Crypto
- Node.js Test Runner (node:test)
- Supertest

## Project Structure

```text
expense-tracker/
├── src/
│   ├── core/
│   │   ├── store.js
│   │   ├── events.js
│   │   ├── auditLogger.js
│   │   ├── csv.js
│   │   └── validators.js
│   ├── api/
│   │   ├── app.js
│   │   ├── routes/
│   │   │   ├── expenses.routes.js
│   │   │   └── summary.routes.js
│   │   ├── controllers/
│   │   │   ├── expenses.controller.js
│   │   │   └── summary.controller.js
│   │   └── middleware/
│   │       ├── auth.js
│   │       ├── logger.js
│   │       ├── validate.js
│   │       ├── notFound.js
│   │       └── errorHandler.js
│   ├── utils/
│   │   ├── ApiError.js
│   │   └── asyncHandler.js
│   ├── config.js
│   └── server.js
├── scripts/
│   └── report.js
├── tests/
│   └── expenses.test.js
├── data/
│   └── expenses.json
├── logs/
│   └── audit.log
├── sample.csv
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

The data and logs directories contain runtime-generated files and are excluded from Git.

## Installation

### 1. Clone the repository

```bash
git clone https://github.com/adarshantony619-afk/expense-tracker.git
cd expense-tracker
```

### 2. Install dependencies

Use a recent Node.js LTS release.

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file using `.env.example` as a template.

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Linux or macOS:

```bash
cp .env.example .env
```

Configure the following variables:

```env
PORT=3000
API_KEY=your-secret-key
DATA_FILE=./data/expenses.json
```

Replace the placeholder API key with your own secret key.

| Variable | Description |
| --- | --- |
| PORT | Server port, defaults to 3000 |
| API_KEY | Secret key used for authentication |
| DATA_FILE | Path to the expense storage file |

### 4. Start the server

```bash
npm start
```

For development mode:

```bash
npm run dev
```

The server runs at:

```text
http://localhost:3000
```

If the expense storage file does not exist, the application initializes it with 10 seed expenses across three months.

Existing expense data is preserved when the server restarts.

## Available NPM Scripts

| Command | Description |
| --- | --- |
| npm start | Start the server |
| npm run dev | Start the server using Nodemon |
| npm run report -- --month 2026-12 | Generate a monthly report |
| npm test | Run automated tests |

## Authentication

All protected API endpoints require the following request header:

```text
x-api-key: your-secret-key
```

The health check endpoint does not require authentication.

- Missing API key: 401 Unauthorized
- Incorrect API key: 403 Forbidden

## API Endpoints

| Method | Endpoint | Description | Success Status |
| --- | --- | --- | --- |
| GET | /api/v1/health | Check server health | 200 |
| GET | /api/v1/expenses | Retrieve filtered and paginated expenses | 200 |
| POST | /api/v1/expenses | Create an expense | 201 |
| GET | /api/v1/expenses/:id | Retrieve an expense by ID | 200 |
| PATCH | /api/v1/expenses/:id | Update an expense | 200 |
| DELETE | /api/v1/expenses/:id | Delete an expense | 204 |
| GET | /api/v1/summary?month=2026-12 | Monthly expense summary | 200 |
| GET | /api/v1/expenses/export.csv | Export expenses as CSV | 200 |
| POST | /api/v1/expenses/import | Import expenses from CSV | 200 |

## Example API Requests

Windows PowerShell users can use `curl.exe` instead of `curl`.

### Health Check

```bash
curl http://localhost:3000/api/v1/health
```

Example response:

```json
{
  "status": "ok",
  "uptime": 12.5,
  "memoryMB": 48.25
}
```

Uptime is measured in seconds. Memory usage represents resident process memory in megabytes.

### Get All Expenses

```bash
curl http://localhost:3000/api/v1/expenses -H "x-api-key: your-secret-key"
```

### Filtering, Searching, Sorting and Pagination

The expense listing endpoint supports the following query parameters:

| Parameter | Description | Example |
| --- | --- | --- |
| category | Filter by category | food |
| from | Starting date, inclusive | 2026-12-01 |
| to | Ending date, inclusive | 2026-12-31 |
| min | Minimum amount, inclusive | 100 |
| max | Maximum amount, inclusive | 500 |
| q | Case-insensitive title search | lunch |
| sort | Sort by date or descending amount | date or -amount |
| page | Page number, defaults to 1 | 2 |
| limit | Results per page, defaults to 10, maximum 50 | 5 |

Example request:

```bash
curl "http://localhost:3000/api/v1/expenses?category=food&min=100&max=500&sort=-amount&page=1&limit=5" -H "x-api-key: your-secret-key"
```

Example paginated response for an empty result:

```json
{
  "data": [],
  "meta": {
    "page": 1,
    "limit": 5,
    "total": 0,
    "totalPages": 0
  }
}
```

The total represents the number of matching expenses before pagination.

Invalid query parameter values return status 400 with validation details.

### Create an Expense

Method: POST

URL:

```text
http://localhost:3000/api/v1/expenses
```

Headers:

```text
Content-Type: application/json
x-api-key: your-secret-key
```

Request body:

```json
{
  "title": "Lunch",
  "amount": 250.50,
  "category": "food",
  "date": "2026-12-01",
  "note": "Lunch at restaurant"
}
```

Expected status: 201 Created.

The server automatically generates the expense ID, creation timestamp and update timestamp.

### Retrieve an Expense by ID

Method: GET

URL:

```text
http://localhost:3000/api/v1/expenses/<expense-id>
```

Expected status: 200 OK.

### Update an Expense

Method: PATCH

URL:

```text
http://localhost:3000/api/v1/expenses/<expense-id>
```

Headers:

```text
Content-Type: application/json
x-api-key: your-secret-key
```

Request body:

```json
{
  "amount": 300
}
```

Expected status: 200 OK.

PATCH supports partial updates.

### Delete an Expense

Method: DELETE

URL:

```text
http://localhost:3000/api/v1/expenses/<expense-id>
```

Expected status: 204 No Content.

Replace `<expense-id>` with an existing expense UUID.

Malformed IDs return 400. Valid UUIDs that do not match an expense return 404.

## Expense Validation

| Field | Validation |
| --- | --- |
| title | Required, trimmed, 1–100 characters |
| amount | Positive number with a maximum of two decimal places |
| category | Must belong to an allowed category |
| date | Valid YYYY-MM-DD date, not in the future |
| note | Optional string, maximum 300 characters |
| id | Automatically generated UUID |
| createdAt | Automatically generated timestamp |
| updatedAt | Automatically managed timestamp |

Allowed categories:

- food
- travel
- bills
- shopping
- health
- other

Server-generated fields cannot be supplied or modified by clients.

## Monthly Expense Summary

Request:

```bash
curl "http://localhost:3000/api/v1/summary?month=2025-01" -H "x-api-key: your-secret-key"
```

Illustrative response:

```json
{
  "month": "2025-01",
  "total": 620,
  "count": 3,
  "byCategory": {
    "food": 301,
    "travel": 319
  },
  "dailyAverage": 20
}
```

The summary includes:

- Selected month.
- Total spending.
- Number of expenses.
- Category-wise spending totals.
- Daily average spending.

Daily average is calculated by dividing total monthly spending by the number of calendar days in the selected month and rounding to two decimal places.

A valid month without expenses returns zero totals and an empty category breakdown.

An invalid or missing month returns status 400.

## CSV Import and Export

### Export Expenses

```bash
curl -H "x-api-key: your-secret-key" http://localhost:3000/api/v1/expenses/export.csv -o expenses.csv
```

Filtered export example:

```bash
curl "http://localhost:3000/api/v1/expenses/export.csv?category=food&sort=-amount" -H "x-api-key: your-secret-key" -o expenses.csv
```

CSV export uses a readable stream and escapes special characters, including commas, quotation marks and newlines.

Export supports the same filtering, searching and sorting parameters as the expense listing endpoint.

Pagination does not restrict exported records. All matching expenses are exported.

### Import Expenses

The repository includes a `sample.csv` file containing 15 data rows, including two deliberately invalid rows.

Required CSV header:

```csv
title,amount,category,date,note
```

Import command:

```bash
curl -X POST http://localhost:3000/api/v1/expenses/import -H "x-api-key: your-secret-key" -H "Content-Type: text/csv" --data-binary "@sample.csv"
```

The HTTP request stream is passed directly to the CSV importer, which processes records using Node.js Readline.

Valid rows are saved, while invalid rows are reported with their line numbers and error messages.

Importing the supplied sample file is expected to produce:

```json
{
  "imported": 13,
  "failed": 2,
  "errors": [
    {
      "line": 4,
      "message": "amount: Amount must be a number greater than 0"
    },
    {
      "line": 6,
      "message": "category: Invalid category"
    }
  ]
}
```

CSV import rules:

- Content-Type must be text/csv.
- Maximum upload size is 1 MB (1,048,576 bytes).
- Invalid rows do not prevent valid rows from being imported.
- Invalid headers or uploads containing no valid rows return 400.
- Oversized uploads return 413.
- Valid parsed rows are retained until the upload size has been verified.

## Monthly Expense Report

Generate a monthly expense report using:

```bash
node scripts/report.js --month 2026-12
```

Alternatively:

```bash
npm run report -- --month 2026-12
```

The report displays:

- Selected month.
- Total number of expenses.
- Total expense amount.
- Category-wise expense breakdown.
- Top three expenses by amount in descending order.

Invalid or missing month arguments display a usage message and return exit code 1.

A valid month without expenses returns an empty report and exit code 0.

## File Storage and Concurrency

Expenses are stored in a JSON file using asynchronous file system operations.

Atomic file writes are performed by writing to a temporary file and renaming it to the original data file.

A write queue serializes write operations to prevent conflicting updates when multiple requests are processed concurrently within the server process.

The application preserves existing expense data across server restarts.

If the storage file contains corrupted JSON, server startup fails instead of overwriting the existing file.

## Event-Driven Audit Logging

The application uses Node.js EventEmitter to handle expense events.

Events include:

- expense:created
- expense:updated
- expense:deleted

The audit logger records expense operations, timestamps, IDs and amounts in:

```text
logs/audit.log
```

The storage module emits events without directly depending on the audit logger.

## Request Logging

The request logging middleware records:

- HTTP request method.
- Request path.
- Response status code.
- Response time in milliseconds.

Request duration is measured using `process.hrtime.bigint()`.

## Error Handling

Centralized error-handling middleware provides consistent error responses.

Example:

```json
{
  "error": {
    "status": 404,
    "message": "Expense not found",
    "details": []
  }
}
```

Validation errors include details identifying invalid fields.

| Status Code | Description |
| --- | --- |
| 400 | Bad Request or validation failure |
| 401 | Missing API key |
| 403 | Incorrect API key |
| 404 | Expense or route not found |
| 413 | Payload Too Large |
| 500 | Internal Server Error |

Unexpected errors are logged on the server without exposing stack traces to clients.

Asynchronous controller errors are forwarded to the centralized error handler using an async wrapper.

## Graceful Shutdown

The application handles SIGINT and SIGTERM shutdown signals.

During graceful shutdown:

1. The server stops accepting new connections.
2. Pending requests and file writes are completed.
3. Pending audit log operations are completed.
4. The process exits safely.

Press Ctrl+C to stop the server.

## Automated Testing

The project includes 25 automated tests using Node.js Test Runner and Supertest.

Run all tests using:

```bash
npm test
```

No manually running server is required.

Test coverage includes:

- Valid expense creation.
- Missing required fields.
- Negative amounts.
- Invalid categories and dates.
- Valid and mixed CSV imports.
- All-invalid CSV imports.
- Incorrect CSV content types.
- Invalid CSV headers.
- Oversized CSV uploads.
- Monthly summary totals and expense counts.
- Category-wise totals.
- Daily average calculations.
- Empty monthly summaries.
- Category, date and amount filtering.
- Case-insensitive title searching.
- Descending amount sorting.
- Pagination.
- Invalid query parameters.
- Invalid summary months.
- Public health endpoint.
- Filtered CSV export.

Latest automated test result:

```text
Tests: 25
Passed: 25
Failed: 0
```

The tests use an isolated temporary data directory and a dedicated test API key.

Temporary test data is removed after testing. The original application data and environment file are not modified.

## Manual Testing

The application has also been manually tested for:

- Concurrent expense creation.
- Unique expense IDs.
- Temporary file cleanup.
- Data persistence.
- Initial seed data generation.
- Corrupted JSON handling.
- Decimal amount handling.
- Audit log generation.
- CRUD operations.
- API key authentication.
- Monthly report generation.
- Invalid month handling.
- Missing CLI arguments.
- Empty monthly reports.
- Server startup and shutdown.
- Nodemon restart.

## Assumptions and Limitations

- All expenses use a single currency without currency conversion.
- Monetary totals are calculated using integer minor units to reduce floating-point rounding errors.
- Date values use YYYY-MM-DD format.
- Future expense dates are checked against the current UTC date.
- Date and amount filters are inclusive.
- Sorting by date uses ascending order.
- Sorting by -amount uses descending order.
- Daily averages use all calendar days in the selected month.
- CSV import expects the five-column input format.
- CSV export includes server-generated fields in addition to expense fields.
- Exported CSV files require column adjustment before being imported again.
- CSV import supports quoted commas and escaped quotation marks within individual lines.
- Multiline quoted CSV records are not supported by the importer.
- The write queue provides concurrency protection within a single Node.js process.
- The application is intended for a single-server, file-based assessment project rather than a distributed production system.

## Security

The following files and directories are excluded from version control:

- .env
- node_modules/
- data/
- logs/

The `.env.example` file contains placeholder configuration for setting up the application.

API keys should not be committed to version control.

## Conclusion

This project demonstrates Node.js core concepts and Express.js REST API development, including asynchronous file handling, streams, event-driven programming, middleware, validation, authentication, concurrency handling, error management and automated testing.

The project uses JSON-based persistent storage without requiring an external database.