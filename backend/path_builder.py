import cv2
import json

# --- CONFIGURATION ---
VIDEO_PATH = "demo_walk.mp4"
OUTPUT_FILE = "demo_path.json"

# Global list to store the points you click
path_points = []

# This function will be called every time you click the mouse
def click_event(event, x, y, flags, params):
    if event == cv2.EVENT_LBUTTONDOWN:
        # Add the clicked point to our list
        path_points.append({"x": x, "y": y})
        print(f"Point added: ({x}, {y})")

        # Draw a circle on the image to show where you clicked
        cv2.circle(first_frame, (x, y), 5, (0, 0, 255), -1)
        cv2.imshow("Path Builder", first_frame)

# --- MAIN SCRIPT ---
# Open the video to get its first frame
cap = cv2.VideoCapture(VIDEO_PATH)
if not cap.isOpened():
    print(f"Error: Cannot open video file '{VIDEO_PATH}'")
    exit()

success, first_frame = cap.read()
if not success:
    print("Error: Could not read the first frame of the video.")
    exit()

print("--- Path Builder ---")
print("1. Click along the desired path on the image.")
print("2. Press 's' to save the path to a file.")
print("3. Press 'q' to quit without saving.")

# Create a window and set the mouse callback function
cv2.namedWindow("Path Builder")
cv2.setMouseCallback("Path Builder", click_event)

# Show the first frame and wait for user input
cv2.imshow("Path Builder", first_frame)

while True:
    key = cv2.waitKey(1) & 0xFF
    if key == ord('s'):
        with open(OUTPUT_FILE, 'w') as f:
            json.dump({"path_coordinates": path_points}, f, indent=2)
        print(f"\n✅ Path saved successfully to {OUTPUT_FILE}")
        break
    elif key == ord('q'):
        print("\n🛑 Quit without saving.")
        break

cap.release()
cv2.destroyAllWindows()