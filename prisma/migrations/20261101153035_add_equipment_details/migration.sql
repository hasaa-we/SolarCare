-- CreateEnum
CREATE TYPE "PanelType" AS ENUM ('MONOCRYSTALLINE', 'POLYCRYSTALLINE', 'THIN_FILM', 'OTHER');

-- CreateEnum
CREATE TYPE "InverterType" AS ENUM ('HYBRID', 'ON_GRID', 'OFF_GRID', 'OTHER');

-- CreateEnum
CREATE TYPE "BatteryType" AS ENUM ('LITHIUM', 'LEAD_ACID', 'GEL', 'AGM', 'OTHER');

-- AlterTable
ALTER TABLE "SolarSystem" ADD COLUMN     "batteryCapacityAh" INTEGER,
ADD COLUMN     "batteryType" "BatteryType",
ADD COLUMN     "batteryVoltage" INTEGER,
ADD COLUMN     "inverterCount" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "inverterPowerWatts" INTEGER,
ADD COLUMN     "inverterType" "InverterType",
ADD COLUMN     "panelModel" TEXT,
ADD COLUMN     "panelType" "PanelType";
