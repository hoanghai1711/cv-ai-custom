from app.skills import extract_skills

cv = "Experienced Python developer with expertise in machine learning and NLP."
jd = "We are looking for a machine learning engineer with NLP experience."

print('cv skills', extract_skills(cv))
print('jd skills', extract_skills(jd))
