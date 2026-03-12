<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\auth\AuthController;
use App\Http\Controllers\JobPostController;
use App\Http\Controllers\ApplicationController;
use App\Http\Controllers\AIController;
use App\Http\Controllers\DepartmentController;
use App\Http\Controllers\CvFileController;
use App\Http\Controllers\CandidateProfileController;
use App\Http\Controllers\SavedJobController;
use App\Http\Controllers\InterviewController;

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\UserController;


// Public routes
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

// Public job listings
Route::get('/public/job-posts', [JobPostController::class, 'index']);
Route::get('/public/job-posts/{id}', [JobPostController::class, 'show'])->whereNumber('id');
Route::get('/public/jobs/search', [JobPostController::class, 'searchJobs']);
Route::get('/public/jobs/recent', [JobPostController::class, 'getRecentJobs']);
Route::get('/public/departments/{departmentId}/jobs', [JobPostController::class, 'getJobsByDepartment'])->whereNumber('departmentId');

// Public routes for candidate interview response
Route::get('/interviews/{interview}/respond/{response}', [ApplicationController::class, 'respondToInterviewBySignedUrl'])
    ->name('candidate.interview.respond')
    ->middleware('signed');

// Protected routes
Route::middleware(['jwt.auth'])->group(function () {

    // Auth routes
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/change-password', [AuthController::class, 'changePassword']);
});

