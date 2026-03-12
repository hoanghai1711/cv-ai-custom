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
        // Add pending and rejected statuses to job_posts.status enum
        // depending on DB driver this may require raw SQL
        $driver = Schema::getConnection()->getDriverName();
        if ($driver === 'mysql') {
            Schema::table('job_posts', function (Blueprint $table) {
                $table->enum('status', ['draft','pending','published','expired','rejected','deleted'])
                      ->default('draft')
                      ->change();
            });
        } else {
            // for other drivers fallback to raw alter
            DB::statement("ALTER TABLE job_posts ALTER COLUMN status TYPE varchar(20)");
            // additional data management may be required
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('job_posts', function (Blueprint $table) {
            $table->enum('status', ['draft','published','expired','deleted'])
                  ->default('draft')
                  ->change();
        });
    }
};
