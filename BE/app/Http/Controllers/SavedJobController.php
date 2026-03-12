<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use App\Models\SavedJob;
use App\Models\JobPost;

class SavedJobController extends Controller
{
    /**
     * Lấy danh sách công việc đã lưu của candidate hiện tại
     */
    public function index(Request $request)
    {
        try {
               /** @var \App\Models\User $user */
            $user = Auth::user();
            
            if (!$user->isCandidate()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Chỉ ứng viên mới có thể truy cập tính năng này'
                ], 403);
            }
            
            // Lấy danh sách saved jobs với thông tin job post
            $savedJobs = SavedJob::with(['jobPost', 'jobPost.recruiter', 'jobPost.department'])
                ->where('candidate_id', $user->id)
                ->orderBy('created_at', 'desc')
                ->paginate($request->get('per_page', 10));
            
            return response()->json([
                'success' => true,
                'message' => 'Lấy danh sách công việc đã lưu thành công',
                'data' => $savedJobs
            ]);
            
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi lấy danh sách công việc đã lưu: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Lưu một công việc
     */
    public function store(Request $request)
    {
        try {
            $request->validate([
                'job_post_id' => 'required|exists:job_posts,id'
            ]);
               /** @var \App\Models\User $user */
            $user = Auth::user();
            
            if (!$user->isCandidate()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Chỉ ứng viên mới có thể lưu công việc'
                ], 403);
            }
            
            // Kiểm tra xem job có tồn tại không
            $job = JobPost::find($request->job_post_id);
            if (!$job) {
                return response()->json([
                    'success' => false,
                    'message' => 'Công việc không tồn tại'
                ], 404);
            }

            // Kiểm tra job post status
            if ($job->status !== 'published') {
                return response()->json([
                    'success' => false,
                    'message' => 'Không thể lưu công việc chưa được công bố'
                ], 400);
            }

            // Kiểm tra deadline
            if ($job->deadline && now()->greaterThan($job->deadline)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Không thể lưu công việc đã hết hạn ứng tuyển'
                ], 400);
            }
            
            // Kiểm tra xem đã lưu chưa
            $existing = SavedJob::where('candidate_id', $user->id)
                ->where('job_post_id', $request->job_post_id)
                ->first();
                
            if ($existing) {
                return response()->json([
                    'success' => false,
                    'message' => 'Bạn đã lưu công việc này rồi'
                ], 400);
            }
            
            // Tạo saved job
            $savedJob = SavedJob::create([
                'candidate_id' => $user->id,
                'job_post_id' => $request->job_post_id
            ]);
            
            // Load thông tin job
            $savedJob->load(['jobPost', 'jobPost.recruiter']);
            
            return response()->json([
                'success' => true,
                'message' => 'Đã lưu công việc thành công',
                'data' => $savedJob
            ]);
            
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi lưu công việc: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Xóa công việc đã lưu
     */
    public function destroy($id)
    {
        try {
               /** @var \App\Models\User $user */
            $user = Auth::user();
            
            if (!$user->isCandidate()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Chỉ ứng viên mới có thể xóa công việc đã lưu'
                ], 403);
            }
            
            // Tìm saved job
            $savedJob = SavedJob::where('candidate_id', $user->id)
                ->where('id', $id)
                ->first();
                
            if (!$savedJob) {
                return response()->json([
                    'success' => false,
                    'message' => 'Không tìm thấy công việc đã lưu'
                ], 404);
            }
            
            // Xóa saved job
            $savedJob->delete();
            
            return response()->json([
                'success' => true,
                'message' => 'Đã xóa công việc khỏi danh sách đã lưu'
            ]);
            
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi xóa công việc đã lưu: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Kiểm tra xem đã lưu công việc chưa
     */
    public function checkIfSaved($jobPostId)
    {
        try {
               /** @var \App\Models\User $user */
            $user = Auth::user();
            
            if (!$user->isCandidate()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Chỉ ứng viên mới có thể kiểm tra'
                ], 403);
            }
            
            $isSaved = SavedJob::where('candidate_id', $user->id)
                ->where('job_post_id', $jobPostId)
                ->exists();
            
            return response()->json([
                'success' => true,
                'message' => 'Kiểm tra thành công',
                'data' => ['is_saved' => $isSaved]
            ]);
            
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi kiểm tra: ' . $e->getMessage()
            ], 500);
        }
    }
}