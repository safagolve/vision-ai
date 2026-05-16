import google.generativeai as genai

def test_gemini_pro():
    api_key = "AIzaSyASMcsyeFUAb5McPo0WsSFwdFR4p3ADl_s"
    genai.configure(api_key=api_key)
    model = genai.GenerativeModel('gemini-pro-latest')
    
    try:
        print("Testing Gemini Pro Latest API key...")
        response = model.generate_content("Hello, this is a test.")
        print("Response received successfully!")
        print(f"Response text: {response.text}")
        return True
    except Exception as e:
        print(f"Error: {str(e)}")
        return False

if __name__ == "__main__":
    test_gemini_pro()
