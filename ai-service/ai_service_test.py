from app.main import app
from fastapi.testclient import TestClient
import io

client = TestClient(app)

sample_cv = "Experienced Python developer with expertise in machine learning and NLP."
sample_job = "We are looking for a machine learning engineer with NLP experience."

# simulate a text file upload
file_like = io.BytesIO(sample_cv.encode("utf-8"))
file_like.name = "resume.txt"

response = client.post(
    "/analyze-cv",
    data={"job_description": sample_job},
    files={"file": ("resume.txt", file_like, "text/plain")},
)
print("status", response.status_code)
resp_json = response.json()
print("json:", resp_json)
# if our service returned structured analysis, show a few fields
if isinstance(resp_json, dict):
    skills = resp_json.get('skills')
    if skills:
        print('required skill match score', skills.get('score'))
        print('matched skills', skills.get('matched'))
    print('overall_score', resp_json.get('overall_score'))
    print('experience_match', resp_json.get('experience_match'))
    print('education_match', resp_json.get('education_match'))
