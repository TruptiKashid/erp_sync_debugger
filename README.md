# ERP Sync Debugger

A MuleSoft application for debugging ERP sync events by querying the `erp_sync_events` table in the PostgreSQL `ecommerce_dev` schema.

## Features

- **React Web UI**: Modern React-based interface to search sync events
- **Legacy HTML UI**: Built-in HTML interface (still available at `/api/ui`)
- **Multi-ID Search**: Search by Salesforce ID, External ID, or Correlation ID
- **Error Analysis**: Automatic detection and analysis of error patterns
- **Fix Suggestions**: Provides specific file and flow locations in `stemco-erpsync-prc-env` where fixes should be applied
- **CORS Support**: Cross-origin requests enabled for React frontend
- **Health Check**: Simple endpoint to verify application status

## React Frontend

### Setup

```bash
cd frontend
npm install
```

### Development

Run the React development server (with proxy to MuleSoft API):

```bash
npm start
```

This starts the React app on `http://localhost:3000` and proxies API requests to `http://localhost:8081`.

### Production Build

```bash
npm run build
```

The build output will be in `frontend/build/` and can be served by any static file server.

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/ui` | Web interface for searching sync events |
| POST | `/api/debug` | API endpoint for programmatic access |
| GET | `/api/health` | Health check endpoint |

## API Usage

### Debug Endpoint

```bash
curl -X POST http://localhost:8085/api/debug \
  -H "Content-Type: application/json" \
  -d '{
    "id": "your-salesforce-id-or-external-id",
    "sf_type": "Product2"
  }'
```

### Request Body

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | Yes | Salesforce ID, External ID, or Correlation ID to search |
| `sf_type` | string | No | Filter by Salesforce object type (e.g., Product2, Account, Order) |

### Response

The response includes:
- **summary**: Count of total records, errors, and SF types found
- **latestRecord**: Most recent sync event for the given ID
- **analysis**: Fix suggestions with file/flow locations and matched error patterns
- **allRecords**: All sync events found (up to 20 most recent)
- **projectInfo**: Reference information about the stemco-erpsync-prc-env project

## Configuration

### Database Connection

Update the properties files in `src/main/resources/properties/`:

1. **config-{env}.yaml**: Database host, port, name, and user
2. **config-{env}-secure.yaml**: Encrypted database password

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `env` | Environment name (local, dev, test, prod) | local |
| `secret.key` | Encryption key for secure properties | - |

## Running Locally

### Option 1: Anypoint Studio (Recommended)

1. Import the project into Anypoint Studio
2. Right-click on the project → Run As → Mule Application
3. Add VM arguments: `-Denv=local -Dsecret.key=your_secret_key`
4. Open browser to: `http://localhost:8085/api/ui`

### Option 2: Standalone Mule Runtime

1. Update database configuration in `config-local.yaml`
2. Encrypt your database password and add to `config-local-secure.yaml`
3. Package the application:

```bash
mvn clean package -DskipTests
```

4. Copy the generated JAR from `target/erp-sync-debugger-1.0.0-mule-application.jar` to your Mule runtime's `apps/` folder
5. Start Mule runtime with environment variables:
   - `env=local`
   - `secret.key=your_secret_key`
6. Open browser to: `http://localhost:8085/api/ui`

## SF Type to Flow Mappings

| SF Type | File | Flow |
|---------|------|------|
| Product2 | salesforce-sync.xml | processChanges |
| PricebookEntry | salesforce-sync.xml | processItems |
| CommerceEntitlementProduct | salesforce-sync.xml | processItems |
| Account | salesforce-sync.xml | processChanges |
| Contact | salesforce-sync.xml | processChanges |
| Order | netsuite-impl.xml | netsuiteOrdersInsertFlow |
| NetsuiteOrder | netsuite-impl.xml | netsuiteOrdersInsertFlow |
| BuyerGroup | salesforce-sync.xml | processChanges |
| BuyerGroupMember | salesforce-sync.xml | processChanges |

## Error Pattern Detection

The debugger automatically detects common error patterns and provides fix suggestions:

- **DUPLICATE_VALUE**: Record already exists - use external_id for upsert
- **REQUIRED_FIELD_MISSING**: Check DataWeave field mappings
- **INVALID_CROSS_REFERENCE_KEY**: Ensure parent records sync first
- **FIELD_INTEGRITY_EXCEPTION**: Add data validation
- **NETSUITE_ERROR**: Check NetSuite record requirements
- **STRING_TOO_LONG**: Truncate field values in transformation

## Project Reference

This tool helps debug issues in the `stemco-erpsync-prc-env` project:

```
stemco-erpsync-prc-env/
├── src/main/mule/
│   ├── salesforce-sync.xml    # Main sync logic
│   ├── netsuite-impl.xml      # NetSuite order integration
│   ├── data-fetch.xml         # Data extraction
│   ├── implementation.xml     # Shared flows
│   └── schedulers.xml         # Scheduled jobs
└── src/main/resources/dwl/    # DataWeave transformations
```
