<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CandidateAiAnalysis extends Model
{
    protected $table = 'candidate_ai_analysis';

    protected $fillable = [
        'application_id',
        'skills',
        'experience_years',
        'match_score',
        'summary',
        'analysis_data'
    ];

    protected $casts = [
        'skills' => 'array',
        'analysis_data' => 'array'
    ];

    public function application()
    {
        return $this->belongsTo(Application::class);
    }
}