import re
from typing import Dict, List

# Replace pdfplumber with PyMuPDF for more reliable extraction
import fitz  # pip install pymupdf
from docx import Document

# helpers live in skills module
from .skills import extract_skills, extract_experience_years, normalize_text

def extract_text_from_pdf(file_path: str) -> str:
    """Extract text from PDF using PyMuPDF; preserves line breaks."""
    text_parts: List[str] = []
    with fitz.open(file_path) as doc:
        for page in doc:
            page_text = page.get_text("text")
            if page_text:
                text_parts.append(page_text)
    return "\n".join(text_parts).strip()

def extract_text_from_docx(file_path: str) -> str:
    """Extract text from DOCX file using python-docx."""
    doc = Document(file_path)
    text = "\n".join([para.text for para in doc.paragraphs])
    return text.strip()

# ---------------------------------------------------------------------------
# structured parsing helpers for ATS-style analysis
# ---------------------------------------------------------------------------

def parse_cv(text: str) -> dict:
    """Heuristic CV parser that returns individual sections.

    - normalizes text for easier regex matching
    - uses helper functions in skills.py
    """
    sections = {
        "name": "",
        "email": "",
        "phone": "",
        "skills": [],
        "experience": [],
        "education": [],
        "projects": [],
    }

    norm = normalize_text(text)

    # candidate name: first capitalized group of words
    m = re.search(r"([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)", text)
    if m:
        sections["name"] = m.group(1)

    # email / phone same as before
    em = re.findall(r"[A-Za-z0-9\._%+-]+@[A-Za-z0-9\.-]+\.[A-Za-z]{2,}", text)
    if em:
        sections["email"] = em[0]
    ph = re.findall(r"\+?\d[\d\-\s]{7,}\d", text)
    if ph:
        sections["phone"] = ph[0]

    # skills & experience via dedicated helpers
    sections["skills"] = extract_skills(text)
    sections["experience"] = [f"{extract_experience_years(text)} years"]

    # education: simple keyword search in normalized text
    edu = re.findall(r"(bachelor|master|phd|cse|cntt|khoa hoc may tinh)[^\n]*", norm)
    sections["education"] = edu

    # projects: look for Vietnamese and English labels
    proj = re.findall(r"project[s]?:\s*(.+)", text, re.I)
    sections["projects"] = proj

    return sections
