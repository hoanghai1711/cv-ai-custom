<?php

namespace App\Mail;

use App\Models\Application;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class ApplicationRejectedMail extends Mailable
{
    use Queueable, SerializesModels;

    public $application;
    public $rejectionReason;

    public function __construct(Application $application, $rejectionReason)
    {
        $this->application = $application;
        $this->rejectionReason = $rejectionReason;
    }

    public function build()
    {
        return $this->subject('Thông báo kết quả ứng tuyển - ' . $this->application->jobPost->title)
                    ->view('emails.application_rejected')
                    ->with([
                        'application' => $this->application,
                        'rejectionReason' => $this->rejectionReason,
                    ]);
    }
}