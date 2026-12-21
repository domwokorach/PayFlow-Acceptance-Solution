-- Read-only API keys (the public demo login). The security layer refuses every non-GET request for them.
ALTER TABLE api_keys ADD COLUMN read_only BOOLEAN NOT NULL DEFAULT false;
