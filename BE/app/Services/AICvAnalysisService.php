<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Log;

class AICvAnalysisService
{
    protected string $apiUrl;

    public function __construct()
    {
        $this->apiUrl = env('AI_SERVICE_URL', 'http://localhost:9000');
    }

    public function analyze(UploadedFile $file, string $jobDescription): ?array
    {
        $response = Http::attach(
            'file',
            file_get_contents($file->getRealPath()),
            $file->getClientOriginalName()
        )->post($this->apiUrl . '/analyze-cv', [
            'job_description' => $jobDescription,
        ]);

        if ($response->successful()) {
            return $response->json();
        }

        Log::error('AI Service error: ' . $response->body());
        return null;
    }
}