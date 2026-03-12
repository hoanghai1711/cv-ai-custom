<?php

namespace App\Http\Controllers;

use App\Models\Department;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class DepartmentController extends Controller
{
        public function index()
        {
            /** @var \App\Models\User $user */
            $user = auth()->user();

            if (!$user->isRecruiter()) {
                return $this->errorResponse('Only recruiters can view departments', null, 403);
            }

            $departments = Department::where('recruitment_id', $user->id)
                ->withCount(['jobPosts', 'activeJobPosts'])
                ->orderBy('created_at', 'desc')
                ->get();

            return $this->successResponse($departments, 'Departments retrieved');
        }

    public function store(Request $request)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();

        if (!$user->isRecruiter()) {
            return $this->errorResponse('Only recruiters can create departments', null, 403);
        }

        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'description' => 'nullable|string'
        ]);

        if ($validator->fails()) {
            return $this->errorResponse('Validation failed', $validator->errors(), 422);
        }

        $department = Department::create([
            'name' => $request->name,
            'description' => $request->description,
            'recruitment_id' => $user->id
        ]);

        return $this->successResponse($department, 'Department created successfully', 201);
    }

    public function show($id)
    {
        $user = auth()->user();
        $department = Department::with(['jobPosts'])->findOrFail($id);

        if ($department->recruitment_id !== $user->id) {
            return $this->errorResponse('You do not own this department', null, 403);
        }
        return $this->successResponse($department, 'Department details');
    }

    public function update(Request $request, $id)
    {
        $user = auth()->user();
        $department = Department::findOrFail($id);

        if ($department->recruitment_id !== $user->id) {
            return $this->errorResponse('You do not own this department', null, 403);
        }

        $validator = Validator::make($request->all(), [
            'name' => 'sometimes|string|max:255',
            'description' => 'nullable|string'
        ]);

        if ($validator->fails()) {
            return $this->errorResponse('Validation failed', $validator->errors(), 422);
        }

        $department->update($request->all());

        return $this->successResponse($department, 'Department updated successfully');
    }

    public function destroy($id)
    {
        $user = auth()->user();
        $department = Department::findOrFail($id);

        if ($department->recruitment_id !== $user->id) {
            return $this->errorResponse('You do not own this department', null, 403);
        }

        // Check if department has job posts
        if ($department->jobPosts()->count() > 0) {
            return $this->errorResponse('Cannot delete department with job posts', null, 400);
        }

        $department->delete();

        return $this->successResponse(null, 'Department deleted successfully');
    }
}
