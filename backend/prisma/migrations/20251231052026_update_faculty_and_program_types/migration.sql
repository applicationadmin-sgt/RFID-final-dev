/*
  Warnings:

  - The values [engineering,management,arts,science,law,other] on the enum `faculty_type_enum` will be removed. If these variants are still used in the database, this will fail.
  - The values [undergraduate,postgraduate,doctoral,certificate] on the enum `program_type_enum` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "faculty_type_enum_new" AS ENUM ('medical', 'non_medical');
ALTER TABLE "faculty_school_list" ALTER COLUMN "faculty_type" TYPE "faculty_type_enum_new" USING ("faculty_type"::text::"faculty_type_enum_new");
ALTER TYPE "faculty_type_enum" RENAME TO "faculty_type_enum_old";
ALTER TYPE "faculty_type_enum_new" RENAME TO "faculty_type_enum";
DROP TYPE "faculty_type_enum_old";
COMMIT;

-- AlterEnum
BEGIN;
CREATE TYPE "program_type_enum_new" AS ENUM ('ug', 'pg', 'phd', 'diploma', 'pg_diploma', 'integrated_phd', 'mphil');
ALTER TABLE "program" ALTER COLUMN "program_type" TYPE "program_type_enum_new" USING ("program_type"::text::"program_type_enum_new");
ALTER TYPE "program_type_enum" RENAME TO "program_type_enum_old";
ALTER TYPE "program_type_enum_new" RENAME TO "program_type_enum";
DROP TYPE "program_type_enum_old";
COMMIT;
