<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use App\Models\JobPost;
use App\Models\CvFile;
use App\Models\User;
use Illuminate\Support\Facades\Http;
use Spatie\PdfToText\Pdf;
use Smalot\PdfParser\Parser;

class AIController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth:sanctum');
    }

    // AI gợi ý công việc cho ứng viên
    public function suggestJobs(Request $request)
    {
        $user = Auth::user();
        
        if (!$user->isCandidate()) {
            return response()->json([
                'successful' => false,
                'message' => 'Chỉ ứng viên mới có thể sử dụng tính năng này'
            ], 403);
        }

        // Lấy CV active của ứng viên
        $cvFile = CvFile::where('candidate_id', $user->id)
            ->where('is_active', true)
            ->orderBy('created_at', 'desc')
            ->first();

        if (!$cvFile) {
            return response()->json([
                'successful' => false,
                'message' => 'Vui lòng upload CV để sử dụng tính năng AI'
            ], 400);
        }

        // Parse CV để lấy thông tin
        $cvData = $this->parseCV($cvFile);
        
        // Tìm công việc phù hợp
        $suggestedJobs = $this->findMatchingJobs($cvData, $user);

        return response()->json([
            'successful' => true,
            'data' => $suggestedJobs
        ]);
    }

    // AI lọc CV cho nhà tuyển dụng
    public function filterCVs(Request $request, $jobPostId)
    {
        $user = Auth::user();
        $jobPost = JobPost::findOrFail($jobPostId);

        if ($jobPost->recruiter_id !== $user->id) {
            return response()->json([
                'successful' => false,
                'message' => 'Không có quyền truy cập'
            ], 403);
        }

        $applications = Application::with(['candidate', 'cvFile'])
            ->where('job_post_id', $jobPostId)
            ->where('status', 'pending');

        // optional threshold filter
        if ($request->has('threshold') && is_numeric($request->threshold)) {
            $th = floatval($request->threshold);
            $applications->whereHas('aiAnalysis', function($q) use ($th) {
                $q->where('match_score', '>=', $th);
            });
        }

        $applications = $applications->get();

        // Phân tích và sắp xếp CV theo độ phù hợp
        $filteredApplications = $this->rankApplications($applications, $jobPost);

        return response()->json([
            'successful' => true,
            'data' => $filteredApplications
        ]);
    }

    private function parseCV($cvFile)
    {
        $filePath = storage_path('app/public/' . $cvFile->file_path);
        
        try {
            // Sử dụng thư viện để parse PDF
            if (pathinfo($filePath, PATHINFO_EXTENSION) === 'pdf') {
                $parser = new Parser();
                $pdf = $parser->parseFile($filePath);
                $text = $pdf->getText();
                
                // Parse thông tin từ CV
                $data = $this->extractCVInfo($text);
                
                // Lưu parsed data vào database
                $cvFile->update(['parsed_data' => $data]);
                
                return $data;
            }
        } catch (\Exception $e) {
            \Log::error('CV parsing error: ' . $e->getMessage());
        }

        return null;
    }

    private function extractCVInfo($text)
    {
        // Đơn giản: trích xuất các từ khóa
        $keywords = $this->extractKeywords($text);
        
        return [
            'skills' => $keywords['skills'],
            'experience' => $keywords['experience'],
            'education' => $keywords['education'],
            'raw_text' => $text
        ];
    }

    private function extractKeywords($text)
    {
        // Danh sách từ khóa kỹ năng phổ biến
        $commonSkills = ['PHP', 'Laravel', 'JavaScript', 'React', 'Vue', 'MySQL', 'MongoDB', 'AWS', 'Docker'];
        
        $skills = [];
        foreach ($commonSkills as $skill) {
            if (stripos($text, $skill) !== false) {
                $skills[] = $skill;
            }
        }
        
        // Tìm năm kinh nghiệm
        preg_match_all('/\b(\d+)\s*(năm|year)/i', $text, $matches);
        $experience = !empty($matches[1]) ? max($matches[1]) : 0;
        
        return [
            'skills' => $skills,
            'experience' => $experience,
            'education' => [] // Có thể thêm logic extract education
        ];
    }

    private function findMatchingJobs($cvData, $user)
    {
        if (!$cvData) {
            return collect([]);
        }

        $query = JobPost::published()->active();
        
        // Tìm kiếm theo kỹ năng
        if (!empty($cvData['skills'])) {
            foreach ($cvData['skills'] as $skill) {
                $query->orWhere('requirements', 'LIKE', "%{$skill}%")
                      ->orWhere('description', 'LIKE', "%{$skill}%");
            }
        }
        
        // Filter theo kinh nghiệm
        $experienceLevel = $this->determineExperienceLevel($cvData['experience']);
        if ($experienceLevel) {
            $query->where('experience_level', $experienceLevel);
        }
        
        return $query->orderBy('created_at', 'desc')
                     ->limit(20)
                     ->get()
                     ->map(function ($job) use ($cvData) {
                         $job->match_percentage = $this->calculateMatchPercentage($job, $cvData);
                         return $job;
                     })
                     ->sortByDesc('match_percentage')
                     ->values();
    }

    private function calculateMatchPercentage($job, $cvData)
    {
        $score = 0;
        
        // Kiểm tra kỹ năng
        $jobText = strtolower($job->requirements . ' ' . $job->description);
        $matchedSkills = 0;
        
        foreach ($cvData['skills'] as $skill) {
            if (stripos($jobText, strtolower($skill)) !== false) {
                $matchedSkills++;
            }
        }
        
        if (!empty($cvData['skills'])) {
            $score += ($matchedSkills / count($cvData['skills'])) * 40;
        }
        
        // Kiểm tra kinh nghiệm
        $requiredExp = $this->getExperienceFromLevel($job->experience_level);
        if ($cvData['experience'] >= $requiredExp) {
            $score += 30;
        }
        
        // Kiểm tra location (nếu có)
        if ($job->location && stripos($job->location, 'Hà Nội') !== false) {
            $score += 10;
        }
        
        return min(100, $score);
    }

    private function determineExperienceLevel($years)
    {
        if ($years >= 5) return 'senior';
        if ($years >= 3) return 'middle';
        if ($years >= 1) return 'junior';
        if ($years >= 0.5) return 'fresher';
        return 'intern';
    }

    private function getExperienceFromLevel($level)
    {
        switch ($level) {
            case 'senior': return 5;
            case 'middle': return 3;
            case 'junior': return 1;
            case 'fresher': return 0.5;
            case 'intern': return 0;
            default: return 0;
        }
    }

    private function rankApplications($applications, $jobPost)
    {
        $jobRequirements = strtolower($jobPost->requirements);
        
        return $applications->map(function ($application) use ($jobRequirements) {
            $cvData = $application->cvFile->parsed_data ?? [];
            
            if (empty($cvData)) {
                $application->match_score = 0;
                return $application;
            }
            
            // Tính điểm match
            $score = 0;
            $matchedKeywords = 0;
            
            // Kiểm tra từ khóa trong requirements
            $keywords = $this->extractKeywordsFromJob($jobRequirements);
            foreach ($keywords as $keyword) {
                if (stripos($cvData['raw_text'] ?? '', $keyword) !== false) {
                    $matchedKeywords++;
                }
            }
            
            if (!empty($keywords)) {
                $score += ($matchedKeywords / count($keywords)) * 70;
            }
            
            // Kiểm tra kinh nghiệm
            $requiredExp = $this->getExperienceFromLevel($jobPost->experience_level);
            if (($cvData['experience'] ?? 0) >= $requiredExp) {
                $score += 30;
            }
            
            $application->match_score = min(100, $score);
            $application->match_percentage = round($score);
            
            return $application;
        })->sortByDesc('match_score')->values();
    }

    private function extractKeywordsFromJob($text)
    {
        // Danh sách từ khóa kỹ năng phổ biến
        $commonSkills = ['php', 'laravel', 'javascript', 'react', 'vue', 'mysql', 'mongodb', 'aws', 'docker'];
        $found = [];
        
        foreach ($commonSkills as $skill) {
            if (stripos($text, $skill) !== false) {
                $found[] = $skill;
            }
        }
        
        return array_unique($found);
    }
}