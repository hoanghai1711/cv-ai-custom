<?php

namespace App\Policies;

use App\Models\Application;
use App\Models\User;

class ApplicationPolicy
{
    /**
     * Determine if the user can view the application
     */
    public function view(User $user, Application $application): bool
    {
        // Candidate can only view their own applications
        if ($user->is_admin === 0) {
            // if the application record belongs to the user, allow
            if ($application->candidate_id === $user->id) {
                return true;
            }
            // otherwise, fall back to cv_file ownership if present
            if ($application->cv_file) {
                return $application->cv_file->user_id === $user->id;
            }
            return false;
        }
        
        // Recruiter can view any application
        return $user->is_admin === 1;
    }

    /**
     * Determine if the user can update the application
     */
    public function update(User $user, Application $application): bool
    {
        // Only recruiters can update applications
        return $user->is_admin === 1;
    }

    /**
     * Determine if the user can delete the application
     */
    public function delete(User $user, Application $application): bool
    {
        // Candidate can only delete their own applications
        if ($user->is_admin === 0) {
            if (! $application->cv_file) {
                return false;
            }
            return $application->cv_file->user_id === $user->id;
        }
        
        // Recruiters cannot delete applications
        return false;
    }

    /**
     * Determine if the user can withdraw an application
     */
    public function withdraw(User $user, Application $application): bool
    {
        // Candidate can only withdraw their own applications
        if ($user->is_admin === 0) {
            if (! $application->cv_file) {
                return false;
            }
            return $application->cv_file->user_id === $user->id;
        }
        
        return false;
    }
}
