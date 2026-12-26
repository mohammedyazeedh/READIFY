<img width="808" height="435" alt="image" src="https://github.com/user-attachments/assets/0ad9a837-fcb4-4292-8241-111dd95b16b2" />
<img width="818" height="436" alt="image" src="https://github.com/user-attachments/assets/6c323edd-dd52-43ad-b05e-10c3182501bf" />

Reading Journey Tracker 📚

A full-stack sample project designed for passionate readers to manage their personal book collection, track reading progress, and reflect on their literary journey. Built as a practical application of foundational skills in Python, FastAPI, PostgreSQL, and React.

🎯 Project Purpose

After learning the fundamentals of Python and FastAPI, I wanted to build a sample project rather than just sticking to theoretical exercises. This application serves as a hands-on platform to organize books, monitor reading habits, and manage a complete reading journey from start to finish.

🛠️ Tech Stack

Backend: Python, FastAPI

Database: PostgreSQL (psql)

Frontend: React

✨ Key Features

Complete Book Management & Cover Uploads:

Add and organize every book in your personal library with full details—including title, author, genre, total pages, and reading status (Want to Read, Currently Reading, Completed).

Upload and display book cover photos to create a rich, visual bookshelf experience.

Reading Journey & Page Tracking:

Keep exact track of which page you are currently on for each book.

Automatically calculate remaining pages and overall completion percentage so you always know how far you have come and how much is left.

Update your reading status and log progress seamlessly as you move through each chapter.

Weekly & Monthly Reading Analytics:

Monitor your reading journey over time with weekly and monthly progress tracking.

Clearly see how your reading pace rises or falls each week and month, helping you stay consistent, spot habits, and keep your reading momentum going.

Book Highlights, Key Features & Personal Thoughts:

Record what makes each book special—its standout themes, key features, and favorite aspects.

Capture personal thoughts, reflections, quotes, and takeaways directly alongside each book so your insights are never forgotten.

🗂️ Project Structure

project-root/
├── frontend/
│   ├── .env.example
│   └── .gitignore
├── backend/
│   ├── app/
│   ├── .env.example
│   └── .gitignore
└── README.md


🚀 Getting Started

1. Clone the Repository

git clone <your-repository-url>
cd <your-project-folder>


2. Database Setup (PostgreSQL)

Make sure PostgreSQL is installed and running, then create a database for the project using psql:

psql -U postgres
CREATE DATABASE reading_journey;
\q


3. Backend Setup (FastAPI)

cd backend
python -m venv .venv

# On Windows (PowerShell)
.venv\Scripts\Activate.ps1

# On macOS/Linux
source .venv/bin/activate

pip install -r requirements.txt


Copy backend/.env.example to backend/.env and configure your PostgreSQL connection string (DATABASE_URL). Then start the development server:

uvicorn app.main:app --reload


4. Frontend Setup (React)

cd frontend
npm install


Copy frontend/.env.example to frontend/.env and configure your API base URL. Then run the app:

npm run dev


🔒 Environment & Git Security

Both frontend and backend include .gitignore rules to ensure sensitive .env files are never committed to version control.

Always use .env.example as a template for sharing required environment variable names without exposing real credentials or secrets.

🔮 Future Enhancements

Reading goal reminders and streak tracking.

Export and backup options (JSON / PDF) for reading logs.

Advanced filtering and sorting for book collections and notes.

🤝 Contributing

This is a personal learning project, and suggestions or improvements are always welcome. Feel free to fork the repository and submit a pull request.
