import sys
sys.path.insert(0, r'c:/Users/HOANG MINH HAI/Downloads/cv-ai-customupdate/cv-ai-custom/ai-service')

try:
    import app.skills
    print('import succeeded, skill extractor=', app.skills._skill_extractor)
except Exception as e:
    print('import failed', e)
    raise