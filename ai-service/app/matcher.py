# app/matcher.py
from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity
from typing import List, Dict, Any

_model = SentenceTransformer('all-MiniLM-L6-v2')

# ---------------------------------------------------------------------------
# category-based matching logic
# ---------------------------------------------------------------------------

from .skills import normalize_text

def compute_skill_match(req: List[str], cand: List[str]) -> Dict[str, Any]:
    req_set = {normalize_text(s) for s in req}
    cand_set = {normalize_text(s) for s in cand}
    matched = sorted(req_set & cand_set)
    missing = sorted(req_set - cand_set)
    extra = sorted(cand_set - req_set)
    score = (len(matched) / len(req_set) * 100) if req_set else 0.0
    return {"score": float(round(score, 2)),
            "matched": matched,
            "missing": missing,
            "extra": extra}


def compute_experience_match(req_text: str, cand_text: str) -> float:
    if not req_text or not cand_text:
        return 0.0
    emb = _model.encode([req_text, cand_text])
    sim = cosine_similarity([emb[0]], [emb[1]])[0][0]
    return float(round(max(0, sim) * 100, 2))


def compute_education_match(req: str, cand_list: List[str]) -> float:
    if not req:
        return 0.0
    req_l = req.lower()
    for edu in cand_list:
        if edu.lower() in req_l:
            return 100.0
    return 0.0


def aggregate_scores(skill_score: float,
                     exp_score: float,
                     edu_score: float,
                     w_skill: float = 0.6,
                     w_exp: float = 0.3,
                     w_edu: float = 0.1) -> float:
    return float(round(w_skill * skill_score + w_exp * exp_score + w_edu * edu_score, 2))


# back‑compat helper (kept for existing callers but now delegates)
def compute_match_score(cv_text: str, job_description: str) -> float:
    # original full-text similarity – left here in case other modules still call it
    embeddings = _model.encode([cv_text, job_description])
    similarity = cosine_similarity([embeddings[0]], [embeddings[1]])[0][0]
    score = max(0, similarity) * 100
    return float(round(score, 2))


def generate_summary(skills: List[str], cv_text: str, job_description: str,
                     extracted_info: Dict[str, Any] = None) -> str:
    """
    Tạo summary thông minh hơn dựa trên thông tin NER.
    """
    skills_str = ", ".join(skills[:10]) if skills else "không phát hiện"
    
    if extracted_info:
        exp_count = len(extracted_info.get("experience", []))
        org_count = len(extracted_info.get("organizations", []))
        edu_count = len(extracted_info.get("education", []))
        
        summary = f"Phát hiện {len(skills)} kỹ năng: {skills_str}. "
        summary += f"Có {exp_count} mục kinh nghiệm, {org_count} tổ chức, {edu_count} bằng cấp."
        return summary
    else:
        return f"Phát hiện kỹ năng: {skills_str}."