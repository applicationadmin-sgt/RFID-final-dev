-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS citext;

-- CreateEnum
CREATE TYPE "user_role_enum" AS ENUM ('superadmin', 'admin', 'head', 'executive', 'student', 'faculty', 'staff', 'parent');

-- CreateEnum
CREATE TYPE "card_status_enum" AS ENUM ('active', 'inactive');

-- CreateEnum
CREATE TYPE "reissue_reason_enum" AS ENUM ('lost', 'damaged', 'stolen', 'defective', 'other');

-- CreateEnum
CREATE TYPE "reissue_request_status_enum" AS ENUM ('pending', 'approved', 'rejected', 'completed');

-- CreateEnum
CREATE TYPE "department_type_enum" AS ENUM ('admission', 'registrar', 'hr_teaching', 'hr_non_teaching');

-- CreateEnum
CREATE TYPE "permission_type_enum" AS ENUM ('edit_detail', 'create_cards', 'image_capture', 'view_analytics', 'manage_users', 'approve_requests');

-- CreateTable
CREATE TABLE "user_login" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "uid" VARCHAR(32) NOT NULL,
    "email" CITEXT,
    "phone" VARCHAR(20),
    "profile_image_s3_key" TEXT,
    "profile_image" VARCHAR(64),
    "password_hash" TEXT NOT NULL,
    "role" "user_role_enum" NOT NULL,
    "status" VARCHAR(32) NOT NULL DEFAULT 'active',
    "last_login_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_login_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "employee_details" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "user_login_id" UUID,
    "first_name" VARCHAR(128) NOT NULL,
    "last_name" VARCHAR(128),
    "display_name" VARCHAR(256),
    "photo_s3_key" TEXT,
    "photo" VARCHAR(64),
    "emp_id" VARCHAR(64),
    "department" VARCHAR(64),
    "designation" VARCHAR(128),
    "join_date" DATE,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "employee_details_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "card" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "employee_id" UUID NOT NULL,
    "card_number" VARCHAR(32) NOT NULL,
    "rfid_tag" VARCHAR(32) NOT NULL,
    "photo_s3_key" TEXT,
    "photo" VARCHAR(64),
    "design" JSONB DEFAULT '{}',
    "validity" DATE,
    "status" "card_status_enum" NOT NULL DEFAULT 'active',
    "issued_at" TIMESTAMPTZ(6),
    "issued_by_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "card_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reissue_request" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "employee_id" UUID NOT NULL,
    "card_id" UUID,
    "requested_by_id" UUID NOT NULL,
    "reason" "reissue_reason_enum" NOT NULL,
    "description" TEXT,
    "documents" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "status" "reissue_request_status_enum" NOT NULL DEFAULT 'pending',
    "approved_by_id" UUID,
    "approved_at" TIMESTAMPTZ(6),
    "rejected_reason" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reissue_request_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_log" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "actor_id" UUID,
    "action" VARCHAR(256) NOT NULL,
    "target_table" VARCHAR(128),
    "target_id" UUID,
    "details" JSONB NOT NULL DEFAULT '{}',
    "ip_address" INET,
    "user_agent" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "changes_history" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "table_id" UUID NOT NULL,
    "table_name" VARCHAR(128) NOT NULL,
    "column_name" VARCHAR(128) NOT NULL,
    "old_value" TEXT,
    "new_value" TEXT,
    "changed_by_id" UUID NOT NULL,
    "change_type" VARCHAR(32) NOT NULL,
    "changed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "changes_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "department" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "name" VARCHAR(128) NOT NULL,
    "type" "department_type_enum" NOT NULL,
    "description" VARCHAR(512),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "department_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "department_permission" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "department_id" UUID NOT NULL,
    "permission" "permission_type_enum" NOT NULL,
    "is_enabled" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "department_permission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_department" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "user_id" UUID NOT NULL,
    "department_id" UUID NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "assigned_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_department_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_permission" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "user_department_id" UUID NOT NULL,
    "department_permission_id" UUID NOT NULL,
    "is_granted" BOOLEAN NOT NULL DEFAULT false,
    "granted_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_permission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admission_staff_roles" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "employee_id" UUID NOT NULL,
    "title" VARCHAR(256) NOT NULL,
    "can_view_all" BOOLEAN NOT NULL DEFAULT false,
    "can_modify_all" BOOLEAN NOT NULL DEFAULT false,
    "special_permissions" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admission_staff_roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admission_staff_details" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "employee_id" UUID NOT NULL,
    "work_location" VARCHAR(256),
    "supervisor" VARCHAR(256),
    "responsible_for" VARCHAR(256),
    "admission_cycle" VARCHAR(64),
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admission_staff_details_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admission_faculty_staff" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "employee_id" UUID NOT NULL,
    "faculty_type" VARCHAR(128),
    "qualification" VARCHAR(256),
    "experience" VARCHAR(256),
    "specialization" VARCHAR(256),
    "responsibilities" VARCHAR(512),
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admission_faculty_staff_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "registrar_staff_roles" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "employee_id" UUID NOT NULL,
    "title" VARCHAR(256) NOT NULL,
    "can_view_all" BOOLEAN NOT NULL DEFAULT false,
    "can_modify_all" BOOLEAN NOT NULL DEFAULT false,
    "special_permissions" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "registrar_staff_roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "registrar_staff_details" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "employee_id" UUID NOT NULL,
    "work_location" VARCHAR(256),
    "supervisor" VARCHAR(256),
    "responsible_for" VARCHAR(256),
    "access_level" VARCHAR(64),
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "registrar_staff_details_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "registrar_faculty_staff" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "employee_id" UUID NOT NULL,
    "faculty_type" VARCHAR(128),
    "qualification" VARCHAR(256),
    "experience" VARCHAR(256),
    "specialization" VARCHAR(256),
    "responsibilities" VARCHAR(512),
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "registrar_faculty_staff_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hr_teaching_staff_roles" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "employee_id" UUID NOT NULL,
    "title" VARCHAR(256) NOT NULL,
    "can_view_all" BOOLEAN NOT NULL DEFAULT false,
    "can_modify_all" BOOLEAN NOT NULL DEFAULT false,
    "special_permissions" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hr_teaching_staff_roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hr_non_teaching_staff_roles" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "employee_id" UUID NOT NULL,
    "title" VARCHAR(256) NOT NULL,
    "can_view_all" BOOLEAN NOT NULL DEFAULT false,
    "can_modify_all" BOOLEAN NOT NULL DEFAULT false,
    "special_permissions" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hr_non_teaching_staff_roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hr_teaching_staff_details" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "employee_id" UUID NOT NULL,
    "qualification" VARCHAR(256),
    "experience" VARCHAR(256),
    "specialization" VARCHAR(256),
    "current_posting" VARCHAR(256),
    "salary_grade" VARCHAR(64),
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hr_teaching_staff_details_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hr_non_teaching_staff_details" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "employee_id" UUID NOT NULL,
    "qualification" VARCHAR(256),
    "experience" VARCHAR(256),
    "skill_set" VARCHAR(256),
    "current_posting" VARCHAR(256),
    "salary_grade" VARCHAR(64),
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hr_non_teaching_staff_details_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "user_login_uid_key" ON "user_login"("uid");