// Protected routes continue under jwt.auth
Route::middleware(['jwt.auth'])->group(function () {
    // ... existing protected endpoints continue here (job posts, etc.)

    // Common job posts (accessible to all authenticated users)
    Route::get('/job-posts', [JobPostController::class, 'index']);
    Route::get('/job-posts/{id}', [JobPostController::class, 'show'])->whereNumber('id');

    // ==================== CANDIDATE ROUTES ====================
    Route::middleware(['role:candidate'])->group(function () {

        // Profile routes
        Route::prefix('candidate/profile')->group(function () {
            Route::get('/', [CandidateProfileController::class, 'getProfile']);
            Route::put('/', [CandidateProfileController::class, 'updateProfile']);
            Route::put('/skills', [CandidateProfileController::class, 'updateSkills']);
            Route::get('/job-suggestions', [CandidateProfileController::class, 'getProfileBasedJobSuggestions']);
        });

        // Job suggestions
        Route::get('/job-posts/suggestions', [JobPostController::class, 'getSuggestedJobs']);
        Route::get('/job-posts/{id}/match', [JobPostController::class, 'getJobMatch'])->whereNumber('id');
        Route::get('/jobs/search', [JobPostController::class, 'searchJobs']);
        Route::get('/jobs/recent', [JobPostController::class, 'getRecentJobs']);

        // Applications
        Route::post('/applications/apply', [ApplicationController::class, 'apply']);
        Route::get('/applications/my-applications', [ApplicationController::class, 'getMyApplications']);
        Route::get('/applications/{id}', [ApplicationController::class, 'getMyApplicationDetail'])->whereNumber('id');
        Route::delete('/applications/{id}/withdraw', [ApplicationController::class, 'withdrawApplication'])->whereNumber('id');
        Route::put('/interviews/{id}/respond', [ApplicationController::class, 'respondToInterview'])->whereNumber('id');

        // CV Files - Protected under candidate role
        Route::prefix('cv-files')->group(function () {
            Route::get('/', [CvFileController::class, 'index']);
            Route::post('/upload', [CvFileController::class, 'upload']);
            Route::put('/{id}/set-active', [CvFileController::class, 'setActive'])->whereNumber('id');
            Route::delete('/{id}', [CvFileController::class, 'destroy'])->whereNumber('id');
            Route::post('/{id}/parse', [CvFileController::class, 'parseCv'])->whereNumber('id');
            Route::get('/active', [CvFileController::class, 'getActive']);
            Route::put('/{id}', [CvFileController::class, 'update'])->whereNumber('id');
            Route::get('/stats', [CvFileController::class, 'stats']);
            Route::get('/{id}/view', [CvFileController::class, 'view'])->whereNumber('id');
            Route::get('/{id}/download', [CvFileController::class, 'download'])->whereNumber('id');
            Route::get('/{id}', [CvFileController::class, 'show'])->whereNumber('id');
        });
      
        // Saved jobs
        Route::get('/saved-jobs/my-saved-jobs', [SavedJobController::class, 'index']);
        Route::post('/saved-jobs/save', [SavedJobController::class, 'store']);
        Route::delete('/saved-jobs/{id}', [SavedJobController::class, 'destroy'])->whereNumber('id');
        Route::get('/saved-jobs/check/{jobPostId}', [SavedJobController::class, 'checkIfSaved'])->whereNumber('jobPostId');

        // AI Analysis
        Route::post('/ai/analyze-cv', [AIController::class, 'analyzeCV']);

        // Candidate Interviews
        Route::prefix('interviews')->group(function () {
            Route::get('/', [InterviewController::class, 'indexForCandidate']);
            Route::get('/upcoming', [InterviewController::class, 'upcoming']);
            Route::get('/stats', [InterviewController::class, 'stats']);
            Route::get('/{id}', [InterviewController::class, 'show'])->whereNumber('id');
            Route::put('/{id}/respond', [InterviewController::class, 'respond'])->whereNumber('id');
        });
    });

    // ==================== RECRUITER ROUTES ====================
    Route::middleware(['role:recruiter'])->group(function () {

        // Job Posts
        Route::get('/recruiter/job-posts', [JobPostController::class, 'getMyPosts']);
        Route::get('/recruiter/stats', [JobPostController::class, 'getStats']);
        // dashboard analytic data (used by front-end charts)
        Route::get('/recruiter/analytics', [JobPostController::class, 'getAnalytics']);
        Route::post('/job-posts', [JobPostController::class, 'store']);
        Route::put('/job-posts/{id}', [JobPostController::class, 'update'])->whereNumber('id');
        Route::delete('/job-posts/{id}', [JobPostController::class, 'destroy'])->whereNumber('id');

        // Departments
        Route::get('/departments', [DepartmentController::class, 'index']);
        Route::post('/departments', [DepartmentController::class, 'store']);
        Route::get('/departments/{id}', [DepartmentController::class, 'show'])->whereNumber('id');
        Route::put('/departments/{id}', [DepartmentController::class, 'update'])->whereNumber('id');
        Route::delete('/departments/{id}', [DepartmentController::class, 'destroy'])->whereNumber('id');

        // Applications
        Route::prefix('recruiter')->group(function () {
            Route::get('/applications', [ApplicationController::class, 'getRecruiterApplications']); // Tất cả ứng viên
            Route::get('/applications/job/{jobPostId}', [ApplicationController::class, 'getJobApplications'])->whereNumber('jobPostId'); // Theo job
            Route::get('/applications/{id}', [ApplicationController::class, 'getApplicationDetail'])->whereNumber('id');
            Route::get('/applications/{id}/cv', [ApplicationController::class, 'getApplicationCV'])->whereNumber('id');
            Route::put('/applications/{id}/status', [ApplicationController::class, 'updateStatus'])->whereNumber('id');
            Route::post('/applications/{applicationId}/schedule-interview', [ApplicationController::class, 'scheduleInterview'])->whereNumber('applicationId');
            Route::post('/applications/{id}/analyze', [ApplicationController::class, 'reanalyze'])->whereNumber('id');
            Route::get('/applications/{id}/analysis', [ApplicationController::class, 'analysis'])->whereNumber('id');
            Route::post('/applications/auto-reject', [ApplicationController::class, 'autoRejectBelowThreshold']);
            Route::get('/interviews/upcoming', [ApplicationController::class, 'getUpcomingInterviews']);
        });

        // Recruiter Interviews
        Route::prefix('recruiter/interviews')->group(function () {
            Route::get('/', [InterviewController::class, 'indexForRecruiter']);
            Route::get('/upcoming', [InterviewController::class, 'upcoming']);
            Route::get('/stats', [InterviewController::class, 'stats']);
            Route::get('/{id}', [InterviewController::class, 'show'])->whereNumber('id');
            Route::post('/', [InterviewController::class, 'store']);
            Route::put('/{id}', [InterviewController::class, 'update'])->whereNumber('id');
            Route::delete('/{id}', [InterviewController::class, 'destroy'])->whereNumber('id');
            Route::post('/{id}/reminder', [InterviewController::class, 'sendReminder'])->whereNumber('id');
        });

        // AI Filtering
        Route::get('/ai/filter-cvs/{jobPostId}', [AIController::class, 'filterCVs'])->whereNumber('jobPostId');
    });

    // Dashboard stats
    Route::get('/dashboard/stats', [DashboardController::class, 'getStats']);
});

// Admin routes for content moderation
Route::middleware(['jwt.auth', 'role:admin'])->prefix('admin')->group(function () {
    Route::get('/job-posts/pending', [JobPostController::class, 'adminPendingList']);
    Route::put('/job-posts/{id}/approve', [JobPostController::class, 'approve'])->whereNumber('id');
    Route::put('/job-posts/{id}/reject', [JobPostController::class, 'reject'])->whereNumber('id');
    
    // User management
    Route::get('/users', [UserController::class, 'adminList']);
    Route::put('/users/{id}/lock', [UserController::class, 'lock'])->whereNumber('id');
    Route::put('/users/{id}/unlock', [UserController::class, 'unlock'])->whereNumber('id');
});

// Test route
Route::get('/test', function () {
    return response()->json([
        'success' => true,
        'message' => 'API is working'
    ]);
});
