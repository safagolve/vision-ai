import os
from dotenv import load_dotenv
from groq import Groq

load_dotenv()

def test_groq():
    client = Groq(api_key=os.getenv("GROQ_API_KEY", ""))
    try:
        print("Testing Groq API key...")
        completion = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "user", "content": "Hi"}],
        )
        print("Response received successfully!")
        print(f"Response text: {completion.choices[0].message.content}")
        return True
    except Exception as e:
        print(f"Error: {str(e)}")
        return False

if __name__ == "__main__":
    test_groq()
