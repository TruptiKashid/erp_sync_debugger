# ERP Sync Debugger

A MuleSoft + React application for debugging ERP sync events. It queries the `erp_sync_events` table in the PostgreSQL `ecommerce_test` schema and provides automated error analysis with actionable fix suggestions targeting the `stemco-erpsync-prc-env` project.

---

## Table of Contents

- [Prerequisites](#prerequisites)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Configuration](#configuration)
- [Usage Guide](#usage-guide)
- [API Reference](#api-reference)
- [Business Unit Filtering](#business-unit-filtering)
- [Salesforce Type Mappings](#salesforce-type-mappings)
- [Error Pattern Detection](#error-pattern-detection)
- [Building for Production](#building-for-production)
- [Developer Guidelines](#developer-guidelines)
- [Troubleshooting](#troubleshooting)

---

## Prerequisites

| Tool              | Version  | Purpose                          |
|-------------------|----------|----------------------------------|
| Java              | 17+      | Mule 4.9.x runtime              |
| Anypoint Studio   | 7.x      | MuleSoft IDE                     |
| Node.js           | 16+      | React frontend                   |
| npm               | 8+       | Dependency management            |
| PostgreSQL        | —        | Database (read-only access)      |
| Maven             | 3.8+     | Backend build (bundled in Studio)|

---

## Architecture

```
┌─────────────────────┐         ┌──────────────────────────────┐
│   React Frontend    │  proxy  │     MuleSoft Backend         │
│   (port 3000)       │ ──────► │     (port 8081)              │
│                     │         │                              │
│  ┌───────────────┐  │         │  interface.xml               │
│  │ SearchForm    │  │         │    ├─ /api/debug    (POST)   │
│  │ Dashboard     │  │         │    ├─ /api/dashboard (GET)   │
│  │ Timeline      │  │         │    ├─ /api/timeline  (POST)  │
│  │ ErrorAggr.    │  │         │    └─ /api/export   (POST)   │
│  │ RecentErrors  │  │         │                              │
│  └───────────────┘  │         │  implementation.xml          │
│                     │         │    └─ SQL queries + analysis  │
│  services/api.js    │         │                              │
│    └─ fetch calls   │         │  global.xml                  │
│                     │         │    └─ DB config (PostgreSQL)  │
└─────────────────────┘         └──────────────┬───────────────┘
                                               │
                                    ┌──────────▼──────────┐
                                    │    PostgreSQL        │
                                    │  ecommerce_test      │
                                    │  .erp_sync_events    │
                                    └─────────────────────┘
```

---

## Project Structure

```
erp-sync-debugger/
├── frontend/                          # React web UI
│   ├── public/
│   │   └── index.html                 # HTML entry point
│   ├── src/
│   │   ├── App.js                     # Root component (tabs, routing, state)
│   │   ├── index.js                   # React entry point
│   │   ├── index.css                  # Global styles (dark theme)
│   │   ├── components/
│   │   │   ├── Dashboard.js           # Metrics, charts, flow performance
│   │   │   ├── SearchForm.js          # ID search with filters
│   │   │   ├── Results.js             # Search results, fix suggestions, code analysis
│   │   │   ├── Timeline.js            # Correlation ID timeline trace
│   │   │   ├── ErrorAggregation.js    # Aggregated error pattern view
│   │   │   ├── RecentErrors.js        # Live recent error feed
│   │   │   ├── ExportButton.js        # JSON/CSV export dropdown
│   │   │   └── index.js              # Component barrel exports
│   │   └── services/
│   │       └── api.js                 # API client (fetch calls, constants)
│   └── package.json                   # Dependencies and proxy config
├── src/
│   └── main/
│       ├── mule/
│       │   ├── interface.xml          # HTTP listener, CORS, request routing
│       │   ├── implementation.xml     # All business logic (SQL, analysis)
│       │   ├── global.xml             # DB connection, HTTP config, properties
│       │   ├── error-handler.xml      # Global error handler (400/404/500/503/504)
│       │   └── ui-flow.xml            # Legacy inline HTML UI at /api/ui
│       └── resources/
│           └── properties/
│               ├── application.yaml         # Shared app config
│               ├── config-local.yaml        # Local DB connection
│               ├── config-local-secure.yaml # Encrypted credentials
│               ├── config-dev.yaml          # Dev environment
│               └── config-dev-secure.yaml   # Dev encrypted credentials
├── pom.xml                            # Maven build (Mule 4.9.4, Java 17)
└── README.md
```

---

## Getting Started

### 1. Start the Backend (MuleSoft)

1. Import the project into **Anypoint Studio**.
2. Configure database credentials (see [Configuration](#configuration)).
3. Right-click the project → **Run As** → **Mule Application**.
4. Add VM arguments:
   ```
   -Denv=local -Dsecret.key=your_secret_key
   ```
5. Verify the backend is running:
   ```bash
   curl http://localhost:8081/api/health
   ```

### 2. Start the Frontend (React)

```bash
cd frontend
npm install
npm start
```

The React app starts on `http://localhost:3000` and proxies `/api` requests to `http://localhost:8081`.

### 3. Verify

- Open `http://localhost:3000` in a browser.
- The header should show **"Connected"** status.
- The legacy HTML UI is also available at `http://localhost:8081/api/ui`.

---

## Configuration

### Database Properties

Edit `src/main/resources/properties/config-{env}.yaml`:

```yaml
http:
  port: "8081"

db:
  host: "localhost"
  port: "15432"
  database: "EnpIntegrations"
  schema: "ecommerce_test"
  user: "enp_integrations"
```

### Secure Properties

Add the encrypted database password in `config-{env}-secure.yaml`:

```yaml
db:
  password: "![encrypted_value]"
```

> Encryption algorithm: **Blowfish**, keyed by the `secret.key` VM argument.

### Environment Variables

| Variable            | Description                           | Default   |
|---------------------|---------------------------------------|-----------|
| `env`               | Environment name (local, dev, test)   | —         |
| `secret.key`        | Encryption key for secure properties  | —         |
| `REACT_APP_API_URL` | API base URL override (frontend)      | `/api`    |

### Application Properties

Common settings in `application.yaml`:

```yaml
app:
  name: "erp-sync-debugger"
  version: "1.0.0"

reference:
  project: "stemco-erpsync-prc-env"
  basePath: "src/main/mule/"
  dwlPath: "src/main/resources/dwl/"
  keyFiles:
    - "salesforce-sync.xml"
    - "netsuite-impl.xml"
    - "data-fetch.xml"
    - "implementation.xml"
    - "schedulers.xml"
```

---

## Usage Guide

### Search Tab

1. Enter an **ID** (Salesforce ID, External ID, or Correlation ID).
2. Apply optional filters:
   - **Salesforce Type** — filter by object type (e.g., Product2, Account, Order).
   - **Business Unit** — filter by `stemco` or `garlock-eu`.
   - **Date Range** — expand "Show Date Filters" for start/end date pickers.
3. Click **Search**. Results include:
   - **Summary** — total records, errors, SF types found.
   - **Latest Record** — most recent sync event with full payload.
   - **Fix Suggestions** — team assignments and code analysis with file/flow locations.
   - **Error Patterns** — matched patterns with cause, fix, and location.
   - **All Records** — up to 20 most recent events, color-coded by status.
4. Use the **Export** button (JSON or CSV) to download results.

### Dashboard Tab

- **Metric cards**: 24-hour and 7-day totals for syncs and successes.
- **Hourly trend chart**: error vs. total events over 24 hours.
- **Error distribution**: bar charts by SF type and by flow.
- **Flow performance table**: executions, errors, and error rates (7-day window).
- **Business unit filter**: scope metrics to a specific unit.
- Auto-refreshes every **5 minutes**.

### Timeline Tab

- Enter a **Correlation ID** to trace the full event sequence.
- Displays chronological events with operation badges, timestamps, flow names, and messages.
- Summary shows total events, start/end times, and error status.

### Error Patterns Tab

- Groups errors by message pattern (first 200 characters) from the last 7 days.
- Sortable by **frequency** or **recency**.
- Each pattern shows occurrence count, first/last seen, affected SF types, and flows.

### Recent Errors Sidebar

- Visible in the Search tab sidebar.
- Shows the 20 most recent ERROR records.
- Auto-refreshes every **2 minutes**.
- Click any error to auto-populate the search form.

---

## API Reference

### Endpoints

| Method | Path                  | Description                                      |
|--------|-----------------------|--------------------------------------------------|
| GET    | `/api/health`         | Health check — returns status, timestamp, version |
| POST   | `/api/debug`          | Search and analyze sync events                   |
| GET    | `/api/dashboard`      | Dashboard metrics (24h/7d/30d aggregates)        |
| GET    | `/api/recent-errors`  | 20 most recent error records                     |
| POST   | `/api/timeline`       | Correlation ID timeline (chronological events)   |
| GET    | `/api/error-aggregation` | Grouped error patterns (last 7 days)          |
| GET    | `/api/business-units` | Distinct business units with record counts       |
| GET    | `/api/flow-performance` | Per-flow metrics: executions, errors, rate (7d)|
| POST   | `/api/export`         | Export filtered records (JSON or CSV, max 1000)  |
| GET    | `/api/ui`             | Legacy HTML UI                                   |

### POST `/api/debug` — Request

```json
{
  "id": "0011A00001abc",
  "sf_type": "Product2",
  "start_date": "2026-02-01T00:00:00",
  "end_date": "2026-02-25T23:59:59",
  "business_unit": "stemco"
}
```

| Field           | Type   | Required | Description                                        |
|-----------------|--------|----------|----------------------------------------------------|
| `id`            | string | Yes      | Salesforce ID, External ID, or Correlation ID      |
| `sf_type`       | string | No       | Filter by SF object type                           |
| `start_date`    | string | No       | ISO date-time start bound                          |
| `end_date`      | string | No       | ISO date-time end bound                            |
| `business_unit` | string | No       | Filter by business unit                            |

### POST `/api/debug` — Response

```json
{
  "summary": {
    "totalRecords": 5,
    "errorRecords": 2,
    "sfTypes": ["Product2"]
  },
  "latestRecord": { ... },
  "analysis": {
    "flowMappings": { ... },
    "errorPatterns": [ ... ],
    "fixSuggestions": [ ... ]
  },
  "allRecords": [ ... ],
  "projectInfo": { ... }
}
```

### POST `/api/export` — Request

```json
{
  "id": "0011A00001abc",
  "sf_type": "Product2",
  "business_unit": "stemco",
  "format": "csv"
}
```

> `format` accepts `"json"` or `"csv"`. Maximum 1000 records per export.

### Error Responses

All errors return a consistent JSON structure:

```json
{
  "error": "ERROR_TYPE",
  "message": "Human-readable description",
  "details": "Technical details",
  "timestamp": "2026-02-25T12:00:00Z"
}
```

| HTTP Status | Condition                                      |
|-------------|-------------------------------------------------|
| 400         | Invalid input, missing required fields          |
| 404         | Unknown endpoint                                |
| 500         | Internal error, bad SQL, query failure          |
| 503         | Database connectivity failure                   |
| 504         | HTTP timeout                                    |

---

## Business Unit Filtering

The frontend is restricted to display data for the following business units only:

- **stemco**
- **garlock-eu**

This is controlled by the `ALLOWED_BUSINESS_UNITS` constant in `frontend/src/services/api.js`:

```javascript
export const ALLOWED_BUSINESS_UNITS = ['stemco', 'garlock-eu'];
```

To add or remove business units, update this array. The `getBusinessUnits()` function returns only these values to the UI components.

---

## Salesforce Type Mappings

The debugger maps SF types to specific files and flows in `stemco-erpsync-prc-env`:

| SF Type                      | File                  | Flow                          |
|------------------------------|-----------------------|-------------------------------|
| Product2                     | salesforce-sync.xml   | processChanges                |
| PricebookEntry               | salesforce-sync.xml   | processItems                  |
| PricebookEntryAdjustment     | salesforce-sync.xml   | processItems                  |
| PriceAdjustmentSchedule      | salesforce-sync.xml   | processItems                  |
| PriceAdjustmentTier          | salesforce-sync.xml   | processItems                  |
| CommerceEntitlementProduct    | salesforce-sync.xml   | processItems                  |
| Account                      | salesforce-sync.xml   | processChanges                |
| Contact                      | salesforce-sync.xml   | processChanges                |
| Order                        | netsuite-impl.xml     | netsuiteOrdersInsertFlow      |
| NetsuiteOrder                | netsuite-impl.xml     | netsuiteOrdersInsertFlow      |
| BuyerGroup                   | salesforce-sync.xml   | processChanges                |
| BuyerGroupMember             | salesforce-sync.xml   | processChanges                |
| CommerceEntitlementPolicy    | salesforce-sync.xml   | processChanges                |
| ProductMedia                 | salesforce-sync.xml   | processChanges                |
| ProductCatalog               | salesforce-sync.xml   | processChanges                |
| ProductCategory              | salesforce-sync.xml   | processChanges                |
| ProductCategoryProduct       | salesforce-sync.xml   | processChanges                |

---

## Error Pattern Detection

The backend automatically detects common error patterns and provides fix suggestions:

| Pattern                        | Cause                                    | Suggested Fix                                      |
|--------------------------------|------------------------------------------|----------------------------------------------------|
| `DUPLICATE_VALUE`              | Record already exists in Salesforce      | Use `external_id` for upsert operations            |
| `REQUIRED_FIELD_MISSING`       | Mandatory field not mapped               | Check DataWeave field mappings                     |
| `INVALID_CROSS_REFERENCE_KEY`  | Parent record doesn't exist              | Ensure parent records sync before child records    |
| `FIELD_INTEGRITY_EXCEPTION`    | Data fails validation rules              | Add data validation before upsert                  |
| `NETSUITE_ERROR`               | NetSuite-specific failures               | Check NetSuite record requirements                 |
| `STRING_TOO_LONG`              | Field value exceeds character limit      | Truncate field values in DataWeave transformation  |

The frontend (`Results.js`) includes 11 additional regex-based `CODE_ANALYSIS_PATTERNS` that map error messages to specific files, flows, and DWL transformations in `stemco-erpsync-prc-env` with confidence levels.

---

## Building for Production

### Frontend

```bash
cd frontend
npm run build
```

Build output: `frontend/build/`

### Backend

```bash
mvn clean package -DskipTests
```

Build output: `target/enpro-sync-debugger-1.0.0-SNAPSHOT-mule-application.jar`

Deploy the JAR to your Mule runtime's `apps/` directory with the required environment variables (`env`, `secret.key`).

---

## Developer Guidelines

### Frontend

- **Functional components only** — use React Hooks (`useState`, `useEffect`, `useCallback`).
- **API calls** are centralized in `frontend/src/services/api.js`. Do not use `fetch` directly in components.
- **No inline styles** — all styling is in `frontend/src/index.css` using a dark theme with cyan accents.
- Use **descriptive variable names** (e.g., `isLoading`, `showAdvanced`, `searchParams`).
- Use `const`/`let` — never `var`. Prefer arrow functions.
- **Error handling** — every API call should handle failures gracefully with user-visible error messages.

### Backend (MuleSoft)

- **interface.xml** — HTTP listener and request routing only. No business logic.
- **implementation.xml** — all SQL queries and DataWeave analysis. Keep flows focused and single-purpose.
- **error-handler.xml** — global error handler. All errors return consistent JSON with `error`, `message`, `details`, `timestamp`.
- **global.xml** — connection configs and property loading. Use `config-{env}.yaml` and `config-{env}-secure.yaml` per environment.
- CORS headers are applied at the listener level in `interface.xml` for both success and error responses.
- SQL queries target `ecommerce_test.erp_sync_events` with appropriate `LIMIT` clauses to prevent unbounded result sets.

### Adding a New API Endpoint

1. Add a routing `<when>` entry in `interface.xml` inside the `Route Request` choice router.
2. Create the implementation sub-flow in `implementation.xml`.
3. Add the corresponding fetch function in `frontend/src/services/api.js`.
4. Update error handling if new error types are possible.

---

## Troubleshooting

### "Disconnected" status in header

- Verify the MuleSoft backend is running on port 8081.
- Check the health endpoint: `curl http://localhost:8081/api/health`.
- Ensure the `proxy` field in `frontend/package.json` is `"http://localhost:8081"`.

### No search results returned

1. Verify database connectivity in Anypoint Studio console logs.
2. Confirm the ID exists in `ecommerce_test.erp_sync_events` (check `sf_id`, `external_id`, `correlation_id`, or payload).
3. Remove all filters and retry with only the ID field.
4. Check backend logs for SQL errors (503 = DB connectivity, 500 = query failure).

### CORS errors in browser console

- CORS headers are configured in `interface.xml` on both success and error responses.
- Ensure you access the frontend via `http://localhost:3000` (not 8081) during development.
- The React dev server proxy handles CORS transparently.

### Business Unit dropdown shows no options

- The dropdown is populated by `ALLOWED_BUSINESS_UNITS` in `api.js` (hardcoded, not from API).
- Verify the constant contains `['stemco', 'garlock-eu']`.

### Database connection errors (503)

- Verify `db.host`, `db.port`, `db.database`, `db.schema` in `config-{env}.yaml`.
- Ensure `secret.key` VM argument matches the key used to encrypt `db.password`.
- Check PostgreSQL is accessible from the machine running Mule.

### Export fails

- Maximum export size is 1000 records. Apply filters to reduce the result set.
- Supported formats: `json`, `csv`.
