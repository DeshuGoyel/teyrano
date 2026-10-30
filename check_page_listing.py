with open(r"G:\app\property\frontend\index.html", "r", encoding="utf-8", errors="ignore") as f:
    text = f.read()

import re
m = re.search(r'function pageListing\(.*?\)\{.*?\n\}', text, re.DOTALL)
if m:
    s = m.group(0)
    print("photoTour in pageListing:", "photoTour" in s)
    print("open3D in pageListing:", "open3D" in s)
    print("openAR in pageListing:", "openAR" in s)
    print("bldHTML in pageListing:", "bldHTML" in s)
    print("stayCost in pageListing:", "stayCost" in s)
    print("fav in pageListing:", "fav" in s)
    print("allIn in pageListing:", "allIn" in s)
    print("Length of pageListing:", len(s))
