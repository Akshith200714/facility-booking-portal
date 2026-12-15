FACILITYBOOK BACKEND - FLASK + MYSQL

WHAT IS INCLUDED
- Python Flask REST API
- MySQL database schema
- Register and login with hashed passwords
- List facilities
- Book facility time slots
- Prevent overlapping bookings for the same facility/date
- Show current user's bookings
- Show total registered users and bookings

IMPORTANT
This is a backend starter package. Your existing frontend may need small JavaScript fetch() changes
so its forms call these API endpoints. It does not automatically replace your frontend files.

STEP 1: Extract this ZIP
Keep the extracted folder beside your existing Frontend folder, for example:
FacilityBook/
    Frontend/
    FacilityBook_Backend/

STEP 2: Create the database
1. Open MySQL Workbench.
2. Open schema.sql from this folder.
3. Execute the full script.
4. It creates facilitybook_db, tables and sample facilities.

STEP 3: Set MySQL password
Open config.py.
Replace YOUR_MYSQL_PASSWORD with your actual MySQL root password.
If your MySQL username is not root, change that too.

STEP 4: Install Python packages
Open VS Code terminal in this FacilityBook_Backend folder and run:

    py -m venv venv
    venv\Scripts\activate
    py -m pip install -r requirements.txt

If "py" does not work, use "python" instead.

STEP 5: Start backend
Run:

    py app.py

You should see Flask running at:
    http://127.0.0.1:5000

Open that address in your browser. It should show:
    {"message":"FacilityBook API is running"}

API ENDPOINTS
POST /api/register
JSON: {"name":"Test User","email":"test@example.com","password":"123456"}

POST /api/login
JSON: {"email":"test@example.com","password":"123456"}

POST /api/logout
GET  /api/me
GET  /api/facilities
POST /api/bookings
JSON: {"facility_id":1,"booking_date":"2026-12-20","start_time":"10:00:00","end_time":"11:00:00"}

GET  /api/my-bookings
GET  /api/stats
Example stats response:
{"total_users": 5, "total_bookings": 3}

FRONTEND CONNECTION
Use this base URL in your frontend JavaScript:
    http://127.0.0.1:5000

For login/register/booking, send JSON with fetch().
For session-based login, use:
    credentials: "include"

Example:
fetch("http://127.0.0.1:5000/api/facilities")
  .then(response => response.json())
  .then(data => console.log(data));

For login:
fetch("http://127.0.0.1:5000/api/login", {
  method: "POST",
  headers: {"Content-Type": "application/json"},
  credentials: "include",
  body: JSON.stringify({email: "test@example.com", password: "123456"})
});

IMPORTANT FOR TEAM
For testing on one laptop, 127.0.0.1 is fine.
For all 3 team members to use the same live backend, the backend and MySQL must run
on a computer/server reachable by the other laptops, and the frontend API URL must
point to that computer's LAN/server address. Do not expose MySQL directly to the public internet.

If your current frontend is served from a different port/domain, add that exact origin
to the CORS origins list in app.py.
