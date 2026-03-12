<?php

namespace App\Http\Controllers;

use App\Models\CvFile;
use App\Models\Application;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CvFileController extends Controller
{
    /**
     * Get all CV files for the authenticated candidate
     */
    public function index()
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        
        if (!$user->isCandidate()) {
            return $this->errorResponse('Only candidates can view CV files', null, 403);
        }

        $cvFiles = CvFile::where('candidate_id', $user->id)
            ->orderBy('created_at', 'desc')
            ->get();

        return $this->successResponse($cvFiles, 'CV files retrieved successfully');
    }

    /**
     * Upload a new CV file
     */
    public function upload(Request $request)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        
        if (!$user->isCandidate()) {
            return $this->errorResponse('Only candidates can upload CV files', null, 403);
        }

        // Check CV files limit (max 10 per candidate)
        $cvFileCount = CvFile::where('candidate_id', $user->id)->count();
        if ($cvFileCount >= 10) {
            return $this->errorResponse('Bạn đã đạt giới hạn 10 CV files. Vui lòng xóa một số CV cũ trước khi tải lên CV mới.', null, 400);
        }

        $validator = Validator::make($request->all(), [
            'cv_file' => 'required|file|mimes:pdf,doc,docx|max:5120',
            'set_as_active' => 'sometimes|in:true,false,1,0,on,off,yes,no'
        ]);

        if ($validator->fails()) {
            return $this->errorResponse('Validation failed', $validator->errors(), 422);
        }

        try {
            $file = $request->file('cv_file');
            $originalName = $file->getClientOriginalName();
            $fileName = time() . '_' . preg_replace('/[^A-Za-z0-9\.]/', '_', $originalName);
            $path = $file->store('cv_files', 'public');

            // Xử lý giá trị set_as_active
            $setAsActive = filter_var($request->input('set_as_active', true), FILTER_VALIDATE_BOOLEAN);

            $cvFile = CvFile::create([
                'candidate_id' => $user->id,
                'file_name' => $originalName,
                'storage_name' => $fileName,
                'file_path' => $path,
                'file_type' => $file->getClientMimeType(),
                'file_size' => $file->getSize(),
                'is_active' => $setAsActive
            ]);

            // If set as active, deactivate other CVs
            if ($cvFile->is_active) {
                CvFile::where('candidate_id', $user->id)
                    ->where('id', '!=', $cvFile->id)
                    ->update(['is_active' => false]);
            }

            return $this->successResponse($cvFile, 'CV uploaded successfully', 201);
            
        } catch (\Exception $e) {
            Log::error('CV upload failed: ' . $e->getMessage());
            return $this->errorResponse('Failed to upload CV', null, 500);
        }
    }

    /**
     * Set a CV file as active (default)
     */
    public function setActive($id)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        
        if (!$user->isCandidate()) {
            return $this->errorResponse('Only candidates can set active CV', null, 403);
        }

        try {
            $cvFile = CvFile::where('candidate_id', $user->id)
                ->where('id', $id)
                ->firstOrFail();

            // Use policy to authorize
            if (!$user->can('setActive', $cvFile)) {
                return $this->errorResponse('You do not have permission to set this CV as active', null, 403);
            }

            // Deactivate all CVs for this candidate
            CvFile::where('candidate_id', $user->id)
                ->update(['is_active' => false]);

            // Activate selected CV
            $cvFile->update(['is_active' => true]);

            return $this->successResponse($cvFile, 'CV set as active successfully');
            
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return $this->errorResponse('CV file not found', null, 404);
        } catch (\Exception $e) {
            Log::error('Set active CV failed: ' . $e->getMessage());
            return $this->errorResponse('Failed to set active CV', null, 500);
        }
    }

    /**
     * Delete a CV file
     */
    public function destroy($id)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        
        if (!$user->isCandidate()) {
            return $this->errorResponse('Only candidates can delete CV files', null, 403);
        }

        try {
            $cvFile = CvFile::where('candidate_id', $user->id)
                ->where('id', $id)
                ->firstOrFail();

            // Use policy to authorize
            if (!$user->can('delete', $cvFile)) {
                return $this->errorResponse('You do not have permission to delete this CV', null, 403);
            }

            // Check if CV is used in applications
            if ($cvFile->applications()->count() > 0) {
                return $this->errorResponse('Cannot delete CV used in applications', null, 400);
            }

            // Check if this is the only CV
            $cvCount = CvFile::where('candidate_id', $user->id)->count();
            if ($cvCount === 1) {
                return $this->errorResponse('Cannot delete the only CV file', null, 400);
            }

            // Delete file from storage
            if (Storage::disk('public')->exists($cvFile->file_path)) {
                Storage::disk('public')->delete($cvFile->file_path);
            }

            $cvFile->delete();

            // If deleted CV was active, set another CV as active
            if ($cvFile->is_active) {
                $newActive = CvFile::where('candidate_id', $user->id)
                    ->orderBy('created_at', 'desc')
                    ->first();
                
                if ($newActive) {
                    $newActive->update(['is_active' => true]);
                }
            }

            return $this->successResponse(null, 'CV deleted successfully');
            
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return $this->errorResponse('CV file not found', null, 404);
        } catch (\Exception $e) {
            Log::error('Delete CV failed: ' . $e->getMessage());
            return $this->errorResponse('Failed to delete CV', null, 500);
        }
    }

    /**
     * Parse CV using AI
     */
    public function parseCv($id)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        
        if (!$user->isCandidate()) {
            return $this->errorResponse('Only candidates can parse CV files', null, 403);
        }

        try {
            $cvFile = CvFile::where('candidate_id', $user->id)
                ->where('id', $id)
                ->firstOrFail();

            // Use policy to authorize
            if (!$user->can('parse', $cvFile)) {
                return $this->errorResponse('You do not have permission to parse this CV', null, 403);
            }

            // Check if file exists
            if (!Storage::disk('public')->exists($cvFile->file_path)) {
                return $this->errorResponse('CV file not found on server', null, 404);
            }

            // Get file content
            $filePath = storage_path('app/public/' . $cvFile->file_path);
            $fileContent = file_get_contents($filePath);
            $base64Content = base64_encode($fileContent);

            // Call AI service to parse CV
            // Note: You need to implement your AI parsing service here
            $parsedData = $this->callAIParsingService($cvFile, $base64Content);

            if (!$parsedData) {
                Log::error('CV parsing returned no data for file: ' . $cvFile->id);
                return $this->errorResponse('Không thể phân tích CV. Vui lòng kiểm tra định dạng file hoặc thử lại sau', null, 500);
            }

            // Update CV file with parsed data
            $cvFile->update([
                'parsed_data' => json_encode($parsedData),
                'skills' => $parsedData['skills'] ?? null,
                'experience_years' => $parsedData['experience_years'] ?? null,
                'education' => isset($parsedData['education']) ? json_encode($parsedData['education']) : null,
                'languages' => isset($parsedData['languages']) ? json_encode($parsedData['languages']) : null,
            ]);

            return $this->successResponse($parsedData, 'CV parsed successfully');
            
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return $this->errorResponse('CV file not found', null, 404);
        } catch (\Exception $e) {
            Log::error('Parse CV failed: ' . $e->getMessage());
            return $this->errorResponse('Failed to parse CV', null, 500);
        }
    }

    /**
     * View CV inline (for both candidates and recruiters)
     */
    public function view($id)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        
        try {
            $cvFile = CvFile::findOrFail($id);
            $canAccess = false;

            // Check permission based on user role
            if ($user->isCandidate()) {
                // Candidate can only view their own CV
                $canAccess = $cvFile->candidate_id === $user->id;
            } elseif ($user->isRecruiter() || $user->isAdmin()) {
                // Recruiter can view CVs from applications to their job posts
                $canAccess = Application::where('cv_file_id', $cvFile->id)
                    ->whereHas('jobPost', function ($query) use ($user) {
                        if ($user->isRecruiter()) {
                            $query->where('recruiter_id', $user->id);
                        }
                        // Admin can view all
                    })
                    ->exists();
            }

            if (!$canAccess) {
                return $this->errorResponse('You do not have permission to view this CV', null, 403);
            }

            $filePath = storage_path('app/public/' . $cvFile->file_path);
            
            if (!file_exists($filePath)) {
                Log::error('CV file not found: ' . $filePath);
                return $this->errorResponse('CV file not found on server', null, 404);
            }

            $mimeType = $this->getMimeType($cvFile->file_path);

            return response()->file($filePath, [
                'Content-Type' => $mimeType,
                'Content-Disposition' => 'inline; filename="' . $cvFile->file_name . '"',
            ]);
            
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return $this->errorResponse('CV file not found', null, 404);
        } catch (\Exception $e) {
            Log::error('View CV failed: ' . $e->getMessage());
            return $this->errorResponse('Failed to view CV', null, 500);
        }
    }

    /**
     * Download CV file (for both candidates and recruiters)
     */
    public function download($id): StreamedResponse
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        
        try {
            $cvFile = CvFile::findOrFail($id);
            $canAccess = false;

            // Check permission based on user role
            if ($user->isCandidate()) {
                // Candidate can only download their own CV
                $canAccess = $cvFile->candidate_id === $user->id;
            } elseif ($user->isRecruiter() || $user->isAdmin()) {
                // Recruiter can download CVs from applications to their job posts
                $canAccess = Application::where('cv_file_id', $cvFile->id)
                    ->whereHas('jobPost', function ($query) use ($user) {
                        if ($user->isRecruiter()) {
                            $query->where('recruiter_id', $user->id);
                        }
                        // Admin can download all
                    })
                    ->exists();
            }

            if (!$canAccess) {
                abort(403, 'You do not have permission to download this CV');
            }

            $filePath = storage_path('app/public/' . $cvFile->file_path);
            
            if (!file_exists($filePath)) {
                Log::error('CV file not found for download: ' . $filePath);
                abort(404, 'CV file not found on server');
            }

            $mimeType = $this->getMimeType($cvFile->file_path);

            return response()->streamDownload(function () use ($filePath) {
                readfile($filePath);
            }, $cvFile->file_name, [
                'Content-Type' => $mimeType,
            ]);
            
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            abort(404, 'CV file not found');
        } catch (\Exception $e) {
            Log::error('Download CV failed: ' . $e->getMessage());
            abort(500, 'Failed to download CV');
        }
    }

    /**
     * Get CV information (without file content)
     */
    public function show($id)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        
        try {
            $cvFile = CvFile::findOrFail($id);
            $canAccess = false;

            // Check permission based on user role
            if ($user->isCandidate()) {
                // Candidate can only view their own CV info
                $canAccess = $cvFile->candidate_id === $user->id;
            } elseif ($user->isRecruiter() || $user->isAdmin()) {
                // Recruiter can view CV info from applications to their job posts
                $canAccess = Application::where('cv_file_id', $cvFile->id)
                    ->whereHas('jobPost', function ($query) use ($user) {
                        if ($user->isRecruiter()) {
                            $query->where('recruiter_id', $user->id);
                        }
                    })
                    ->exists();
            }

            if (!$canAccess) {
                return $this->errorResponse('You do not have permission to view this CV information', null, 403);
            }

            return $this->successResponse($cvFile, 'CV information retrieved successfully');
            
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return $this->errorResponse('CV file not found', null, 404);
        } catch (\Exception $e) {
            Log::error('Get CV info failed: ' . $e->getMessage());
            return $this->errorResponse('Failed to retrieve CV information', null, 500);
        }
    }

    /**
     * Get active CV for the authenticated candidate
     */
    public function getActive()
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        
        if (!$user->isCandidate()) {
            return $this->errorResponse('Only candidates can get active CV', null, 403);
        }

        try {
            $cvFile = CvFile::where('candidate_id', $user->id)
                ->where('is_active', true)
                ->first();

            if (!$cvFile) {
                return $this->errorResponse('No active CV found', null, 404);
            }

            return $this->successResponse($cvFile, 'Active CV retrieved successfully');
            
        } catch (\Exception $e) {
            Log::error('Get active CV failed: ' . $e->getMessage());
            return $this->errorResponse('Failed to retrieve active CV', null, 500);
        }
    }

    /**
     * Update CV file information (name, etc.)
     */
    public function update(Request $request, $id)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        
        if (!$user->isCandidate()) {
            return $this->errorResponse('Only candidates can update CV files', null, 403);
        }

        $validator = Validator::make($request->all(), [
            'file_name' => 'sometimes|string|max:255',
        ]);

        if ($validator->fails()) {
            return $this->errorResponse('Validation failed', $validator->errors(), 422);
        }

        try {
            $cvFile = CvFile::where('candidate_id', $user->id)
                ->where('id', $id)
                ->firstOrFail();

            // Use policy to authorize
            if (!$user->can('update', $cvFile)) {
                return $this->errorResponse('You do not have permission to update this CV', null, 403);
            }

            $cvFile->update($request->only(['file_name']));

            return $this->successResponse($cvFile, 'CV updated successfully');
            
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return $this->errorResponse('CV file not found', null, 404);
        } catch (\Exception $e) {
            Log::error('Update CV failed: ' . $e->getMessage());
            return $this->errorResponse('Failed to update CV', null, 500);
        }
    }

    /**
     * Get statistics for CV files
     */
    public function stats()
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        
        if (!$user->isCandidate()) {
            return $this->errorResponse('Only candidates can view CV statistics', null, 403);
        }

        try {
            $totalCVs = CvFile::where('candidate_id', $user->id)->count();
            $activeCV = CvFile::where('candidate_id', $user->id)
                ->where('is_active', true)
                ->first();
            
            $totalSize = CvFile::where('candidate_id', $user->id)
                ->sum('file_size');

            $stats = [
                'total_cvs' => $totalCVs,
                'active_cv' => $activeCV ? $activeCV->file_name : null,
                'total_size' => $totalSize,
                'parsed_cvs' => CvFile::where('candidate_id', $user->id)
                    ->whereNotNull('parsed_data')
                    ->count(),
            ];

            return $this->successResponse($stats, 'CV statistics retrieved successfully');
            
        } catch (\Exception $e) {
            Log::error('Get CV stats failed: ' . $e->getMessage());
            return $this->errorResponse('Failed to retrieve CV statistics', null, 500);
        }
    }

    /**
     * Helper method to determine MIME type based on file extension
     */
    private function getMimeType(string $filePath): string
    {
        $extension = strtolower(pathinfo($filePath, PATHINFO_EXTENSION));
        
        $mimeTypes = [
            'pdf' => 'application/pdf',
            'doc' => 'application/msword',
            'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        ];

        return $mimeTypes[$extension] ?? 'application/octet-stream';
    }

    /**
     * Helper method to call AI parsing service (to be implemented)
     */
    private function callAIParsingService(CvFile $cvFile, string $base64Content): ?array
    {
        // TODO: Implement your AI parsing service
        // This is a placeholder implementation
        
        try {
            // Example: Call external AI API
            // $response = Http::post('https://ai-service.com/parse-cv', [
            //     'file_content' => $base64Content,
            //     'file_type' => $cvFile->file_type,
            // ]);
            
            // if ($response->successful()) {
            //     return $response->json();
            // }
            
            // For now, return dummy data for testing
            return [
                'skills' => ['PHP', 'Laravel', 'JavaScript', 'React', 'MySQL'],
                'experience_years' => 3,
                'education' => [
                    ['degree' => 'Bachelor of Computer Science', 'school' => 'Example University', 'year' => 2020]
                ],
                'languages' => [
                    ['language' => 'English', 'proficiency' => 'Fluent'],
                    ['language' => 'Vietnamese', 'proficiency' => 'Native']
                ],
                'summary' => 'Experienced software developer with 3 years in web development.',
            ];
            
        } catch (\Exception $e) {
            Log::error('AI parsing failed: ' . $e->getMessage());
            return null;
        }
    }

    
    
}