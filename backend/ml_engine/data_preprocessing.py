import pandas as pd
import os
import re

def clean_text(text):
    text = str(text)
    text = re.sub(r'http\S+\s*', ' ', text)       # remove URLs
    text = re.sub(r'@\S+', ' ', text)             # remove mentions
    # Preserve tech terms: C++, C#, .NET, F# etc. before stripping punctuation
    text = text.replace('C++', 'cplusplus').replace('C#', 'csharp')
    text = text.replace('.NET', 'dotnet').replace('F#', 'fsharp')
    text = text.replace('Node.js', 'nodejs').replace('Vue.js', 'vuejs')
    # Keep alphanumeric, spaces, and hyphens (e.g. "full-stack")
    text = re.sub(r'[^a-zA-Z0-9\s\-]', ' ', text)
    text = re.sub(r'\s+', ' ', text)              # collapse whitespace
    return text.lower().strip()

def load_and_preprocess_data(csv_path="resume.csv"):
    if not os.path.exists(csv_path):
        print(f"Warning: Dataset not found at {csv_path}.")
        return None, None
        
    df = pd.read_csv(csv_path)
    
    # Kaggle's resume dataset usually has 'Category' and 'Resume' columns
    # Adjust column names if they are different in the specific csv
    if 'Category' not in df.columns or 'Resume' not in df.columns:
        # Fallback to guessing columns if it's named differently
        text_col = [c for c in df.columns if 'resume' in c.lower() or 'text' in c.lower()][0]
        label_col = [c for c in df.columns if 'category' in c.lower() or 'role' in c.lower() or 'label' in c.lower()][0]
        df['Category'] = df[label_col]
        df['Resume'] = df[text_col]
        
    # Clean the resume text
    df['cleaned_resume'] = df['Resume'].apply(clean_text)
    
    return df['cleaned_resume'].values, df['Category'].values
