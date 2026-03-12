<?php

namespace App\Http\Controllers;

use App\Models\JobPost;
use App\Models\Department;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

use App\Models\Application;
use App\Models\Interview;

use Carbon\Carbon;

class JobPostController extends Controller
{
    public function index(Request $request)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();

        $query = JobPost::with(['department:id,name', 'recruiter:id,name,company_name'])
            ->select([
                'id',
                'title',
                'location',
                'job_type',
                'experience_level',
                'salary_min',
                'salary_max',
                'salary_unit',
                'description',
                'status',
                'deadline',
                'recruiter_id',
                'department_id',
                'created_at'
            ]);

        // Role-based filtering
        if ($user) {
            if ($user->isRecruiter()) {
                $query->where('recruiter_id', $user->id);
            } elseif ($user->isCandidate()) {
                $query->where('status', 'published')
                    ->where('deadline', '>=', now());
            }
        } else {
            // For public access, only show published jobs
            $query->where('status', 'published')
                ->where('deadline', '>=', now());
        }

        // Filters
        if ($request->has('status') && !empty($request->status)) {
            $query->where('status', $request->status);
        }

        if ($request->has('department_id') && !empty($request->department_id)) {
            $query->where('department_id', $request->department_id);
        }

        if ($request->has('job_type') && !empty($request->job_type)) {
            $query->where('job_type', $request->job_type);
        }

        if ($request->has('experience_level') && !empty($request->experience_level)) {
            $query->where('experience_level', $request->experience_level);
        }

        if ($request->has('location') && !empty($request->location)) {
            $query->where('location', 'like', '%' . $request->location . '%');
        }

        if ($request->has('keyword') && !empty($request->keyword)) {
            $keyword = '%' . $request->keyword . '%';
            $query->where('title', 'like', $keyword);
        }

        // Sort
        $sortBy = $request->get('sort_by', 'created_at');
        $sortOrder = $request->get('sort_order', 'desc');
        $query->orderBy($sortBy, $sortOrder);

        $perPage = $request->get('per_page', 10);
        $jobPosts = $query->paginate($perPage);

