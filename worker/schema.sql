-- Thamad tray data (Cloudflare D1, free tier)
CREATE TABLE IF NOT EXISTS devices (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  site_id TEXT,
  lat REAL NOT NULL,
  lon REAL NOT NULL,
  gel_g REAL NOT NULL DEFAULT 100,
  area_m2 REAL NOT NULL DEFAULT 0.04,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS readings (
  device_id TEXT NOT NULL REFERENCES devices(id),
  ts TEXT NOT NULL,          -- ISO 8601, UTC
  grams REAL NOT NULL,       -- load cell mass of tray + gel + water
  rh REAL,                   -- percent
  temp_c REAL,
  PRIMARY KEY (device_id, ts)
);

-- Forecast stored before each night (cron, 16:00 Gulf time) so forecast vs measured is honest
CREATE TABLE IF NOT EXISTS forecasts (
  device_id TEXT NOT NULL REFERENCES devices(id),
  night TEXT NOT NULL,       -- local date the night starts, YYYY-MM-DD
  grams_low REAL NOT NULL,
  grams_mid REAL NOT NULL,
  grams_high REAL NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (device_id, night)
);
