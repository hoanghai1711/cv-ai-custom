<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Carbon\Carbon;

class Interview extends Model
{
    use HasFactory;

    // loại pv
    const TYPE_ONLINE = 'online';
    const TYPE_OFFLINE = 'offline';
    
    //trạng thái pv
    const STATUS_SCHEDULED = 'scheduled';
    const STATUS_COMPLETED = 'completed';
    const STATUS_CANCELLED = 'cancelled';
    const STATUS_RESCHEDULED = 'rescheduled';
    

    const RESPONSE_PENDING = 'pending';
    const RESPONSE_ACCEPTED = 'accepted';
    const RESPONSE_REJECTED = 'rejected';
    const RESPONSE_TENTATIVE = 'tentative';

    protected $fillable = [
        'application_id',
        'scheduled_at',
        'interview_type',
        'location',
        'meeting_link',
        'notes',
        'duration_minutes',
        'status',
        'candidate_response',
        'candidate_response_at',
        'candidate_response_notes',
        'interviewer_id',
        'interviewer_notes',
        'result',
        'rating',
        'feedback',
        'rescheduled_from_id',
        'reminder_sent_at',
        'follow_up_sent_at',
    ];

    protected $casts = [
        'scheduled_at' => 'datetime',
        'candidate_response_at' => 'datetime',
        'reminder_sent_at' => 'datetime',
        'follow_up_sent_at' => 'datetime',
        'duration_minutes' => 'integer',
        'rating' => 'integer',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];


    public function application()
    {
        return $this->belongsTo(Application::class, 'application_id');
    }

    /**
     * Get the interviewer (recruiter/user).
     */
    public function interviewer()
    {
        return $this->belongsTo(User::class, 'interviewer_id');
    }

    /**
     * Get the original interview if this was rescheduled.
     */
    public function rescheduledFrom()
    {
        return $this->belongsTo(Interview::class, 'rescheduled_from_id');
    }

    /**
     * Get rescheduled interviews.
     */
    public function rescheduledTo()
    {
        return $this->hasMany(Interview::class, 'rescheduled_from_id');
    }

    /**
     * Scope a query to only include upcoming interviews.
     */
    public function scopeUpcoming($query)
    {
        return $query->where('scheduled_at', '>', now())
            ->whereIn('status', [self::STATUS_SCHEDULED, self::STATUS_RESCHEDULED]);
    }

    /**
     * Scope a query to only include past interviews.
     */
    public function scopePast($query)
    {
        return $query->where('scheduled_at', '<', now())
            ->whereIn('status', [self::STATUS_COMPLETED, self::STATUS_CANCELLED]);
    }

    /**
     * Scope a query to only include scheduled interviews.
     */
    public function scopeScheduled($query)
    {
        return $query->whereIn('status', [self::STATUS_SCHEDULED, self::STATUS_RESCHEDULED]);
    }

    /**
     * Scope a query to only include interviews for a specific candidate.
     */
    public function scopeForCandidate($query, $candidateId)
    {
        return $query->whereHas('application', function ($q) use ($candidateId) {
            $q->where('candidate_id', $candidateId);
        });
    }

    /**
     * Scope a query to only include interviews for a specific recruiter.
     */
    public function scopeForRecruiter($query, $recruiterId)
    {
        return $query->whereHas('application.jobPost', function ($q) use ($recruiterId) {
            $q->where('recruiter_id', $recruiterId);
        });
    }

    /**
     * Check if interview is upcoming.
     */
    public function getIsUpcomingAttribute()
    {
        return $this->scheduled_at > now() 
            && in_array($this->status, [self::STATUS_SCHEDULED, self::STATUS_RESCHEDULED]);
    }

    /**
     * Check if interview is past.
     */
    public function getIsPastAttribute()
    {
        return $this->scheduled_at < now();
    }

    /**
     * Check if candidate can respond.
     */
    public function getCanRespondAttribute()
    {
        return $this->candidate_response === self::RESPONSE_PENDING 
            && $this->scheduled_at > now()
            && in_array($this->status, [self::STATUS_SCHEDULED, self::STATUS_RESCHEDULED]);
    }

    /**
     * Get formatted scheduled time.
     */
    public function getFormattedScheduledAtAttribute()
    {
        return $this->scheduled_at->format('d/m/Y H:i');
    }

    /**
     * Get time remaining until interview.
     */
    public function getTimeRemainingAttribute()
    {
        if ($this->is_past) {
            return 'Đã qua';
        }

        $now = Carbon::now();
        $diff = $this->scheduled_at->diff($now);

        if ($diff->days > 0) {
            return $diff->days . ' ngày ' . $diff->h . ' giờ';
        } elseif ($diff->h > 0) {
            return $diff->h . ' giờ ' . $diff->i . ' phút';
        } else {
            return $diff->i . ' phút';
        }
    }

    /**
     * Get interview type text.
     */
    public function getInterviewTypeTextAttribute()
    {
        return $this->interview_type === self::TYPE_ONLINE ? 'Trực tuyến' : 'Trực tiếp';
    }

    /**
     * Get candidate response text.
     */
    public function getCandidateResponseTextAttribute()
    {
        $responses = [
            self::RESPONSE_PENDING => 'Chờ phản hồi',
            self::RESPONSE_ACCEPTED => 'Đã chấp nhận',
            self::RESPONSE_REJECTED => 'Đã từ chối',
            self::RESPONSE_TENTATIVE => 'Cân nhắc',
        ];

        return $responses[$this->candidate_response] ?? 'Không xác định';
    }

    /**
     * Get status text.
     */
    public function getStatusTextAttribute()
    {
        $statuses = [
            self::STATUS_SCHEDULED => 'Đã lên lịch',
            self::STATUS_COMPLETED => 'Đã hoàn thành',
            self::STATUS_CANCELLED => 'Đã hủy',
            self::STATUS_RESCHEDULED => 'Đã dời lịch',
        ];

        return $statuses[$this->status] ?? 'Không xác định';
    }

    /**
     * Get status color.
     */
    public function getStatusColorAttribute()
    {
        $colors = [
            self::STATUS_SCHEDULED => 'info',
            self::STATUS_COMPLETED => 'success',
            self::STATUS_CANCELLED => 'danger',
            self::STATUS_RESCHEDULED => 'warning',
        ];

        return $colors[$this->status] ?? 'secondary';
    }

    /**
     * Get meeting URL (for online interviews).
     */
    public function getMeetingUrlAttribute()
    {
        if ($this->interview_type === self::TYPE_ONLINE && $this->meeting_link) {
            // Ensure meeting link has protocol
            if (!preg_match('/^https?:\/\//', $this->meeting_link)) {
                return 'https://' . $this->meeting_link;
            }
            return $this->meeting_link;
        }
        return null;
    }

    /**
     * Check if reminder should be sent.
     */
    public function shouldSendReminder($hoursBefore = 24)
    {
        return $this->is_upcoming 
            && !$this->reminder_sent_at 
            && $this->scheduled_at->diffInHours(now()) <= $hoursBefore
            && $this->candidate_response === self::RESPONSE_ACCEPTED;
    }

    /**
     * Check if follow-up should be sent.
     */
    public function shouldSendFollowUp($hoursAfter = 24)
    {
        return $this->is_past 
            && $this->status === self::STATUS_COMPLETED
            && !$this->follow_up_sent_at 
            && now()->diffInHours($this->scheduled_at) >= $hoursAfter;
    }
}