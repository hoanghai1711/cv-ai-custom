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
    Schema::create('users', function (Blueprint $table) {
        $table->string('id', 20)->primary();
        $table->string('name');
        $table->string('email')->unique();
        $table->timestamp('email_verified_at')->nullable();
        $table->string('password');
        $table->tinyInteger('is_active')->default(0);
        $table->tinyInteger('is_admin')->default(0);
        $table->string('phone')->nullable();
        $table->date('birthday')->nullable();
        $table->tinyInteger('gender')->nullable()
            ->comment('0: Nam, 1: Nữ, 2: Khác');
        $table->string('address')->nullable();
        $table->integer('years_experience')->nullable();
        $table->string('company_name')->nullable();
        $table->string('company_website')->nullable();
        $table->string('company_address')->nullable();
        $table->text('company_description')->nullable();
        $table->rememberToken();
        $table->timestamps();
    });
}

};
