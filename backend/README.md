# Learning Management System - Backend

Backend API untuk aplikasi Learning Management System menggunakan Express.js dan MySQL.

## 🚀 Teknologi

- **Node.js** - Runtime JavaScript
- **Express.js** - Web Framework
- **MySQL** - Database
- **JWT** - Authentication
- **Bcrypt** - Password Hashing

## 📁 Struktur Folder

```
Dicoding Capstone Project/
├── src/
│   ├── config/          # Database & konfigurasi
│   ├── controllers/     # Logic handler untuk routes
│   ├── middleware/      # Authentication & validasi
│   ├── routes/          # API endpoints
├── public/              # Frontend files (HTML, CSS, JS)
│   ├── assets/          # Images, icons
│   ├── course/          # Course pages
│   ├── overview/        # Dashboard pages
│   ├── script/          # JavaScript files
│   ├── styles/          # CSS files
├── .env                 # Environment variables
├── server.js            # Entry point aplikasi
└── package.json         # Dependencies
```

## 🔧 Setup & Installation

1. **Clone repository**

   ```bash
   git clone <repository-url>
   cd "Dicoding Capstone Project"
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Setup database**

   - Buat database MySQL dengan nama `learning_app`
   - Import schema database jika ada

4. **Setup environment variables**

   Buat file `.env` di root folder:

   ```env
   PORT=3000
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_password
   DB_NAME=learning_app
   JWT_SECRET=your_jwt_secret_key
   ```

5. **Run server**

   ```bash
   # Production
   npm start

   # Development (with auto-reload)
   npm run dev
   ```

6. **Akses aplikasi**
   ```
   http://localhost:3000
   ```

## 📡 API Endpoints

### Authentication

- `POST /api/register` - Register user baru
- `POST /api/login` - Login user
- `GET /api/profile` - Get user profile (protected)

### Attendance

- `POST /api/attendance/check-in` - Check-in harian
- `GET /api/attendance/history` - Riwayat check-in

## 🔒 Environment Variables

| Variable    | Description          | Example        |
| ----------- | -------------------- | -------------- |
| PORT        | Port server          | 3000           |
| DB_HOST     | Database host        | localhost      |
| DB_USER     | Database user        | root           |
| DB_PASSWORD | Database password    | password123    |
| DB_NAME     | Database name        | learning_app   |
| JWT_SECRET  | Secret key untuk JWT | secret_key_123 |

## 👨‍💻 Development

```bash
# Install nodemon untuk development
npm install -D nodemon

# Run dengan auto-reload
npm run dev
```

## 📝 License

ISC
