# Asking Question Project

A modern flashcard and knowledge management application powered by AI, built with React (Vite) and FastAPI.

## Features

-   **AI-Powered Card Generation**: Automatically generate comprehensive flashcards from knowledge outlines.
-   **Spaced Repetition**: Efficient study mode to maximize retention.
-   **Deck Management**: Organize cards into decks and outlines.
-   **Responsive Design**: Mobile-friendly UI with a polished aesthetic.

## Tech Stack

-   **Frontend**: React, TypeScript, Vite, TailwindCSS
-   **Backend**: Python, FastAPI, SQLModel, PostgreSQL
-   **Infrastructure**: Docker, Nginx

## Getting Started

### Prerequisites

-   Node.js (v18+)
-   Python (v3.10+)
-   PostgreSQL

### Backend Setup

1.  Navigate to the backend directory:
    ```bash
    cd backend
    ```

2.  Create and activate a virtual environment:
    ```bash
    python -m venv venv
    # Windows
    .\venv\Scripts\activate
    # Linux/Mac
    source venv/bin/activate
    ```

3.  Install dependencies:
    ```bash
    pip install -r requirements.txt
    ```

4.  Set up environment variables:
    Create a `.env` file based on `.env.example` (if available) or configure your database credentials.

5.  Run the server:
    ```bash
    uvicorn app.main:app --reload
    ```

### Frontend Setup

1.  Navigate to the frontend directory:
    ```bash
    cd knowledge_flash
    ```

2.  Install dependencies:
    ```bash
    npm install
    ```

3.  Run the development server:
    ```bash
    npm run dev
    ```

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
