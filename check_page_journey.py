with open(r"G:\app\property\frontend\index.html", "r", encoding="utf-8", errors="ignore") as f:
    text = f.read()

import re
m = re.search(r'function pageJourney\(\)\{.*?\n\}', text, re.DOTALL)
if m:
    s = m.group(0)
    print("wishlistHTML in pageJourney:", "wishlistHTML" in s)
    print("Length of pageJourney:", len(s))
