/*
  Warnings:

  - The values [head,executive] on the enum `user_role_enum` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `card_number` on the `card` table. All the data in the column will be lost.
  - You are about to drop the column `design` on the `card` table. All the data in the column will be lost.
  - You are about to drop the column `issued_by_id` on the `card` table. All the data in the column will be lost.
  - You are about to drop the column `rfid_tag` on the `card` table. All the data in the column will be lost.
  - You are about to drop the column `validity` on the `card` table. All the data in the column will be lost.
  - You are about to drop the column `name` on the `department` table. All the data in the column will be lost.
  - You are about to drop the column `type` on the `department` table. All the data in the column will be lost.
  - You are about to drop the column `department` on the `employee_details` table. All the data in the column will be lost.
  - You are about to drop the column `approved_by_id` on the `reissue_request` table. All the data in the column will be lost.
  - You are about to drop the column `card_id` on the `reissue_request` table. All the data in the column will be lost.
  - You are about to drop the column `description` on the `reissue_request` table. All the data in the column will be lost.
  - You are about to drop the column `documents` on the `reissue_request` table. All the data in the column will be lost.
  - You are about to drop the column `rejected_reason` on the `reissue_request` table. All the data in the column will be lost.
  - You are about to drop the column `requested_by_id` on the `reissue_request` table. All the data in the column will be lost.
  - The `reason` column on the `reissue_request` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `status` column on the `reissue_request` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - You are about to drop the `department_permission` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `user_department` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `user_permission` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[rfid_uid]` on the table `card` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[department_code]` on the table `department` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `card_holder_type` to the `card` table without a default value. This is not possible if the table is not empty.
  - Added the required column `department_code` to the `department` table without a default value. This is not possible if the table is not empty.
  - Added the required column `department_name` to the `department` table without a default value. This is not possible if the table is not empty.
  - Added the required column `faculty_id` to the `department` table without a default value. This is not possible if the table is not empty.
  - Added the required column `card_holder_type` to the `reissue_request` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "faculty_type_enum" AS ENUM ('engineering', 'management', 'arts', 'science', 'medical', 'law', 'other');

-- CreateEnum
CREATE TYPE "program_type_enum" AS ENUM ('undergraduate', 'postgraduate', 'doctoral', 'diploma', 'certificate');

-- CreateEnum
CREATE TYPE "section_status_enum" AS ENUM ('active', 'inactive', 'archived');

-- CreateEnum
CREATE TYPE "department_enum" AS ENUM ('ADMISSION', 'REGISTRAR', 'HR_TEACHING', 'HR_NON_TEACHING');

-- AlterEnum
BEGIN;
CREATE TYPE "user_role_enum_new" AS ENUM ('superadmin', 'admin', 'student', 'faculty', 'staff', 'parent');
ALTER TABLE "user_login" ALTER COLUMN "role" TYPE "user_role_enum_new" USING ("role"::text::"user_role_enum_new");
ALTER TYPE "user_role_enum" RENAME TO "user_role_enum_old";
ALTER TYPE "user_role_enum_new" RENAME TO "user_role_enum";
DROP TYPE "user_role_enum_old";
COMMIT;

-- DropForeignKey
ALTER TABLE "card" DROP CONSTRAINT "card_issued_by_id_fkey";

-- DropForeignKey
ALTER TABLE "changes_history" DROP CONSTRAINT "changes_history_table_id_fkey";

-- DropForeignKey
ALTER TABLE "department_permission" DROP CONSTRAINT "department_permission_department_id_fkey";

-- DropForeignKey
ALTER TABLE "reissue_request" DROP CONSTRAINT "reissue_request_approved_by_id_fkey";

-- DropForeignKey
ALTER TABLE "reissue_request" DROP CONSTRAINT "reissue_request_card_id_fkey";

-- DropForeignKey
ALTER TABLE "reissue_request" DROP CONSTRAINT "reissue_request_requested_by_id_fkey";

-- DropForeignKey
ALTER TABLE "user_department" DROP CONSTRAINT "user_department_department_id_fkey";

-- DropForeignKey
ALTER TABLE "user_department" DROP CONSTRAINT "user_department_user_id_fkey";

-- DropForeignKey
ALTER TABLE "user_permission" DROP CONSTRAINT "user_permission_department_permission_id_fkey";

-- DropForeignKey
ALTER TABLE "user_permission" DROP CONSTRAINT "user_permission_user_department_id_fkey";

-- DropIndex
DROP INDEX "card_card_number_key";

-- DropIndex
DROP INDEX "card_rfid_tag_key";

-- DropIndex
DROP INDEX "department_name_key";

-- AlterTable
ALTER TABLE "admission_faculty_staff" ALTER COLUMN "id" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "admission_staff_details" ALTER COLUMN "id" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "admission_staff_roles" ALTER COLUMN "id" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "audit_log" ALTER COLUMN "id" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "card" DROP COLUMN "card_number",
DROP COLUMN "design",
DROP COLUMN "issued_by_id",
DROP COLUMN "rfid_tag",
DROP COLUMN "validity",
ADD COLUMN     "card_holder_type" VARCHAR(32) NOT NULL,
ADD COLUMN     "expires_at" TIMESTAMPTZ(6),
ADD COLUMN     "is_printed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "issued_by" UUID,
ADD COLUMN     "latest_image_s3_key" TEXT,
ADD COLUMN     "notes" TEXT,
ADD COLUMN     "parent_id" UUID,
ADD COLUMN     "rfid_approved" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "rfid_image" VARCHAR(64),
ADD COLUMN     "rfid_issue_images" VARCHAR(64),
ADD COLUMN     "rfid_reissue" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "rfid_reissue_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "rfid_uid" VARCHAR(128),
ADD COLUMN     "rfid_updatedetail" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "student_id" UUID,
ADD COLUMN     "template_color_code" VARCHAR(32),
ALTER COLUMN "id" SET DEFAULT gen_random_uuid(),
ALTER COLUMN "employee_id" DROP NOT NULL;

-- AlterTable
ALTER TABLE "changes_history" ALTER COLUMN "id" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "department" DROP COLUMN "name",
DROP COLUMN "type",
ADD COLUMN     "budget_allocation" DECIMAL(15,2),
ADD COLUMN     "contact_email" CITEXT,
ADD COLUMN     "contact_phone" VARCHAR(20),
ADD COLUMN     "department_code" VARCHAR(32) NOT NULL,
ADD COLUMN     "department_name" VARCHAR(256) NOT NULL,
ADD COLUMN     "established_year" INTEGER,
ADD COLUMN     "faculty_id" UUID NOT NULL,
ADD COLUMN     "head_of_department" UUID,
ADD COLUMN     "metadata" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN     "office_location" TEXT,
ADD COLUMN     "short_name" VARCHAR(64),
ALTER COLUMN "id" SET DEFAULT gen_random_uuid(),
ALTER COLUMN "description" SET DATA TYPE TEXT;

-- AlterTable
ALTER TABLE "employee_details" DROP COLUMN "department",
ADD COLUMN     "department_id" UUID,
ALTER COLUMN "id" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "hr_non_teaching_staff_details" ALTER COLUMN "id" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "hr_non_teaching_staff_roles" ALTER COLUMN "id" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "hr_teaching_staff_details" ALTER COLUMN "id" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "hr_teaching_staff_roles" ALTER COLUMN "id" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "registrar_faculty_staff" ALTER COLUMN "id" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "registrar_staff_details" ALTER COLUMN "id" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "registrar_staff_roles" ALTER COLUMN "id" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "reissue_request" DROP COLUMN "approved_by_id",
DROP COLUMN "card_id",
DROP COLUMN "description",
DROP COLUMN "documents",
DROP COLUMN "rejected_reason",
DROP COLUMN "requested_by_id",
ADD COLUMN     "approved_by" UUID,
ADD COLUMN     "card_holder_type" VARCHAR(32) NOT NULL,
ADD COLUMN     "is_paid" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "old_card_id" UUID,
ADD COLUMN     "parent_id" UUID,
ADD COLUMN     "payment_amount" DECIMAL(10,2),
ADD COLUMN     "payment_status" VARCHAR(32) NOT NULL DEFAULT 'pending',
ADD COLUMN     "processed_at" TIMESTAMPTZ(6),
ADD COLUMN     "proof_file_name" VARCHAR(256),
ADD COLUMN     "proof_s3_key" TEXT,
ADD COLUMN     "reason_code" VARCHAR(64),
ADD COLUMN     "rejected_at" TIMESTAMPTZ(6),
ADD COLUMN     "rejected_by" UUID,
ADD COLUMN     "rejection_reason" TEXT,
ADD COLUMN     "requested_by" UUID,
ADD COLUMN     "student_id" UUID,
ALTER COLUMN "id" SET DEFAULT gen_random_uuid(),
ALTER COLUMN "employee_id" DROP NOT NULL,
DROP COLUMN "reason",
ADD COLUMN     "reason" TEXT,
DROP COLUMN "status",
ADD COLUMN     "status" VARCHAR(32) NOT NULL DEFAULT 'pending';

-- AlterTable
ALTER TABLE "user_login" ALTER COLUMN "id" SET DEFAULT gen_random_uuid();

-- DropTable
DROP TABLE "department_permission";

-- DropTable
DROP TABLE "user_department";

-- DropTable
DROP TABLE "user_permission";

-- DropEnum
DROP TYPE "department_type_enum";

-- DropEnum
DROP TYPE "permission_type_enum";

-- CreateTable
CREATE TABLE "detail_update_request" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "card_holder_type" VARCHAR(32) NOT NULL,
    "employee_id" UUID,
    "student_id" UUID,
    "parent_id" UUID,
    "card_id" UUID,
    "update_type" VARCHAR(64) NOT NULL,
    "old_data" JSONB NOT NULL DEFAULT '{}',
    "new_data" JSONB NOT NULL DEFAULT '{}',
    "new_photo_s3_key" TEXT,
    "new_photo_file_name" VARCHAR(256),
    "requires_approval" BOOLEAN NOT NULL DEFAULT true,
    "status" VARCHAR(32) NOT NULL DEFAULT 'pending',
    "requested_by" UUID,
    "approved_by" UUID,
    "rejected_by" UUID,
    "approved_at" TIMESTAMPTZ(6),
    "rejected_at" TIMESTAMPTZ(6),
    "rejection_reason" TEXT,
    "processed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "detail_update_request_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_department_permission" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "department" "department_enum" NOT NULL,
    "permissions" JSONB NOT NULL DEFAULT '{}',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "assigned_by" UUID,
    "assigned_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_department_permission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "faculty_school_list" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "faculty_code" VARCHAR(32) NOT NULL,
    "faculty_name" VARCHAR(256) NOT NULL,
    "faculty_type" "faculty_type_enum" NOT NULL,
    "short_name" VARCHAR(64),
    "description" TEXT,
    "established_year" INTEGER,
    "head_of_faculty" UUID,
    "contact_email" CITEXT,
    "contact_phone" VARCHAR(20),
    "office_location" TEXT,
    "website_url" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "faculty_school_list_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "program" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "department_id" UUID NOT NULL,
    "program_code" VARCHAR(32) NOT NULL,
    "program_name" VARCHAR(256) NOT NULL,
    "program_type" "program_type_enum" NOT NULL,
    "short_name" VARCHAR(64),
    "description" TEXT,
    "duration_years" INTEGER NOT NULL DEFAULT 4,
    "duration_semesters" INTEGER NOT NULL DEFAULT 8,
    "total_credits" INTEGER,
    "admission_capacity" INTEGER NOT NULL DEFAULT 0,
    "current_enrollment" INTEGER NOT NULL DEFAULT 0,
    "program_coordinator" UUID,
    "accreditation_body" VARCHAR(128),
    "accreditation_status" VARCHAR(64),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "program_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "section" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "program_id" UUID NOT NULL,
    "section_code" VARCHAR(32) NOT NULL,
    "section_name" VARCHAR(128) NOT NULL,
    "academic_year" VARCHAR(16) NOT NULL,
    "semester" INTEGER NOT NULL,
    "batch_year" INTEGER NOT NULL,
    "capacity" INTEGER NOT NULL DEFAULT 60,
    "current_strength" INTEGER NOT NULL DEFAULT 0,
    "class_teacher" UUID,
    "room_number" VARCHAR(64),
    "timetable_slot" VARCHAR(32),
    "status" "section_status_enum" NOT NULL DEFAULT 'active',
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "section_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_details" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_login_id" UUID,
    "student_id" VARCHAR(64) NOT NULL,
    "first_name" VARCHAR(128) NOT NULL,
    "last_name" VARCHAR(128),
    "display_name" VARCHAR(256),
    "registration_no" VARCHAR(64),
    "middle_name" VARCHAR(128),
    "email" VARCHAR(256),
    "phone" VARCHAR(15),
    "photo_s3_key" TEXT,
    "photo" VARCHAR(64),
    "section_id" UUID NOT NULL,
    "program_id" UUID,
    "roll_number" VARCHAR(32),
    "admission_date" DATE,
    "graduation_date" DATE,
    "current_semester" INTEGER NOT NULL DEFAULT 1,
    "cgpa" DECIMAL(4,2),
    "attendance_percentage" DECIMAL(5,2),
    "parent_contact" VARCHAR(20),
    "emergency_contact" VARCHAR(20),
    "address" TEXT,
    "date_of_birth" DATE,
    "gender" VARCHAR(16),
    "blood_group" VARCHAR(8),
    "data_entry_status" VARCHAR(32) NOT NULL DEFAULT 'pending',
    "data_approved_by" UUID,
    "data_approved_at" TIMESTAMPTZ(6),
    "approval_comments" TEXT,
    "photo_capture_allowed" BOOLEAN NOT NULL DEFAULT false,
    "card_print_allowed" BOOLEAN NOT NULL DEFAULT false,
    "photo_path" VARCHAR(512),
    "photo_captured_at" TIMESTAMPTZ(6),
    "photo_captured_by" UUID,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_details_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "parent_details" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_login_id" UUID,
    "student_id" UUID NOT NULL,
    "relationship" VARCHAR(32) NOT NULL,
    "first_name" VARCHAR(128) NOT NULL,
    "last_name" VARCHAR(128),
    "occupation" VARCHAR(128),
    "organization" VARCHAR(256),
    "phone" VARCHAR(20),
    "email" CITEXT,
    "address" TEXT,
    "is_primary_contact" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "parent_details_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "user_department_permission_user_id_department_key" ON "user_department_permission"("user_id", "department");

-- CreateIndex
CREATE UNIQUE INDEX "faculty_school_list_faculty_code_key" ON "faculty_school_list"("faculty_code");

-- CreateIndex
CREATE UNIQUE INDEX "program_program_code_key" ON "program"("program_code");

-- CreateIndex
CREATE UNIQUE INDEX "section_program_id_section_code_academic_year_semester_key" ON "section"("program_id", "section_code", "academic_year", "semester");

-- CreateIndex
CREATE UNIQUE INDEX "student_details_user_login_id_key" ON "student_details"("user_login_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_details_student_id_key" ON "student_details"("student_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_details_registration_no_key" ON "student_details"("registration_no");

-- CreateIndex
CREATE UNIQUE INDEX "student_details_email_key" ON "student_details"("email");

-- CreateIndex
CREATE UNIQUE INDEX "parent_details_user_login_id_key" ON "parent_details"("user_login_id");

-- CreateIndex
CREATE UNIQUE INDEX "card_rfid_uid_key" ON "card"("rfid_uid");

-- CreateIndex
CREATE UNIQUE INDEX "department_department_code_key" ON "department"("department_code");

-- AddForeignKey
ALTER TABLE "employee_details" ADD CONSTRAINT "employee_details_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "department"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "card" ADD CONSTRAINT "card_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "student_details"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "card" ADD CONSTRAINT "card_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "parent_details"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "card" ADD CONSTRAINT "card_issued_by_fkey" FOREIGN KEY ("issued_by") REFERENCES "user_login"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reissue_request" ADD CONSTRAINT "reissue_request_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "student_details"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reissue_request" ADD CONSTRAINT "reissue_request_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "parent_details"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reissue_request" ADD CONSTRAINT "reissue_request_old_card_id_fkey" FOREIGN KEY ("old_card_id") REFERENCES "card"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reissue_request" ADD CONSTRAINT "reissue_request_requested_by_fkey" FOREIGN KEY ("requested_by") REFERENCES "user_login"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reissue_request" ADD CONSTRAINT "reissue_request_approved_by_fkey" FOREIGN KEY ("approved_by") REFERENCES "user_login"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reissue_request" ADD CONSTRAINT "reissue_request_rejected_by_fkey" FOREIGN KEY ("rejected_by") REFERENCES "user_login"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "detail_update_request" ADD CONSTRAINT "detail_update_request_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employee_details"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "detail_update_request" ADD CONSTRAINT "detail_update_request_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "student_details"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "detail_update_request" ADD CONSTRAINT "detail_update_request_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "parent_details"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "detail_update_request" ADD CONSTRAINT "detail_update_request_card_id_fkey" FOREIGN KEY ("card_id") REFERENCES "card"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "detail_update_request" ADD CONSTRAINT "detail_update_request_requested_by_fkey" FOREIGN KEY ("requested_by") REFERENCES "user_login"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "detail_update_request" ADD CONSTRAINT "detail_update_request_approved_by_fkey" FOREIGN KEY ("approved_by") REFERENCES "user_login"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "detail_update_request" ADD CONSTRAINT "detail_update_request_rejected_by_fkey" FOREIGN KEY ("rejected_by") REFERENCES "user_login"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_department_permission" ADD CONSTRAINT "user_department_permission_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user_login"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_department_permission" ADD CONSTRAINT "user_department_permission_assigned_by_fkey" FOREIGN KEY ("assigned_by") REFERENCES "user_login"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "faculty_school_list" ADD CONSTRAINT "faculty_school_list_head_of_faculty_fkey" FOREIGN KEY ("head_of_faculty") REFERENCES "user_login"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "department" ADD CONSTRAINT "department_faculty_id_fkey" FOREIGN KEY ("faculty_id") REFERENCES "faculty_school_list"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "department" ADD CONSTRAINT "department_head_of_department_fkey" FOREIGN KEY ("head_of_department") REFERENCES "user_login"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program" ADD CONSTRAINT "program_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "department"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program" ADD CONSTRAINT "program_program_coordinator_fkey" FOREIGN KEY ("program_coordinator") REFERENCES "user_login"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "section" ADD CONSTRAINT "section_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "program"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "section" ADD CONSTRAINT "section_class_teacher_fkey" FOREIGN KEY ("class_teacher") REFERENCES "user_login"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_details" ADD CONSTRAINT "student_details_user_login_id_fkey" FOREIGN KEY ("user_login_id") REFERENCES "user_login"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_details" ADD CONSTRAINT "student_details_section_id_fkey" FOREIGN KEY ("section_id") REFERENCES "section"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_details" ADD CONSTRAINT "student_details_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "program"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_details" ADD CONSTRAINT "student_details_data_approved_by_fkey" FOREIGN KEY ("data_approved_by") REFERENCES "user_login"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "parent_details" ADD CONSTRAINT "parent_details_user_login_id_fkey" FOREIGN KEY ("user_login_id") REFERENCES "user_login"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "parent_details" ADD CONSTRAINT "parent_details_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "student_details"("id") ON DELETE CASCADE ON UPDATE CASCADE;
