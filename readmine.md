# CV-AI Custom Update Project - Detailed Progress

This document outlines the current progress, implemented functionalities, and interaction between the Backend (BE) and Frontend (fe) modules of the CV-AI Custom Update project.

## Project Overview
The project is a comprehensive recruitment and candidate management system designed to streamline the hiring process. It features robust user authentication, job posting management, candidate profile management, application tracking, interview scheduling, and integrated AI capabilities for CV analysis and filtering.

## Core Modules
*   **Backend (BE)**: Developed with Laravel (PHP), serving as the API provider.
*   **Frontend (fe)**: Developed with React (TypeScript), providing the user interface.
*   **AI (Skipped per user request for detailed documentation)**: A Python virtual environment likely containing scripts for AI functionalities.

## Current Progress & Implemented Functionalities

### 1. Authentication and Authorization
This core functionality handles user registration, login, session management, and role-based access control.

#### Backend Implementation (Laravel - BE)
*   **Technology**: Laravel 10.x, PHP 8.1+, Tymon/JWT-Auth for token-based authentication.
*   **User Roles**: The system supports at least two primary roles: `candidate` and `recruiter`, enforced by middleware.

*   **Database Schema (`database/migrations`)**:
    *   **`users` table**: Stores user credentials (`email`, `password`) and basic information, including the `is_admin` integer column to differentiate between `candidate` (0), `recruiter` (1), and `admin` (2).
    *   (Further details on `users` table fields can be found in `database/migrations/*_create_users_table.php`).

*   **Models (`app/Models`)**:
    *   **`User.php`**: Eloquent model representing the `users` table. It implements `Tymon\JWTAuth\Contracts\JWTSubject` for JWT integration.

*   **Controllers (`app/Http/Controllers/auth/AuthController.php`)**:
    *   **`register(Request $request)`**: Handles new user registration.
        *   Validates input (email, password, role information may be derived from `is_admin`).
        *   Creates a new `User` record.
        *   Assigns a default role (e.g., candidate via `is_admin = 0`).
        *   Returns a JWT token upon successful registration.
    *   **`login(Request $request)`**: Authenticates existing users.
        *   Validates credentials.
        *   Generates and returns a JWT token if authentication is successful.
    *   **`logout()`**: Invalidates the current JWT token.
    *   **`refresh()`**: Refreshes an expired JWT token, issuing a new one.
    *   **`me()`**: Returns the authenticated user's details.
    *   **`changePassword(Request $request)`**: Allows authenticated users to change their password.

*   **API Routes (`BE/routes/api.php`)**:
    *   **Public Routes**:
        *   `POST /api/register`: Register a new user.
        *   `POST /api/login`: Authenticate a user and receive a JWT.
    *   **Protected Routes (under `jwt.auth` middleware group)**:
        *   `POST /api/logout`: Log out the authenticated user.
        *   `POST /api/refresh`: Refresh the JWT token.
        *   `GET /api/me`: Get details of the authenticated user.
        *   `POST /api/change-password`: Change the authenticated user's password.
    *   **Role-Based Access Control**: Routes are further grouped under `role:candidate` and `role:recruiter` middleware to ensure only authorized users can access specific functionalities.

*   **Middleware (`app/Http/Middleware/RoleMiddleware.php` - assumed based on routes)**:
    *   A custom middleware (e.g., `RoleMiddleware`) is used to check the user's role against the required role for specific routes, ensuring proper authorization.

#### Frontend Integration (React - fe)
*   **Technology**: React 19, TypeScript, Axios for API calls, React Router DOM for navigation.
*   **API Service (`fe/src/api/auth.ts` - assumed pattern)**:
    *   Functions for `login`, `register`, `logout`, `refresh`, `getMe`, `changePassword`.
    *   Handles sending credentials and receiving/storing JWT tokens.
    *   Attaches the JWT token to subsequent requests via Axios interceptors.
*   **UI Components (`fe/src/pages/Auth` - assumed pattern)**:
    *   **`LoginPage.tsx`**: Provides a form for user login.
        *   Captures `email` and `password`.
        *   Calls the `login` API service function.
        *   On success, stores the received JWT token (e.g., in `localStorage`) and redirects the user to their respective dashboard (e.g., candidate dashboard or recruiter dashboard based on role).
        *   Displays error messages on failure.
    *   **`RegisterPage.tsx`**: Provides a form for user registration.
        *   Captures user details including `email`, `password`, and potentially initial `role` (or implicitly assigns a default).
        *   Calls the `register` API service function.
        *   On success, handles the token and redirects similarly to login.
