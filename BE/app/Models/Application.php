<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Application extends Model
{
    protected $fillable = [
        'job_post_id',
        'candidate_id',
        'cv_file_id',
        'cover_letter',
        'status',
        'interview_scheduled_at',
        'interview_location',
        'interview_notes',
        'rejection_reason',
        'feedback',
        'applied_at'
    ];

    protected $casts = [
        'interview_scheduled_at' => 'datetime',
        'applied_at' => 'datetime'
    ];

    const STATUS_PENDING = 'pending';
    const STATUS_REVIEWED = 'reviewed';
    const STATUS_SHORTLISTED = 'shortlisted';
    const STATUS_INTERVIEW = 'interview';
    const STATUS_OFFERED = 'offered';
    const STATUS_ACCEPTED = 'accepted';
    const STATUS_REJECTED = 'rejected';

    public static $statuses = [
        self::STATUS_PENDING => 'Đang chờ',
        self::STATUS_REVIEWED => 'Đã xem',
        self::STATUS_SHORTLISTED => 'Đã chọn',
        self::STATUS_INTERVIEW => 'Phỏng vấn',
        self::STATUS_OFFERED => 'Đề nghị',
        self::STATUS_ACCEPTED => 'Chấp nhận',
        self::STATUS_REJECTED => 'Từ chối'
    ];
    public function aiAnalysis()
    {
        return $this->hasOne(CandidateAiAnalysis::class);
    }

    public function jobPost()
    {
        return $this->belongsTo(JobPost::class);
    }

    public function candidate()
    {
        return $this->belongsTo(User::class, 'candidate_id', 'id');
    }

    public function cvFile()
    {
        return $this->belongsTo(CvFile::class);
    }

    public function interviews()
    {
        return $this->hasMany(Interview::class);
    }

    // Scopes
    public function scopePending($query)
    {
        return $query->where('status', self::STATUS_PENDING);
    }

    public function scopeActive($query)
    {
        return $query->whereNotIn('status', [self::STATUS_REJECTED, self::STATUS_ACCEPTED]);
    }

    public function getStatusTextAttribute()
    {
        return self::$statuses[$this->status] ?? 'Unknown';
    }
}
