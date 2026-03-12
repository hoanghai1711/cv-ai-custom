<?php

namespace App\Policies;

use App\Models\CvFile;
use App\Models\User;

class CvFilePolicy
{
    /**
     * Determine if the user can view the CV file
     */
    public function view(User $user, CvFile $cvFile): bool
    {
        // Candidate can only view their own CV files
        if ($user->isCandidate()) {
            return $cvFile->user_id === $user->id;
        }
        
        // Recruiters can view CV files from applications
        if ($user->isRecruiter()) {
            // Check if recruiter has this CV through an application for their job post
            return $cvFile->applications()
                ->whereHas('jobPost', function ($q) use ($user) {
                    $q->where('recruiter_id', $user->id);
                })
                ->exists();
        }
        
        return false;
    }

    /**
     * Determine if the user can download the CV file
     */
    public function download(User $user, CvFile $cvFile): bool
    {
        return $this->view($user, $cvFile);
    }

    /**
     * Determine if the user can update the CV file
     */
    public function update(User $user, CvFile $cvFile): bool
    {
        // Only candidate can update their own CV
        return $user->isCandidate() && $cvFile->user_id === $user->id;
    }

    /**
     * Determine if the user can delete the CV file
     */
    public function delete(User $user, CvFile $cvFile): bool
    {
        // Only candidate can delete their own CV
        return $user->isCandidate() && $cvFile->user_id === $user->id;
    }

    /**
     * Determine if the user can set the CV as active
     */
    public function setActive(User $user, CvFile $cvFile): bool
    {
        // Only candidate can set their own CV as active
        return $user->isCandidate() && $cvFile->user_id === $user->id;
    }

    /**
     * Determine if the user can parse the CV file
     */
    public function parse(User $user, CvFile $cvFile): bool
    {
        // Only candidate can parse their own CV
        return $user->isCandidate() && $cvFile->user_id === $user->id;
    }
}