*   **Routing (`fe/src/routes` - assumed pattern)**:
    *   Public routes for `/login` and `/register`.
    *   Protected routes for `/dashboard`, `/profile`, etc., which check for the presence and validity of a JWT token before rendering content.
    *   Redirects unauthenticated users from protected routes to the login page.
*   **Token Management**: The JWT token received from the backend is stored client-side (e.g., in `localStorage` or a secure cookie). It's sent with every authenticated request in the `Authorization` header as a Bearer token.

### 2. Job Post Management
This functionality allows both public viewing of job posts and, for recruiters, the ability to create, manage, and delete their job posts.

#### Backend Implementation (Laravel - BE)
*   **Models (`app/Models`)**:
    *   **`JobPost.php`**: Eloquent model for job postings, likely including fields such as `title`, `description`, `requirements`, `location`, `salary`, `department_id`, `recruiter_id`, `status` (e.g., active, closed).

*   **Controllers (`app/Http/Controllers/JobPostController.php`)**:
    *   **`index()`**: Returns a list of all active job posts (publicly accessible).
    *   **`show(int $id)`**: Returns details of a specific job post (publicly accessible).
    *   **`searchJobs(Request $request)`**: Searches job posts based on query parameters (e.g., keywords, location).
    *   **`getRecentJobs()`**: Returns a list of recently posted jobs.
    *   **`getJobsByDepartment(int $departmentId)`**: Filters job posts by department.
    *   **`store(Request $request)`**: (Protected, `role:recruiter`) Creates a new job post.
    *   **`update(Request $request, int $id)`**: (Protected, `role:recruiter`) Updates an existing job post.
    *   **`destroy(int $id)`**: (Protected, `role:recruiter`) Deletes a job post.
    *   **`getMyPosts()`**: (Protected, `role:recruiter`) Returns job posts created by the authenticated recruiter.
    *   **`getStats()`**: (Protected, `role:recruiter`) Returns statistics related to job posts (e.g., number of active posts, applications received).
    *   **`getSuggestedJobs()`**: (Protected, `role:candidate`) Returns job suggestions based on the candidate's profile.
    *   **`getJobMatch(int $id)`**: (Protected, `role:candidate`) Calculates and returns a match score for a candidate against a specific job post.

*   **API Routes (`BE/routes/api.php`)**:
    *   **Public Routes**:
        *   `GET /api/public/job-posts`: List all public job posts.
        *   `GET /api/public/job-posts/{id}`: View a specific job post.
        *   `GET /api/public/jobs/search`: Search public job posts.
        *   `GET /api/public/jobs/recent`: Get recent public job posts.
        *   `GET /api/public/departments/{departmentId}/jobs`: Get public job posts by department.
    *   **Protected Routes (under `jwt.auth`)**:
        *   `GET /api/job-posts`: List all job posts (accessible to all authenticated users).
        *   `GET /api/job-posts/{id}`: View a specific job post.
    *   **Protected Recruiter Routes (under `role:recruiter`)**:
        *   `POST /api/job-posts`: Create a new job post.
        *   `PUT /api/job-posts/{id}`: Update a job post.
        *   `DELETE /api/job-posts/{id}`: Delete a job post.
        *   `GET /api/recruiter/job-posts`: Get job posts by the authenticated recruiter.
        *   `GET /api/recruiter/stats`: Get job post statistics for the recruiter.
        *   `GET /api/recruiter/analytics`: Retrieve dashboard analytics (applications per day, status distribution, top jobs, recent activity).
    *   **Protected Candidate Routes (under `role:candidate`)**:
        *   `GET /api/job-posts/suggestions`: Get job suggestions.
        *   `GET /api/job-posts/{id}/match`: Get job match score.
        *   `GET /api/jobs/search`: Search job posts (candidate specific, possibly with more tailored results).
        *   `GET /api/jobs/recent`: Get recent job posts (candidate specific).

#### Frontend Integration (React - fe)
*   **Technology**: React 19, TypeScript, Axios, React Router DOM, UI components for displaying job lists, search forms, and detailed views.
*   **API Service (`fe/src/api/jobPosts.ts` - assumed pattern)**:
    *   Functions to fetch public job lists, search jobs, get recent jobs, get jobs by department.
    *   Functions for authenticated users: get all job posts, get specific job post details, get job suggestions.
    *   Functions for recruiters: create, update, delete job posts, get recruiter's job posts and stats.
    *   Functions for candidates: get job match score.
