================================================================================
                     TEAMTASK MANAGER — PROJECT README
================================================================================

Project Name   : TeamTask Manager
Type           : Full-Stack Web Application
GitHub         : https://github.com/CodeByRubenInamdar/team-task-manager
Author         : Ruben Inamdar
Last Updated   : May 2026

================================================================================
TABLE OF CONTENTS
================================================================================

  1. Project Overview
  2. Key Features
  3. Technology Stack
  4. Project Structure
  5. Database Models
  6. API Endpoints
  7. Role-Based Access Control
  8. Installation & Setup
  9. Running the Application
  10. Environment Variables
  11. Application Pages
  12. Project Flow Summary

================================================================================
1. PROJECT OVERVIEW
================================================================================

TeamTask Manager is a full-stack web application that allows teams to create
projects, assign tasks, track progress, and collaborate — all with role-based
access control (Admin / Member).

It is built with a React frontend and a Node.js + Express backend, using
MongoDB as the database. Authentication is handled via JWT (JSON Web Tokens).

The UI follows a clean, professional white/light theme inspired by tools like
Notion and Linear.

================================================================================
2. KEY FEATURES
================================================================================

  AUTHENTICATION
  --------------
  - User Signup with name, email, and password
  - User Login with JWT token generation (7-day expiry)
  - Passwords hashed using bcryptjs (12 salt rounds)
  - Auto-login on page refresh using stored token
  - Auto-logout on token expiry (401 response)

  PROJECTS
  --------
  - Create projects with a name, description, and color label
  - View all projects where you are owner or member
  - Delete projects (removes all related tasks automatically)
  - Task progress bar showing done/total tasks per project

  TEAM MANAGEMENT
  ---------------
  - Add members to a project by their email address
  - Assign each member a role: Admin or Member
  - Remove members from a project
  - Tasks are auto-unassigned when a member is removed

  TASK MANAGEMENT (KANBAN BOARD)
  ------------------------------
  - Create tasks with title, description, priority, due date, and assignee
  - 4-column Kanban board: To Do | In Progress | Review | Done
  - Quick status transition buttons on each task card
  - Edit or delete individual tasks
  - Tasks highlight in red when overdue

  DASHBOARD
  ---------
  - Total projects, total tasks, tasks assigned to me, overdue count
  - Bar charts for task breakdown by Status and by Priority
  - Recent tasks table with project, status, priority, and due date

  ROLE-BASED ACCESS CONTROL
  -------------------------
  - Admin: Full CRUD on tasks, members, and project settings
  - Member: Can only update the status of tasks assigned to them

================================================================================
3. TECHNOLOGY STACK
================================================================================

  FRONTEND
  --------
  - React 19 (with Vite 8 as build tool)
  - React Router DOM v7 (client-side routing)
  - Axios (HTTP client with JWT interceptor)
  - Lucide React (icons)
  - React Hot Toast (notifications)
  - Vanilla CSS (custom design system)
  - Google Fonts — Inter

  BACKEND
  -------
  - Node.js
  - Express 4
  - express-validator (input validation)
  - JSON Web Token / jsonwebtoken (authentication)
  - bcryptjs (password hashing)
  - cors (Cross-Origin Resource Sharing)
  - dotenv (environment variable management)
  - nodemon (development auto-restart)

  DATABASE
  --------
  - MongoDB (NoSQL document database)
  - Mongoose 8 (ODM for schema definition and querying)

