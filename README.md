npx prisma generate
npx prisma migrate dev --name update-schema
npx prisma db push

cd c:\Users\pawan\Downloads\idcard\rfid_stable\rfid_stable\backend ; npx prisma studio --port 5555


npx tsx prisma/create-superadmin.ts

node seed-hierarchy.js

Prisma Error

npx prisma generate

Remove-Item Env:PRISMA_CLI_QUERY_ENGINE_TYPE -ErrorAction SilentlyContinue
>> Remove-Item Env:PRISMA_ENGINES_MIRROR -ErrorAction SilentlyContinue

 Get-ChildItem Env:PRISMA*
   
   Remove-Item Env:PRISMA_BINARIES_MIRROR -ErrorAction SilentlyContinue

   setx PRISMA_BINARIES_MIRROR ""

   setx PRISMA_BINARIES_MIRROR "https://binaries.prisma.sh/"

   npm uninstall prisma @prisma/client --force
>> npm install prisma@5.19.0 @prisma/client@5.19.0
>> npx prisma generate

npx prisma migrate dev --name update-schema



 Get-Process -Name node | Stop-Process -Force





# RFID ID Card Management System

A comprehensive RFID ID Card Management System for SGT University, built with Next.js, Node.js, TypeScript, and PostgreSQL.

## 🏗️ Architecture

### Frontend
- **Framework**: Next.js 14 with App Router
- **Language**: TypeScript
- **Styling**: TailwindCSS
- **Charts**: Recharts
- **State Management**: React Hooks + Context API
- **Authentication**: JWT with localStorage

### Backend
- **Framework**: Node.js with Express
- **Language**: TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: JWT with refresh tokens
- **File Upload**: Multer with AWS S3 integration
- **API Documentation**: Swagger/OpenAPI

### Database
- **Primary DB**: PostgreSQL
- **ORM**: Prisma
- **Migrations**: Prisma migrations
- **Seeding**: Custom seed scripts

## 🚀 Features

### Role-Based Access Control (RBAC)
- **SuperAdmin**: Global system control and user management
- **Admin**: Department management and analytics
- **Department Heads**: Approval workflows and team management
- **Executives**: Data entry, photo capture, and card printing
- **Card Holders**: Self-service portal for students/faculty/staff

### Core Functionalities
- **User Management**: Complete CRUD with role assignments
- **Card Creation**: Automated UID generation and card templates
- **Photo Capture**: Real-time face alignment with webcam
- **Approval Workflows**: Multi-level approval system
- **Reissue Management**: Request and approval for card reissue
- **Analytics Dashboard**: Role-specific metrics and reports
- **Audit Logging**: Complete activity tracking

### Card Types & Colors
- **Students**: Blue cards (Admission + Registrar departments)
- **Faculty**: Orange cards (HR Faculty department)
- **Staff**: Purple cards (HR Staff department)

## 📋 Prerequisites

- Node.js 18.x or later
- PostgreSQL 13.x or later
- npm or yarn package manager

## 🛠️ Installation

### 1. Clone the Repository
```bash
git clone <repository-url>
cd rfid-management-system
```

### 2. Backend Setup
```bash
cd backend

# Install dependencies
npm install

# Copy environment file
cp .env.sample .env

# Edit .env with your database credentials and secrets
nano .env

# Generate Prisma client
npx prisma generate

# ✅ Database is already set up with tables and sample data
# Tables created: user_login, faculty_school_list, department, program, section, student_details, parent_details, employee_details, user_department_permission
# Sample data includes: 3 faculties, 5 departments, 6 programs, test users (superadmin, admission staff, admin)

# Note: Database migrations have been applied directly via SQL scripts
# All required PostgreSQL extensions (citext, pgcrypto) are installed
# Backend TypeScript compilation errors have been fixed
```

### 3. Frontend Setup
```bash
cd ../frontend

# Install dependencies
npm install

# Copy environment file
cp .env.example .env.local

# Edit .env.local with your API endpoint
nano .env.local
```

### 4. Start Development Servers

#### Backend (Terminal 1)
```bash
cd backend
npm run dev
```
Server will start at `http://localhost:5000`

#### Frontend (Terminal 2)
```bash
cd frontend
npm run dev
```
Application will start at `http://localhost:3000`

## 🗄️ Database Schema

### Core Tables
- **users**: System users with roles and permissions
- **departments**: Department structure and hierarchy
- **card_holders**: Individuals for whom cards are issued
- **cards**: Issued RFID cards with metadata
- **reissue_requests**: Card reissue workflow
- **audit_logs**: Complete activity logging
- **payments**: Payment tracking (Razorpay integration)
- **history**: Card issuance history

### Enums
- UserRole: SUPER_ADMIN, ADMIN, HEAD, EXECUTIVE, CARD_HOLDER
- DepartmentType: ADMISSION, REGISTRAR, HR_FACULTY, HR_STAFF
- CardHolderType: STUDENT, FACULTY, STAFF
- RequestStatus: PENDING, APPROVED, REJECTED, etc.

## 🔐 Authentication

### Default Credentials
After seeding the database, use these credentials to log in:

- **SuperAdmin**: `superadmin@sgtuniversity.org` / `SuperAdmin@123`
- **Admin**: `admin@sgtuniversity.org` / `Admin@123`
- **Department Head**: `admission.head@sgtuniversity.org` / `Head@123`
- **Executive**: `admission.exec@sgtuniversity.org` / `Executive@123`
- **Student**: `student1@sgtuniversity.org` / `Student@123`

### JWT Configuration
- **Access Token**: 7 days expiry
- **Refresh Token**: 30 days expiry
- **Auto-refresh**: Implemented in API client

## 📊 API Documentation

Once the backend is running, access the Swagger documentation at:
`http://localhost:5000/api-docs`

### Key Endpoints
- `POST /api/auth/login` - User authentication
- `GET /api/users` - User management
- `POST /api/card-holders` - Card holder creation
- `GET /api/cards` - Card management
- `POST /api/reissue` - Reissue requests
- `GET /api/analytics/dashboard` - Dashboard statistics

## 🎨 UI/UX Features

### Color Palette
- **Primary**: #287094 (Deep Blue)
- **Secondary**: #D4D4CE (Light Gray-Beige)
- **Accent**: #F6F6F6 (Very Light Gray)
- **Navy**: #023246 (Dark Navy Blue)

### Role-Specific Colors
- **Student Cards**: Blue (#3B82F6)
- **Faculty Cards**: Orange (#F97316)
- **Staff Cards**: Purple (#9333EA)

### Responsive Design
- Mobile-first approach
- Responsive navigation
- Touch-friendly interfaces
- Progressive Web App ready

## 📸 Photo Capture System

### Face Alignment
- **Red**: Face not aligned properly
- **Yellow**: Face alignment in progress
- **Green**: Perfect alignment - ready to capture

### Features
- Real-time webcam preview
- Face detection and alignment
- Drag-and-fix manual adjustment
- Automatic cropping and sizing

## 🔄 Workflows

### Card Creation Workflow
1. Executive enters card holder data
2. Department Head approves the entry
3. Executive captures aligned photo
4. Card template is generated
5. Card is printed and issued
6. Activity is logged in audit trail

### Reissue Workflow
1. Card holder requests reissue with reason
2. Uploads proof documents (if required)
3. Payment processing (for paid reasons)
4. Department Head approval
5. New card generation and issuance

## 🧪 Testing

### Backend Tests
```bash
cd backend
npm test
```

### Frontend Tests
```bash
cd frontend
npm test
```

## 🚀 Deployment

### AWS Deployment

#### Backend (Elastic Beanstalk)
```bash
# Build the application
npm run build

# Deploy to Elastic Beanstalk
eb init
eb create
eb deploy
```

#### Frontend (AWS Amplify)
```bash
# Build the application
npm run build

# Deploy to Amplify
amplify init
amplify add hosting
amplify publish
```

#### Database (RDS)
- Use AWS RDS PostgreSQL
- Update DATABASE_URL in environment variables
- Run migrations: `npx prisma migrate deploy`

### Environment Variables

#### Production Backend (.env)
```bash
DATABASE_URL="postgresql://user:password@rds-endpoint:5432/rfid_db"
JWT_SECRET="production-jwt-secret"
AWS_S3_BUCKET="rfid-production-bucket"
NODE_ENV=production
```

#### Production Frontend (.env.production)
```bash
NEXT_PUBLIC_API_URL="https://api.sgtuniversity.org/api"
```

## 📈 Performance Considerations

- **API Response Time**: < 300ms target
- **Image Optimization**: WebP format with compression
- **Database Indexing**: Optimized queries with proper indexes
- **Caching**: Redis integration for session management
- **CDN**: CloudFront for static assets

## 🔒 Security Features

- **Data Encryption**: AES-256 at rest, TLS 1.3 in transit
- **Input Validation**: Joi validation on all endpoints
- **SQL Injection Protection**: Prisma ORM parameterized queries
- **Rate Limiting**: Express rate limiter
- **CORS Configuration**: Restricted origins
- **Helmet.js**: Security headers
- **Audit Logging**: Complete activity tracking

## 🐛 Troubleshooting

### Common Issues

#### Database Connection Error
```bash
# Check PostgreSQL service
systemctl status postgresql

# Reset database
npx prisma migrate reset
npx prisma db seed
```

#### JWT Token Issues
```bash
# Clear browser storage
localStorage.clear()

# Regenerate JWT secrets in .env
```

#### File Upload Issues
```bash
# Check upload directory permissions
chmod 755 uploads/

# Verify AWS S3 credentials
aws s3 ls s3://your-bucket-name
```

## 📞 Support

For technical support or questions:
- **Email**: it@sgtuniversity.org
- **Documentation**: `/docs` endpoint when running
- **API Reference**: `http://localhost:5000/api-docs`

## 📄 License

This software is proprietary to SGT University and is classified as confidential. Unauthorized copying, distribution, or modification is strictly prohibited.

---

**Version**: 1.0.0  
**Last Updated**: October 2025  
**Developed for**: SGT University  
**Classification**: Confidential - Internal Use Only#   r f i d _ s t a b l e 
 
 #   r f i d _ s t a b l e 0 2 
 
 #   r f i d _ s t a b l e 0 2 
 
 