*   **UI Components (`fe/src/pages/JobPosts` or similar)**:
    *   **`JobListingPage.tsx`**: Displays a list of job posts with filtering and search options.
    *   **`JobDetailsPage.tsx`**: Shows detailed information about a single job post. Includes "Apply" button for candidates.
    *   **`JobPostForm.tsx`**: (Recruiter) Form for creating or editing job posts.
    *   **`RecruiterJobDashboard.tsx`**: (Recruiter) Dashboard showing their job posts and statistics.
    *   **`JobSuggestionsPage.tsx`**: (Candidate) Displays job recommendations.
    *   **`JobMatchComponent.tsx`**: (Candidate) Displays the match score for a job.
*   **Routing (`fe/src/routes` - assumed pattern)**:
    *   Public routes for viewing job posts.
    *   Protected routes for authenticated users to view job posts.
    *   Role-specific protected routes for recruiters (e.g., `/recruiter/job-posts/create`, `/recruiter/job-posts/:id/edit`) and candidates (e.g., `/candidate/job-suggestions`).

### 3. Candidate Profile Management
This feature allows candidates to manage their personal and professional profiles, including skills.

#### Backend Implementation (Laravel - BE)
*   **Models (`app/Models`)**:
    *   **`CandidateProfile.php`**: Stores detailed candidate information (e.g., `user_id`, `first_name`, `last_name`, `phone`, `address`, `experience`, `education`).
    *   **`Skill.php`** (assumed, or stored as a JSON array in `CandidateProfile`): Model for skills, or skills are managed directly within the `CandidateProfile` model (e.g., as a serialized array or through a many-to-many relationship with a `skills` table).

*   **Controllers (`app/Http/Controllers/CandidateProfileController.php`)**:
    *   **`getProfile()`**: (Protected, `role:candidate`) Retrieves the authenticated candidate's profile.
    *   **`updateProfile(Request $request)`**: (Protected, `role:candidate`) Updates the candidate's profile details.
    *   **`updateSkills(Request $request)`**: (Protected, `role:candidate`) Updates the candidate's skills.
    *   **`getProfileBasedJobSuggestions()`**: (Protected, `role:candidate`) Provides job suggestions specifically tailored to the candidate's profile (skills, experience, etc.).

*   **API Routes (`BE/routes/api.php` - under `role:candidate` middleware)**:
    *   `GET /api/candidate/profile`: Get candidate's profile.
    *   `PUT /api/candidate/profile`: Update candidate's profile.
    *   `PUT /api/candidate/profile/skills`: Update candidate's skills.
    *   `GET /api/candidate/profile/job-suggestions`: Get job suggestions based on profile.

#### Frontend Integration (React - fe)
*   **API Service (`fe/src/api/candidateProfile.ts` - assumed pattern)**:
    *   Functions to fetch, update profile, and update skills.
    *   Function to fetch profile-based job suggestions.
*   **UI Components (`fe/src/pages/CandidateProfile` or similar)**:
    *   **`CandidateProfilePage.tsx`**: Displays the candidate's profile information.
    *   **`EditProfileForm.tsx`**: Form for editing personal details.
    *   **`SkillsEditor.tsx`**: Component for adding/removing/updating skills.
    *   **`ProfileBasedJobSuggestions.tsx`**: Displays job recommendations derived from the profile.

### 4. Application Management
This covers the process of candidates applying for jobs and recruiters managing these applications.

#### Backend Implementation (Laravel - BE)
*   **Models (`app/Models`)**:
    *   **`Application.php`**: Model for job applications, linking `user_id` (candidate), `job_post_id`, `status` (e.g., pending, reviewed, accepted, rejected), `applied_date`.

