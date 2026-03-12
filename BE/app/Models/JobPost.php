<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class JobPost extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'title',
        'description',
        'requirements',
        'salary_min',
        'salary_max',
        'salary_unit',
        'location',
        'job_type',
        'experience_level',
        'department_id',
        'recruiter_id',
        'status',
        'view_count',
        'application_count',
        'deadline',
        'published_at'
    ];

    protected $casts = [
        'salary_min' => 'decimal:2',
        'salary_max' => 'decimal:2',
        'deadline' => 'date',
        'published_at' => 'datetime',
        'deleted_at' => 'datetime'
    ];

    public function department()
    {
        return $this->belongsTo(Department::class);
    }

    public function recruiter()
    {
        return $this->belongsTo(User::class, 'recruiter_id', 'id');
    }

    public function applications()
    {
        return $this->hasMany(Application::class);
    }

    public function activeApplications()
    {
        return $this->applications()->whereNotIn('status', ['rejected']);
    }

    // Scopes
    public function scopePublished($query)
    {
        return $query->where('status', 'published');
    }

    public function scopeActive($query)
    {
        return $query->where('status', 'published')
                    ->where('deadline', '>=', now()->toDateString());
    }

    public function scopeDraft($query)
    {
        return $query->where('status', 'draft');
    }

    public function scopeExpired($query)
    {
        return $query->where(function($q) {
            $q->where('status', 'expired')
              ->orWhere('deadline', '<', now()->toDateString());
        });
    }

    public function scopeByRecruiter($query, $recruiterId)
    {
        return $query->where('recruiter_id', $recruiterId);
    }

    // Helper methods
    public function isActive()
    {
        return $this->status === 'published' && $this->deadline >= now()->toDateString();
    }

    public function canEdit()
    {
        return $this->application_count === 0;
    }
}