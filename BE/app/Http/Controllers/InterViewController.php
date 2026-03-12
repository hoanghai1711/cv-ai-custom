<?php

namespace App\Http\Controllers;

use App\Models\Interview;
use App\Models\Application;
use App\Notifications\InterviewScheduledNotification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;

class InterviewController extends Controller
{
    /**
     * Get interviews for candidate
     */
    public function indexForCandidate(Request $request)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        
        if (!$user->isCandidate()) {
            return $this->errorResponse('Only candidates can view interviews', null, 403);
        }

        try {
            $query = Interview::with([
                'application.jobPost.recruiter',
                'application.jobPost.department',
                'interviewer'
            ])
            ->whereHas('application', function ($q) use ($user) {
                $q->where('candidate_id', $user->id);
            });

            // Filter by status
            if ($request->has('status')) {
                $status = $request->get('status');
                if ($status === 'upcoming') {
                    $query->upcoming();
                } elseif ($status === 'past') {
                    $query->past();
                } elseif ($status === 'scheduled') {
                    $query->scheduled();
                } elseif ($status === 'completed') {
                    $query->where('status', Interview::STATUS_COMPLETED);
                } elseif ($status === 'cancelled') {
                    $query->where('status', Interview::STATUS_CANCELLED);
                }
            }

            // Filter by response
            if ($request->has('response')) {
                $response = $request->get('response');
                $query->where('candidate_response', $response);
            }

            // Sort by scheduled_at
            $query->orderBy('scheduled_at', $request->get('sort', 'asc'));

            // Pagination
            $perPage = $request->get('per_page', 20);
            $interviews = $query->paginate($perPage);

            return $this->successResponse($interviews, 'Interviews retrieved successfully');
            
        } catch (\Exception $e) {
            Log::error('Get candidate interviews failed: ' . $e->getMessage());
            return $this->errorResponse('Failed to retrieve interviews', null, 500);
        }
    }

    /**
     * Get interviews for recruiter
     */
    public function indexForRecruiter(Request $request)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        
        if (!$user->isRecruiter()) {
            return $this->errorResponse('Only recruiters can view interviews', null, 403);
        }

        try {
            $query = Interview::with([
                'application.candidate',
                'application.jobPost',
                'application.cvFile',
                'interviewer'
            ])
            ->whereHas('application.jobPost', function ($q) use ($user) {
                $q->where('recruiter_id', $user->id);
            });

            // Filter by status
            if ($request->has('status')) {
                $status = $request->get('status');
                if ($status === 'upcoming') {
                    $query->upcoming();
                } elseif ($status === 'past') {
                    $query->past();
                } elseif ($status === 'scheduled') {
                    $query->scheduled();
                }
            }

            // Filter by date range
            if ($request->has('start_date') && $request->has('end_date')) {
                $startDate = Carbon::parse($request->get('start_date'));
                $endDate = Carbon::parse($request->get('end_date'));
                $query->whereBetween('scheduled_at', [$startDate, $endDate]);
            }

            // Filter by candidate
            if ($request->has('candidate_id')) {
                $candidateId = $request->get('candidate_id');
                $query->whereHas('application', function ($q) use ($candidateId) {
                    $q->where('candidate_id', $candidateId);
                });
            }

            // Filter by job post
            if ($request->has('job_post_id')) {
                $jobPostId = $request->get('job_post_id');
                $query->whereHas('application', function ($q) use ($jobPostId) {
                    $q->where('job_post_id', $jobPostId);
                });
            }

            // Sort by scheduled_at
            $query->orderBy('scheduled_at', $request->get('sort', 'asc'));

            // Pagination
            $perPage = $request->get('per_page', 20);
            $interviews = $query->paginate($perPage);

            return $this->successResponse($interviews, 'Interviews retrieved successfully');
            
        } catch (\Exception $e) {
            Log::error('Get recruiter interviews failed: ' . $e->getMessage());
            return $this->errorResponse('Failed to retrieve interviews', null, 500);
        }
    }

    /**
     * Get interview details
     */
    public function show($id)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        
        try {
            $interview = Interview::with([
                'application.jobPost.recruiter',
                'application.jobPost.department',
                'application.candidate',
                'application.cvFile',
                'interviewer',
                'rescheduledFrom',
                'rescheduledTo'
            ])->findOrFail($id);

            // Check permission
            $canView = false;
            if ($user->isCandidate()) {
                $canView = $interview->application->candidate_id === $user->id;
            } elseif ($user->isRecruiter()) {
                $canView = $interview->application->jobPost->recruiter_id === $user->id;
            } elseif ($user->isAdmin()) {
                $canView = true;
            }

            if (!$canView) {
                return $this->errorResponse('You do not have permission to view this interview', null, 403);
            }

            return $this->successResponse($interview, 'Interview retrieved successfully');
            
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return $this->errorResponse('Interview not found', null, 404);
        } catch (\Exception $e) {
            Log::error('Get interview failed: ' . $e->getMessage());
            return $this->errorResponse('Failed to retrieve interview', null, 500);
        }
    }

    /**
     * Schedule a new interview
     */
    public function store(Request $request)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        
        if (!$user->isRecruiter()) {
            return $this->errorResponse('Only recruiters can schedule interviews', null, 403);
        }

        $validator = Validator::make($request->all(), [
            'application_id' => 'required|exists:applications,id',
            'scheduled_at' => 'required|date|after:now',
            'interview_type' => 'required|in:online,offline',
            'duration_minutes' => 'sometimes|integer|min:15|max:240',
            'location' => 'required_if:interview_type,offline|string|max:500',
            'meeting_link' => 'required_if:interview_type,online|url|max:500',
            'notes' => 'sometimes|string|max:1000',
            'interviewer_id' => 'sometimes|exists:users,id',
        ]);

        if ($validator->fails()) {
            return $this->errorResponse('Validation failed', $validator->errors(), 422);
        }

        try {
            DB::beginTransaction();

            // Check if application belongs to recruiter
            $application = Application::with('jobPost')->findOrFail($request->application_id);
            if ($application->jobPost->recruiter_id !== $user->id) {
                return $this->errorResponse('You can only schedule interviews for your job posts', null, 403);
            }

            // Check if application status allows scheduling
            if (!in_array($application->status, ['pending', 'under_review'])) {
                return $this->errorResponse('Không thể lên lịch phỏng vấn cho ứng viên với trạng thái này', null, 400);
            }

            // Check if interview already exists
            $existingInterview = Interview::where('application_id', $request->application_id)
                ->whereIn('status', [Interview::STATUS_SCHEDULED, Interview::STATUS_RESCHEDULED])
                ->first();

            if ($existingInterview) {
                return $this->errorResponse('Đã có lịch phỏng vấn cho ứng viên này', null, 400);
            }

            // Check if time slot conflicts with other interviews
            $scheduledAt = Carbon::parse($request->scheduled_at);
            $endTime = $scheduledAt->copy()->addMinutes($request->duration_minutes ?? 60);
            
            $conflictingInterview = Interview::where('interviewer_id', $request->interviewer_id ?? $user->id)
                ->where('status', '!=', Interview::STATUS_CANCELLED)
                ->where('scheduled_at', '<', $endTime)
                ->whereRaw('DATE_ADD(scheduled_at, INTERVAL duration_minutes MINUTE) > ?', [$scheduledAt])
                ->first();

            if ($conflictingInterview) {
                return $this->errorResponse('Người phỏng vấn đã có cuộc phỏng vấn khác trong khoảng thời gian này', null, 400);
            }

            $interview = Interview::create([
                'application_id' => $request->application_id,
                'scheduled_at' => $scheduledAt,
                'interview_type' => $request->interview_type,
                'duration_minutes' => $request->duration_minutes ?? 60,
                'location' => $request->location,
                'meeting_link' => $request->meeting_link,
                'notes' => $request->notes,
                'interviewer_id' => $request->interviewer_id ?? $user->id,
                'status' => Interview::STATUS_SCHEDULED,
                'candidate_response' => Interview::RESPONSE_PENDING,
            ]);

            // Update application status
            $application->update(['status' => 'interview']);

            DB::commit();

            // Send notification to candidate
            try {
                $interview->application->candidate->notify(new InterviewScheduledNotification($interview));
            } catch (\Exception $e) {
                Log::warning('Failed to send interview notification: ' . $e->getMessage());
            }

            return $this->successResponse($interview, 'Interview scheduled successfully', 201);
            
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            DB::rollBack();
            return $this->errorResponse('Application not found', null, 404);
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Schedule interview failed: ' . $e->getMessage());
            return $this->errorResponse('Failed to schedule interview', null, 500);
        }
    }

    /**
     * Update interview
     */
    public function update(Request $request, $id)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        
        if (!$user->isRecruiter()) {
            return $this->errorResponse('Only recruiters can update interviews', null, 403);
        }

        $validator = Validator::make($request->all(), [
            'scheduled_at' => 'sometimes|date|after:now',
            'interview_type' => 'sometimes|in:online,offline',
            'duration_minutes' => 'sometimes|integer|min:15|max:240',
            'location' => 'sometimes|string|max:500',
            'meeting_link' => 'sometimes|url|max:500',
            'notes' => 'sometimes|string|max:1000',
            'interviewer_id' => 'sometimes|exists:users,id',
            'status' => 'sometimes|in:scheduled,completed,cancelled,rescheduled',
            'result' => 'sometimes|in:passed,failed,pending',
            'rating' => 'sometimes|integer|min:1|max:5',
            'feedback' => 'sometimes|string|max:2000',
        ]);

        if ($validator->fails()) {
            return $this->errorResponse('Validation failed', $validator->errors(), 422);
        }

        try {
            DB::beginTransaction();

            $interview = Interview::with('application.jobPost')->findOrFail($id);

            // Check permission
            if ($interview->application->jobPost->recruiter_id !== $user->id) {
                return $this->errorResponse('You can only update interviews for your job posts', null, 403);
            }

            // Store old data for notification
            $oldInterview = $interview->replicate();

            // Update interview
            $interview->update($request->only([
                'scheduled_at', 'interview_type', 'duration_minutes', 'location',
                'meeting_link', 'notes', 'interviewer_id', 'status', 'result',
                'rating', 'feedback'
            ]));

            // If rescheduling, create new interview record
            if ($request->has('scheduled_at') && $request->scheduled_at != $oldInterview->scheduled_at) {
                $rescheduledInterview = $interview->replicate();
                $rescheduledInterview->status = Interview::STATUS_RESCHEDULED;
                $rescheduledInterview->rescheduled_from_id = $interview->id;
                $rescheduledInterview->candidate_response = Interview::RESPONSE_PENDING;
                $rescheduledInterview->save();

                $interview->status = Interview::STATUS_CANCELLED;
                $interview->save();

                $interview = $rescheduledInterview;
            }

            DB::commit();

            // Send notification if schedule changed
            if ($request->has('scheduled_at') && $request->scheduled_at != $oldInterview->scheduled_at) {
                try {
                    $interview->candidate->notify(new InterviewScheduledNotification($interview));
                } catch (\Exception $e) {
                    Log::warning('Failed to send reschedule notification: ' . $e->getMessage());
                    // Don't fail the request, just log the warning
                }
            }

            return $this->successResponse($interview, 'Interview updated successfully');
            
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            DB::rollBack();
            return $this->errorResponse('Interview not found', null, 404);
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Update interview failed: ' . $e->getMessage());
            return $this->errorResponse('Failed to update interview', null, 500);
        }
    }

    /**
     * Delete interview
     */
    public function destroy($id)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        
        if (!$user->isRecruiter()) {
            return $this->errorResponse('Only recruiters can delete interviews', null, 403);
        }

        try {
            DB::beginTransaction();

            $interview = Interview::with('application.jobPost')->findOrFail($id);

            // Check permission
            if ($interview->application->jobPost->recruiter_id !== $user->id) {
                return $this->errorResponse('You can only delete interviews for your job posts', null, 403);
            }

            // Don't allow deletion of completed interviews
            if ($interview->status === Interview::STATUS_COMPLETED) {
                return $this->errorResponse('Cannot delete completed interviews', null, 400);
            }

            // Update application status back to reviewed
            $interview->application->update(['status' => 'reviewed']);

            $interview->delete();

            DB::commit();

            return $this->successResponse(null, 'Interview deleted successfully');
            
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            DB::rollBack();
            return $this->errorResponse('Interview not found', null, 404);
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Delete interview failed: ' . $e->getMessage());
            return $this->errorResponse('Failed to delete interview', null, 500);
        }
    }

    /**
     * Candidate responds to interview invitation
     */
    public function respond(Request $request, $id)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        
        $validator = Validator::make($request->all(), [
            'response' => 'required|in:accepted,rejected,tentative',
            'notes' => 'sometimes|string|max:1000',
        ]);

        if ($validator->fails()) {
            return $this->errorResponse('Validation failed', $validator->errors(), 422);
        }

        try {
            DB::beginTransaction();

            $interview = Interview::with('application')->findOrFail($id);

            // Check permission - candidate can only respond to their own interviews
            if ($interview->application->candidate_id !== $user->id) {
                return $this->errorResponse('You can only respond to your own interviews', null, 403);
            }

            // Check if interview is still upcoming
            if (!$interview->can_respond) {
                return $this->errorResponse('Cannot respond to this interview anymore', null, 400);
            }

            $interview->update([
                'candidate_response' => $request->response,
                'candidate_response_at' => now(),
                'candidate_response_notes' => $request->notes,
            ]);

            // If rejected, cancel the interview
            if ($request->response === Interview::RESPONSE_REJECTED) {
                $interview->update(['status' => Interview::STATUS_CANCELLED]);
            }

            DB::commit();

            // Send notification to recruiter
            // TODO: Implement notification sending

            return $this->successResponse($interview, 'Response recorded successfully');
            
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            DB::rollBack();
            return $this->errorResponse('Interview not found', null, 404);
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Interview response failed: ' . $e->getMessage());
            return $this->errorResponse('Failed to record response', null, 500);
        }
    }

    /**
     * Get upcoming interviews for dashboard
     */
    public function upcoming()
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        
        try {
            if ($user->isCandidate()) {
                $interviews = Interview::with('application.jobPost')
                    ->forCandidate($user->id)
                    ->upcoming()
                    ->orderBy('scheduled_at', 'asc')
                    ->limit(10)
                    ->get();
            } elseif ($user->isRecruiter()) {
                $interviews = Interview::with('application.candidate', 'application.jobPost')
                    ->forRecruiter($user->id)
                    ->upcoming()
                    ->orderBy('scheduled_at', 'asc')
                    ->limit(10)
                    ->get();
            } else {
                return $this->errorResponse('Invalid user role', null, 403);
            }

            return $this->successResponse($interviews, 'Upcoming interviews retrieved successfully');
            
        } catch (\Exception $e) {
            Log::error('Get upcoming interviews failed: ' . $e->getMessage());
            return $this->errorResponse('Failed to retrieve upcoming interviews', null, 500);
        }
    }

    /**
     * Get interview statistics
     */
    public function stats()
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        
        try {
            if ($user->isCandidate()) {
                $total = Interview::forCandidate($user->id)->count();
                $upcoming = Interview::forCandidate($user->id)->upcoming()->count();
                $completed = Interview::forCandidate($user->id)
                    ->where('status', Interview::STATUS_COMPLETED)
                    ->count();
                $pendingResponse = Interview::forCandidate($user->id)
                    ->where('candidate_response', Interview::RESPONSE_PENDING)
                    ->upcoming()
                    ->count();
                    
            } elseif ($user->isRecruiter()) {
                $total = Interview::forRecruiter($user->id)->count();
                $upcoming = Interview::forRecruiter($user->id)->upcoming()->count();
                $completed = Interview::forRecruiter($user->id)
                    ->where('status', Interview::STATUS_COMPLETED)
                    ->count();
                $pendingResponse = Interview::forRecruiter($user->id)
                    ->where('candidate_response', Interview::RESPONSE_PENDING)
                    ->upcoming()
                    ->count();
            } else {
                return $this->errorResponse('Invalid user role', null, 403);
            }

            $stats = [
                'total' => $total,
                'upcoming' => $upcoming,
                'completed' => $completed,
                'pending_response' => $pendingResponse,
                'acceptance_rate' => $total > 0 ? round(($completed / $total) * 100, 2) : 0,
            ];

            return $this->successResponse($stats, 'Interview statistics retrieved successfully');
            
        } catch (\Exception $e) {
            Log::error('Get interview stats failed: ' . $e->getMessage());
            return $this->errorResponse('Failed to retrieve interview statistics', null, 500);
        }
    }

    /**
     * Send interview reminder
     */
    public function sendReminder($id)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        
        if (!$user->isRecruiter()) {
            return $this->errorResponse('Only recruiters can send reminders', null, 403);
        }

        try {
            $interview = Interview::with('application.jobPost')->findOrFail($id);

            // Check permission
            if ($interview->application->jobPost->recruiter_id !== $user->id) {
                return $this->errorResponse('You can only send reminders for your interviews', null, 403);
            }

            // Check if reminder should be sent
            if (!$interview->shouldSendReminder()) {
                return $this->errorResponse('Reminder cannot be sent at this time', null, 400);
            }

            // Send reminder email
            // TODO: Implement email sending
            
            $interview->update(['reminder_sent_at' => now()]);

            return $this->successResponse($interview, 'Reminder sent successfully');
            
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return $this->errorResponse('Interview not found', null, 404);
        } catch (\Exception $e) {
            Log::error('Send reminder failed: ' . $e->getMessage());
            return $this->errorResponse('Failed to send reminder', null, 500);
        }
    }

    /**
     * Common success response
     */
   
}