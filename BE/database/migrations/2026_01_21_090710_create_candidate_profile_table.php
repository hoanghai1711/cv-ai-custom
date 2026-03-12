<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
   public function up(): void
{
    Schema::create('candidate_profiles', function (Blueprint $table) {
        $table->id();
        $table->string('user_id', 20);
        
        $table->string('full_name')->nullable();
        $table->string('phone')->nullable();
        $table->string('address')->nullable();
        $table->date('date_of_birth')->nullable();
        $table->enum('gender', ['male', 'female', 'other'])->nullable();
        $table->string('education_level')->nullable();
        $table->string('university')->nullable();
        $table->string('major')->nullable();
        $table->string('current_job')->nullable();
        $table->integer('years_of_experience')->default(0);
        $table->text('skills')->nullable();
        $table->string('desired_position')->nullable();
        $table->string('desired_location')->nullable();
        $table->decimal('desired_salary', 10, 2)->nullable();
        $table->string('desired_job_type')->nullable();
        $table->string('experience_level')->nullable();
        $table->string('linkedin_url')->nullable();
        $table->string('github_url')->nullable();
        $table->string('portfolio_url')->nullable();
        $table->text('bio')->nullable();
        $table->string('profile_picture')->nullable();
        
        // XÓA 2 dòng này nếu có:
        // $table->timestamp('created_at')->nullable();  // <-- XÓA
        // $table->timestamp('updated_at')->nullable();  // <-- XÓA
        
        // CHỈ GIỮ LẠI timestamps() hoặc khai báo thủ công, không dùng cả 2
        $table->timestamps();
        
        // Foreign key constraint
        $table->foreign('user_id')
              ->references('id')
              ->on('users')
              ->onDelete('cascade');
    });
}
    public function down(): void
    {
        Schema::dropIfExists('candidate_profiles');
    }
};