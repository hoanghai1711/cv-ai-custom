<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('interviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('application_id')->constrained()->onDelete('cascade');
            $table->timestamp('scheduled_at');
            $table->string('location')->nullable();
            $table->enum('interview_type', ['online', 'offline']);
            $table->string('meeting_link')->nullable();
            $table->json('interviewers')->nullable();
            $table->text('notes')->nullable();
            $table->enum('status', ['scheduled', 'completed', 'cancelled', 'rescheduled'])->default('scheduled');
            $table->enum('candidate_response', ['pending', 'accepted', 'rejected', 'tentative'])->default('pending');
            $table->text('feedback')->nullable();
            $table->timestamps();

            $table->index(['scheduled_at', 'status']);
            $table->index(['application_id', 'candidate_response']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('interviews');
    }
};