*   **Controllers (`app/Http/Controllers/ApplicationController.php`)**:
    *   **`apply(Request $request)`**: (Protected, `role:candidate`) Allows a candidate to apply for a job.
    *   **`getMyApplications()`**: (Protected, `role:candidate`) Lists all applications submitted by the authenticated candidate.
    *   **`getMyApplicationDetail(int $id)`**: (Protected, `role:candidate`) Shows details of a specific application by the candidate.
    *   **`withdrawApplication(int $id)`**: (Protected, `role:candidate`) Allows a candidate to withdraw an application.
    *   **`respondToInterview(Request $request, int $id)`**: (Protected, `role:candidate`) Allows a candidate to respond to an interview request.
    *   **`respondToInterviewBySignedUrl(Interview $interview, string $response)`**: (Public, `signed` middleware) Allows candidates to respond to interview invitations via a signed URL in emails without needing to log in.
    *   **`getRecruiterApplications()`**: (Protected, `role:recruiter`) Lists all applications managed by the recruiter (across all their job posts).
    *   **`getJobApplications(int $jobPostId)`**: (Protected, `role:recruiter`) Lists applications for a specific job post.
    *   **`getApplicationDetail(int $id)`**: (Protected, `role:recruiter`) Shows detailed information for a specific application.  Returns **404** when the application or its associated job post is missing; no longer produces 500 errors when records are absent.
    *   **`getApplicationCV(int $id)`**: (Protected, `role:recruiter`) Retrieves the CV associated with an application.
    *   **`updateStatus(Request $request, int $id)`**: (Protected, `role:recruiter`) Updates the status of an application.
    *   **`scheduleInterview(Request $request, int $applicationId)`**: (Protected, `role:recruiter`) Schedules an interview for a specific application.

*   **API Routes (`BE/routes/api.php`)**:
    *   **Public Routes**:
        *   `GET /api/interviews/{interview}/respond/{response}`: Respond to interview via signed URL.
    *   **Protected Candidate Routes (under `role:candidate`)**:
        *   `POST /api/applications/apply`: Apply for a job.
        *   `GET /api/applications/my-applications`: List candidate's applications.
        *   `GET /api/applications/{id}`: View specific application detail.
        *   `DELETE /api/applications/{id}/withdraw`: Withdraw an application.
        *   `PUT /api/interviews/{id}/respond`: Candidate responds to interview.
    *   **Protected Recruiter Routes (under `role:recruiter`)**:
        *   `GET /api/recruiter/applications`: List all applications for recruiter.
        *   `GET /api/recruiter/applications/job/{jobPostId}`: List applications for a specific job.
        *   `GET /api/recruiter/applications/{id}`: View specific application detail.
        *   `GET /api/recruiter/applications/{id}/cv`: Get CV for an application.
        *   `PUT /api/recruiter/applications/{id}/status`: Update application status.
        *   `POST /api/recruiter/applications/{applicationId}/schedule-interview`: Schedule interview.

#### Frontend Integration (React - fe)
*   **API Service (`fe/src/api/applications.ts` - assumed pattern)**:
    *   Functions for applying, withdrawing, viewing candidate's applications, updating status (recruiter), scheduling interviews (recruiter).
    *   Function to respond to interview requests.
*   **UI Components (`fe/src/pages/Applications` or similar)**:
    *   **`ApplyForm.tsx`**: (Candidate) Form to apply for a job.
    *   **`MyApplicationsPage.tsx`**: (Candidate) Displays a list of candidate's applications and their statuses.
    *   **`ApplicationDetailsPage.tsx`**: Shows detailed application info (for both candidate and recruiter).
    *   **`RecruiterApplicationsDashboard.tsx`**: (Recruiter) Lists all applications, with filtering by job post.
    *   **`ApplicationStatusUpdater.tsx`**: (Recruiter) Component to change application status.
    *   **`ScheduleInterviewModal.tsx`**: (Recruiter) Modal for scheduling interviews.
    *   **`InterviewResponsePage.tsx`**: (Candidate) Page to respond to interview via signed URL.

### 5. CV File Management
Candidates can upload, manage, and utilize their CVs.

#### Backend Implementation (Laravel - BE)
*   **Models (`app/Models`)**:
    *   **`CvFile.php`**: Stores metadata about uploaded CVs (e.g., `user_id`, `file_path`, `file_name`, `is_active`, `upload_date`).

*   **Controllers (`app/Http/Controllers/CvFileController.php`)**:
    *   **`index()`**: (Protected, `role:candidate`) Lists all CVs uploaded by the authenticated candidate.
    *   **`upload(Request $request)`**: (Protected, `role:candidate`) Handles CV file uploads.
    *   **`setActive(int $id)`**: (Protected, `role:candidate`) Sets a specific CV as the active one.
    *   **`destroy(int $id)`**: (Protected, `role:candidate`) Deletes a CV file.
    *   **`parseCv(int $id)`**: (Protected, `role:candidate`) Triggers AI parsing of a CV file to extract information.
    *   **`getActive()`**: (Protected, `role:candidate`) Returns the currently active CV.
    *   **`update(Request $request, int $id)`**: (Protected, `role:candidate`) Updates CV metadata.
    *   **`stats()`**: (Protected, `role:candidate`) Returns statistics about CVs.
    *   **`view(int $id)`**: (Protected, `role:candidate`) Views a CV file.
    *   **`download(int $id)`**: (Protected, `role:candidate`) Downloads a CV file.
    *   **`show(int $id)`**: (Protected, `role:candidate`) Shows details of a specific CV file.

