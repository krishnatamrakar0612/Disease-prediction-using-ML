import urllib.request
import urllib.error
import json
import sys
import random

BASE_URL = "http://127.0.0.1:8000"

def make_request(url, method="GET", data=None, headers=None):
    if headers is None:
        headers = {}
    
    if data:
        data = json.dumps(data).encode('utf-8')
        headers['Content-Type'] = 'application/json'
    
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req) as response:
            return response.status, json.loads(response.read().decode())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode())
    except Exception as e:
        print(f"Request failed: {e}")
        return 500, str(e)

def test_auth_flow():
    # 1. Register
    print("Testing Registration...")
    username = f"user_{random.randint(1000, 9999)}"
    password = "testpassword"
    
    status, data = make_request(f"{BASE_URL}/api/register", "POST", {"username": username, "password": password})
    if status != 200:
        print(f"Registration failed: {data}")
        return False
    
    access_token = data.get("access_token")
    if not access_token:
        print("No access token returned after registration")
        return False
    print("Registration Successful")

    # 2. Login
    print("Testing Login...")
    status, data = make_request(f"{BASE_URL}/api/login", "POST", {"username": username, "password": password})
    if status != 200:
        print(f"Login failed: {data}")
        return False
    
    login_token = data.get("access_token")
    print("Login Successful")

    # 3. Access Protected Endpoint (Symptoms)
    print("Testing Protected Endpoint (Symptoms)...")
    headers = {"Authorization": f"Bearer {login_token}"}
    status, data = make_request(f"{BASE_URL}/api/symptoms", "GET", headers=headers)
    if status != 200:
        print(f"Accessing symptoms failed: {data}")
        return False
    print("Protected Endpoint Access Successful")

    # 4. Access Protected Endpoint without Token
    print("Testing Access without Token...")
    status, data = make_request(f"{BASE_URL}/api/symptoms", "GET")
    if status != 401:
        print(f"Expected 401, got {status}")
        return False
    print("Access Denied Correctly")

    return True

if __name__ == "__main__":
    try:
        if test_auth_flow():
            print("\nALL TESTS PASSED")
        else:
            print("\nTESTS FAILED")
            sys.exit(1)
    except Exception as e:
        print(f"An error occurred: {e}")
        sys.exit(1)
