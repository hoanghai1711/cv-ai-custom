<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::table('interviews', function (Blueprint $table) {
            // Thêm các cột mới
            $table->integer('duration_minutes')->default(60)->nullable()->after('notes');
            $table->datetime('candidate_response_at')->nullable()->after('candidate_response');
            $table->text('candidate_response_notes')->nullable()->after('candidate_response_at');
            $table->string('result')->nullable()->after('feedback');
            $table->integer('rating')->nullable()->after('result');
            $table->foreignId('rescheduled_from_id')->nullable()->constrained('interviews')->onDelete('set null')->after('rating');
            $table->datetime('reminder_sent_at')->nullable()->after('rescheduled_from_id');
            $table->datetime('follow_up_sent_at')->nullable()->after('reminder_sent_at');
        });
    }

    public function down()
    {
        Schema::table('interviews', function (Blueprint $table) {
            $table->dropColumn([
                'duration_minutes',
                'candidate_response_at',
                'candidate_response_notes',
                'result',
                'rating',
                'rescheduled_from_id',
                'reminder_sent_at',
                'follow_up_sent_at'
            ]);
        });
    }
};