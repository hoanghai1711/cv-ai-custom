<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use App\Models\Interview; // Import the Interview model

class CandidateInterviewResponseNotification extends Notification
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
        $candidate = $application->candidate;

        $responseMap = [
            Interview::RESPONSE_ACCEPTED => 'Chấp nhận',
            Interview::RESPONSE_REJECTED => 'Từ chối',
            Interview::RESPONSE_TENTATIVE => 'Phản hồi tentative',
            Interview::RESPONSE_PENDING => 'Đang chờ phản hồi'
        ];

        $candidateResponse = $responseMap[$interview->candidate_response] ?? 'Không xác định';

        return (new MailMessage)
                    ->subject('Phản hồi phỏng vấn từ ứng viên ' . $candidate->name . ' cho vị trí ' . $jobPost->title)
                    ->greeting('Xin chào ' . $notifiable->name . ',')
                    ->line('Ứng viên **' . $candidate->name . '** đã phản hồi lời mời phỏng vấn cho vị trí **' . $jobPost->title . '**.')
                    ->line('**Phản hồi của ứng viên:** ' . $candidateResponse)
                    ->when($interview->notes, function ($message) use ($interview) {
                        // Extract candidate's specific notes if they exist after "Candidate responded via signed URL"
                        $notes = $interview->notes;
                        $candidateNote = '';
                        if (str_contains($notes, 'Candidate responded via signed URL:')) {
                            $parts = explode('Candidate responded via signed URL:', $notes, 2);
                            if (isset($parts[0])) {
                                $candidateNote = trim($parts[0]);
                            }
                        } else {
                            $candidateNote = $notes;
                        }
                        
                        if (!empty($candidateNote)) {
                            return $message->line('**Ghi chú từ ứng viên:** ' . $candidateNote);
                        }
                        return $message;
                    })
                    ->action('Xem chi tiết ứng viên', url('/recruitment/applications/' . $application->id)) // Assuming a route exists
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
            'candidate_id' => $this->interview->application->candidate->id,
            'candidate_name' => $this->interview->application->candidate->name,
            'job_title' => $this->interview->application->jobPost->title,
            'candidate_response' => $this->interview->candidate_response,
        ];
    }
}