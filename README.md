# HyperLancer - Premium Freelance & Job Marketplace

HyperLancer is a full-stack job marketplace platform built with React, Node.js, and Socket.IO, featuring real-time communication and a modern, premium UI.

## 🚀 Features

- **Real-time Chat**: One-to-one messaging with typing indicators and online status.
- **Role-based System**: Separate workflows for Candidates and Recruiters.
- **Job Management**: Recruiters can post jobs and manage applicants; Candidates can browse and apply.
- **Premium UI**: Modern design with Tailwind CSS, Framer Motion animations, and a clean aesthetic.
- **JWT Auth**: Secure authentication and protected routes.

## 🛠️ Tech Stack

- **Frontend**: React.js (Vite), Tailwind CSS, Zustand, Framer Motion, Axios, Socket.IO Client
- **Backend**: Node.js, Express, MongoDB (Mongoose), Socket.IO, JWT, BcryptJS

## 📦 Getting Started

### Prerequisites

- Node.js installed
- MongoDB installed and running (or a cloud Atlas URI)

### Backend Setup

1. Navigate to the `backend` directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure environment variables in `.env`:
   ```env
   PORT=5000
   MONGO_URI=mongodb://localhost:27017/hyperlancer
   JWT_SECRET=your_jwt_secret
   ```
4. Start the server:
   ```bash
   npm run dev
   ```

### Frontend Setup

1. Navigate to the `frontend` directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Vite dev server:
   ```bash
   npm run dev
   ```

## 📝 Folder Structure

### Backend
- `controllers/`: Request handlers
- `models/`: Mongoose schemas
- `routes/`: API endpoints
- `sockets/`: Socket.IO logic
- `middleware/`: Auth and error handling

### Frontend
- `src/components/`: Reusable UI components
- `src/pages/`: Main application views
- `src/store/`: Zustand state management
- `src/socket/`: Real-time connection service
