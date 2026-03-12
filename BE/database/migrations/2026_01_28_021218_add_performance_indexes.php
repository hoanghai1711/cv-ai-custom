<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('applications', function (Blueprint $table) {
            // Add indexes for common query filters
            $table->index('status');
            $table->index('applied_at');
            $table->index(['job_post_id', 'status']);
            $table->index(['candidate_id', 'status']);
        });

        Schema::table('job_posts', function (Blueprint $table) {
            // Add indexes for search and filtering
            $table->index(['status', 'deadline']);
            $table->index(['recruiter_id', 'status']);
        });

        Schema::table('users', function (Blueprint $table) {
            // Add index for email lookups
            $table->index('is_admin');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('applications', function (Blueprint $table) {
            $table->dropIndex(['status']);
            $table->dropIndex(['applied_at']);
            $table->dropIndex(['job_post_id', 'status']);
            $table->dropIndex(['candidate_id', 'status']);
        });

        Schema::table('job_posts', function (Blueprint $table) {
            $table->dropIndex(['status']);
            $table->dropIndex(['recruiter_id']);
            $table->dropIndex(['department_id']);
            $table->dropIndex(['deadline']);
            $table->dropIndex(['status', 'deadline']);
            $table->dropIndex(['recruiter_id', 'status']);
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['is_admin']);
        });
    }
};
