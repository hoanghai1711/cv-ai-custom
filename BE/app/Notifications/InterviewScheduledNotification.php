<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use App\Models\Interview; // Import the Interview model
use Illuminate\Support\Facades\URL; // Import URL facade

class InterviewScheduledNotification extends Notification
{
    use Queueable;

    protected $interview;

    /**
     * Create a new notification instance.
     */
    public function __construct(Interview $interview)
    {
        $this->interview = $interview;
    }

    /**
     * Get the notification's delivery channels.
     *
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    /**
     * Get the mail representation of the notification.
     */
    public function toMail(object $notifiable): MailMessage
    {
        $interview = $this->interview;
        $application = $interview->application;
        $jobPost = $application->jobPost;

        // Generate signed URLs for accept and reject actions
        // Use a temporary signed route that expires after a certain time
        $acceptUrl = URL::temporarySignedRoute(
            'candidate.interview.respond', // The named route
            now()->addDays(7), // Link valid for 7 days
            ['interview' => $interview->id, 'response' => Interview::RESPONSE_ACCEPTED]
        );

        $rejectUrl = URL::temporarySignedRoute(
            'candidate.interview.respond', // The named route
            now()->addDays(7), // Link valid for 7 days
            ['interview' => $interview->id, 'response' => Interview::RESPONSE_REJECTED]
        );

        return (new MailMessage)
                    ->subject('Lời mời phỏng vấn cho vị trí ' . $jobPost->title)
                    ->greeting('Xin chào ' . $notifiable->name . ',')
                    ->line('Bạn đã nhận được lời mời phỏng vấn cho vị trí **' . $jobPost->title . '** từ công ty **' . $jobPost->recruiter->company_name . '**.')
                    ->line('**Chi tiết cuộc phỏng vấn:**')
                    ->line('**Vị trí:** ' . $jobPost->title)
                    ->line('**Ngày và giờ:** ' . $interview->scheduled_at->format('d/m/Y H:i'))
                    ->line('**Hình thức:** ' . ($interview->interview_type === Interview::TYPE_ONLINE ? 'Trực tuyến' : 'Trực tiếp'))
                    ->when($interview->interview_type === Interview::TYPE_OFFLINE, function ($message) use ($interview) {
                        return $message->line('**Địa điểm:** ' . $interview->location);
                    })
                    ->when($interview->interview_type === Interview::TYPE_ONLINE, function ($message) use ($interview) {
                        return $message->line('**Liên kết cuộc họp:** ' . $interview->meeting_link);
                    })
                    ->when($interview->notes, function ($message) use ($interview) {
                        return $message->line('**Ghi chú từ nhà tuyển dụng:** ' . $interview->notes);
                    })
                    ->action('Chấp nhận lời mời', $acceptUrl)
                    ->action('Từ chối lời mời', $rejectUrl)
                    ->line('Vui lòng phản hồi lời mời phỏng vấn này trong thời gian sớm nhất.')
                    ->line('Cảm ơn bạn đã sử dụng dịch vụ của chúng tôi!');
    }

    /**
     * Get the array representation of the notification.
     *
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return [
            'interview_id' => $this->interview->id,
            'job_title' => $this->interview->application->jobPost->title,
            'scheduled_at' => $this->interview->scheduled_at,
            'interview_type' => $this->interview->interview_type,
            'location' => $this->interview->location,
            'meeting_link' => $this->interview->meeting_link,
            'notes' => $this->interview->notes,
            'status' => $this->interview->status,
        ];
    }
}