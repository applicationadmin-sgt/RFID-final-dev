/*
  Warnings:

  - Made the column `before_state` on table `audit_log` required. This step will fail if there are existing NULL values in that column.
  - Made the column `after_state` on table `audit_log` required. This step will fail if there are existing NULL values in that column.
  - Made the column `outcome` on table `audit_log` required. This step will fail if there are existing NULL values in that column.
  - Made the column `metadata` on table `audit_log` required. This step will fail if there are existing NULL values in that column.

*/
-- DropIndex
DROP INDEX "idx_audit_log_actor_time";

-- DropIndex
DROP INDEX "idx_audit_log_entity_lookup";

-- DropIndex
DROP INDEX "idx_employee_details_created_by";

-- AlterTable
ALTER TABLE "audit_log" ALTER COLUMN "before_state" SET NOT NULL,
ALTER COLUMN "after_state" SET NOT NULL,
ALTER COLUMN "outcome" SET NOT NULL,
ALTER COLUMN "metadata" SET NOT NULL;
