# Link Shortener

A Bitly-style URL shortener built with Node.js, Express and MongoDB (Mongoose).

## Features
- Create short links (random 7-char code, or a custom alias)
- Optional expiry (`expiresInDays`)
- 302 redirects (404 if unknown, 410 if expired)
- Click analytics: total clicks, clicks per day (last 30 days), top referrers, device breakdown, last click time
- Input validation (http/https only), rate limiting, Helmet security headers

## Setup
```bash
npm install
cp .env.example .env      # edit MONGO_URI if needed
npm run dev               # or: npm start
```
Requires a running MongoDB (local or Atlas).

## API
| Method | Path | Description |
|---|---|---|
| POST | `/api/links` | Create a short link |
| GET | `/api/links?page=1&limit=20` | List links |
| GET | `/api/links/:code/stats` | Analytics for a link |
| DELETE | `/api/links/:code` | Delete a link and its clicks |
| GET | `/:code` | Redirect to the original URL |

### Examples
```bash
# Create
curl -X POST localhost:3000/api/links -H "Content-Type: application/json" \
  -d '{"url":"https://example.com/some/long/path","alias":"demo","expiresInDays":7}'

# Redirect
curl -i localhost:3000/demo

# Stats
curl localhost:3000/api/links/demo/stats
```

## Design notes
- Clicks live in a separate `Click` collection so link documents stay small and analytics use aggregation pipelines.
- Click recording is fire-and-forget so it never slows the redirect.
- 302 (not 301) is used so browsers don't cache the redirect and skip analytics.
- Codes come from `crypto.randomInt`; a unique index plus retry handles collisions.

## Ideas to extend
User accounts, QR codes, geo lookup, a TTL index to auto-delete expired links, a small frontend.
