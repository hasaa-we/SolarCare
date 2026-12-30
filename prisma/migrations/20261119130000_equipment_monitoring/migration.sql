CREATE TABLE "MonitoringConnection" (
    "systemId" TEXT PRIMARY KEY,
    "tokenHash" TEXT NOT NULL,
    "observedAt" TIMESTAMP(3),
    "snapshot" JSONB,
    CONSTRAINT "MonitoringConnection_systemId_fkey"
        FOREIGN KEY ("systemId") REFERENCES "SolarSystem"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "MonitoringConnection_tokenHash_key" ON "MonitoringConnection"("tokenHash");
