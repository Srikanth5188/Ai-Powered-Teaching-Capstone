# 📚 Sahayak - Complete Setup Guide

> **Your AI-Powered Teaching Assistant for Indian Classrooms**

This guide will help you set up and run the Sahayak project on your local machine from scratch.

---

## 📋 Table of Contents

1. [Prerequisites](#-prerequisites)
2. [Installation Steps](#-installation-steps)
3. [MongoDB Setup](#-mongodb-setup)
4. [Environment Configuration](#-environment-configuration)
5. [Database Seeding](#-database-seeding)
6. [Running the Project](#-running-the-project)
7. [Login Credentials](#-login-credentials)
8. [Project Structure](#-project-structure)
9. [Troubleshooting](#-troubleshooting)

---

## 🔧 Prerequisites

Before you begin, ensure you have the following installed on your system:

### 1. Node.js (v18 or higher)
- Download from: https://nodejs.org/
- Verify installation:
  ```bash
  node --version   # Should show v18.x.x or higher
  npm --version    # Should show 9.x.x or higher
  ```

### 2. MongoDB (v6.0 or higher)
- Download from: https://www.mongodb.com/try/download/community
- Choose "MongoDB Community Server"
- **IMPORTANT:** During installation, check "Install MongoDB Compass" (GUI tool)

### 3. Git (Optional, for cloning)
- Download from: https://git-scm.com/downloads

### 4. Google Gemini API Key
- Go to: https://aistudio.google.com/app/apikey
- Sign in with Google account
- Click "Create API Key"
- Copy and save the key

---

## 📥 Installation Steps

### Step 1: Extract the Project
If you received a ZIP file:
```bash
# Extract the ZIP file to your desired location
# Navigate to the project folder
cd sahayak_project/studio
```

### Step 2: Install Dependencies
```bash
# Install all Node.js packages
npm install
```

This will install all required packages including:
- Next.js 15.3.3 (React framework)
- Mongoose (MongoDB driver)
- Genkit & Google AI (AI features)
- shadcn/ui (UI components)
- And more...

**Expected time:** 2-5 minutes depending on internet speed.

---

## 🗄️ MongoDB Setup

### Option A: Local MongoDB Installation (Recommended)

#### Windows:
1. Download MongoDB Community Server from https://www.mongodb.com/try/download/community
2. Run the installer (.msi file)
3. Choose "Complete" installation
4. **Check** "Install MongoDB as a Service" ✅
5. **Check** "Install MongoDB Compass" ✅
6. Complete the installation

#### Verify MongoDB is Running:
```bash
# Open Command Prompt or PowerShell
mongosh
```
If successful, you'll see the MongoDB shell prompt.

#### Start MongoDB Service (if not auto-started):
```bash
# Windows (Run as Administrator)
net start MongoDB
```

### Option B: MongoDB Atlas (Cloud - Free Tier)

1. Go to https://www.mongodb.com/atlas
2. Create a free account
3. Create a new cluster (Free M0 tier)
4. Click "Connect" → "Connect your application"
5. Copy the connection string
6. Replace `<password>` with your database user password
7. Use this connection string in `.env` file

---

## ⚙️ Environment Configuration

### Step 1: Create/Edit the `.env` file

In the project root folder (`studio/`), create or edit the `.env` file:

```env
# Google Gemini AI API Key (REQUIRED)
# Get your key from: https://aistudio.google.com/app/apikey
GEMINI_API_KEY=your_gemini_api_key_here
GOOGLE_AI_API_KEY=your_gemini_api_key_here

# MongoDB Configuration
# For LOCAL MongoDB:
MONGODB_URI=mongodb://localhost:27017/sahayak_db

# For MongoDB ATLAS (Cloud), use your connection string:
# MONGODB_URI=mongodb+srv://username:password@cluster.xxxxx.mongodb.net/sahayak_db

# JWT Configuration (for authentication)
JWT_SECRET=your-super-secret-key-change-this-in-production
JWT_EXPIRES_IN=7d

# App Configuration
NEXT_PUBLIC_APP_URL=http://localhost:9002
```

### Step 2: Get Your Gemini API Key

1. Visit https://aistudio.google.com/app/apikey
2. Sign in with your Google account
3. Click "Create API Key"
4. Select or create a Google Cloud project
5. Copy the generated API key
6. Paste it in both `GEMINI_API_KEY` and `GOOGLE_AI_API_KEY` fields

**⚠️ IMPORTANT:** Never share your API key or commit it to public repositories!

---

## 🌱 Database Seeding

The seed script will create all necessary collections and sample data in your MongoDB database.

### What the Seed Script Creates:

| Collection | Data Created |
|------------|--------------|
| `users` | 1 Admin, 2 Teachers, 2 Students |
| `subjects` | 5 Subjects (Math, Science, English, Hindi, Social Studies) |
| `classes` | 4 Classes linked to teachers and subjects |

### Run the Seed Script:

```bash
# Make sure you're in the project folder
cd studio

# Run the seed command
npm run seed
```

**Expected Output:**
```
🌱 Starting database seed...
✅ Connected to MongoDB
🗑️  Clearing existing data...
✅ Cleared existing data
📚 Creating subjects...
✅ Created 5 subjects
👤 Creating admin user...
✅ Created admin: thisyanthpolice@gmail.com
👨‍🏫 Creating teachers...
✅ Created teachers: sharma@klu.ac.in, gupta@klu.ac.in
👨‍🎓 Creating students...
✅ Created students: 99220040001@klu.ac.in, 99220040002@klu.ac.in
🏫 Creating classes...
✅ Created 4 classes
🎉 Database seeded successfully!
```

### Verify in MongoDB Compass:
1. Open MongoDB Compass
2. Connect to `mongodb://localhost:27017`
3. Click on `sahayak_db` database
4. You should see collections: `users`, `subjects`, `classes`

---

## 🚀 Running the Project

### Development Mode (Recommended for testing):

```bash
# Start the development server
npm run dev
```

The application will start at: **http://localhost:9002**

### Production Mode:

```bash
# Build the application
npm run build

# Start production server
npm start
```

---

## 🔐 Login Credentials

After seeding, use these credentials to log in:

| Role | Email | Password |
|------|-------|----------|
| **Admin** | thisyanthpolice@gmail.com | thisyanth1 |
| **Teacher** | sharma@klu.ac.in | teacher1 |
| **Teacher** | gupta@klu.ac.in | teacher2 |
| **Student** | 99220040001@klu.ac.in | student1 |
| **Student** | 99220040002@klu.ac.in | student2 |

---

## 📁 Project Structure

```
studio/
├── public/                 # Static assets (logo, images)
│   ├── logo.png           # Application logo
│   └── hero-bg.png        # Landing page background
├── scripts/
│   └── seed.ts            # Database seeding script
├── src/
│   ├── app/               # Next.js pages and API routes
│   │   ├── api/           # Backend API endpoints
│   │   ├── dashboard/     # Dashboard pages for all roles
│   │   ├── login/         # Login page
│   │   └── signup/        # Signup page
│   ├── components/        # React components
│   │   ├── dashboard/     # Dashboard-specific components
│   │   └── ui/            # shadcn/ui components
│   ├── hooks/             # Custom React hooks
│   └── lib/
│       └── db/
│           └── models/    # MongoDB/Mongoose models
├── .env                   # Environment variables (create this!)
├── package.json           # Dependencies and scripts
└── INSTRUCTIONS.md        # This file
```

---

## 🗃️ Database Collections

The application uses the following MongoDB collections:

| Collection | Description |
|------------|-------------|
| `users` | All users (admin, teachers, students) |
| `subjects` | Available subjects |
| `classes` | Classes created by teachers |
| `joinrequests` | Student requests to join classes |
| `contents` | AI-generated content by teachers |
| `subjectmaterials` | Uploaded PDFs for subjects |
| `tests` | Tests created by teachers |
| `testsubmissions` | Student test submissions |
| `logs` | Activity logs |

---

## 🔧 Troubleshooting

### Issue: "MongoDB connection failed"

**Solution:**
1. Ensure MongoDB service is running:
   ```bash
   # Windows
   net start MongoDB
   ```
2. Check if MongoDB is listening on port 27017:
   ```bash
   mongosh
   ```
3. Verify your `MONGODB_URI` in `.env` file

### Issue: "npm run seed" fails

**Solution:**
1. Ensure MongoDB is running
2. Check `.env` file has correct `MONGODB_URI`
3. Try running:
   ```bash
   npx tsx scripts/seed.ts
   ```

### Issue: "GEMINI_API_KEY not found" or AI features not working

**Solution:**
1. Ensure you have valid API key from https://aistudio.google.com/app/apikey
2. Add key to both `GEMINI_API_KEY` and `GOOGLE_AI_API_KEY` in `.env`
3. Restart the development server

### Issue: Port 9002 already in use

**Solution:**
```bash
# Windows - Find and kill process
netstat -ano | findstr :9002
taskkill /PID <PID_NUMBER> /F

# Or change port in package.json
# Change: "dev": "next dev --turbopack -p 9002"
# To: "dev": "next dev --turbopack -p 3000"
```

### Issue: "Module not found" errors

**Solution:**
```bash
# Delete node_modules and reinstall
rm -rf node_modules
rm package-lock.json
npm install
```

---

## 📱 Features Overview

### For Admin:
- User Management (create/edit/delete users)
- Subject Management
- Upload Subject Materials (PDFs)
- View Activity Logs
- Export Data

### For Teachers:
- Create and Manage Classes
- Upload Subject Materials for assigned subjects
- Generate AI Content (stories, quizzes, lesson plans)
- Create Tests with AI-generated questions
- Analyze Student Performance
- Create AI Explainers

### For Students:
- Join Classes
- Take Tests
- Ask Ganesha (AI Q&A with curriculum context)
- Generate Concept Maps
- View Progress and Results

---

## 🛠️ Tech Stack

- **Frontend:** Next.js 15.3.3, React 18, TypeScript
- **Styling:** Tailwind CSS, shadcn/ui
- **Database:** MongoDB with Mongoose ODM
- **Authentication:** JWT with HTTP-only cookies
- **AI:** Google Gemini 2.0 Flash
- **PDF Processing:** unpdf (serverless-compatible)
- **Charts:** Recharts

---

## 📞 Support

If you encounter any issues:
1. Check the troubleshooting section above
2. Ensure all prerequisites are installed
3. Verify MongoDB is running
4. Check the browser console for errors
5. Check terminal/console for server errors

---

**Happy Teaching with Sahayak! 🎓✨**
