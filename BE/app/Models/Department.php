<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Department extends Model
{
    protected $fillable = [
        'name',
        'description',
        'recruitment_id'
    ];

    public function recruiter()     
    {
        return $this->belongsTo(User::class, 'recruitment_id', 'id');
    }

    public function jobPosts()
    {
        return $this->hasMany(JobPost::class);
    }

    public function activeJobPosts()
    {
        return $this->jobPosts()->active();
    }
}