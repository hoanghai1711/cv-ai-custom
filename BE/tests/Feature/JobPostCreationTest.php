<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\WithFaker;
use Tests\TestCase;
use App\Models\User;
use App\Models\Department;
use App\Models\JobPost;
use App\Models\Application;

class JobPostCreationTest extends TestCase
{
    use RefreshDatabase; // Use this trait to automatically reset the database for each test

    /**
     * Test that a recruiter can create a new job post.
     *
     * @return void
     */
    public function test_recruiter_can_create_job_post()
    {
        // 1. Arrange: Create a user with the 'recruiter' role and a department
        // recruiters are represented by is_admin=1
        $recruiter = User::factory()->create(['is_admin' => 1]);
        $department = Department::factory()->create();

        // The data to be sent in the POST request
        $jobPostData = [
            'title' => 'Senior Laravel Developer',
            'description' => 'A detailed description of the job.',
            'salary' => '50000',
            'location' => 'New York, USA',
            'department_id' => $department->id,
            'status' => 'open',
        ];

        // 2. Act: Simulate the API request
        $response = $this->actingAs($recruiter, 'api')
                         ->postJson('/api/job-posts', $jobPostData);

        // 3. Assert: Check the outcome
        
        // Assert the request was successful (201 Created)
        $response->assertStatus(201);

        // Assert the response contains the created job post data (optional but good practice)
        $response->assertJsonFragment(['title' => 'Senior Laravel Developer']);

        // Assert that the job post was actually created in the database
        $this->assertDatabaseHas('job_posts', [
            'title' => 'Senior Laravel Developer',
            'department_id' => $department->id,
            'user_id' => $recruiter->id // Assuming job posts are linked to the user who created them
        ]);
    }

    /**
     * Ensure recruiter analytics endpoint returns expected structure and data.
     */
    public function test_recruiter_analytics_endpoint_returns_expected_structure()
    {
        $recruiter = User::factory()->create(['is_admin' => 1]);
        $candidate = User::factory()->create(['is_admin' => 0]);
        $department = Department::factory()->create();

        // create a job post manually (bypassing API) so we can create applications against it
        $jobPost = JobPost::create([
            'title' => 'Test Job',
            'description' => 'desc',
            'recruiter_id' => $recruiter->id,
            'department_id' => $department->id,
            'status' => 'published',
            'deadline' => now()->addDays(10),
            'application_count' => 0,
            'view_count' => 0
        ]);

        // create a couple of applications for that job
        \App\Models\Application::create([
            'job_post_id' => $jobPost->id,
            'candidate_id' => $candidate->id,
            'status' => 'pending',
            'applied_at' => now()->subDays(1)
        ]);
        \App\Models\Application::create([
            'job_post_id' => $jobPost->id,
            'candidate_id' => $candidate->id,
            'status' => 'reviewed',
            'applied_at' => now()->subDays(2)
        ]);
        // ensure application_count reflects these entries
        $jobPost->update(['application_count' => 2]);

        // hit the analytics route
        $response = $this->actingAs($recruiter, 'api')
                         ->getJson('/api/recruiter/analytics');

        $response->assertStatus(200);
        $response->assertJsonStructure([
            'successful',
            'message',
            'data' => [
                'daily_apps',
                'status_dist',
                'top_jobs',
                'activities'
            ]
        ]);

        // we expect at least one record in each array
        $this->assertNotEmpty($response->json('data.daily_apps'));
        $this->assertNotEmpty($response->json('data.status_dist'));
        $this->assertNotEmpty($response->json('data.top_jobs'));
        $this->assertNotEmpty($response->json('data.activities'));
    }

    /**
     * Ensure recruiter stats endpoint includes pending applications and interviews count.
     */
    public function test_recruiter_stats_endpoint_contains_pending_and_interview_counts()
    {
        $recruiter = User::factory()->create(['is_admin' => 1]);
        $candidate = User::factory()->create(['is_admin' => 0]);
        $department = Department::factory()->create();

        $jobPost = JobPost::create([
            'title' => 'Another Job',
            'description' => 'desc',
            'recruiter_id' => $recruiter->id,
            'department_id' => $department->id,
            'status' => 'published',
            'deadline' => now()->addDays(5),
            'application_count' => 1,
            'view_count' => 0
        ]);

        Application::create([
            'job_post_id' => $jobPost->id,
            'candidate_id' => $candidate->id,
            'status' => 'pending',
            'applied_at' => now()
        ]);
        // simulate an interview record
        // create interview for the previously inserted application
        $application = Application::where('job_post_id', $jobPost->id)->first();
        \App\Models\Interview::create([
            'application_id' => $application->id,
            'scheduled_at' => now()->addDay(),
            'interview_type' => 'zoom'
        ]);

        $statsResponse = $this->actingAs($recruiter, 'api')
                              ->getJson('/api/recruiter/stats');
        $statsResponse->assertStatus(200);
        $statsResponse->assertJsonStructure(['successful', 'message', 'data']);

        $data = $statsResponse->json('data');
        $this->assertArrayHasKey('pending_applications', $data);
        $this->assertArrayHasKey('interviews_scheduled', $data);
        $this->assertEquals(1, $data['pending_applications']);
        $this->assertEquals(1, $data['interviews_scheduled']);
    }

    /**
     * Test that a candidate cannot create a new job post.
     *
     * @return void
     */
    public function test_candidate_cannot_create_job_post()
    {
        // 1. Arrange: Create a user with the 'candidate' role
        // candidates have is_admin=0
        $candidate = User::factory()->create(['is_admin' => 0]);
        $department = Department::factory()->create();

        $jobPostData = [
            'title' => 'This should not be created',
            'description' => 'Candidate trying to post a job.',
            'salary' => '1000',
            'location' => 'Anywhere',
            'department_id' => $department->id,
            'status' => 'open',
        ];

        // 2. Act: Simulate the API request from the candidate
        $response = $this->actingAs($candidate, 'api')
                         ->postJson('/api/job-posts', $jobPostData);

        // 3. Assert: The request should be forbidden (403)
        $response->assertStatus(403);

        // Assert that the job post was NOT created in the database
        $this->assertDatabaseMissing('job_posts', [
            'title' => 'This should not be created'
        ]);
    }
}
