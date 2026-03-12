<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cv_files', function (Blueprint $table) {
            $table->id();
            $table->string('candidate_id', 20);
            $table->string('file_name');
            $table->string('file_path');
            $table->string('file_type', 50);
            $table->integer('file_size');
            $table->boolean('is_active')->default(false);
            $table->json('parsed_data')->nullable();
            $table->json('skills')->nullable();
            $table->integer('experience_years')->default(0);
            $table->json('education')->nullable();
            $table->json('languages')->nullable();
            $table->timestamps();

            $table->foreign('candidate_id')->references('id')->on('users')->onDelete('cascade');
            $table->index(['candidate_id', 'is_active']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cv_files');
    }
};