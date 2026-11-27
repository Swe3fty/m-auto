-- Tentatives de connexion échouées, pour limiter la force brute.
CREATE TABLE tentatives (
  ip TEXT NOT NULL,
  ts INTEGER NOT NULL  -- horodatage Unix (secondes)
);
CREATE INDEX tentatives_ip_ts ON tentatives (ip, ts);
CREATE INDEX tentatives_ts ON tentatives (ts);
