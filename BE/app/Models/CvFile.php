<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CvFile extends Model
{
    protected $fillable = [
        'candidate_id',
        'file_name',
        'file_path',
        'file_type',
        'file_size',
        'is_active',
        'parsed_data',
        'skills',
        'experience_years',
        'education',
        'languages'
    ];

    protected $casts = [
        'parsed_data' => 'array',
        'is_active' => 'boolean',
        'skills' => 'array',
        'education' => 'array',
        'languages' => 'array'
    ];

    public function candidate()
    {
        return $this->belongsTo(User::class, 'candidate_id', 'id');
    }

    public function applications()
    {
        return $this->hasMany(Application::class);
    }

    // Scopes
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeByCandidate($query, $candidateId)
    {
        return $query->where('candidate_id', $candidateId);
    }
}