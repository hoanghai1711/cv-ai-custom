"""Wrapper around a pretrained resume NER model.

The original implementation imported the heavy `transformers` library
at module import time.  that meant simply importing `ner_extractor`
would fail if the dependencies weren't satisfied, which made running
basic scripts (or building docs) painful.  We now perform the import
safely and surface friendly errors.
"""

from typing import Dict, List, Any
import re

# try to load transformers-related symbols; if unavailable we still allow
# the module to be imported but its APIs will raise informative errors.
_try_load_transformers = True
try:
    from transformers import AutoTokenizer, AutoModelForTokenClassification, pipeline
except ImportError:
    _try_load_transformers = False

if _try_load_transformers:
    # Tải mô hình và tokenizer (chỉ một lần khi khởi động)
    _model_name = "yashpwr/resume-ner-bert-v2"
    _tokenizer = AutoTokenizer.from_pretrained(_model_name)
    _model = AutoModelForTokenClassification.from_pretrained(_model_name)

    # Tạo pipeline NER
    _ner_pipeline = pipeline(
        "ner",
        model=_model,
        tokenizer=_tokenizer,
        aggregation_strategy="simple"  # Gộp các token liên tiếp thành một entity
    )
else:
    _ner_pipeline = None

def extract_information(text: str) -> Dict[str, List[Dict[str, Any]]]:
    """
    Trích xuất tất cả thông tin từ CV bằng NER.
    Trả về dictionary với các loại entity khác nhau.

    Raises
    ------
    RuntimeError
        Nếu thư viện `transformers` chưa được cài đặt hoặc pipeline không khởi tạo được.
    """
    if _ner_pipeline is None:
        raise RuntimeError("NER pipeline unavailable: install 'transformers' and ensure the model can be downloaded.")

    # Giới hạn độ dài văn bản để tránh quá tải (BERT thường giới hạn 512 token)
    # Thực tế có thể xử lý từng phần, nhưng demo này ta lấy 1000 ký tự đầu
    truncated_text = text[:10000]  # ~2000-3000 token
    
    results = _ner_pipeline(truncated_text)
    
    # Phân loại kết quả theo nhãn
    organized = {
        "skills": [],
        "experience": [],
        "education": [],
        "organizations": [],
        "designations": [],
        "locations": [],
        "dates": [],
        "others": []
    }
    
    label_mapping = {
        "SKILL": "skills",
        "EXPERIENCE": "experience",
        "EDUCATION": "education",
        "ORG": "organizations",
        "DESIGNATION": "designations",
        "LOC": "locations",
        "DATE": "dates"
    }
    
    for entity in results:
        entity_text = entity["word"]
        entity_label = entity["entity_group"]
        score = entity["score"]
        
        category = label_mapping.get(entity_label, "others")
        
        organized[category].append({
            "text": entity_text,
            # round may still return numpy types, ensure native float
            "confidence": float(round(score, 3))
        })
    
    # Loại bỏ trùng lặp (có thể cùng một kỹ năng xuất hiện nhiều lần)
    for category in organized:
        unique_items = []
        seen = set()
        for item in organized[category]:
            if item["text"] not in seen:
                seen.add(item["text"])
                unique_items.append(item)
        organized[category] = unique_items
    
    return organized

def extract_skills(text: str) -> List[str]:
    """Chỉ trích xuất kỹ năng (giữ tương thích với hàm cũ)"""
    info = extract_information(text)
    return [skill["text"] for skill in info["skills"]]


def extract_experience_years(text: str) -> float:
    """Trích xuất số năm kinh nghiệm (có thể từ entity EXPERIENCE hoặc regex)"""
    info = extract_information(text)
    
    # Thử lấy từ entity EXPERIENCE trước
    for exp in info["experience"]:
        # Tìm số năm trong chuỗi (ví dụ: "5 years", "3+ years")
        match = re.search(r'(\d+)(?:\+)?\s*years?', exp["text"].lower())
        if match:
            return float(match.group(1))
    
    # Fallback: dùng regex như cũ nếu không tìm thấy
    patterns = [
        r'(\d+)\+?\s*years?\s+of\s+experience',
        r'experience.*?(\d+)\+?\s*years?',
        r'(\d+)\+?\s*yr?s?\s+exp',
    ]
    text_lower = text.lower()
    for pattern in patterns:
        match = re.search(pattern, text_lower)
        if match:
            return float(match.group(1))
    return 0.0

def extract_experience_years(text: str) -> float:
    """Trích xuất số năm kinh nghiệm (có thể từ entity EXPERIENCE hoặc regex)"""
    info = extract_information(text)
    
    # Thử lấy từ entity EXPERIENCE trước
    for exp in info["experience"]:
        # Tìm số năm trong chuỗi (ví dụ: "5 years", "3+ years")
        match = re.search(r'(\d+)(?:\+)?\s*years?', exp["text"].lower())
        if match:
            return float(match.group(1))
    
    # Fallback: dùng regex như cũ nếu không tìm thấy
    patterns = [
        r'(\d+)\+?\s*years?\s+of\s+experience',
        r'experience.*?(\d+)\+?\s*years?',
        r'(\d+)\+?\s*yr?s?\s+exp',
    ]
    text_lower = text.lower()
    for pattern in patterns:
        match = re.search(pattern, text_lower)
        if match:
            return float(match.group(1))
    return 0.0