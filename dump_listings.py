import sys
sys.stdout.reconfigure(encoding='utf-8')
import re

with open(r"G:\app\property\bundle_extracted\Teyrano_App.html", "r", encoding="utf-8", errors="ignore") as f:
    app_text = f.read()

with open(r"G:\app\property\bundle_extracted\Teyrano_Labs.html", "r", encoding="utf-8", errors="ignore") as f:
    labs_text = f.read()

def get_body(fn_name, text):
    m = re.search(r'function\s+' + fn_name + r'\([^)]*\)\{(.*?)\n\}', text, re.DOTALL)
    return m.group(1) if m else ""

app_listing = get_body('pageListing', app_text)
labs_listing = get_body('pageListing', labs_text)

print(f"App pageListing length: {len(app_listing)}")
print(f"Labs pageListing length: {len(labs_listing)}")

# Find differences
with open(r"G:\app\property\app_listing.txt", "w", encoding="utf-8") as f:
    f.write(app_listing)

with open(r"G:\app\property\labs_listing.txt", "w", encoding="utf-8") as f:
    f.write(labs_listing)

print("Saved app_listing.txt and labs_listing.txt")