        return $this->successResponse($jobPosts, 'Job posts retrieved');
    }

    public function store(Request $request)
    {
        /** @var \App\Models\User $user */  //var tham chiếu đến models user để gọi hàm dưới
        $user = auth()->user();

        if (!$user->isRecruiter()) {
            return $this->errorResponse('Only recruiters can create job posts', null, 403);
        }

        // check xem admin da dang bao nhieu post
        $activePostCount = JobPost::where('recruiter_id', $user->id)
            ->where('status', 'published')
            ->where('deadline', '>=', now())
            ->count();

        // Neu quá 10 post thì falied
        if ($activePostCount >= 10) {
            return $this->errorResponse('Post limit reached. Please upgrade your plan.', null, 400);
        }

        // When a recruiter creates a job post it should be submitted for admin approval.
        // Allow explicit 'draft' only; default to 'pending' so admin can approve/publish.
        $validator = Validator::make($request->all(), [
            'title' => 'required|string|max:255',
            'description' => 'required|string',
            'requirements' => 'required|string',
            'salary_min' => 'nullable|numeric|min:0',
            'salary_max' => 'nullable|numeric|min:0|gte:salary_min',
            'salary_unit' => 'required|in:VND,USD',
            'location' => 'nullable|string|max:255',
            'job_type' => 'required|in:fulltime,parttime,contract,internship',
            'experience_level' => 'nullable|in:intern,fresher,junior,middle,senior',
            'department_id' => 'required|exists:departments,id',
            'deadline' => 'required|date|after:today',
            // we ignore any provided status value; recruiters may only create drafts
            // or submit for approval (pending) which is enforced below
        ]);

        if ($validator->fails()) {
            return $this->errorResponse('Validation failed', $validator->errors(), 422);
        }

        $data = $request->all();
        $data['recruiter_id'] = $user->id;

        // If recruiter explicitly saved as draft, keep draft. Otherwise default to pending approval.
        $data['status'] = $request->get('status') === 'draft' ? 'draft' : 'pending';

        $jobPost = JobPost::create($data);

        return $this->successResponse($jobPost, 'Job post created successfully', 201);
    }

    public function show($id)
    {
        $jobPost = JobPost::with(['department', 'recruiter'])->findOrFail($id);

        // Increment view count
        $jobPost->increment('view_count');

        return $this->successResponse($jobPost, 'Job post details');
    }

    public function update(Request $request, $id)
    {
        $user = auth()->user();
        $jobPost = JobPost::findOrFail($id);

        // Check ownership
        if ($jobPost->recruiter_id !== $user->id) {
            return $this->errorResponse('You do not own this job post', null, 403);
        }

        // Check if can edit (no applications yet)
        if (!$jobPost->canEdit() && $request->hasAny(['requirements', 'description', 'title'])) {
            return $this->errorResponse('Cannot edit job post that has applications', null, 400);
        }

        $validator = Validator::make($request->all(), [
            'title' => 'sometimes|string|max:255',
            'description' => 'sometimes|string',
            'requirements' => 'sometimes|string',
            'salary_min' => 'nullable|numeric|min:0',
            'salary_max' => 'nullable|numeric|min:0|gte:salary_min',
            'salary_unit' => 'sometimes|in:VND,USD',
            'location' => 'nullable|string|max:255',
            'job_type' => 'sometimes|in:fulltime,parttime,contract,internship',
            'experience_level' => 'nullable|in:intern,fresher,junior,middle,senior',
            'department_id' => 'sometimes|exists:departments,id',
            'deadline' => 'sometimes|date|after:today',
            // recruiter may adjust status when withdrawing/resubmitting
            'status' => 'sometimes|in:draft,expired,pending'
        ]);

        if ($validator->fails()) {
            return $this->errorResponse('Validation failed', $validator->errors(), 422);
        }

        $data = $request->all();
        // Recruiter should not publish directly; instead convert any publish request to pending so admin can review
        if (isset($data['status']) && $data['status'] === 'published') {
            $data['status'] = 'pending';
        }

        $jobPost->update($data);

        return $this->successResponse($jobPost, 'Job post updated successfully');
    }

    public function destroy($id)
    {
        $user = auth()->user();
        $jobPost = JobPost::findOrFail($id);

        if ($jobPost->recruiter_id !== $user->id) {
            return $this->errorResponse('You do not own this job post', null, 403);
        }

        // Soft delete
        $jobPost->delete();

        return $this->successResponse(null, 'Job post deleted successfully');
    }

    public function getStats()
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();

        if (!$user->isRecruiter()) {
            return $this->errorResponse('Only recruiters can view stats', null, 403);
        }

        $jobIds = JobPost::where('recruiter_id', $user->id)->pluck('id');

        // collect application IDs for the recruiter's jobs (used by multiple stats)
        $applicationIds = Application::whereIn('job_post_id', $jobIds)->pluck('id');

        $stats = [
            'total_posts' => JobPost::where('recruiter_id', $user->id)->count(),
            'active_posts' => JobPost::where('recruiter_id', $user->id)
                ->where('status', 'published')
                ->where('deadline', '>=', now())
                ->count(),
            'draft_posts' => JobPost::where('recruiter_id', $user->id)
                ->where('status', 'draft')
                ->count(),
            'expired_posts' => JobPost::where('recruiter_id', $user->id)
                ->expired()
                ->count(),
            'total_views' => JobPost::where('recruiter_id', $user->id)->sum('view_count'),
            'total_applications' => JobPost::where('recruiter_id', $user->id)->sum('application_count'),
            // recruiter-specific additional stats
            'pending_applications' => Application::whereIn('job_post_id', $jobIds)
                ->where('status', 'pending')
                ->count(),
            // count interviews by looking up application IDs (no job_post_id column)
            'interviews_scheduled' => Interview::whereIn('application_id', $applicationIds)
                ->count(),
        ];

        return $this->successResponse($stats, 'Stats retrieved');
    }

    /**
     * Analytics for recruiter dashboard charts and activity
     */
    public function getAnalytics()
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        if (!$user->isRecruiter()) {
            return $this->errorResponse('Only recruiters can access analytics', null, 403);
        }

        // collect job ids owned by recruiter
        $jobIds = JobPost::where('recruiter_id', $user->id)->pluck('id');

        // applications breakdown by day (last 7 days)
        $daily = Application::whereIn('job_post_id', $jobIds)
          ->where('created_at','>=',now()->subDays(7))
            ->selectRaw('DATE(applied_at) as date, COUNT(*) as count')
            ->groupBy('date')
            ->orderBy('date', 'asc')
            ->get()
            ->map(function ($row) {
                return ['date' => $row->date, 'count' => (int) $row->count];
            });

        // status distribution
        $status = Application::whereIn('job_post_id', $jobIds)
            ->selectRaw('status, COUNT(*) as count')
            ->groupBy('status')
            ->get()
            ->map(function ($row) {
                return ['status' => $row->status, 'count' => (int) $row->count];
            });

        // top jobs by applications
        $top = JobPost::where('recruiter_id', $user->id)
            ->orderBy('application_count', 'desc')
            ->limit(5)
            ->get(['id', 'title', 'application_count'])
            ->map(function ($job) {
                return ['id' => $job->id, 'title' => $job->title, 'applications' => (int) $job->application_count];
            });

        // recent activity (latest applications)
        $activities = Application::with(['candidate', 'jobPost'])
            ->whereIn('job_post_id', $jobIds)
            ->orderBy('applied_at', 'desc')
            ->limit(5)
            ->get()
            ->map(function ($app) {
                return [
                    'id' => $app->id,
                    'message' => 'New application from ' . ($app->candidate->name ?? 'unknown') . ' for ' . ($app->jobPost->title ?? ''),
                    'time' => $app->applied_at->format('d/m/Y H:i'),
                    'type' => 'app',
                ];
            });

        return $this->successResponse([
            'daily_apps' => $daily,
            'status_dist' => $status,
            'top_jobs' => $top,
            'activities' => $activities,
        ], 'Analytics retrieved');
    }

    public function getMyPosts()
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();

        if (!$user->isRecruiter()) {
            return $this->errorResponse('Only recruiters can view their posts', null, 403);
        }

        $jobPosts = JobPost::where('recruiter_id', $user->id)
            ->withCount(['applications'])
            ->orderBy('created_at', 'desc')
            ->paginate(10);

        return $this->successResponse($jobPosts, 'My job posts retrieved');
    }

    // ==================== ADMIN ACTIONS FOR JOB POSTS ====================
    /**
     * List pending job posts for admin review
     */
    public function adminPendingList(Request $request)
    {
        $perPage = $request->get('limit', 10);
        $jobs = JobPost::with(['recruiter', 'department'])
            ->where('status', 'pending')
            ->orderBy('created_at', 'desc')
            ->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => [
                'data' => $jobs->items(),
                'total' => $jobs->total(),
                'per_page' => $jobs->perPage(),
                'current_page' => $jobs->currentPage(),
                'last_page' => $jobs->lastPage(),
            ]
        ]);
    }
    /**
     * Approve a pending job post (publish it)
     */
    public function approve(Request $request, $id)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        if (!$user || !$user->isAdmin()) {
            return $this->errorResponse('Only admin can approve posts', null, 403);
        }

        $jobPost = JobPost::findOrFail($id);

        if ($jobPost->status !== 'pending') {
            return $this->errorResponse('Job post is not pending approval', null, 400);
        }

        $jobPost->status = 'published';
        $jobPost->published_at = now();
        $jobPost->save();

        return $this->successResponse($jobPost, 'Job post approved and published');
    }

    /**
     * Reject a pending job post (mark as rejected)
     */
    public function reject(Request $request, $id)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        if (!$user || !$user->isAdmin()) {
            return $this->errorResponse('Only admin can reject posts', null, 403);
        }

        $jobPost = JobPost::findOrFail($id);

        if ($jobPost->status !== 'pending') {
            return $this->errorResponse('Job post is not pending approval', null, 400);
        }

        $jobPost->status = 'rejected';
        $jobPost->save();

        return $this->successResponse($jobPost, 'Job post rejected');
    }

    /**
     * Get suggested jobs for candidate based on their profile
     */
    public function getSuggestedJobs(Request $request)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();

        if (!$user->isCandidate()) {
            return $this->errorResponse('Only candidates can view suggested jobs', null, 403);
        }

        // Get candidate's active CVs and skills
        $candidateSkills = [];
        if ($user->candidateProfile && $user->candidateProfile->skills) {
            $candidateSkills = is_array($user->candidateProfile->skills)
                ? $user->candidateProfile->skills
                : json_decode($user->candidateProfile->skills, true) ?? [];
        }

        // Base query for active jobs
        $query = JobPost::with(['department', 'recruiter'])
            ->where('status', 'published')
            ->where('deadline', '>=', now())
            ->orderBy('created_at', 'desc');

        // If candidate has skills, prioritize jobs with matching requirements
        if (!empty($candidateSkills) && is_array($candidateSkills)) {
            $query->where(function ($q) use ($candidateSkills) {
                foreach ($candidateSkills as $skill) {
                    if (is_string($skill)) {
                        $q->orWhere('requirements', 'like', '%' . $skill . '%')
                            ->orWhere('title', 'like', '%' . $skill . '%')
                            ->orWhere('description', 'like', '%' . $skill . '%');
                    }
                }
            });
        }

        // Exclude jobs already applied to
        $appliedJobIds = Application::where('candidate_id', $user->id)
            ->pluck('job_post_id')
            ->toArray();

        if (!empty($appliedJobIds)) {
            $query->whereNotIn('id', $appliedJobIds);
        }

        $perPage = $request->get('per_page', 10);
        $jobs = $query->paginate($perPage);

        // Nếu không có job nào, trả về mảng rỗng
        if ($jobs->isEmpty()) {
            return $this->successResponse([
                'data' => [],
                'total' => 0,
                'per_page' => $perPage,
                'current_page' => 1,
                'last_page' => 1,
            ], 'Không có công việc gợi ý');
        }

        // Calculate match percentage for each job
       

        // Sort by match percentage
        $sortedJobs = $jobs->getCollection()->sortByDesc('match_percentage')->values();

        // Return response with pagination info
        return $this->successResponse([
            'data' => $sortedJobs,
            'total' => $jobs->total(),
            'per_page' => $jobs->perPage(),
            'current_page' => $jobs->currentPage(),
            'last_page' => $jobs->lastPage(),
        ], 'Suggested jobs retrieved');
        $jobs->setCollection($sortedJobs);

