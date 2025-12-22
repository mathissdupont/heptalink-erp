import json
import time
import uuid
from datetime import datetime, timedelta

import jwt
import requests


BASE = "http://localhost:5000"
SECRET = "super-secret-jwt-key-change-this-in-production"  # matches default in auth_deps_flask.py


def make_token() -> str:
    now = int(time.time())
    payload = {
        "sub": "smoke-admin",
        "email": "smoke-admin@local",
        "role": "admin",
        "is_superuser": True,
        "iat": now,
        "exp": now + 60 * 60,
    }
    return jwt.encode(payload, SECRET, algorithm="HS256")


def req(method: str, path: str, token: str, **kwargs):
    url = BASE + path
    headers = kwargs.pop("headers", {})
    headers["Authorization"] = f"Bearer {token}"
    headers.setdefault("Content-Type", "application/json")
    r = requests.request(method, url, headers=headers, timeout=10, **kwargs)
    try:
        body = r.json()
    except Exception:
        body = r.text
    return r.status_code, body


def main() -> None:
    token = make_token()

    # Wait for backend to be up
    deadline = time.time() + 20
    last_err = None
    while time.time() < deadline:
        try:
            r = requests.get(BASE + "/health", timeout=2)
            if r.status_code in (200, 404):
                break
        except Exception as exc:
            last_err = exc
        time.sleep(0.5)
    else:
        raise RuntimeError(f"Backend not reachable at {BASE} (last error: {last_err})")

    # 1) presets list
    code, body = req("GET", "/api/personnel/presets?activeOnly=true", token)
    print("GET presets", code)
    assert code == 200, body

    # Ensure at least one preset exists (DB inserts defaults)
    presets = body.get("data") or []
    assert isinstance(presets, list)

    # 2) create employee (needed for shifts)
    suffix = uuid.uuid4().hex[:8]
    emp_payload = {
        "firstName": "Test",
        "lastName": f"User{suffix}",
        "email": f"test.user.{suffix}@example.com",
        "phone": "5550000000",
        "department": "IT",
        "position": "Engineer",
        "salary": 1000,
        "salaryPaymentDay": 1,
        "startDate": datetime.utcnow().strftime("%Y-%m-%d"),
        "status": "ACTIVE",
        "workType": "Vardiyalı",
        "isShiftWorker": True,
    }
    code, body = req("POST", "/api/personnel/employees", token, data=json.dumps(emp_payload))
    print("POST employee", code)
    assert code in (200, 201), body
    employee_id = (body.get("data") or {}).get("id")
    assert employee_id, body

    # 3) create a shift
    day = datetime.utcnow().strftime("%Y-%m-%d")
    shift_payload = {
        "employeeId": employee_id,
        "date": day,
        "startTime": "08:00",
        "endTime": "16:00",
        "type": "CUSTOM",
        "notes": "smoke",
    }
    code, body = req("POST", "/api/personnel/shifts", token, data=json.dumps(shift_payload))
    print("POST shift", code)
    assert code in (200, 201), body
    shift_id = (body.get("data") or {}).get("id")
    assert shift_id, body

    # 4) create overlapping shift (should 409)
    shift_payload2 = {
        "employeeId": employee_id,
        "date": day,
        "startTime": "12:00",
        "endTime": "18:00",
        "type": "CUSTOM",
        "notes": "overlap",
    }
    code, body = req("POST", "/api/personnel/shifts", token, data=json.dumps(shift_payload2))
    print("POST shift overlap", code)
    assert code == 409, body

    # 5) list shifts with range filter
    start = day
    end = (datetime.utcnow() + timedelta(days=7)).strftime("%Y-%m-%d")
    code, body = req("GET", f"/api/personnel/shifts?startDate={start}&endDate={end}", token)
    print("GET shifts range", code)
    assert code == 200, body
    items = body.get("data") or []
    assert any(int(x.get("id")) == int(shift_id) for x in items), body

    # 6) auto-plan (uses first active preset)
    preset_id = (presets[0].get("id") if presets else 1)
    auto_payload = {
        "presetId": preset_id,
        "startDate": day,
        "endDate": (datetime.utcnow() + timedelta(days=2)).strftime("%Y-%m-%d"),
        "onlyShiftWorkers": True,
    }
    code, body = req("POST", "/api/personnel/shifts/auto-plan", token, data=json.dumps(auto_payload))
    print("POST auto-plan", code)
    assert code == 200, body
    assert "data" in body and "created" in body["data"], body

    print("\n✅ Personnel shift system smoke-test passed")


if __name__ == "__main__":
    main()
