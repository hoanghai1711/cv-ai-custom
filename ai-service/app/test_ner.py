# make sure the parent directory (which contains the `app` package)
# is on sys.path so that both `python -m app.test_ner` and `python
# test_ner.py` work from the `app/` directory.
import os, sys
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.ner_extractor import extract_information


def main():
    text = """
John Doe
Email: john@example.com | Phone: 0123456789

EXPERIENCE
Software Engineer at ABC Tech (2019-2022)
- Developed web applications using Python, Django, React
- Led a team of 3 developers

EDUCATION
Bachelor of Computer Science, University of Technology (2015-2019)

SKILLS
Python, Django, React, SQL, Docker, AWS
"""

    info = extract_information(text)
    print("=== KẾT QUẢ TRÍCH XUẤT ===")
    for category, items in info.items():
        if items:
            print(f"\n{category.upper()}:")
            for item in items:
                print(f"  - {item['text']} (conf: {item['confidence']})")


if __name__ == "__main__":
    main()