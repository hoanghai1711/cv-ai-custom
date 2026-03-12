<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CandidateProfile extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'full_name',
        'phone',
        'address',
        'date_of_birth',
        'gender',
        'education_level',
        'university',
        'major',
        'current_job',
        'years_of_experience',
        'skills',
        'desired_position',
        'desired_location',
        'desired_salary',
        'desired_job_type',
        'experience_level',
        'linkedin_url',
        'github_url',
        'portfolio_url',
        'bio',
        'profile_picture'
    ];

    protected $casts = [
        'date_of_birth' => 'date',
        'desired_salary' => 'decimal:2',
        'years_of_experience' => 'integer'
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    // hàm giúp check skill của hồ sơ rồi trả về mảng của công việc gợi ý
    public function getSkillsArrayAttribute()
    {
        if (empty($this->skills)) {
            return [];
        }
        return array_map('trim', explode(',', $this->skills));
    }

   
    public function setSkillsArrayAttribute(array $skills)
    {
        $this->attributes['skills'] = implode(',', $skills);
    }
}