-- CreateIndex
CREATE UNIQUE INDEX "user_login_email_key" ON "user_login"("email");

-- CreateIndex
CREATE UNIQUE INDEX "employee_details_user_login_id_key" ON "employee_details"("user_login_id");

-- CreateIndex
CREATE UNIQUE INDEX "employee_details_emp_id_key" ON "employee_details"("emp_id");

-- CreateIndex
CREATE UNIQUE INDEX "card_card_number_key" ON "card"("card_number");

-- CreateIndex
CREATE UNIQUE INDEX "card_rfid_tag_key" ON "card"("rfid_tag");

-- CreateIndex
CREATE UNIQUE INDEX "department_name_key" ON "department"("name");

-- CreateIndex
CREATE UNIQUE INDEX "department_permission_department_id_permission_key" ON "department_permission"("department_id", "permission");

-- CreateIndex
CREATE UNIQUE INDEX "user_department_user_id_department_id_key" ON "user_department"("user_id", "department_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_permission_user_department_id_department_permission_id_key" ON "user_permission"("user_department_id", "department_permission_id");

-- AddForeignKey
ALTER TABLE "employee_details" ADD CONSTRAINT "employee_details_user_login_id_fkey" FOREIGN KEY ("user_login_id") REFERENCES "user_login"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "card" ADD CONSTRAINT "card_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employee_details"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "card" ADD CONSTRAINT "card_issued_by_id_fkey" FOREIGN KEY ("issued_by_id") REFERENCES "user_login"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reissue_request" ADD CONSTRAINT "reissue_request_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employee_details"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reissue_request" ADD CONSTRAINT "reissue_request_card_id_fkey" FOREIGN KEY ("card_id") REFERENCES "card"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reissue_request" ADD CONSTRAINT "reissue_request_requested_by_id_fkey" FOREIGN KEY ("requested_by_id") REFERENCES "user_login"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reissue_request" ADD CONSTRAINT "reissue_request_approved_by_id_fkey" FOREIGN KEY ("approved_by_id") REFERENCES "user_login"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "user_login"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "changes_history" ADD CONSTRAINT "changes_history_changed_by_id_fkey" FOREIGN KEY ("changed_by_id") REFERENCES "user_login"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "changes_history" ADD CONSTRAINT "changes_history_table_id_fkey" FOREIGN KEY ("table_id") REFERENCES "card"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "department_permission" ADD CONSTRAINT "department_permission_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "department"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_department" ADD CONSTRAINT "user_department_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user_login"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_department" ADD CONSTRAINT "user_department_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "department"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_permission" ADD CONSTRAINT "user_permission_user_department_id_fkey" FOREIGN KEY ("user_department_id") REFERENCES "user_department"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_permission" ADD CONSTRAINT "user_permission_department_permission_id_fkey" FOREIGN KEY ("department_permission_id") REFERENCES "department_permission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admission_staff_roles" ADD CONSTRAINT "admission_staff_roles_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employee_details"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admission_staff_details" ADD CONSTRAINT "admission_staff_details_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employee_details"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admission_faculty_staff" ADD CONSTRAINT "admission_faculty_staff_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employee_details"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registrar_staff_roles" ADD CONSTRAINT "registrar_staff_roles_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employee_details"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registrar_staff_details" ADD CONSTRAINT "registrar_staff_details_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employee_details"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registrar_faculty_staff" ADD CONSTRAINT "registrar_faculty_staff_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employee_details"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hr_teaching_staff_roles" ADD CONSTRAINT "hr_teaching_staff_roles_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employee_details"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hr_non_teaching_staff_roles" ADD CONSTRAINT "hr_non_teaching_staff_roles_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employee_details"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hr_teaching_staff_details" ADD CONSTRAINT "hr_teaching_staff_details_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employee_details"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hr_non_teaching_staff_details" ADD CONSTRAINT "hr_non_teaching_staff_details_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employee_details"("id") ON DELETE CASCADE ON UPDATE CASCADE;