*   **API Routes (`BE/routes/api.php` - under `role:candidate` middleware)**:
    *   `GET /api/cv-files`: List candidate's CVs.
    *   `POST /api/cv-files/upload`: Upload a new CV.
    *   `PUT /api/cv-files/{id}/set-active`: Set active CV.
    *   `DELETE /api/cv-files/{id}`: Delete a CV.
    *   `POST /api/cv-files/{id}/parse`: Parse CV.
    *   `GET /api/cv-files/active`: Get active CV.
    *   `PUT /api/cv-files/{id}`: Update CV metadata.
    *   `GET /api/cv-files/stats`: Get CV statistics.
    *   `GET /api/cv-files/{id}/view`: View CV.
    *   `GET /api/cv-files/{id}/download`: Download CV.
    *   `GET /api/cv-files/{id}`: Show CV details.

#### Frontend Integration (React - fe)
*   **API Service (`fe/src/api/cvFiles.ts` - assumed pattern)**:
    *   Functions for uploading, listing, setting active, deleting, parsing, viewing, and downloading CVs.
*   **UI Components (`fe/src/pages/CvManagement` or similar)**:
    *   **`CvUploadComponent.tsx`**: Form for uploading new CV files.
    *   **`CvListComponent.tsx`**: Displays a list of uploaded CVs, allowing actions like setting active, deleting, viewing.
    *   **`CvViewer.tsx`**: Component to display the content of a CV (e.g., using a PDF viewer).

### 6. Interview Management
Both candidates and recruiters have specific functionalities related to interviews.

#### Backend Implementation (Laravel - BE)
*   **Models (`app/Models`)**:
    *   **`Interview.php`**: Stores interview details (e.g., `application_id`, `interviewer_id` (recruiter), `candidate_id`, `scheduled_at`, `type`, `status`, `location`, `notes`).

*   **Controllers (`app/Http/Controllers/InterviewController.php`)**:
    *   **`indexForCandidate()`**: (Protected, `role:candidate`) Lists interviews for the authenticated candidate.
    *   **`upcoming()`**: (Protected, both roles) Lists upcoming interviews.
    *   **`stats()`**: (Protected, both roles) Provides interview statistics.
    *   **`show(int $id)`**: (Protected, both roles) Shows details of a specific interview.
    *   **`respond(Request $request, int $id)`**: (Protected, `role:candidate`) Candidate responds to an interview.
    *   **`indexForRecruiter()`**: (Protected, `role:recruiter`) Lists interviews managed by the authenticated recruiter.
    *   **`store(Request $request)`**: (Protected, `role:recruiter`) Creates a new interview.
    *   **`update(Request $request, int $id)`**: (Protected, `role:recruiter`) Updates interview details.
    *   **`destroy(int $id)`**: (Protected, `role:recruiter`) Deletes an interview.
    *   **`sendReminder(int $id)`**: (Protected, `role:recruiter`) Sends a reminder for an upcoming interview.

*   **API Routes (`BE/routes/api.php`)**:
    *   **Protected Candidate Routes (under `role:candidate`)**:
        *   `GET /api/interviews`: List candidate's interviews.
        *   `GET /api/interviews/upcoming`: Get upcoming interviews for candidate.
        *   `GET /api/interviews/stats`: Get interview statistics for candidate.
        *   `GET /api/interviews/{id}`: Show candidate's interview details.
        *   `PUT /api/interviews/{id}/respond`: Candidate responds to interview.
    *   **Protected Recruiter Routes (under `role:recruiter`)**:
        *   `GET /api/recruiter/interviews`: List recruiter's interviews.
        *   `GET /api/recruiter/interviews/upcoming`: Get upcoming interviews for recruiter.
        *   `GET /api/recruiter/interviews/stats`: Get interview statistics for recruiter.
        *   `GET /api/recruiter/interviews/{id}`: Show recruiter's interview details.
        *   `POST /api/recruiter/interviews`: Create an interview.
        *   `PUT /api/recruiter/interviews/{id}`: Update an interview.
        *   `DELETE /api/recruiter/interviews/{id}`: Delete an interview.
        *   `POST /api/recruiter/interviews/{id}/reminder`: Send interview reminder.