================================================================================
4. PROJECT STRUCTURE
================================================================================

  team-task-manager/
  |
  |-- backend/
  |   |-- config/
  |   |   └── db.js                  # MongoDB connection setup
  |   |-- middleware/
  |   |   |-- auth.js                # JWT verification middleware
  |   |   └── roleCheck.js           # Role-based access middleware
  |   |-- models/
  |   |   |-- User.js                # User schema (bcrypt + validation)
  |   |   |-- Project.js             # Project schema (embedded members)
  |   |   └── Task.js                # Task schema (status, priority, etc.)
  |   |-- routes/
  |   |   |-- auth.js                # POST /signup, POST /login, GET /me
  |   |   |-- projects.js            # CRUD + member management routes
  |   |   |-- tasks.js               # Task CRUD routes
  |   |   └── dashboard.js           # Aggregated dashboard stats
  |   |-- server.js                  # Express app entry point
  |   |-- .env                       # Environment variables (not committed)
  |   └── package.json
  |
  |-- frontend/
  |   |-- public/
  |   |-- src/
  |   |   |-- api/
  |   |   |   └── axios.js           # Axios instance with JWT interceptor
  |   |   |-- components/
  |   |   |   └── AppLayout.jsx      # Sidebar + main content layout
  |   |   |-- context/
  |   |   |   └── AuthContext.jsx    # Global auth state (login/signup/logout)
  |   |   |-- pages/
  |   |   |   |-- Login.jsx          # Login page
  |   |   |   |-- Signup.jsx         # Signup / registration page
  |   |   |   |-- Dashboard.jsx      # Dashboard with stats and charts
  |   |   |   |-- Projects.jsx       # Projects list + create modal
  |   |   |   └── ProjectDetail.jsx  # Kanban board + task/member modals
  |   |   |-- App.jsx                # Routes + auth guards
  |   |   |-- main.jsx               # React entry point
  |   |   └── index.css              # Full design system (white theme)
  |   |-- index.html
  |   |-- vite.config.js             # Vite config + API proxy
  |   └── package.json
  |
  └── README.txt                     # This file

