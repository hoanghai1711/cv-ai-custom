<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Models\CandidateProfile;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Validator;

class CandidateProfileController extends Controller
{
    // Get candidate profile
    public function getProfile(Request $request)
    {
        $user = Auth::user();
        
        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized'
            ], 401);
        }

        // Lấy profile hoặc tạo mới nếu chưa có
        $profile = CandidateProfile::firstOrCreate(
            ['user_id' => $user->id],
            [
                'full_name' => $user->name,
                'phone' => null,
                'address' => null,
                // Các trường mặc định khác
            ]
        );

        // Thêm skills dạng array vào response
        $profileData = $profile->toArray();
        $profileData['skills_array'] = $profile->skills_array;

        return response()->json([
            'success' => true,
            'message' => 'Profile retrieved successfully',
            'data' => $profileData
        ]);
    }

    // Update candidate profile
    public function updateProfile(Request $request)
    {
        $user = Auth::user();
        
        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized'
            ], 401);
        }

        $validator = Validator::make($request->all(), [
            'full_name' => 'nullable|string|max:255',
            'phone' => 'nullable|string|max:20',
            'address' => 'nullable|string|max:500',
            'date_of_birth' => 'nullable|date',
            'gender' => 'nullable|in:male,female,other',
            'education_level' => 'nullable|string|max:100',
            'university' => 'nullable|string|max:255',
            'major' => 'nullable|string|max:255',
            'current_job' => 'nullable|string|max:255',
            'years_of_experience' => 'nullable|integer|min:0|max:50',
            'skills' => 'nullable|string',
            'desired_position' => 'nullable|string|max:255',
            'desired_location' => 'nullable|string|max:255',
            'desired_salary' => 'nullable|numeric|min:0',
            'desired_job_type' => 'nullable|in:fulltime,parttime,contract,internship,remote',
            'experience_level' => 'nullable|in:intern,fresher,junior,middle,senior,manager,director',
            'linkedin_url' => 'nullable|url|max:500',
            'github_url' => 'nullable|url|max:500',
            'portfolio_url' => 'nullable|url|max:500',
            'bio' => 'nullable|string|max:2000',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $profile = CandidateProfile::where('user_id', $user->id)->first();

        if (!$profile) {
            $profile = new CandidateProfile();
            $profile->user_id = $user->id;
        }

        $profile->fill($validator->validated());
        $profile->save();

        return response()->json([
            'success' => true,
            'message' => 'Profile updated successfully',
            'data' => $profile
        ]);
    }

    // Update skills (chỉ update skills)
    public function updateSkills(Request $request)
    {
        $user = Auth::user();
        
        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized'
            ], 401);
        }

        $validator = Validator::make($request->all(), [
            'skills' => 'nullable|string', // Nhận string dạng "HTML,CSS,JavaScript"
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $profile = CandidateProfile::where('user_id', $user->id)->first();

        if (!$profile) {
            $profile = new CandidateProfile();
            $profile->user_id = $user->id;
        }

        $profile->skills = $request->skills;
        $profile->save();

        return response()->json([
            'success' => true,
            'message' => 'Skills updated successfully',
            'data' => [
                'skills' => $profile->skills,
                'skills_array' => $profile->skills_array
            ]
        ]);
    }

    // Get job suggestions based on profile
    public function getProfileBasedJobSuggestions(Request $request)
    {
        $user = Auth::user();
        
        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized'
            ], 401);
        }

        $profile = CandidateProfile::where('user_id', $user->id)->first();
        
        if (!$profile) {
            // Nếu chưa có profile, return jobs mặc định
            return $this->getDefaultJobs($request);
        }

        // Lấy jobs từ JobPostController
        $jobController = new \App\Http\Controllers\JobPostController();
        
        // Build query parameters từ profile
        $request->merge([
            'title' => $profile->desired_position,
            'location' => $profile->desired_location,
            'job_type' => $profile->desired_job_type,
            'experience_level' => $profile->experience_level,
            'skills' => $profile->skills
        ]);

        // Gọi hàm searchJobs đã có
        return $jobController->searchJobs($request);
    }

    private function getDefaultJobs($request)
    {
        // Gọi hàm getRecentJobs hoặc searchJobs mặc định
        $jobController = new \App\Http\Controllers\JobPostController();
        return $jobController->getRecentJobs($request);
    }
}