<?php

namespace App\Http\Controllers;

use App\Models\Application;
use App\Models\JobPost;
use App\Models\CvFile;
use App\Models\Interview;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use App\Mail\InterviewScheduledMail;
use App\Mail\ApplicationRejectedMail;

use App\Notifications\InterviewScheduledNotification;
use App\Notifications\CandidateInterviewResponseNotification;
use App\Services\AICvAnalysisService;

class ApplicationController extends Controller
{
    /**
     * Get all applications for recruiter (with filtering)
     */
    public function getRecruiterApplications(Request $request)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        
        if (!$user->isRecruiter() && !$user->isAdmin()) {
            return $this->errorResponse('Only recruiters and admins can view applications', null, 403);
        }

        $query = Application::with([
            'candidate:id,name,email,phone',
            'jobPost:id,title,recruiter_id,department_id',
            'jobPost.department:id,name', 'aiAnalysis'
        ])
        ->select(['id', 'candidate_id', 'job_post_id', 'cv_file_id', 'status', 'applied_at', 
                  'feedback', 'rejection_reason', 'updated_at'])
            ->whereHas('jobPost', function ($q) use ($user) {
                // Recruiters can only see applications for their own job posts
                if ($user->isRecruiter()) {
                    $q->where('recruiter_id', $user->id);
                }
                // Admin can see all
            });

        // Filter by status
        if ($request->has('status') && $request->status !== 'all' && !empty($request->status)) {
            $query->where('status', $request->status);
        }

        // Filter by AI match percentage threshold
        if ($request->has('match_threshold') && is_numeric($request->match_threshold)) {
            $threshold = floatval($request->match_threshold);
            $query->whereHas('aiAnalysis', function($q) use ($threshold) {
                $q->where('match_score', '>=', $threshold);
            });
        }

        // Filter by job post
        if ($request->has('job_post_id') && !empty($request->job_post_id)) {
            $query->where('job_post_id', $request->job_post_id);
        }

        // Filter by department
        if ($request->has('department_id') && !empty($request->department_id)) {
            $query->whereHas('jobPost', function ($q) use ($request) {
                $q->where('department_id', $request->department_id);
            });
        }

