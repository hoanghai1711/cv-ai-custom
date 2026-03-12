<?php

namespace App\Policies;

use App\Models\JobPost;
use App\Models\User;

class JobPostPolicy
{
    /**
     * Determine if the user can view the job post
     */
    public function view(User $user, JobPost $jobPost): bool
    {
        // Recruiters can only view their own job posts
        if ($user->is_admin === 1) {
            return $jobPost->user_id === $user->id;
        }
        
        // Candidates can view published jobs
        return $jobPost->status === 'published';
    }

    /**
     * Determine if the user can update the job post
     */
    public function update(User $user, JobPost $jobPost): bool
    {
        // Only the job creator can update
        return $user->is_admin === 1 && $jobPost->user_id === $user->id;
    }

    /**
     * Determine if the user can delete the job post
     */
    public function delete(User $user, JobPost $jobPost): bool
    {
        // Only the job creator can delete
        return $user->is_admin === 1 && $jobPost->user_id === $user->id;
    }
}
