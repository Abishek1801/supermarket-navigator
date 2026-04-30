# Supermarket Navigator

Computer vision guided supermarket navigation demo with a shopper-facing app stack.

This repository is organized as a single project with two main parts:

- `backend/`: the computer vision and spatial-mapping backend prototype
- `frontend/`: the product prototype, including APIs, admin dashboard, and mobile app

## Project Goal

Supermarket Navigator explores how computer vision and product UX can work together in a grocery environment.

The project combines:

- shopper localization on a store map
- route and position visualization
- product search and cart flows
- admin tools for promotions and discounts
- a mobile experience for shopper interaction

## Repository Structure

```text
Supermarket Navigator/
├── backend/
│   ├── main.py
│   ├── cv_producer.py
│   ├── visual_calibrator.py
│   ├── index.html
│   └── README.md
├── frontend/
│   ├── driver-ai-consumer-server/
│   ├── driver-ai-admin-server/
│   ├── retailer-admin-server/
│   ├── admin-frontend/
│   ├── mobile-app/
│   └── README.md
└── README.md
```

## Backend

The `backend/` folder contains the computer vision prototype.

It demonstrates:

- person detection with YOLOv8
- coordinate projection from camera space to map space
- homography-based spatial mapping
- WebSocket streaming of live position updates
- blueprint visualization for shopper tracking

The CV backend is the strongest technical part of the project for a computer vision portfolio.

## Frontend

The `frontend/` folder contains the application stack that supports the overall product idea.

It includes:

- a consumer API for recipes, cart, ETA, notifications, and product search
- an admin API for brand promotions
- a retailer API for discounts
- a React admin dashboard
- an Expo mobile app

This side of the repo shows the broader product and system design around the CV concept.

## How the Two Parts Fit Together

The backend demonstrates the spatial intelligence layer:

- where a shopper is
- how that position can be visualized
- how tracking data can be streamed in real time

The frontend demonstrates the shopper and admin experience layer:

- what the shopper is buying
- how products are surfaced
- how promotions and discounts affect the experience

Together, they form a more complete supermarket navigation concept than either project alone.

## Recommended Portfolio Positioning

If you present this project in a portfolio or interview, the cleanest framing is:

1. You built a CV prototype that localizes a shopper on a store map.
2. You also built the supporting product stack around the idea.
3. The CV backend is the technical centerpiece.
4. The frontend shows product thinking and end-to-end system design.

## Local Development

See the local setup details inside each folder:

- [backend/README.md](./backend/README.md)
- [frontend/README.md](./frontend/README.md)

## Status

This is a hackathon-era prototype that has now been reorganized into a single root project structure for cleaner development and presentation.
