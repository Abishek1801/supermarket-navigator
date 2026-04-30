import cv2
import numpy as np
import requests
import time
from ultralytics import YOLO
import json

# --- 1. CONFIGURATION ---
# IMPORTANT: Make sure this URL is correct!
VIDEO_STREAM_URL = "http://10.34.112.117:8080/video" 
BACKEND_URL = "http://127.0.0.1:8000/update-user-location"
USER_ID = "live_demo_user"
CALIBRATION_FILE = "calibration_data.json"

# --- 2. LOAD CALIBRATION and INITIALIZE ---
try:
    # Load the points created by the visual_calibrator.py tool
    with open(CALIBRATION_FILE) as f:
        calibration_data = json.load(f)
    
    source_points = np.float32(calibration_data["source_points"])
    destination_points = np.float32(calibration_data["destination_points"])
    
    # Calculate the Homography Matrix (the "magic key")
    homography_matrix, _ = cv2.findHomography(source_points, destination_points)
    print("✅ Calibration data loaded and homography matrix calculated.")

    model = YOLO("yolov8n.pt")
    cap = cv2.VideoCapture(VIDEO_STREAM_URL)
    if not cap.isOpened():
        raise ConnectionError(f"Could not connect to video stream at '{VIDEO_STREAM_URL}'")
    print("✅ Connected to live stream and ready to track.")

except FileNotFoundError:
    print(f"❌ Error: Calibration file '{CALIBRATION_FILE}' not found.")
    print("   Please run the 'visual_calibrator.py' script first to create it.")
    exit()
except Exception as e:
    print(f"❌ An error occurred during initialization: {e}")
    exit()

# --- 3. MAIN TRACKING LOOP ---
while cap.isOpened():
    success, frame = cap.read()
    if not success:
        time.sleep(2)
        continue

    results = model(frame, classes=[0], verbose=False)

    if results[0].boxes:
        try:
            largest_box = max(results[0].boxes, key=lambda box: (box.xyxy[0][2] - box.xyxy[0][0]) * (box.xyxy[0][3] - box.xyxy[0][1]))
            x1, y1, x2, y2 = largest_box.xyxy[0]
            
            # Get the person's feet location in the camera view
            person_camera_coord = np.array([[(x1 + x2) / 2, y2]], dtype='float32')

            # Use the loaded homography matrix to transform the coordinate
            person_map_location = cv2.perspectiveTransform(person_camera_coord.reshape(-1, 1, 2), homography_matrix)
            map_x, map_y = person_map_location[0][0]
            
            # Send the final, correct coordinate to the backend
            try:
                payload = {"user_id": USER_ID, "x": float(map_x), "y": float(map_y)}
                requests.post(BACKEND_URL, json=payload, timeout=0.5)
            except requests.exceptions.RequestException:
                pass
        except ValueError:
            pass