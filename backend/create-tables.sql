-- Create tables manually if Prisma migration fails
-- UserLogin table
CREATE TABLE IF NOT EXISTS "UserLogin" (
    "id" TEXT NOT NULL,
    "uid" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "passwordHash" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserLogin_pkey" PRIMARY KEY ("id")
);

-- EmployeeDetails table
CREATE TABLE IF NOT EXISTS "EmployeeDetails" (
    "id" TEXT NOT NULL,
    "userLoginId" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT,
    "displayName" TEXT,
    "department" TEXT,
    "designation" TEXT,
    "empId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EmployeeDetails_pkey" PRIMARY KEY ("id")
);

-- Create unique constraints
CREATE UNIQUE INDEX IF NOT EXISTS "UserLogin_uid_key" ON "UserLogin"("uid");
CREATE UNIQUE INDEX IF NOT EXISTS "UserLogin_email_key" ON "UserLogin"("email");
CREATE UNIQUE INDEX IF NOT EXISTS "EmployeeDetails_userLoginId_key" ON "EmployeeDetails"("userLoginId");

-- Add foreign key constraint
ALTER TABLE "EmployeeDetails" 
ADD CONSTRAINT "EmployeeDetails_userLoginId_fkey" 
FOREIGN KEY ("userLoginId") REFERENCES "UserLogin"("id") 
ON DELETE RESTRICT ON UPDATE CASCADE;