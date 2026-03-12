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
        Schema::table('job_posts', function (Blueprint $table) {
            $table->index('recruiter_id');
            $table->index('status');
            $table->index('deadline');
            $table->index('department_id');
            $table->index('job_type');
            $table->index('experience_level');
            $table->index('location');
            $table->index('created_at');
        });

        Schema::table('applications', function (Blueprint $table) {
            $table->index('cv_file_id');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->index('name');
            $table->index('company_name');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('job_posts', function (Blueprint $table) {
            $table->dropIndex(['recruiter_id']);
            $table->dropIndex(['status']);
            $table->dropIndex(['deadline']);
            $table->dropIndex(['department_id']);
            $table->dropIndex(['job_type']);
            $table->dropIndex(['experience_level']);
            $table->dropIndex(['location']);
            $table->dropIndex(['created_at']);
        });

        Schema::table('applications', function (Blueprint $table) {
            $table->dropIndex(['cv_file_id']);
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['name']);
            $table->dropIndex(['company_name']);
        });
    }
};
