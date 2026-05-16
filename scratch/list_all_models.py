import google.generativeai as genai

def list_all():
    api_key = "AIzaSyASMcsyeFUAb5McPo0WsSFwdFR4p3ADl_s"
    genai.configure(api_key=api_key)
    print("Available models:")
    for m in genai.list_models():
        if 'generateContent' in m.supported_generation_methods:
            print(f"- {m.name}")

if __name__ == "__main__":
    list_all()
