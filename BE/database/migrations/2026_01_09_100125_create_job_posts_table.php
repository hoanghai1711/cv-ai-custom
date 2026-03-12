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
       Schema::create('job_posts', function (Blueprint $table) {
    $table->id();
    $table->string('title');
    $table->text('description');
    $table->text('requirements');

    $table->decimal('salary_min', 12, 2)->nullable();
    $table->decimal('salary_max', 12, 2)->nullable();
    $table->enum('salary_unit', ['VND', 'USD'])->default('VND');

    $table->string('location')->nullable();
    $table->enum('job_type', ['fulltime', 'parttime', 'contract', 'internship'])->default('fulltime');
    $table->enum('experience_level', ['intern', 'fresher', 'junior', 'middle', 'senior'])->nullable();

    $table->foreignId('department_id')->nullable()->constrained()->nullOnDelete();

    $table->string('recruiter_id', 20);
    $table->foreign('recruiter_id')->references('id')->on('users')->onDelete('cascade');

    $table->enum('status', ['draft', 'published', 'expired', 'deleted'])->default('draft');
    $table->integer('view_count')->default(0);
    $table->integer('application_count')->default(0);

    $table->date('deadline');
    $table->timestamp('published_at')->nullable();
    $table->timestamp('deleted_at')->nullable();

    $table->timestamps();
});

    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('job_posts');
    }
};
