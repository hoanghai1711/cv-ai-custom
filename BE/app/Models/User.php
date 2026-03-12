<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Tymon\JWTAuth\Contracts\JWTSubject;
use Illuminate\Support\Str;

class User extends Authenticatable implements JWTSubject
{
    use HasFactory, Notifiable;

    protected $keyType = 'string';
    public $incrementing = false;
    protected $primaryKey = 'id';
    protected static function booted()
    {
        static::creating(function ($user) {
            if (!$user->id) {
                $user->id = Str::random(20);
            }
        });
    }
    protected $fillable = [
        'id',
        'name',
        'email',
        'password',
        'is_admin',
        'is_active',
        'phone',
        'birthday',
        'gender',
        'address',
        'years_experience',
        'company_name',
        'company_website',
        'company_address',
        'company_description'
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected $casts = [
        'email_verified_at' => 'datetime',
        'birthday' => 'date',
        'gender' => 'integer',
        'is_admin' => 'integer',
        'is_active' => 'integer'
    ];

    
    public function getJWTIdentifier()
    {
        return $this->getKey();
    }

    public function getJWTCustomClaims()
    {
        return [
            'id' => $this->id,
            'email' => $this->email,
            'name' => $this->name,
            'is_admin' => $this->is_admin,
            'is_active' => $this->is_active
        ];
    }

    // Relationships
    public function departments()
    {
        return $this->hasMany(Department::class, 'recruitment_id', 'id');
    }

    public function jobPosts()
    {
        return $this->hasMany(JobPost::class, 'recruiter_id', 'id');
    }

    public function applications()
    {
        return $this->hasMany(Application::class, 'candidate_id', 'id');
    }

    public function cvFiles()
    {
        return $this->hasMany(CvFile::class, 'candidate_id', 'id');
    }

  
    public function scopeRecruiters($query)
    {
        return $query->where('is_admin', 1);
    }

    public function scopeCandidates($query)
    {
        return $query->where('is_admin', 0);
    }

    public function scopeAdmins($query)
    {
        return $query->where('is_admin', 2);
    }

    
    public function isAdmin()
    {
        return $this->is_admin === 2;
    }

    public function isRecruiter()
    {
        return $this->is_admin === 1;
    }

    public function isCandidate()
    {
        return $this->is_admin === 0;
    }

    public function getRoleNameAttribute()
    {
        switch ($this->is_admin) {
            case 0:
                return 'candidate';
            case 1:
                return 'recruiter';
            case 2:
                return 'admin';
            default:
                return 'unknown';
        }
    }
}
