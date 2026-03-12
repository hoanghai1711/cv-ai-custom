import re
from typing import List, Set
import spacy
from unidecode import unidecode            # pip install unidecode

# skillNer will perform the actual extraction; we no longer rely on the
# ner_extractor helper inside this module (the main service imports it
# separately when it needs a full NER analysis).
from skillNer.skill_extractor_class import SkillExtractor
from skillNer.general_params import SKILL_DB

# Load model spaCy
_nlp = spacy.load("en_core_web_lg")

from spacy.matcher import PhraseMatcher

# initialize skill extractor
_skill_extractor = SkillExtractor(_nlp, phraseMatcher=PhraseMatcher, skills_db=SKILL_DB)

# simple bilingual keyword list to catch Vietnamese terms and acronyms
KEYWORD_SKILLS: Set[str] = {
    "manual testing", "kiem thu thu cong", "kiểm thử thủ công",
    "test case", "bug report", "selenium", "postman", "sql", "jira", "git",
    "php", "laravel", "automation", "cypress", "jenkins",
    # generic tech/ai words
    "machine learning", "nlp", "natural language processing",
    "python", "java", "php"
}


def normalize_text(text: str) -> str:
    """Lowercase, strip punctuation and accents for simple keyword matching."""
    t = text.lower()
    t = unidecode(t)
    t = re.sub(r"[^\w\s]", " ", t)
    t = re.sub(r"\s+", " ", t).strip()
    return t

def extract_skills(text: str) -> List[str]:
    """Return a list of normalized skills found in the text.

    Combines the English skillNer database with a small keyword list that
    includes Vietnamese terms and acronyms.  The returned strings are
    already lower‑cased and normalized (accents removed).
    """
    norm = normalize_text(text)
    skills: Set[str] = set()

    # run the english model first
    try:
        annotations = _skill_extractor.annotate(text)
        for group in ("full_matches", "ngram_scored"):
            for match in annotations["results"].get(group, []):
                name = match.get("skill_name") or match.get("doc", {}).get("text", "")
                if name:
                    skills.add(normalize_text(name))
    except Exception:
        # skillNer occasionally crashes; fall back gracefully
        pass

    # keyword lookup
    for kw in KEYWORD_SKILLS:
        if kw in norm:
            skills.add(kw)

    return sorted(skills)

# improved experience extractor

def extract_experience_years(text: str) -> float:
    t = text.lower()
    patterns = [
        r'(\d+)\+?\s*năm',                # Vietnamese
        r'(\d+)\+?\s*years?',
        r'(\d+)\+?\s*yr?s?\s+exp',
    ]
    for pat in patterns:
        m = re.search(pat, t)
        if m:
            return float(m.group(1))
    return 0.0