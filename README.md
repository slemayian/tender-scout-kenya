# Tender Scout Kenya

Automated tender discovery and bid management for Kenyan SMEs.

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Environment

Copy `.env.example` to `.env` and update values:

```bash
cp .env.example .env
```

Edit `.env`:
- Database credentials (PostgreSQL)
- API port
- Email settings (optional)

### 3. Set Up Database

First, ensure PostgreSQL is running:

```bash
# On macOS with Homebrew
brew services start postgresql

# Or use Docker
docker run -d --name postgres \
  -e POSTGRES_PASSWORD=postgres \
  -p 5432:5432 \
  postgres:14
```

Then run setup:

```bash
npm run db:setup
```

This creates the database and tables.

### 4. Run Scraper (Manual Test)

```bash
npm run scrape
```

This will:
- Connect to all tender sources
- Fetch tenders
- Store them in the database
- Print results

### 5. Start API Server

```bash
npm start
```

Server runs on `http://localhost:3001`

### 6. Test API

```bash
# Health check
curl http://localhost:3001/health

# Get all tenders
curl http://localhost:3001/api/tenders

# Get scraper status
curl http://localhost:3001/api/scrapers/status

# Run scraper now
curl -X POST http://localhost:3001/api/scrapers/run-now
```

## Project Structure

```
tender-scout-app/
├── backend/
│   ├── scrapers/           # Website scrapers
│   ├── services/           # Business logic
│   ├── db/                 # Database setup
│   ├── api/                # REST API routes
│   ├── utils/              # Helper functions
│   ├── app.js              # Express app
│   └── server.js           # Server startup
├── frontend/               # React app (coming soon)
├── .env.example            # Environment template
├── package.json
└── README.md
```

## API Endpoints

### Tenders

- `GET /api/tenders` - List all tenders (with filtering)
- `GET /api/tenders/:id` - Get tender details
- `GET /api/tenders/stats/summary` - Get statistics

Query parameters for filtering:
- `source` - Filter by source (egov-kenya, usaid-kenya, etc.)
- `status` - Filter by status (open, closed, etc.)
- `minValue` - Minimum tender value
- `maxValue` - Maximum tender value
- `services` - Filter by service type (tent-hire, event-management, etc.)
- `limit` - Results per page (default 50)
- `offset` - Pagination offset (default 0)

Examples:

```bash
# Get tent hire tenders over KES 500K
curl "http://localhost:3001/api/tenders?services=tent-hire&minValue=500000"

# Get USAID tenders
curl "http://localhost:3001/api/tenders?source=usaid-kenya"

# Paginate results
curl "http://localhost:3001/api/tenders?limit=10&offset=20"
```

### Scrapers

- `GET /api/scrapers/status` - Get last scraper run status
- `POST /api/scrapers/run-now` - Trigger scraper immediately

## Development

### Auto-reload on file changes

```bash
npm run dev
```

Uses `nodemon` to restart server on changes.

### Check Logs

```bash
tail -f logs/scraper.log
```

### Database Queries

```bash
# Connect to database
psql -d tender_scout -U postgres

# See all tenders
SELECT * FROM tenders;

# See tenders by source
SELECT source, COUNT(*) FROM tenders GROUP BY source;

# See latest 10 tenders
SELECT * FROM tenders ORDER BY created_at DESC LIMIT 10;
```

## Next Steps

1. ✅ Backend API running
2. ✅ Scraper fetching tenders
3. ⏳ Build React frontend (dashboard)
4. ⏳ User authentication
5. ⏳ Bid management
6. ⏳ Email alerts

## Troubleshooting

### Database connection error

```
Error: connect ECONNREFUSED 127.0.0.1:5432
```

Solution: Start PostgreSQL:
```bash
brew services start postgresql
# or
docker start postgres
```

### Scraper timeout

If scraper takes too long, increase timeout in `.env`:
```
SCRAPER_TIMEOUT=60000
```

### Port already in use

```
Error: listen EADDRINUSE :::3001
```

Solution: Change port in `.env`:
```
API_PORT=3002
```

## Support

For issues or feature requests, create an issue in the repository.
