<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\User;
use App\Models\Application;
use App\Models\CvFile;
use App\Models\JobPost;
use App\Models\Interview;
class DashboardController extends Controller
{
  public function getStats(Request $request)
{
    /** @var \App\Models\User $user */
    $user = auth()->user();

    if (!$user) {
        return response()->json(['success' => true, 'data' => []]);
    }

    // bảng users sử dụng cột `is_admin` để phân biệt role (0=candidate,1=recruiter,2=admin)
    // do đó không cần dùng cột 'type' như trước kia

    if ($user->isCandidate()) {
        $stats = [
            'applications' => Application::where('candidate_id', $user->id)->count(),
            'interviews'   => Application::where('candidate_id', $user->id)
                                ->where('status', Application::STATUS_INTERVIEW)->count(),
            'accepted'     => Application::where('candidate_id', $user->id)
                                ->where('status', Application::STATUS_ACCEPTED)->count(),
            'cv_count'     => CvFile::where('candidate_id', $user->id)->count()
        ];
    } elseif ($user->isRecruiter()) {
        $stats = [
            'job_posts'          => JobPost::where('recruiter_id', $user->id)->count(),
            'active_jobs'        => JobPost::where('recruiter_id', $user->id)->active()->count(),
            'total_applications' => JobPost::where('recruiter_id', $user->id)->sum('application_count'),
            'pending_reviews'    => Application::whereHas('jobPost', function ($q) use ($user) {
                                        $q->where('recruiter_id', $user->id);
                                    })->where('status', Application::STATUS_PENDING)->count()
        ];
    } elseif ($user->isAdmin()) {
        // Thống kê cho admin
        $stats = [
            'totalJobs'       => JobPost::count(),
            'totalCompanies'  => 0, // Nếu có model Company thì có thể đếm ở đây
            'totalCandidates' => User::candidates()->count(),
            'totalRecruiters' => User::recruiters()->count(),
            'pendingJobs'     => JobPost::where('status', 'pending')->count(),
            // đếm phỏng vấn trong ngày hiện tại
            'interviewsToday' => Interview::whereDate('scheduled_at', now()->toDateString())->count(),
            'jobsByStatus'    => [
                'published' => JobPost::where('status', 'published')->count(),
                'pending'   => JobPost::where('status', 'pending')->count(),
                'draft'     => JobPost::where('status', 'draft')->count(),
                'rejected'  => JobPost::where('status', 'rejected')->count(),
                'expired'   => JobPost::where('status', 'expired')->count(),
            ],
            'recentActivities' => []
        ];
    } else {
        $stats = [];
    }

    return response()->json([
        'success' => true,
        'data' => $stats
    ]);
}
}