import re
from typing import Dict, List
from .skills import extract_skills


def parse_job_description(text: str) -> Dict[str, any]:
    """Extract structured requirements from a job description string."""
    jd: Dict[str, any] = {
        "required_skills": [],
        "preferred_skills": [],
        "required_experience": "",
        "education_requirements": "",
    }

    # look for labeled skill lists
    req = re.search(r"Required Skills?:\s*(.+)", text, re.I)
    pref = re.search(r"Preferred Skills?:\s*(.+)", text, re.I)
    if req:
        jd["required_skills"] = extract_skills(req.group(1))
    if pref:
        jd["preferred_skills"] = extract_skills(pref.group(1))

    # if the job description didn't include explicit "Required Skills" header,
    # fall back to extracting technical terms from the whole text so we still
    # get a usable list for matching.
    if not jd["required_skills"]:
        jd["required_skills"] = extract_skills(text)

    # simple experience requirement: e.g. "3+ years" or "5 years"
    exp = re.search(r"(\d+\+?\s*years?[^\n]*)", text, re.I)
    if exp:
        jd["required_experience"] = exp.group(1)

    edu = re.search(r"(Bachelor|Master|PhD|degree[^\n]*)", text, re.I)
    if edu:
        jd["education_requirements"] = edu.group(1)

    return jd
