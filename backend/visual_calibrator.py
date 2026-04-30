import cv2
import json
import numpy as np

# --- CONFIGURATION ---
# IMPORTANT: Put the URL from your IP Webcam app here!
VIDEO_STREAM_URL = "http://10.34.112.117:8080/video" 
BLUEPRINT_PATH = "blueprint.png"  # The path to your beautiful blueprint image
OUTPUT_FILE = "calibration_data.json"

# Global lists to store the pairs of points
source_points = []
destination_points = []
point_counter = 0

# --- MOUSE CLICK HANDLERS ---
def camera_click_event(event, x, y, flags, params):
    global point_counter
    if event == cv2.EVENT_LBUTTONDOWN and len(source_points) == point_counter:
        source_points.append([x, y])
        print(f"✅ Point {point_counter + 1} logged from CAMERA view at ({x}, {y}).")
        print(f"   Now, please click the corresponding point on the BLUEPRINT map.")
        cv2.circle(camera_frame, (x, y), 7, (0, 255, 0), -1)
        cv2.imshow("1. Camera View (Click Here First)", camera_frame)

def blueprint_click_event(event, x, y, flags, params):
    global point_counter
    if event == cv2.EVENT_LBUTTONDOWN and len(destination_points) < len(source_points):
        destination_points.append([x, y])
        print(f"✅ Point {point_counter + 1} logged from BLUEPRINT view at ({x}, {y}).")
        point_counter += 1
        cv2.circle(blueprint_image, (x, y), 7, (0, 0, 255), -1)
        cv2.imshow("2. Blueprint Map (Click Here Second)", blueprint_image)
        if point_counter < 4:
            print(f"\n--- Please click on Point {point_counter + 1} on the CAMERA view. ---")
        else:
            print("\nAll 4 points have been collected! Press 's' to save or 'q' to quit.")

# --- MAIN SCRIPT ---
# Load the blueprint image
blueprint_image = cv2.imread(BLUEPRINT_PATH)
if blueprint_image is None:
    print(f"Error: Could not load blueprint image from '{BLUEPRINT_PATH}'")
    exit()

# Get a single frame from the camera to use for calibration
cap = cv2.VideoCapture(VIDEO_STREAM_URL)
if not cap.isOpened():
    print(f"Error: Could not connect to the video stream at '{VIDEO_STREAM_URL}'")
    exit()
success, camera_frame = cap.read()
if not success:
    print("Error: Could not read a frame from the video stream.")
    exit()

# Create windows and set mouse callbacks
cv2.namedWindow("1. Camera View (Click Here First)")
cv2.namedWindow("2. Blueprint Map (Click Here Second)")
cv2.setMouseCallback("1. Camera View (Click Here First)", camera_click_event)
cv2.setMouseCallback("2. Blueprint Map (Click Here Second)", blueprint_click_event)

print("--- VISUAL CALIBRATOR ---")
print("We will select 4 corresponding points from each view.")
print("\n--- Please click on Point 1 on the CAMERA view. ---")

while True:
    cv2.imshow("1. Camera View (Click Here First)", camera_frame)
    cv2.imshow("2. Blueprint Map (Click Here Second)", blueprint_image)
    
    key = cv2.waitKey(1) & 0xFF
    if point_counter == 4:
        if key == ord('s'):
            calibration_data = {
                "source_points": source_points,
                "destination_points": destination_points
            }
            with open(OUTPUT_FILE, 'w') as f:
                json.dump(calibration_data, f, indent=2)
            print(f"\n✅ Calibration data saved successfully to {OUTPUT_FILE}")
            break
    
    if key == ord('q'):
        print("\n🛑 Quit without saving.")
        break

cap.release()
cv2.destroyAllWindows()