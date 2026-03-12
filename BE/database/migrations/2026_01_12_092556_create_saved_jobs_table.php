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
        Schema::create('saved_jobs', function (Blueprint $table) {
            $table->id();
            
            // Sử dụng kiểu string(20) để khớp với users.id
            $table->string('candidate_id', 20);
            
            // Sử dụng unsignedBigInteger để khớp với job_posts.id
            $table->unsignedBigInteger('job_post_id');
            
            $table->timestamps();
            
            // Đảm bảo mỗi candidate chỉ lưu một job một lần
            $table->unique(['candidate_id', 'job_post_id']);
            
            // Thêm foreign key constraint với đúng kiểu dữ liệu
            $table->foreign('candidate_id')
                ->references('id')
                ->on('users')
                ->onDelete('cascade');
            
            $table->foreign('job_post_id')
                ->references('id')
                ->on('job_posts')
                ->onDelete('cascade');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('saved_jobs', function (Blueprint $table) {
            // Xóa foreign keys trước
            $table->dropForeign(['candidate_id']);
            $table->dropForeign(['job_post_id']);
        });
        
        Schema::dropIfExists('saved_jobs');
    }
};