#### Frontend Integration (React - fe)
*   **API Service (`fe/src/api/interviews.ts` - assumed pattern)**:
    *   Functions for fetching, creating, updating, deleting interviews, responding to interviews, sending reminders.
*   **UI Components (`fe/src/pages/Interviews` or similar)**:
    *   **`CandidateInterviewsPage.tsx`**: (Candidate) Displays a list of their interviews, allowing them to view details and respond.
    *   **`RecruiterInterviewsPage.tsx`**: (Recruiter) Dashboard for managing interviews, scheduling new ones, updating, deleting, and sending reminders.
    *   **`InterviewDetailsModal.tsx`**: Displays detailed information about an interview.
    *   **`InterviewScheduler.tsx`**: (Recruiter) Component for scheduling new interviews.

### 7. AI Capabilities (Integrated, but details of AI module skipped)
The system integrates AI for CV analysis and filtering.  The analysis service now falls back to full-text embedding similarity when skill extraction returns no results, preventing zero scores on loosely formatted job descriptions.

#### Backend Implementation (Laravel - BE)
*   **Controllers (`app/Http/Controllers/AIController.php`)**:
    *   **`analyzeCV(Request $request)`**: (Protected, `role:candidate`) Endpoint for candidates to analyze their uploaded CVs, likely returning extracted information or suggestions.
    *   **`filterCVs(int $jobPostId)`**: (Protected, `role:recruiter`) Endpoint for recruiters to filter CVs for a specific job post using AI, possibly based on keywords, skills, or relevance.

*   **API Routes (`BE/routes/api.php`)**:
    *   **Protected Candidate Routes (under `role:candidate`)**:
        *   `POST /api/ai/analyze-cv`: Analyze a candidate's CV.
*   `POST /api/recruiter/applications/{id}/analyze`: (Recruiter) re-run AI analysis on an existing application.
*   AI tools pages have been added in the frontend for candidates (view scores), recruiters (reanalyze/download) and admins (links to those tools).
*   `GET /api/recruiter/applications`: supports query parameter `match_threshold` to only return applications with AI score ≥ threshold.
*   `POST /api/recruiter/applications/auto-reject`: (Recruiter) automatically reject pending applications below a given `threshold` (optional `job_post_id`).
    *   **Protected Recruiter Routes (under `role:recruiter`)**:
        *   `GET /api/ai/filter-cvs/{jobPostId}`: Filter CVs for a job post.

#### Frontend Integration (React - fe)
*   **API Service (`fe/src/api/ai.ts` - assumed pattern)**:
    *   Functions to call `analyzeCV` and `filterCVs` endpoints.
*   **UI Components (Assumed)**:
    *   **`CvAnalysisResult.tsx`**: (Candidate) Displays the results of CV analysis.
    *   **`AiCvFilterComponent.tsx`**: (Recruiter) Interface to trigger CV filtering for a job post and display results.

---

## Setup and Running the Project

### Backend (BE) Setup
1.  **Navigate to the Backend directory**:
    ```bash
    cd BE
    ```
2.  **Install PHP Dependencies**:
    ```bash
    composer install
    ```
3.  **Environment Configuration**:
    *   Copy the example environment file:
        ```bash
        cp .env.example .env
        ```
    *   Edit the `.env` file to configure your database connection (MySQL/PostgreSQL recommended), `APP_KEY`, and `JWT_SECRET`.
        *   Generate `APP_KEY`: `php artisan key:generate`
        *   Generate `JWT_SECRET`: `php artisan jwt:secret`
4.  **Database Migration**:
    *   Run database migrations to create tables:
        ```bash
        php artisan migrate
        ```
    *   (Optional) Seed the database with test data: `php artisan db:seed`

### Frontend (fe) Setup
1.  **Navigate to the Frontend directory**:
    ```bash
    cd fe
    ```
2.  **Install Node.js Dependencies**:
    ```bash
    npm install
    # or
    yarn install
    ```

### How to Run the Entire System
1.  **Open two terminal windows.**

2.  **In the first terminal (for Backend):**
    ```bash
    cd BE
    php artisan serve
    ```
    The backend API will typically be available at `http://127.0.0.1:8000`.

3.  **In the second terminal (for Frontend):**
    ```bash
    cd fe
    npm run dev
    # or yarn dev
    ```
    The frontend application will typically be available at `http://localhost:5173` (or another port specified by Vite).

4.  Once both servers are running, open your web browser and navigate to the address where the frontend is served (e.g., `http://localhost:5173`). The frontend will then communicate with the backend API.