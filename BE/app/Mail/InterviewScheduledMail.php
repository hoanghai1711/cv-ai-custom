<?php

namespace App\Mail;

use App\Models\Interview;
use App\Models\Application;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class InterviewScheduledMail extends Mailable
{
    use Queueable, SerializesModels;

    public $interview;
    public $application;
    public $candidate;

    public function __construct(Interview $interview, Application $application)
    {
        $this->interview = $interview;
        $this->application = $application;
        $this->candidate = $application->candidate;
    }

    public function build()
    {
        return $this->subject('Thư mời phỏng vấn - ' . $this->application->jobPost->title)
                    ->view('emails.interview_scheduled')
                    ->with([
                        'interview' => $this->interview,
                        'application' => $this->application,
                        'candidate' => $this->candidate,
                    ]);
    }
}