import sys
from pathlib import Path

from flask import Flask

# Ensure workspace root is on sys.path so `src.*` imports work when running as a script.
ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from src.app.personnel.backend import init_personnel_module


def main() -> None:
    app = Flask(__name__)
    init_personnel_module(app)

    for rule in sorted(app.url_map.iter_rules(), key=lambda r: r.rule):
        if rule.rule.startswith('/api/personnel/'):
            methods = ','.join(sorted([m for m in rule.methods if m in {'GET', 'POST', 'PUT', 'DELETE'}]))
            print(f"{methods:17} {rule.rule:40} -> {rule.endpoint}")


if __name__ == '__main__':
    main()
