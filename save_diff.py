import difflib

with open(r"G:\app\property\app_listing.txt", "r", encoding="utf-8") as f:
    app_lines = f.readlines()

with open(r"G:\app\property\labs_listing.txt", "r", encoding="utf-8") as f:
    labs_lines = f.readlines()

diff = list(difflib.unified_diff(app_lines, labs_lines, fromfile='App', tofile='Labs', n=1))
with open(r"G:\app\property\listing_diff.patch", "w", encoding="utf-8") as out:
    out.writelines(diff)

print(f"Diff saved: {len(diff)} lines")