return $this->successResponse($jobs,'Suggested jobs retrieved');    
    }
    

    /**
     * Calculate job match percentage based on candidate skills and job requirements
     */
    private function calculateJobMatch($job, $candidateSkills)
    {
        if (empty($candidateSkills) || !is_array($candidateSkills)) {
            return rand(60, 85); // Return random percentage if no skills
        }

        $jobRequirements = strtolower($job->requirements . ' ' . $job->title . ' ' . $job->description);
        $matchedSkills = 0;

        foreach ($candidateSkills as $skill) {
            if (is_string($skill) && strpos($jobRequirements, strtolower($skill)) !== false) {
                $matchedSkills++;
            }
        }

        $totalSkills = count($candidateSkills);
        $percentage = $totalSkills > 0 ? ($matchedSkills / $totalSkills) * 100 : 0;

        // Add some randomness for demo purposes
        return min(100,(int)round($percentage));
    }

    /**
     * Search jobs with advanced filters
     */
    public function searchJobs(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'keyword' => 'nullable|string|max:255',
            'location' => 'nullable|string|max:255',
            'job_type' => 'nullable|in:fulltime,parttime,contract,internship',
            'experience_level' => 'nullable|in:intern,fresher,junior,middle,senior',
            'salary_min' => 'nullable|numeric|min:0',
            'salary_max' => 'nullable|numeric|min:0',
            'department_id' => 'nullable|exists:departments,id',
            'sort_by' => 'nullable|in:created_at,salary_min',
            'sort_order' => 'nullable|in:asc,desc',
        ]);

        if ($validator->fails()) {
            return $this->errorResponse('Validation failed', $validator->errors(), 422);
        }

        $query = JobPost::with(['department:id,name', 'recruiter:id,name,company_name'])
            ->select([
                'id',
                'title',
                'location',
                'job_type',
                'experience_level',
                'salary_min',
                'salary_max',
                'salary_unit',
                'description',
                'requirements',
                'status',
                'deadline',
                'recruiter_id',
                'department_id',
                'created_at'
            ])
            ->where('status', 'published')
            ->where('deadline', '>=', now());

        // Keyword search - search only title (not full text search on large fields)
        if ($request->has('keyword') && !empty($request->keyword)) {
            $keyword = '%' . $request->keyword . '%';
            $query->where('title', 'like', $keyword);
        }

        // Location filter
        if ($request->has('location') && !empty($request->location)) {
            $query->where('location', 'like', '%' . $request->location . '%');
        }

        // Job type filter
        if ($request->has('job_type') && !empty($request->job_type)) {
            $query->where('job_type', $request->job_type);
        }

        // Experience level filter
        if ($request->has('experience_level') && !empty($request->experience_level)) {
            $query->where('experience_level', $request->experience_level);
        }

        // Salary filter
        if ($request->has('salary_min') && !empty($request->salary_min)) {
            $query->where('salary_min', '>=', $request->salary_min);
        }
        if ($request->has('salary_max') && !empty($request->salary_max)) {
            $query->where('salary_max', '<=', $request->salary_max);
        }

        // Department filter
        if ($request->has('department_id') && !empty($request->department_id)) {
            $query->where('department_id', $request->department_id);
        }

        // Sort
        $sortBy = $request->get('sort_by', 'created_at');
        $sortOrder = $request->get('sort_order', 'desc');
        $query->orderBy($sortBy, $sortOrder);

        $perPage = $request->get('per_page', 10);
        $jobs = $query->paginate($perPage);

        return $this->successResponse($jobs, 'Jobs search results');
    }

    /**
     * Get job match percentage for a specific job
     */
    public function getJobMatch($id)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();

        if (!$user->isCandidate()) {
            return $this->errorResponse('Only candidates can view job match', null, 403);
        }

        $job = JobPost::with(['department', 'recruiter'])->findOrFail($id);

        // Get candidate's skills
        $candidateSkills = [];
        if ($user->candidateProfile && $user->candidateProfile->skills) {
            $candidateSkills = is_array($user->candidateProfile->skills)
                ? $user->candidateProfile->skills
                : json_decode($user->candidateProfile->skills, true) ?? [];
        }

        $matchPercentage = $this->calculateJobMatch($job, $candidateSkills);

        return $this->successResponse([
            'job' => $job,
            'match_percentage' => $matchPercentage,
            'matched_skills' => $this->getMatchedSkills($job, $candidateSkills)
        ], 'Job match calculated');
    }

    /**
     * Get matched skills between job and candidate
     */
    private function getMatchedSkills($job, $candidateSkills)
    {
        if (empty($candidateSkills) || !is_array($candidateSkills)) {
            return [];
        }

        $jobRequirements = strtolower($job->requirements . ' ' . $job->title);
        $matched = [];

        foreach ($candidateSkills as $skill) {
            if (is_string($skill) && strpos($jobRequirements, strtolower($skill)) !== false) {
                $matched[] = $skill;
            }
        }

        return $matched;
    }

    /**
     * Get recently posted jobs
     */
    public function getRecentJobs(Request $request)
    {
        $query = JobPost::with(['department', 'recruiter'])
            ->where('status', 'published')
            ->where('deadline', '>=', now())
            ->orderBy('created_at', 'desc');

        $limit = $request->get('limit', 10);
        $jobs = $query->limit($limit)->get();

        return $this->successResponse($jobs, 'Recent jobs retrieved');
    }

    /**
     * Get jobs by department
     */
    public function getJobsByDepartment($departmentId)
    {
        $jobs = JobPost::with(['department', 'recruiter'])
            ->where('department_id', $departmentId)
            ->where('status', 'published')
            ->where('deadline', '>=', now())
            ->orderBy('created_at', 'desc')
            ->paginate(10);

        return $this->successResponse($jobs, 'Jobs by department retrieved');
    }

    /**
     * Get all active jobs for candidates (public endpoint)
     */
    public function getActiveJobs(Request $request)
    {
        $query = JobPost::with(['department', 'recruiter'])
            ->where('status', 'published')
            ->where('deadline', '>=', now());

        // Keyword search
        if ($request->has('keyword')) {
            $keyword = $request->keyword;
            $query->where(function ($q) use ($keyword) {
                $q->where('title', 'like', '%' . $keyword . '%')
                    ->orWhere('description', 'like', '%' . $keyword . '%')
                    ->orWhere('requirements', 'like', '%' . $keyword . '%')
                    ->orWhereHas('recruiter', function ($q) use ($keyword) {
                        $q->where('company_name', 'like', '%' . $keyword . '%');
                    });
            });
        }

        // Location filter
        if ($request->has('location')) {
            $query->where('location', 'like', '%' . $request->location . '%');
        }

        // Job type filter
        if ($request->has('job_type')) {
            $query->where('job_type', $request->job_type);
        }

        // Sort by created date
        $query->orderBy('created_at', 'desc');

        $perPage = $request->get('per_page', 10);
        $jobs = $query->paginate($perPage);

        return $this->successResponse($jobs, 'Active jobs retrieved');
    }
}
