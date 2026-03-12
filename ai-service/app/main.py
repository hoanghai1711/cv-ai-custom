from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from typing import Optional
import os
import shutil
from datetime import datetime
# we use the spaCy/skillNer functions for skills+experience and
# reserve the NER extractor for a "full analysis" output.  the
# original imports collided and caused unpredictable behaviour.
from .ner_extractor import extract_information as extract_ner_info
from .cv_parser import extract_text_from_pdf, extract_text_from_docx, parse_cv
from .jd_parser import parse_job_description
from .skills import extract_skills, extract_experience_years
from .matcher import (
    compute_skill_match,
    compute_experience_match,
    compute_education_match,
    aggregate_scores,
    # keep old helpers
    compute_match_score,
    generate_summary,
)
from .models import AnalysisResponse

app = FastAPI(title="AI CV Screening Service")

# Allow CORS for Laravel backend (adjust origin in production)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

@app.post("/analyze-cv", response_model=AnalysisResponse)
async def analyze_cv(
    file: UploadFile = File(...),
    job_description: str = Form(...)
):
    # Save uploaded file temporarily
    file_path = os.path.join(UPLOAD_DIR, f"{datetime.now().timestamp()}_{file.filename}")
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # Extract text based on file extension
    ext = os.path.splitext(file.filename)[1].lower()
    try:
        if ext == ".pdf":
            cv_text = extract_text_from_pdf(file_path)
        elif ext == ".docx":
            cv_text = extract_text_from_docx(file_path)
        elif ext == ".txt":
            # plain text resumes
            with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                cv_text = f.read()
        else:
            raise HTTPException(status_code=400, detail="Unsupported file type. Only PDF, DOCX and TXT are allowed.")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to extract text: {str(e)}")
    finally:
        os.remove(file_path)  # clean up

    # parse both documents into structured sections
    jd_struct = parse_job_description(job_description)
    cv_struct = parse_cv(cv_text)

    # skill calculation
    skill_res = compute_skill_match(jd_struct["required_skills"], cv_struct["skills"])

    # experience / education comparison
    exp_score = compute_experience_match(jd_struct["required_experience"],
                                         " ".join(cv_struct.get("experience", [])))
    edu_score = compute_education_match(jd_struct["education_requirements"],
                                        cv_struct.get("education", []))

    # if extractor failed to find any skills (either side), fall back to
    # previous full-text embedding similarity so we don't always return 0.0.
    if (not jd_struct["required_skills"] or not cv_struct["skills"]) and skill_res["score"] == 0.0:
        fallback_score = compute_match_score(cv_text, job_description)
        overall = fallback_score
        # annotate skill_res to make it clear that extraction produced nothing
        skill_res["note"] = "used full-text fallback"
    else:
        overall = aggregate_scores(skill_res["score"], exp_score, edu_score)

    # explanation bits
    strengths = []
    weaknesses = []
    if skill_res["missing"]:
        weaknesses.append("Thiếu kỹ năng: " + ", ".join(skill_res["missing"]))
    else:
        strengths.append("Đủ kỹ năng yêu cầu")
    if exp_score < 50:
        weaknesses.append("Kinh nghiệm chưa khớp")
    else:
        strengths.append("Kinh nghiệm phù hợp")
    if edu_score < 50:
        weaknesses.append("Trình độ chưa đáp ứng")
    else:
        strengths.append("Trình độ hợp lý")

    recommendation = (
        "Strong Match" if overall > 80 else
        "Moderate Match" if overall > 50 else
        "Weak Match"
    )

    # keep legacy fields for compatibility
    full_info = extract_ner_info(cv_text)
    summary = generate_summary(cv_struct["skills"], cv_text, job_description, extracted_info=full_info)

    # add fallback note to explanation if we used full-text when skills were missing
    if skill_res.get("note"):
        explanation_text = "Hệ thống sử dụng so sánh toàn văn vì không tìm thấy kỹ năng cụ thể. "
        explanation_text += "Xem strengths/weaknesses để biết chi tiết."
    else:
        explanation_text = "Hệ thống đánh giá dựa vào phần chuyên môn; xem strengths/weaknesses."

    return AnalysisResponse(
        overall_score=float(overall),
        recommendation=recommendation,
        skills=skill_res,
        experience_match=float(exp_score),
        education_match=float(edu_score),
        strengths=strengths,
        weaknesses=weaknesses,
        # use the generated explanation also as the human-readable analysis
        analysis=explanation_text,
        explanation=explanation_text,
        # backward compatibility
        match_score=float(overall),
        summary=summary,
        full_analysis=full_info,
    )

@app.get("/health")
async def health():
    return {"status": "ok"}