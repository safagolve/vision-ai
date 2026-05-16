import google.generativeai as genai
api_key = "AIzaSyASMcsyeFUAb5McPo0WsSFwdFR4p3ADl_s"
genai.configure(api_key=api_key)
for m in genai.list_models():
  if 'generateContent' in m.supported_generation_methods:
    print(m.name)
