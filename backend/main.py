import json
import math
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from pydantic import BaseModel
from typing import List
import networkx as nx

# --- 1. SETUP ---
app = FastAPI()

# Load the store layout data
with open("store_layout.json") as f:
    layout_data = json.load(f)

# Create the store graph
STORE_GRAPH = nx.Graph()
nodes = layout_data["nodes"]
for node in nodes:
    STORE_GRAPH.add_node(node["id"], **node)

# Create edges between all nodes, weighted by distance
for i in range(len(nodes)):
    for j in range(i + 1, len(nodes)):
        node1 = nodes[i]
        node2 = nodes[j]
        distance = math.sqrt((node1['x'] - node2['x'])**2 + (node1['y'] - node2['y'])**2)
        STORE_GRAPH.add_edge(node1['id'], node2['id'], weight=distance)

print("Backend Ready: Store graph created successfully.")

# --- 2. DEMO PATH GENERATION ---
class ShoppingListRequest(BaseModel):
    items: List[str]

@app.post("/generate-path")
async def generate_path(request: ShoppingListRequest):
    """
    This endpoint simulates the LLM call for the demo.
    It reads a cached response and then calculates the real path.
    """
    print(f"Received request for shopping list: {request.items}")
    
    # DEMO HACK: Instead of calling an LLM, load the pre-generated response
    with open("cached_llm_response.json") as f:
        llm_output = json.load(f)
    
    optimal_node_order = llm_output["optimal_node_order"]
    
    # PATHFINDING (REAL LOGIC): Calculate the full path using the graph
    full_path_coords = []
    for i in range(len(optimal_node_order) - 1):
        source_node = optimal_node_order[i]
        target_node = optimal_node_order[i+1]
        
        path_segment_ids = nx.astar_path(STORE_GRAPH, source_node, target_node, weight="weight")
        
        # Convert node IDs to (x,y) coordinates
        for node_id in path_segment_ids:
            if node_id not in [p.get("id") for p in full_path_coords]: # Avoid duplicates
                node_data = STORE_GRAPH.nodes[node_id]
                full_path_coords.append({"id": node_id, "x": node_data['x'], "y": node_data['y']})

    print("Generated path successfully.")
    return {
        "llm_reasoned_order": optimal_node_order,
        "final_path_coordinates": full_path_coords
    }

# --- 3. LIVE TRACKING WEBSOCKET ---
class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def broadcast(self, message: str):
        for connection in self.active_connections:
            await connection.send_text(message)

manager = ConnectionManager()

@app.post("/update-user-location")
async def update_user_location(location: dict):
    """
    Receives location from the CV script and broadcasts it to the frontend.
    """
    user_id = location.get("user_id")
    x = location.get("x")
    y = location.get("y")
    
    print(f"Received location update: User {user_id} at ({x:.0f}, {y:.0f})")
    await manager.broadcast(json.dumps({"x": x, "y": y}))
    return {"status": "location updated"}


@app.websocket("/ws/track")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            # Keep the connection alive
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)
        print("Frontend disconnected.")