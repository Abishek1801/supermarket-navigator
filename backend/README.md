# Supermarket Navigator Backend

Originally built as `globe-strat-cv`, this folder now serves as the backend/CV layer of the unified `Supermarket Navigator` project.

## CV Demo

Computer vision prototype for in-store shopper localization and route visualization.

This project was built as a hackathon demo to show how computer vision can detect a shopper in video, map that position onto a store blueprint, and stream the result to a simple frontend in real time.

## What It Does

- Detects a person in a video stream using YOLOv8.
- Estimates the shopper's position using the bottom center of the detected bounding box.
- Maps camera coordinates onto a 2D store blueprint using homography.
- Streams live position updates over WebSockets.
- Visualizes the tracked shopper as a moving dot on a store map.
- Includes a separate path-planning demo backed by a FastAPI service and a small store graph.

## Project Structure

- `main.py`: FastAPI backend for path generation, WebSocket broadcasting, and location updates.
- `cv_producer.py`: CV pipeline that runs detection, applies the homography transform, and sends coordinates to the backend.
- `visual_calibrator.py`: Interactive calibration tool for selecting matching points between the camera frame and the blueprint.
- `path_builder.py`: Helper tool for manually sketching a demo route from a video frame.
- `index.html`: Lightweight frontend that displays the blueprint and the tracked shopper location.
- `store_layout.json`: Small graph of store nodes used by the path-generation demo.
- `product_locations.json`: Sample product-to-node mapping for the demo.
- `cached_llm_response.json`: Cached mock "LLM" result used to drive route ordering during the hackathon demo.
- `demo_walk.mp4`: Demo walkthrough video.
- `blueprint.png`: Store map used by the frontend and calibration flow.

## How It Works

### 1. Calibration

`visual_calibrator.py` captures a camera frame and asks you to click four matching points:

- Four points from the camera view
- The same four points on the blueprint

Those point pairs are saved to `calibration_data.json`.

### 2. Homography Mapping

`cv_producer.py` loads the calibration points and computes a homography matrix with OpenCV. This lets the project transform a location from camera space into map space.

### 3. Person Detection

The tracker runs YOLOv8 and looks for a person class. It uses the bottom center of the largest detected person bounding box as the estimated floor contact point.

### 4. Live Visualization

The transformed `(x, y)` position is posted to the FastAPI backend. The backend rebroadcasts those updates over WebSockets, and `index.html` renders the shopper as a moving dot on top of the blueprint.

## Demo Modes

### Live Tracking Demo

Use this mode if you want to show the computer vision workflow:

1. Start the FastAPI backend.
2. Open the frontend in a browser.
3. Run the calibration tool if you need fresh calibration.
4. Start the CV tracker.

### Route Planning Demo

Use this mode if you want to show the store-navigation concept:

1. Start the FastAPI backend.
2. Call `POST /generate-path`.
3. The backend reads a cached route order and generates a graph path through the store layout.

## Setup

### Prerequisites

- Python 3.10+
- pip

### Install dependencies

```bash
pip install -r requirements.txt
```

### Run the backend

```bash
uvicorn main:app --reload
```

### Serve the frontend

From this folder, you can use any static server. For example:

```bash
python3 -m http.server 4173
```

Then open:

```text
http://127.0.0.1:4173
```

### Run the tracker

```bash
python3 cv_producer.py
```

### Run calibration

```bash
python3 visual_calibrator.py
```

## Important Notes

- `cv_producer.py` and `visual_calibrator.py` currently use a hardcoded video stream URL. Update that value before running the live camera version.
- `calibration_data.json` is intentionally gitignored because it is generated locally and depends on your camera/scene setup.
- YOLO weights are downloaded on first run and are also gitignored.
- The route-planning endpoint uses cached mock LLM output because this was designed as a fast hackathon demo.

## Recommended Demo Narrative

If you are presenting this as a computer vision project, the strongest story is:

1. A person is detected in the video feed.
2. Their physical location is projected onto a 2D store map.
3. The system streams that position in real time to a frontend.
4. This creates a foundation for indoor navigation, shopper assistance, and route optimization.

## Limitations

- Single-person demo assumptions.
- Hardcoded configuration values.
- No camera management UI.
- No production deployment packaging.
- The path-generation portion is partly mocked for demo speed.

## Why This Project Matters

This repo demonstrates practical CV concepts that are valuable beyond a hackathon:

- object detection
- coordinate transformation
- homography
- real-time streaming
- spatial visualization
- human tracking in constrained environments

## License

This project is provided for portfolio and demo purposes.
