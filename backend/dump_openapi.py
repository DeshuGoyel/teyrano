import json
import sys
import os

# Add backend directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.main import app

def generate_spec():
    spec = app.openapi()
    
    # Save to backend/openapi.json
    backend_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "openapi.json")
    with open(backend_path, "w", encoding="utf-8") as f:
        json.dump(spec, f, indent=2)
        
    # Save to root openapi.json
    root_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "openapi.json")
    with open(root_path, "w", encoding="utf-8") as f:
        json.dump(spec, f, indent=2)
        
    print(f"Generated OpenAPI specification ({len(spec['paths'])} endpoints) at:")
    print(f"- {backend_path}")
    print(f"- {root_path}")

if __name__ == "__main__":
    generate_spec()