        // Search by candidate name or email
        if ($request->has('search') && !empty($request->search)) {
            $search = $request->search;
            $query->whereHas('candidate', function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%");
            });
        }

        // Date range filter
        if ($request->has('start_date') && !empty($request->start_date)) {
            $query->whereDate('applied_at', '>=', $request->start_date);
        }
        if ($request->has('end_date') && !empty($request->end_date)) {
            $query->whereDate('applied_at', '<=', $request->end_date);
        }

        // Order by
        $orderBy = $request->input('order_by', 'applied_at');
        $orderDirection = $request->input('order_direction', 'desc');
        $query->orderBy($orderBy, $orderDirection);

        // Pagination
        $perPage = $request->input('per_page', 15);
        $applications = $query->paginate($perPage);

        return $this->successResponse([
            'applications' => $applications->items(),
            'pagination' => [
                'current_page' => $applications->currentPage(),
                'total' => $applications->total(),
                'per_page' => $applications->perPage(),
                'last_page' => $applications->lastPage(),
            ],
            'filters' => [
                'status' => $request->status,
                'job_post_id' => $request->job_post_id,
                'department_id' => $request->department_id,
                'search' => $request->search,
            ]
        ], 'Applications retrieved successfully');
    }

    /**
     * Get applications for a specific job post
     */
    public function getJobApplications($jobPostId)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        
        if (!$user->isRecruiter() && !$user->isAdmin()) {
            return $this->errorResponse('Only recruiters and admins can view applications', null, 403);
        }

        $jobPost = JobPost::findOrFail($jobPostId);

        // Check permission
        if ($user->isRecruiter() && $jobPost->recruiter_id !== $user->id) {
            return $this->errorResponse('You do not have permission to view applications for this job post', null, 403);
        }

        $applications = Application::with(['candidate', 'cvFile', 'interviews'])
            ->where('job_post_id', $jobPostId)
            ->orderBy('applied_at', 'desc')
            ->get();

        return $this->successResponse($applications, 'Job applications retrieved successfully');
    }

    /**
     * Get application detail for recruiter
     */
    public function getApplicationDetail($id)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        
        if (!$user->isRecruiter() && !$user->isAdmin()) {
            return $this->errorResponse('Only recruiters and admins can view application details', null, 403);
        }

        $application = Application::with([
            'candidate', 
            'cvFile', 
            'jobPost', 
            'jobPost.department',
            'interviews' => function($query) {
                $query->orderBy('scheduled_at', 'desc');
            }
        ])->find($id);

        if (!$application) {
            return $this->errorResponse('Application not found', null, 404);
        }

        // sanity check: jobPost relation may be missing if data inconsistency occurs
        if (!$application->jobPost) {
            return $this->errorResponse('Associated job post not found', null, 404);
        }

        // Check if recruiter owns this job post
        if ($user->isRecruiter() && $application->jobPost->recruiter_id !== $user->id) {
            return $this->errorResponse('You do not have permission to view this application', null, 403);
        }

        // optionally include analysis_data if available
        $appData = $application->toArray();
        if ($application->aiAnalysis) {
            $appData['ai_analysis'] = $application->aiAnalysis->analysis_data ?? $application->aiAnalysis->toArray();
        }

        return $this->successResponse($appData, 'Application detail retrieved successfully');

        return $this->successResponse($application, 'Application details retrieved');
    }

    /**
     * Get CV for an application (download link)
     */
    public function getApplicationCV($id)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        
        $application = Application::with(['cvFile','jobPost'])->find($id);
        if (!$application) {
            return $this->errorResponse('Application not found', null, 404);
        }

        // Check permission: recruiter who owns the job or admin
        $canAccess = false;
        
        if ($user->isRecruiter()) {
            // guard against missing job post
            if ($application->jobPost) {
                $canAccess = $application->jobPost->recruiter_id === $user->id;
            }
        } elseif ($user->isAdmin()) {
            $canAccess = true;
        }

        if (!$canAccess) {
            return $this->errorResponse('You do not have permission to access this CV', null, 403);
        }

        if (!$application->cvFile) {
            return $this->errorResponse('CV file not found', null, 404);
        }

        // files are stored on the "public" disk, which maps to storage/app/public
        $filePath = storage_path('app/public/' . $application->cvFile->file_path);
        
        if (!file_exists($filePath)) {
            return $this->errorResponse('CV file not found on server', null, 404);
        }

        return response()->download($filePath, $application->cvFile->file_name);
    }
    public function store(Request $request, AICvAnalysisService $aiService)
{
    $application = Application::create([
        'job_post_id' => $request->job_post_id,
        'candidate_id' => auth()->id(),
        'cv_file_id' => $request->cv_file_id,
        'status' => 'pending',
        'applied_at' => now()
    ]);

    $cvFile = $request->file('cv');

    $job = JobPost::find($request->job_post_id);

    $analysis = $aiService->analyze($cvFile, $job->requirements);

    if ($analysis) {
        // store both the old flat fields and the full payload
        $application->aiAnalysis()->create([
            'skills' => $analysis['skills'] ?? [],
            'experience_years' => $analysis['experience_years'] ?? 0,
            'match_score' => $analysis['overall_score'] ?? $analysis['match_score'] ?? 0,
            'summary' => $analysis['analysis'] ?? $analysis['summary'] ?? '',
            'analysis_data' => $analysis,
        ]);
    }

    return response()->json([
        'message' => 'Application submitted successfully'
    ]);
}

    /**
     * Update application status
     */
    public function updateStatus(Request $request, $id)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        
        if (!$user->isRecruiter() && !$user->isAdmin()) {
            return $this->errorResponse('Only recruiters and admins can update application status', null, 403);
        }

        $validator = Validator::make($request->all(), [
            'status' => 'required|in:pending,reviewed,shortlisted,interview,offered,accepted,rejected',
            'feedback' => 'nullable|string|max:1000',
            'rejection_reason' => 'nullable|string|max:500',
        ]);

        if ($validator->fails()) {
            return $this->errorResponse('Validation error', $validator->errors(), 422);
        }

        $application = Application::with(['candidate', 'jobPost'])->findOrFail($id);

        // Check permission
        if ($user->isRecruiter() && $application->jobPost->recruiter_id !== $user->id) {
            return $this->errorResponse('You do not have permission to update this application', null, 403);
        }

        $oldStatus = $application->status;
        $newStatus = $request->status;

        // Update application
        $application->update([
            'status' => $newStatus,
            'feedback' => $request->feedback,
            'rejection_reason' => $newStatus === 'rejected' ? $request->rejection_reason : null,
        ]);

        // If status changed to rejected and rejection reason exists, send email
        if ($newStatus === 'rejected' && $request->rejection_reason && $application->candidate) {
            try {
                Mail::to($application->candidate->email)->send(
                    new ApplicationRejectedMail($application, $request->rejection_reason)
                );
            } catch (\Exception $e) {
                Log::error('Failed to send rejection email: ' . $e->getMessage());
            }
        }

        // Log status change
        Log::info('Application status updated', [
            'application_id' => $id,
            'old_status' => $oldStatus,
            'new_status' => $newStatus,
            'updated_by' => $user->id,
        ]);

        return $this->successResponse($application, 'Application status updated successfully');
    }

    /**
     * Schedule interview for application
     */
    public function scheduleInterview(Request $request, $id)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        
        if (!$user->isRecruiter() && !$user->isAdmin()) {
            return $this->errorResponse('Only recruiters and admins can schedule interviews', null, 403);
        }

        $validator = Validator::make($request->all(), [
            'scheduled_at' => 'required|date|after:now',
            'location' => 'required|string|max:255',
            'interview_type' => 'required|in:in_person,phone,video',
            'duration_minutes' => 'required|integer|min:15|max:240',
            'meeting_link' => 'nullable|string|max:500|required_if:interview_type,video',
            'notes' => 'nullable|string|max:1000',
            'interviewers' => 'nullable|array',
            'interviewers.*' => 'exists:users,id',
        ]);

        if ($validator->fails()) {
            return $this->errorResponse('Validation error', $validator->errors(), 422);
        }

        $application = Application::with(['candidate', 'jobPost'])->findOrFail($id);

        // Check permission
        if ($user->isRecruiter() && $application->jobPost->recruiter_id !== $user->id) {
            return $this->errorResponse('You do not have permission to schedule interview for this application', null, 403);
        }

        // Check if application is in a state that allows interview scheduling
        if (!in_array($application->status, ['reviewed', 'shortlisted', 'interview'])) {
            return $this->errorResponse('Cannot schedule interview for application with current status', null, 400);
        }

        // Create interview record
        $interview = Interview::create([
            'application_id' => $application->id,
            'scheduled_at' => $request->scheduled_at,
            'location' => $request->location,
            'interview_type' => $request->interview_type,
            'duration_minutes' => $request->duration_minutes,
            'meeting_link' => $request->meeting_link,
            'notes' => $request->notes,
            'status' => 'scheduled',
            'created_by' => $user->id,
        ]);

        // Attach interviewers if provided
        if ($request->has('interviewers')) {
            $interview->interviewers()->attach($request->interviewers);
        }

        // Update application status to interview
        $application->update([
            'status' => 'interview',
            'interview_scheduled_at' => $request->scheduled_at,
            'interview_location' => $request->location,
        ]);

        // Send notification to candidate
        try {
            // Send email
            Mail::to($application->candidate->email)->send(
                new InterviewScheduledMail($interview, $application)
            );

            // Send in-app notification (if notification system is implemented)
            if ($application->candidate) {
                $application->candidate->notify(new InterviewScheduledNotification($interview));
            }

            // Also notify interviewers
            if ($request->has('interviewers')) {
                $interviewers = User::whereIn('id', $request->interviewers)->get();
                foreach ($interviewers as $interviewer) {
                    // Send notification to each interviewer
                    // You can implement InterviewerNotification if needed
                }
            }
        } catch (\Exception $e) {
            Log::error('Failed to send interview notification: ' . $e->getMessage());
            // Don't fail the request, just log the error
        }

        return $this->successResponse([
            'interview' => $interview->load('interviewers'),
            'application' => $application
        ], 'Interview scheduled successfully');
    }

    /**
     * Re-run AI analysis for a specific application.
     */
    public function reanalyze(Request $request, $id, AICvAnalysisService $aiService)
    {
        $user = auth()->user();
        if (!$user->isRecruiter() && !$user->isAdmin()) {
            return $this->errorResponse('Only recruiters and admins can perform AI analysis', null, 403);
        }

        $application = Application::with(['cvFile', 'jobPost'])->findOrFail($id);
        if ($user->isRecruiter() && $application->jobPost && $application->jobPost->recruiter_id !== $user->id) {
            return $this->errorResponse('You do not have permission to analyze this application', null, 403);
        }

        if (!$application->cvFile || !$application->jobPost) {
            return $this->errorResponse('Application missing CV or job information', null, 400);
        }

        $analysis = $aiService->analyze($application->cvFile, $application->jobPost->requirements);
        if ($analysis) {
            $data = [
                'skills' => $analysis['skills'] ?? [],
                'experience_years' => $analysis['experience_years'] ?? 0,
                'match_score' => $analysis['overall_score'] ?? $analysis['match_score'] ?? 0,
                'summary' => $analysis['analysis'] ?? $analysis['summary'] ?? '',
                'analysis_data' => $analysis,
            ];
            if ($application->aiAnalysis) {
                $application->aiAnalysis->update($data);
            } else {
                $application->aiAnalysis()->create($data);
            }
        }

        return $this->successResponse($application->aiAnalysis, 'AI analysis updated');
    }

    /**
     * Return the stored AI analysis JSON for an application
     */
    public function analysis(Request $request, $id)
    {
        $user = auth()->user();
        $application = Application::with('aiAnalysis')->findOrFail($id);

        // permission: candidate can view own, recruiter/admin any
        if ($user->isCandidate() && $application->candidate_id !== $user->id) {
            return $this->errorResponse('You do not have permission to view this analysis', null, 403);
        }

        if (!$application->aiAnalysis) {
            return $this->errorResponse('No AI analysis available', null, 404);
        }

        return $this->successResponse($application->aiAnalysis->analysis_data ?? [], 'Analysis data');
    }

    /**
     * Automatically reject applications whose AI match_score is below threshold.
     * Optional job_post_id may be provided to restrict to a particular job.
     */
    public function autoRejectBelowThreshold(Request $request)
    {
        $user = auth()->user();
        if (!$user->isRecruiter() && !$user->isAdmin()) {
            return $this->errorResponse('Only recruiters and admins can perform this action', null, 403);
        }

        $validator = Validator::make($request->all(), [
            'threshold' => 'required|numeric|min:0|max:100',
            'job_post_id' => 'nullable|integer|exists:job_posts,id',
        ]);

        if ($validator->fails()) {
            return $this->errorResponse('Validation error', $validator->errors(), 422);
        }

        $threshold = floatval($request->threshold);

        $query = Application::where('status', 'pending');

        if ($request->job_post_id) {
            $job = JobPost::findOrFail($request->job_post_id);
            if ($user->isRecruiter() && $job->recruiter_id !== $user->id) {
                return $this->errorResponse('You do not have permission for this job', null, 403);
            }
            $query->where('job_post_id', $job->id);
        } elseif ($user->isRecruiter()) {
            $query->whereHas('jobPost', function ($q) use ($user) {
                $q->where('recruiter_id', $user->id);
            });
        }

        $toReject = $query->whereHas('aiAnalysis', function ($q) use ($threshold) {
            $q->where('match_score', '<', $threshold);
        })->get();

        $count = $toReject->count();
        foreach ($toReject as $app) {
            $app->update([
                'status' => 'rejected',
                'rejection_reason' => "Auto-rejected by AI (threshold: {$threshold}%)",
            ]);
        }

        return $this->successResponse(['count' => $count], "{$count} applications rejected");
    }

    /**
     * Get candidate's own applications
     */
    public function getMyApplications(Request $request)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        
        if (!$user->isCandidate()) {
            return $this->errorResponse('Only candidates can view their applications', null, 403);
        }

        // include aiAnalysis so frontend can display scores
        $query = Application::with(['jobPost', 'cvFile', 'aiAnalysis'])
            ->where('candidate_id', $user->id);

        // Filter by status
        if ($request->has('status') && $request->status !== 'all') {
            $query->where('status', $request->status);
        }

        // Filter by job post title
        if ($request->has('job_title')) {
            $query->whereHas('jobPost', function ($q) use ($request) {
                $q->where('title', 'like', "%{$request->job_title}%");
            });
        }

        // Order by
        $orderBy = $request->input('order_by', 'applied_at');
        $orderDirection = $request->input('order_direction', 'desc');
        $query->orderBy($orderBy, $orderDirection);

        // Pagination
        $perPage = $request->input('per_page', 10);
        $applications = $query->paginate($perPage);

        return $this->successResponse([
            'data' => $applications->items(),
            'current_page' => $applications->currentPage(),
            'total' => $applications->total(),
            'per_page' => $applications->perPage(),
            'last_page' => $applications->lastPage(),
        ], 'My applications retrieved successfully');
    }

    /**
     * Get candidate's own application detail
     */
    public function getMyApplicationDetail($id)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        
        if (!$user->isCandidate()) {
            return $this->errorResponse('Only candidates can view their application details', null, 403);
        }

        $application = Application::with(['candidate', 'cvFile', 'jobPost', 'jobPost.recruiter', 'interviews', 'aiAnalysis'])
            ->where('id', $id)
            ->where('candidate_id', $user->id)
            ->first();

        if (!$application) {
            return $this->errorResponse('Application not found or you do not have permission', null, 404);
        }

        // Use policy to authorize
        if (!$user->can('view', $application)) {
            return $this->errorResponse('You do not have permission to view this application', null, 403);
        }

        return $this->successResponse($application, 'My application details retrieved');
    }

    /**
     * Submit new application (apply for job)
     */
    public function apply(Request $request, AICvAnalysisService $aiService)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        
        if (!$user->isCandidate()) {
            return $this->errorResponse('Only candidates can apply for jobs', null, 403);
        }

        $validator = Validator::make($request->all(), [
            'job_post_id' => 'required|exists:job_posts,id',
            'cv_file_id' => 'nullable|exists:cv_files,id',
            'cv_file' => 'nullable|file|mimes:pdf,doc,docx|max:5120',
            'cover_letter' => 'nullable|string|max:2000',
        ]);
        
        // Custom validation: either cv_file_id or cv_file must be present
        $validator->after(function ($validator) use ($request) {
            if (!$request->cv_file_id && !$request->hasFile('cv_file')) {
                $validator->errors()->add('cv_file_id', 'The cv file id field is required or you must upload a new CV file.');
            }
        });

        if ($validator->fails()) {
            return $this->errorResponse('Validation error', $validator->errors(), 422);
        }

        // Check if job post is active
        $jobPost = JobPost::findOrFail($request->job_post_id);
        if ($jobPost->status !== 'published') {
            return $this->errorResponse('Cannot apply to inactive or closed job post', null, 400);
        }

        // Check if deadline has passed
        if ($jobPost->deadline && now()->greaterThan($jobPost->deadline)) {
            return $this->errorResponse('Application deadline has passed', null, 400);
        }
        

        // Check if candidate already applied for this job
        $existingApplication = Application::where('candidate_id', $user->id)
            ->where('job_post_id', $request->job_post_id)
            ->first();
            
        if ($existingApplication) {
            return $this->errorResponse('Bạn đã nộp đơn cho vị trí này', null, 400);
        }

        $cvFileId = $request->cv_file_id;

        // If a new CV file is uploaded, process it
        if ($request->hasFile('cv_file') && !$cvFileId) {
            try {
                $file = $request->file('cv_file');
                $fileName = $file->getClientOriginalName();
                $fileSize = $file->getSize();
                $fileType = $file->getMimeType();

                // Store the file
                $path = $file->store('cv_files', 'public');

                // Create CV file record
                $cvFile = CvFile::create([
                    'candidate_id' => $user->id,
                    'file_name' => $fileName,
                    'file_path' => $path,
                    'file_type' => $fileType,
                    'file_size' => $fileSize,
                    'is_active' => false,
                ]);

                $cvFileId = $cvFile->id;
            } catch (\Exception $e) {
                Log::error('CV file upload during application failed: ' . $e->getMessage());
                return $this->errorResponse('Failed to upload CV file', null, 500);
            }
        }

        // Create application
        $application = Application::create([
            'job_post_id' => $request->job_post_id,
            'candidate_id' => $user->id,
            'cv_file_id' => $cvFileId,
            'cover_letter' => $request->cover_letter,
            'status' => 'pending',
            'applied_at' => now(),
        ]);

        // Update job post application count
        $jobPost->increment('application_count');

        // Log application
        Log::info('New application submitted', [
            'application_id' => $application->id,
            'candidate_id' => $user->id,
            'job_post_id' => $request->job_post_id,
        ]);

        if ($jobPost->requirements) {
    $cvFile = $application->cvFile; // get the uploaded CV file model
    $filePath = storage_path('app/public/' . $cvFile->file_path);
    
    // Create an UploadedFile instance from the stored file
    $uploadedFile = new \Illuminate\Http\UploadedFile(
        $filePath,
        $cvFile->file_name,
        $cvFile->file_type, 
        null,
        true // test mode
    );

    $analysis = $aiService->analyze($uploadedFile, $jobPost->requirements);

    if ($analysis) {
        $application->aiAnalysis()->create([
            'skills' => $analysis['skills'],
            'experience_years' => $analysis['experience_years'] ?? 0,
            'match_score' => $analysis['match_score'],
            'summary' => $analysis['summary']
        ]);
    }
}
        return $this->successResponse($application, 'Ứng tuyển thành công', 201);
    }

    /**
     * Withdraw application (candidate can withdraw their own application)
     */
    public function withdrawApplication($id)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        
        if (!$user->isCandidate()) {
            return $this->errorResponse('Only candidates can withdraw applications', null, 403);
        }

        $application = Application::with('jobPost')->findOrFail($id);

        // Check if candidate owns this application
        if ($application->candidate_id !== $user->id) {
            return $this->errorResponse('You do not have permission to withdraw this application', null, 403);
        }

        // Use policy to authorize
        if (!$user->can('withdraw', $application)) {
            return $this->errorResponse('You do not have permission to withdraw this application', null, 403);
        }

        // Check if application can be withdrawn (not in final states)
        if (in_array($application->status, ['accepted', 'rejected', 'interview', 'offered'])) {
            return $this->errorResponse('Cannot withdraw application with current status', null, 400);
        }

        // Soft delete the application
        $application->delete();

        // Update job post application count
        $application->jobPost->decrement('application_count');

        return $this->successResponse(null, 'Application withdrawn successfully');
    }

    /**
     * Respond to interview invitation via API
     */
    public function respondToInterview(Request $request, $id)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        
        if (!$user->isCandidate()) {
            return $this->errorResponse('Only candidates can respond to interviews', null, 403);
        }

        $validator = Validator::make($request->all(), [
            'response' => 'required|in:' . implode(',', [Interview::RESPONSE_ACCEPTED, Interview::RESPONSE_REJECTED, Interview::RESPONSE_TENTATIVE]),
        ]);

        if ($validator->fails()) {
            return $this->errorResponse('Validation error', $validator->errors(), 422);
        }

        $interview = Interview::with('application')->findOrFail($id);

        // Check if candidate owns this application
        if ($interview->application->candidate_id !== $user->id) {
            return $this->errorResponse('You do not have permission to respond to this interview', null, 403);
        }

        // Only allow updating if the interview response is still pending
        if ($interview->candidate_response !== Interview::RESPONSE_PENDING) {
            return $this->errorResponse('You have already responded to this interview', null, 400);
        }

        $interview->update([
            'candidate_response' => $request->response,
        ]);

        // Trigger notification to recruiter
        $recruiter = $interview->application->jobPost->recruiter;
        if ($recruiter) {
            $recruiter->notify(new CandidateInterviewResponseNotification($interview));
        }

        return $this->successResponse($interview, 'Interview response recorded successfully');
    }

    /**
     * Get upcoming interviews for recruiter
     */
    public function getUpcomingInterviews(Request $request)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();

        if (!$user->isRecruiter() && !$user->isAdmin()) {
            return $this->errorResponse('Only recruiters and admins can view interviews', null, 403);
        }

        $query = Interview::with([
            'application:id,candidate_id,job_post_id',
            'application.candidate:id,name,email',
            'application.jobPost:id,title,recruiter_id'
        ])
        ->select(['id', 'application_id', 'scheduled_at', 'interview_type', 'status', 'meeting_link', 'created_at'])
        ->where('status', '!=', 'completed')
        ->where('scheduled_at', '>=', now())
        ->whereHas('application.jobPost', function ($q) use ($user) {
            if ($user->isRecruiter()) {
                $q->where('recruiter_id', $user->id);
            }
        })
        ->orderBy('scheduled_at', 'asc');

        $perPage = $request->get('per_page', 5);
        $interviews = $query->paginate($perPage);

        return $this->successResponse([
            'interviews' => $interviews->items(),
            'pagination' => [
                'current_page' => $interviews->currentPage(),
                'total' => $interviews->total(),
                'per_page' => $interviews->perPage(),
                'last_page' => $interviews->lastPage(),
            ],
        ], 'Upcoming interviews retrieved');
    }

}