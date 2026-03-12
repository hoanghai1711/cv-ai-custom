from pydantic import BaseModel
from typing import List, Optional, Dict, Any

class SkillAnalysis(BaseModel):
    matched: List[str]
    missing: List[str]
    extra: List[str]


class AnalysisResponse(BaseModel):
    overall_score: float
    recommendation: str

    skills: SkillAnalysis
    experience_match: float
    education_match: float

    strengths: List[str] = []
    weaknesses: List[str] = []

    # human-readable text
    analysis: str = ""
    explanation: str = ""

    # legacy fields kept for backward compatibility
    match_score: Optional[float] = None
    summary: Optional[str] = None
    full_analysis: Optional[Dict[str, Any]] = None