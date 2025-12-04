from fastapi.testclient import TestClient
from backend.main import app
import os

def run_tests():
    with TestClient(app) as client:
        # Global variables for the test session
        token = None
        username = "testuser_api"
        password = "testpassword"

        def test_register_and_login():
            nonlocal token
            # 1. Register
            response = client.post("/api/register", json={"username": username, "password": password})
            # It might fail if user already exists, so we try to login if register fails
            if response.status_code != 200:
                assert response.status_code == 400
                assert response.json()["detail"] == "Username already registered"
            
            # 2. Login
            response = client.post("/api/login", json={"username": username, "password": password})
            assert response.status_code == 200
            data = response.json()
            assert "access_token" in data
            token = data["access_token"]
            print(f"Got token: {token[:10]}...")

        def test_read_main():
            response = client.get("/")
            assert response.status_code == 200
            assert "text/html" in response.headers["content-type"]

        def test_get_symptoms():
            headers = {"Authorization": f"Bearer {token}"}
            response = client.get("/api/symptoms", headers=headers)
            if response.status_code != 200:
                print(f"Get symptoms failed: {response.text}")
            assert response.status_code == 200
            data = response.json()
            assert "symptoms" in data
            assert len(data["symptoms"]) > 0
            assert "back_pain" in data["symptoms"]

        def test_predict():
            headers = {"Authorization": f"Bearer {token}"}
            # Test with a known symptom
            payload = {"symptoms": ["back_pain", "weakness_in_limbs", "neck_pain"]}
            response = client.post("/api/predict", json=payload, headers=headers)
            if response.status_code != 200:
                print(f"Predict failed with status {response.status_code}: {response.text}")
            assert response.status_code == 200
            data = response.json()
            assert "DecisionTree" in data
            assert "RandomForest" in data
            assert "NaiveBayes" in data
            print("Prediction Response:", data)

        test_register_and_login()
        test_read_main()
        test_get_symptoms()
        test_predict()

if __name__ == "__main__":
    try:
        run_tests()
        print("All tests passed!")
    except Exception as e:
        import traceback
        traceback.print_exc()
        print(f"Test failed: {e}")
