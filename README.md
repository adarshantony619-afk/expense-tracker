# Expense Tracker API

A RESTful Expense Tracker API built using Node.js and Express.js. The application allows users to create, view, update, delete, import, export and summarize expenses using JSON-based file storage without a database.

## Features

- Create, retrieve, update and delete expenses.
- Expense validation and centralized error handling.
- API key authentication.
- JSON-based persistent storage.
- Atomic file writes using temporary files.
- Write queue for concurrent requests.
- Automatic UUID generation.
- Automatic creation and update timestamps.
- Initial seed data.
- Event-driven audit logging using EventEmitter.
- CSV import and export.
- Monthly expense summaries.
- Command-line monthly expense reports.
- HTTP request logging.
- Graceful server shutdown.

## Technologies Used

- Node.js
- Express.js
- dotenv
- Nodemon
- Node.js File System
- EventEmitter
- Node.js Streams
- Node.js Crypto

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
│   │   ├── controllers/
│   │   └── middleware/
│   ├── utils/
│   │   ├── ApiError.js
│   │   └── asyncHandler.js
│   ├── config.js
│   └── server.js
├── scripts/
│   └── report.js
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

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file using `.env.example` as a template.

Windows PowerShell:

```powershell
Copy-Item .env.example .env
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
| PORT | Server port |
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

## Authentication

All protected API endpoints require the following request header:

```text
x-api-key: your-secret-key
```

The health check endpoint does not require authentication.

- Missing API key: 401 Unauthorized
- Incorrect API key: 403 Forbidden

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | /api/v1/health | Check server health |
| GET | /api/v1/expenses | Retrieve expenses |
| POST | /api/v1/expenses | Create an expense |
| GET | /api/v1/expenses/:id | Retrieve an expense by ID |
| PATCH | /api/v1/expenses/:id | Update an expense |
| DELETE | /api/v1/expenses/:id | Delete an expense |
| GET | /api/v1/summary?month=2026-12 | Monthly expense summary |
| GET | /api/v1/expenses/export.csv | Export expenses as CSV |
| POST | /api/v1/expenses/import | Import expenses from CSV |

## Example API Requests

### Health Check

```bash
curl http://localhost:3000/api/v1/health
```

### Get All Expenses

```bash
curl http://localhost:3000/api/v1/expenses -H "x-api-key: your-secret-key"
```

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

### Update an Expense

Method: PATCH

URL:

```text
http://localhost:3000/api/v1/expenses/<expense-id>
```

Request body:

```json
{
  "amount": 300
}
```

### Delete an Expense

Method: DELETE

URL:

```text
http://localhost:3000/api/v1/expenses/<expense-id>
```

Replace `<expense-id>` with an existing expense ID.

## Expense Validation

| Field | Validation |
| --- | --- |
| title | Required, 1–100 characters |
| amount | Positive number with a maximum of two decimal places |
| category | Must belong to an allowed category |
| date | Valid YYYY-MM-DD date, not in the future |
| note | Optional, maximum 300 characters |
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

## CSV Import and Export

### Export Expenses

```bash
curl -H "x-api-key: your-secret-key" http://localhost:3000/api/v1/expenses/export.csv -o expenses.csv
```

### Import Expenses

The repository includes a `sample.csv` file for testing CSV import.

```bash
curl -X POST http://localhost:3000/api/v1/expenses/import -H "x-api-key: your-secret-key" -H "Content-Type: text/csv" --data-binary "@sample.csv"
```

CSV import validates expense records and reports invalid rows.

Windows PowerShell users can use `curl.exe` instead of `curl`.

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

- Selected month
- Total number of expenses
- Total expense amount
- Category-wise expense breakdown

Invalid or missing month arguments return an error and exit code 1.

A valid month without expenses returns an empty report and exit code 0.

## File Storage and Concurrency

Expenses are stored in a JSON file.

Atomic file writes are performed by writing to a temporary file and renaming it to the original data file.

A write queue serializes write operations to prevent conflicting updates when multiple requests are processed concurrently within the server process.

## Event-Driven Audit Logging

The application uses Node.js EventEmitter to handle expense events.

Events include:

- expense:created
- expense:updated
- expense:deleted

The audit logger records expense operations in:

```text
logs/audit.log
```

## Request Logging

The request logging middleware records HTTP methods, request paths, response status codes and response times.

## Error Handling

Centralized error-handling middleware provides consistent error responses.

| Status Code | Description |
| --- | --- |
| 400 | Bad Request |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not Found |
| 413 | Payload Too Large |
| 500 | Internal Server Error |

## Graceful Shutdown

The application handles shutdown signals to stop the server safely.

During graceful shutdown, pending file writes and audit log operations are completed before the process exits.

Press Ctrl+C to stop the server.

## Manual Testing

The application has been manually tested for:

- Concurrent expense creation
- Unique expense IDs
- Temporary file cleanup
- Data persistence
- Decimal amount handling
- Audit log generation
- Monthly report generation
- Invalid month handling
- Missing CLI arguments
- Empty monthly reports
- Server startup and shutdown
- Nodemon restart

## Security

The following files and directories are excluded from version control:

- .env
- node_modules/
- data/
- logs/

The `.env.example` file contains placeholder configuration for setting up the application.

## Conclusion

This project demonstrates Node.js core concepts and Express.js REST API development, including asynchronous file handling, event-driven programming, middleware, validation, authentication, concurrency handling and error management.