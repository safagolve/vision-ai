import google.generativeai as genai
import sys

api_key = "AIzaSyASMcsyeFUAb5McPo0WsSFwdFR4p3ADl_s"
genai.configure(api_key=api_key)
model = genai.GenerativeModel('gemini-pro-latest')

try:
    response = model.generate_content("Hello, are you working?")
    print(f"Success! Response: {response.text}")
except Exception as e:
    print(f"Error: {e}")
    sys.exit(1)
