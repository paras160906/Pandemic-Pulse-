import requests
import sys

BASE_URL = "http://127.0.0.1:8000"

def test_all_routes():
    print("[TEST] Testing FastAPI Backend Routes...")
    endpoints = [
        ("/", "Root Health check"),
        ("/countries", "List Countries"),
        ("/country/1", "Country Detail"),
        ("/global-summary", "Global Summary KPIs"),
        ("/predictions?country_id=1&horizon=7", "7-Day Predictions"),
        ("/risk-score?country_id=1", "Risk Classification"),
        ("/compare?country_ids=1,2", "Multi-Country Compare"),
        ("/timeline?country_id=1&granularity=daily", "Daily Timeline"),
        ("/vaccination?country_id=1", "Vaccination Data"),
        ("/hospital-capacity?country_id=1", "Hospital Capacity"),
    ]

    passed = 0
    for path, description in endpoints:
        url = f"{BASE_URL}{path}"
        try:
            res = requests.get(url, timeout=5)
            if res.status_code == 200:
                print(f"  [OK 200] {description} -> {path}")
                passed += 1
            else:
                print(f"  [FAIL {res.status_code}] {description} -> {path}: {res.text}")
        except Exception as e:
            print(f"  [ERROR] {description} -> {path}: {e}")

    print(f"\n[TEST RESULT] {passed}/{len(endpoints)} routes passed successfully.")
    if passed < len(endpoints):
        sys.exit(1)

if __name__ == "__main__":
    test_all_routes()
