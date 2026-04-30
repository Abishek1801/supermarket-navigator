# Supermarket Navigator Frontend

Originally built as `globe-start-monorepo`, this folder now serves as the frontend and app-stack layer of the unified `Supermarket Navigator` project.

## App Stack

Full-stack hackathon prototype for an AI-assisted supermarket shopping experience.

This repository contains the application stack that supported the Globe Strat concept: a shopper-facing mobile app, an admin dashboard, and three backend services that manage recipes, carts, promotions, discounts, and notifications.

## Project Overview

The idea behind the project is to make grocery shopping more guided and personalized.

The stack includes:

- a consumer API for product search, recipes, cart state, ETA, and notifications
- an admin API for brand promotions
- a retailer API for discounts
- a React admin dashboard for creating promotions and discounts
- an Expo mobile app for the shopper experience

## Project Scope

This folder is the application layer of the unified `Supermarket Navigator` repository.

If you are looking for the computer vision prototype, that now lives alongside this stack in the root-level `backend/` folder.

## Folder Structure

- `driver-ai-consumer-server`: Main shopper backend
- `driver-ai-admin-server`: Admin-facing promotion backend
- `retailer-admin-server`: Retailer-facing discount backend
- `admin-frontend`: React dashboard for managing promotions and discounts
- `mobile-app`: Expo React Native shopper app

## Core User Flows

### Shopper Experience

The mobile app supports:

- viewing notifications
- searching for products
- adding products to cart
- browsing recipes
- adding recipe ingredients to cart
- viewing a cart grouped by aisle
- showing a simple estimated shopping time

### Admin / Retailer Experience

The admin dashboard supports:

- creating brand promotions
- previewing affected products
- creating product discounts
- viewing past promotions and discounts

These actions affect the shopper experience by changing recommended products and generating notifications.

## Architecture

### 1. Consumer Server

The consumer backend is the main application API. It provides endpoints for:

- recipes
- notifications
- ETA
- cart operations
- frequently bought items
- product search

### 2. Driver AI Admin Server

This service manages brand promotions and can:

- create promotions
- preview affected products
- update recipe product choices
- boost products into the frequently bought list

### 3. Retailer Admin Server

This service manages discounts and can:

- create discounts
- update product prices
- notify users when discounted items are already in their cart

### 4. Admin Frontend

The React dashboard talks to all three backend services and acts as a lightweight internal operations tool for the demo.

### 5. Mobile App

The Expo app is the shopper-facing frontend and consumes the consumer API.

## Tech Stack

- Node.js
- TypeScript
- Express
- MongoDB
- Mongoose
- React
- React Native
- Expo

## Local Setup

### Prerequisites

- Node.js 14+
- npm
- MongoDB

### Environment Variables

Create `.env` files in the relevant project folders.

#### Backend services

Use this for:

- `driver-ai-consumer-server`
- `driver-ai-admin-server`
- `retailer-admin-server`

```env
MONGODB_URI=mongodb://localhost:27017/globe-strat
PORT=3001
```

Use `3002` and `3003` for the other backend services as needed.

#### Admin frontend

```env
REACT_APP_API_ADMIN=http://localhost:3003
REACT_APP_API_RETAILER=http://localhost:3002
REACT_APP_API_CONSUMER=http://localhost:3001
```

#### Mobile app

```env
REACT_NATIVE_API_URL=http://localhost:3001
```

Notes:

- For a physical device, replace `localhost` with your machine's LAN IP.
- For Android Emulator, `10.0.2.2` is often required.

## Installation

Install dependencies in each app:

```bash
cd driver-ai-consumer-server && npm install
cd ../driver-ai-admin-server && npm install
cd ../retailer-admin-server && npm install
cd ../admin-frontend && npm install
cd ../mobile-app && npm install
```

## Running the Project

### Start backend services

```bash
cd driver-ai-consumer-server && npm run dev
cd ../driver-ai-admin-server && npm run dev
cd ../retailer-admin-server && npm run dev
```

### Seed the database

```bash
cd driver-ai-consumer-server && npm run seed
```

Important:

- The seed script is demo-oriented and resets collections before inserting sample data.

### Start frontends

```bash
cd admin-frontend && npm start
cd ../mobile-app && npm start
```

## Demo Data

The project is designed around seeded mock grocery data such as:

- products
- recipes
- frequently bought items
- brand overlaps for promotion demos

This makes the project easy to demo locally, even though it is not productionized.

## Current State

This repo is best described as a strong hackathon prototype:

- the main flows are implemented
- the services are split cleanly enough for demos
- the app is functional locally
- deployment and hardening work are still needed

## Known Limitations

- hardcoded demo assumptions in several places
- no authentication
- duplicated schemas across services
- no unified workspace tooling
- not production-ready out of the box

## Portfolio Framing

This repository is useful as a portfolio piece because it shows:

- full-stack system design
- multi-service backend architecture
- React and React Native frontend work
- MongoDB data modeling
- rapid prototyping for product demos

## Security and Secrets

- Do not commit `.env` files.
- Do not commit real API secrets or database credentials.
- This repo is intended for local demo and portfolio use.