================================================================================
5. DATABASE MODELS
================================================================================

  USER
  ----
  Field       Type      Notes
  ----------  --------  -------------------------------------------
  name        String    Required, 2-50 characters
  email       String    Required, unique, lowercase
  password    String    Required, hashed (select: false)
  avatar      String    Optional
  createdAt   Date      Auto-generated

  PROJECT
  -------
  Field       Type      Notes
  ----------  --------  -------------------------------------------
  name        String    Required, 2-100 characters
  description String    Optional, max 500 characters
  owner       ObjectId  Reference to User
  members     Array     Embedded: [{ user: ObjectId, role: String }]
  color       String    Hex color for UI label (default: #2563eb)
  createdAt   Date      Auto-generated

  TASK
  ----
  Field       Type      Notes
  ----------  --------  -------------------------------------------
  title       String    Required, 2-200 characters
  description String    Optional, max 1000 characters
  project     ObjectId  Reference to Project
  assignedTo  ObjectId  Reference to User (nullable)
  createdBy   ObjectId  Reference to User
  status      String    Enum: todo | in-progress | review | done
  priority    String    Enum: low | medium | high | urgent
  dueDate     Date      Optional
  createdAt   Date      Auto-generated

  Indexes:
  - Task: { project, status }
  - Task: { assignedTo, status }

================================================================================
6. API ENDPOINTS
================================================================================

  AUTH ROUTES  (base: /api/auth)
  --------------------------------
  POST   /signup          Register new user
  POST   /login           Login and receive JWT token
  GET    /me              Get current user profile (protected)

  PROJECT ROUTES  (base: /api/projects)
  ----------------------------------------
  GET    /                List all projects for current user
  POST   /                Create a new project
  GET    /:projectId      Get single project details
  PUT    /:projectId      Update project (admin only)
  DELETE /:projectId      Delete project + all its tasks (admin only)
  POST   /:projectId/members           Add member by email (admin only)
  DELETE /:projectId/members/:userId   Remove a member (admin only)

  TASK ROUTES  (base: /api/projects/:projectId/tasks)
  ------------------------------------------------------
  GET    /                List tasks (filtered by status/priority/assignee)
  POST   /                Create task (admin only)
  PUT    /:taskId         Update task (admin: all fields; member: status only)
  DELETE /:taskId         Delete task (admin only)

  DASHBOARD ROUTES  (base: /api/dashboard)
  -------------------------------------------
  GET    /                Returns stats, charts data, and recent tasks

================================================================================
7. ROLE-BASED ACCESS CONTROL
================================================================================

  ROLE         PERMISSIONS
  -----------  ----------------------------------------------------------------
  Admin        Create, edit, delete tasks
               Assign tasks to members
               Add / remove project members
               Edit / delete the project itself
               Project owner is always treated as Admin

  Member       View all tasks in the project
               Update the STATUS of tasks assigned to them ONLY
               Cannot add members or modify project settings

  HOW IT WORKS
  ------------
  Every protected route first passes through:
    1. auth.js     — Verifies JWT, attaches req.user
    2. roleCheck() — Looks up project, checks user's role in members array
                     If user is the project owner → auto Admin
                     If user is in members[] with matching role → proceed
                     Otherwise → 403 Forbidden

================================================================================
8. INSTALLATION & SETUP
================================================================================

  PREREQUISITES
  -------------
  - Node.js (v18 or higher)
  - npm (v9 or higher)
  - MongoDB (running locally on port 27017)
    OR a MongoDB Atlas connection string

  CLONE THE REPOSITORY
  --------------------
  git clone https://github.com/CodeByRubenInamdar/team-task-manager.git
  cd team-task-manager

  INSTALL BACKEND DEPENDENCIES
  -----------------------------
  cd backend
  npm install

  INSTALL FRONTEND DEPENDENCIES
  ------------------------------
  cd ../frontend
  npm install

================================================================================
9. RUNNING THE APPLICATION
================================================================================

  Step 1: Start MongoDB
  ----------------------
  Make sure MongoDB is running on your machine.
  Default connection: mongodb://127.0.0.1:27017/team-task-manager

  Step 2: Start the Backend Server
  ---------------------------------
  cd backend
  npm run dev        (uses nodemon for auto-restart)
  -- OR --
  npm start          (plain node, no auto-restart)

  Backend runs at: http://localhost:5000

  Step 3: Start the Frontend Dev Server
  ----------------------------------------
  cd frontend
  npm run dev

  Frontend runs at: http://localhost:5173

  Open http://localhost:5173 in your browser to use the app.

  NOTE: The Vite dev server is configured with a proxy, so all /api/*
  requests from the frontend are forwarded to http://localhost:5000
  automatically. No CORS issues in development.

================================================================================
10. ENVIRONMENT VARIABLES
================================================================================

  File: backend/.env
  ------------------
  PORT=5000
  MONGODB_URI=mongodb://127.0.0.1:27017/team-task-manager
  JWT_SECRET=your_super_secret_key_here
  JWT_EXPIRES_IN=7d

  IMPORTANT: Never commit your .env file to version control.
  The .gitignore already excludes it.

  For production, change JWT_SECRET to a long random string and
  update MONGODB_URI to your cloud database connection string (e.g., Atlas).

================================================================================
11. APPLICATION PAGES
================================================================================

  PAGE               URL                    ACCESS
  -----------------  ---------------------  ----------------------------------
  Login              /login                 Public (redirects if logged in)
  Signup             /signup                Public (redirects if logged in)
  Dashboard          /                      Protected (login required)
  Projects List      /projects              Protected (login required)
  Project Detail     /projects/:projectId   Protected (must be project member)

  ROUTING LOGIC
  -------------
  - ProtectedRoute: If user is not logged in → redirect to /login
  - PublicRoute: If user is already logged in → redirect to /
  - Token is verified on every page load via GET /api/auth/me
  - On 401 response from any API call → auto logout + redirect to /login

================================================================================
12. PROJECT FLOW SUMMARY
================================================================================

  1. User visits the app → React checks localStorage for a JWT token.

  2. No token found → User is sent to the Login or Signup page.

  3. User signs up → Backend validates input, hashes password, saves user,
     returns JWT → Frontend stores token in localStorage and AuthContext.

  4. User is redirected to Dashboard → Aggregated stats are fetched from
     /api/dashboard (total projects, tasks, overdue count, charts).

  5. User creates a Project → They automatically become the owner (Admin).
     The project is stored with an embedded members array.

  6. Admin adds team members by email → Backend looks up the user in the
     database and appends them to the project's members array with a role.

  7. Admin creates Tasks → Tasks are stored with a reference to the project,
     the creator, and optionally an assigned user.

  8. The Kanban board shows tasks in 4 columns by status. Users can:
     - Click quick-move buttons to change task status
     - Edit task details (Admin only)
     - Delete tasks (Admin only)
     - Members can only update status of their own assigned tasks

  9. Every API request automatically includes the JWT token via Axios
     interceptor → Backend middleware verifies it before every operation.

  10. When a member is removed → Their assigned tasks are unassigned
      automatically to prevent orphaned task assignments.

================================================================================
                        END OF README
================================================================================
