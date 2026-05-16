import google.generativeai as genai
import sys

def test_gemini():
    api_key = "AIzaSyASMcsyeFUAb5McPo0WsSFwdFR4p3ADl_s"
    genai.configure(api_key=api_key)
    model = genai.GenerativeModel('gemini-2.0-flash-lite')
    
    try:
        print("Testing Gemini API key...")
        response = model.generate_content("Hello, this is a test.")
        print("Response received successfully!")
        print(f"Response text: {response.text}")
        return True
    except Exception as e:
        print(f"Error during Gemini API call: {str(e)}")
        if "429" in str(e) or "quota" in str(e).lower():
            print("QUOTA_FULL")
        else:
            print("OTHER_ERROR")
        return False

if __name__ == "__main__":
    test_gemini()
