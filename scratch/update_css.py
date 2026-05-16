
import sys
import os

path = r'c:\Users\Pc\Desktop\project\frontend\src\index.css'
if not os.path.exists(path):
    print(f"File not found: {path}")
    sys.exit(1)

with open(path, 'rb') as f:
    content = f.read().decode('utf-8', 'ignore')

knowledge_style = """
/* --- Knowledge Engine Custom Styles --- */
.knowledge-engine-title {
  font-size: 5.5rem !important;
  font-family: 'Space Grotesk', sans-serif !important;
  font-weight: 900 !important;
  letter-spacing: -3px !important;
  line-height: 0.9 !important;
  background: linear-gradient(135deg, #fff 0%, #fb923c 100%) !important;
  -webkit-background-clip: text !important;
  -webkit-text-fill-color: transparent !important;
  display: inline-block;
  padding: 10px 0;
  margin-left: 15px;
}

.ai-extraction-card {
  min-height: 550px !important;
}

.ai-extraction-card .row-card-header {
  padding: 60px 40px !important;
}

.ai-extraction-card .feature-card-title {
  font-size: 3.2rem !important;
  font-weight: 900 !important;
  letter-spacing: -1.5px !important;
}

.study-plan-card .feature-card-title {
  font-size: 2.8rem !important;
  font-weight: 800 !important;
  letter-spacing: -1px !important;
}

.ai-extraction-card .row-card-body {
  padding: 40px !important;
}
"""

if "/* --- Knowledge Engine Custom Styles --- */" not in content:
    content += knowledge_style

with open(path, 'wb') as f:
    f.write(content.encode('utf-8'))
print("CSS updated successfully")
