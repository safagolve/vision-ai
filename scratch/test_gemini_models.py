import google.generativeai as genai

def test_models():
    api_key = "AIzaSyASMcsyeFUAb5McPo0WsSFwdFR4p3ADl_s"
    genai.configure(api_key=api_key)
    
    models_to_test = ['gemini-1.5-flash', 'gemini-1.5-pro']
    
    for model_name in models_to_test:
        print(f"\n--- Testing {model_name} ---")
        try:
            model = genai.GenerativeModel(model_name)
            response = model.generate_content("Hi")
            print(f"Success! Response: {response.text}")
        except Exception as e:
            print(f"Error for {model_name}: {str(e)}")

if __name__ == "__main__":
    test_models()
