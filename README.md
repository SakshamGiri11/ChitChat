# 💬 ChitChat – Social Media Platform

**ChitChat** is a full-stack social media web application built using the MERN stack (MongoDB, Express.js, React.js, and Node.js). It provides a platform for users to express themselves, share content, discover people, and engage with a community through an interactive social feed.

The project focuses on building a scalable and maintainable social networking application with secure authentication, efficient data handling, and a responsive user interface.

## ✨ Features

### 👤 User Management & Authentication

- User registration and login.
- Secure password hashing using bcrypt.
- JWT-based authentication.
- HTTP-only cookie-based authentication.
- Personalized user profiles.
- Unique usernames (handles).
- Profile information and user discovery.

### 📝 Posts & Content

- Create and manage posts.
- Share thoughts and updates with the community.
- Like and interact with posts.
- Repost content.
- Bookmark posts for later access.
- Hashtag extraction and categorization.
- Search posts using content and tags.

### 📰 Social Feed

- Dynamic feed displaying posts.
- Newest-first post ordering.
- Efficient pagination for retrieving posts.
- Optimized database queries and indexing.
- Cached data management for smoother interactions.

### 🔍 Discovery & Search

- Search users by name and username.
- Search posts by content and hashtags.
- Discover content through relevant tags.

### ⚡ Performance & Security

- React Query for server-state management and caching.
- Optimistic cache updates for a responsive experience.
- MongoDB indexing for optimized queries.
- Helmet for HTTP security headers.
- Express rate limiting.
- Zod for request validation.
- Centralized error handling.

## 🛠️ Tech Stack

| Technology     | Purpose                   |
| -------------- | ------------------------- |
| React.js       | Frontend UI               |
| TypeScript     | Type safety               |
| Tailwind CSS   | Styling                   |
| Node.js        | Backend runtime           |
| Express.js     | REST API                  |
| MongoDB        | Database                  |
| Mongoose       | MongoDB ODM               |
| TanStack Query | Data fetching and caching |
| JWT            | Authentication            |
| bcrypt         | Password hashing          |
| Zod            | Data validation           |
| Multer         | File upload handling      |
| Helmet         | Security headers          |

## 📁 Project Structure

The project follows a separate client-server architecture.

```text
ChitChat/
│
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── context/        # Global application context
│   │   ├── lib/            # Utilities and configurations
│   │   ├── pages/          # Application pages
│   │   └── types/          # TypeScript definitions
│   │
│   └── package.json
│
├── server/                 # Express backend
│   ├── src/
│   │   ├── config/         # Database and environment config
│   │   ├── controllers/    # Request handlers
│   │   ├── middleware/     # Authentication and validation
│   │   ├── models/         # Mongoose schemas
│   │   ├── routes/         # API routes
│   │   ├── services/       # Business logic
│   │   └── utils/          # Helper functions
│   │
│   └── package.json
│
├── package.json            # Root scripts
└── README.md
```

## 🚀 Getting Started

Follow these steps to run ChitChat locally.

### Prerequisites

Make sure you have the following installed:

- Node.js
- npm
- MongoDB (local installation or MongoDB Atlas)
- Git

### 1. Clone the Repository

```bash
git clone <repository-url>
cd ChitChat
```

### 2. Install Dependencies

Install dependencies for both frontend and backend:

```bash
npm run install:all
```

### 3. Configure Environment Variables

Create a `.env` file inside the `server` directory.

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
CLIENT_URL=http://localhost:5173
```

Replace the placeholder values with your actual configuration. Keep your environment variables private.

### 4. Run the Application

Start the backend:

```bash
npm run dev:server
```

Start the frontend in another terminal:

```bash
npm run dev:client
```

The application should now be accessible through the local Vite development URL, typically:

```text
http://localhost:5173
```

## 🧠 Technical Highlights

Some of the key engineering concepts implemented in ChitChat include:

- **Modular Architecture:** Separation of frontend and backend responsibilities for better maintainability.
- **Secure Authentication:** Password hashing, JWT verification, and HTTP-only cookies.
- **Database Optimization:** Strategic MongoDB indexes for feeds, user profiles, hashtags, and search.
- **Efficient State Management:** TanStack Query for server-state caching, synchronization, and updates.
- **Type Safety:** TypeScript interfaces and types for predictable data structures.
- **API Security:** Request validation, rate limiting, and security middleware.
- **Scalable Data Handling:** Paginated feed retrieval and optimized database operations.

## 🎯 Project Objective

ChitChat is built to explore and demonstrate practical full-stack development concepts through a real-world social media application. It combines modern frontend development, RESTful API design, database modeling, authentication, and performance optimization into one cohesive project.

---

**Built with ❤️ using the MERN Stack.**
