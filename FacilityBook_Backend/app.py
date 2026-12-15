
from flask import Flask, request, jsonify, session
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import date
import mysql.connector
from mysql.connector import Error
from functools import wraps
from config import DB_CONFIG, SECRET_KEY


app = Flask(__name__)
app.secret_key = SECRET_KEY

CORS(
    app,
    supports_credentials=True,
    origins=[
        "http://127.0.0.1:5500",
        "http://localhost:5500",
        "http://127.0.0.1:5000"
    ]
)


# =====================================
# DATABASE CONNECTION
# =====================================

def get_db():
    return mysql.connector.connect(**DB_CONFIG)


# =====================================
# LOGIN REQUIRED DECORATOR
# =====================================

def login_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if "user_id" not in session:
            return jsonify({
                "error": "Please log in first"
            }), 401

        return fn(*args, **kwargs)

    return wrapper


# =====================================
# CONVERT MYSQL TIME TO JSON SAFE STRING
# =====================================

def format_time(value):

    if value is None:
        return None

    if hasattr(value, "total_seconds"):

        total_seconds = int(value.total_seconds())

        hours = total_seconds // 3600
        minutes = (total_seconds % 3600) // 60
        seconds = total_seconds % 60

        return f"{hours:02d}:{minutes:02d}:{seconds:02d}"

    return str(value)


# =====================================
# HOME / API STATUS
# =====================================

@app.get("/")
def home():

    return jsonify({
        "message": "FacilityBook API is running"
    })


# =====================================
# USER REGISTRATION
# =====================================

@app.post("/api/register")
def register():

    data = request.get_json(silent=True) or {}

    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not name or not email or len(password) < 6:

        return jsonify({
            "error": "Enter name, email and password (minimum 6 characters)"
        }), 400

    db = get_db()
    cur = db.cursor()

    try:

        cur.execute(
            """
            INSERT INTO users (name, email, password_hash)
            VALUES (%s, %s, %s)
            """,
            (name, email, generate_password_hash(password))
        )

        db.commit()

        return jsonify({
            "message": "Registration successful"
        }), 201

    except Error as e:

        db.rollback()

        if getattr(e, "errno", None) == 1062:

            return jsonify({
                "error": "Email already registered"
            }), 409

        print("Registration error:", e)

        return jsonify({
            "error": "Could not register user"
        }), 500

    finally:

        cur.close()
        db.close()


# =====================================
# USER LOGIN
# =====================================

@app.post("/api/login")
def login():

    data = request.get_json(silent=True) or {}

    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    db = get_db()
    cur = db.cursor(dictionary=True)

    try:

        cur.execute(
            """
            SELECT id, name, email, password_hash
            FROM users
            WHERE email = %s
            """,
            (email,)
        )

        user = cur.fetchone()

        if not user or not check_password_hash(
            user["password_hash"], password
        ):

            return jsonify({
                "error": "Invalid email or password"
            }), 401

        session["user_id"] = user["id"]
        session["user_name"] = user["name"]

        # RECORD EVERY SUCCESSFUL LOGIN
        cur.execute(
            """
            INSERT INTO login_history (user_id)
            VALUES (%s)
            """,
            (user["id"],)
        )

        db.commit()

        return jsonify({
            "message": "Login successful",
            "user": {
                "id": user["id"],
                "name": user["name"],
                "email": user["email"]
            }
        })

    except Error as e:

        db.rollback()

        print("Login error:", e)
        session.clear()

        return jsonify({
            "error": "Login failed"
        }), 500

    finally:

        cur.close()
        db.close()


# =====================================
# USER LOGOUT
# =====================================

@app.post("/api/logout")
@login_required
def logout():

    session.clear()

    return jsonify({
        "message": "Logged out successfully"
    })


# =====================================
# CURRENT LOGGED-IN USER
# =====================================

@app.get("/api/me")
@login_required
def me():

    return jsonify({
        "user": {
            "id": session["user_id"],
            "name": session["user_name"]
        }
    })


# =====================================
# GET ALL ACTIVE FACILITIES
# =====================================

@app.get("/api/facilities")
def facilities():

    db = get_db()
    cur = db.cursor(dictionary=True)

    try:

        cur.execute(
            """
            SELECT id, name, description, location, capacity
            FROM facilities
            WHERE active = 1
            ORDER BY id
            """
        )

        return jsonify(cur.fetchall())

    finally:

        cur.close()
        db.close()


# =====================================
# CREATE FACILITY BOOKING
# =====================================

@app.post("/api/bookings")
@login_required
def create_booking():

    data = request.get_json(silent=True) or {}

    try:

        facility_id = int(data.get("facility_id"))
        booking_date = date.fromisoformat(data.get("booking_date"))

        start_time = data.get("start_time")
        end_time = data.get("end_time")

        purpose = (data.get("purpose") or "").strip()

        if (
            not start_time
            or not end_time
            or start_time >= end_time
            or not purpose
        ):
            raise ValueError()

    except (TypeError, ValueError):

        return jsonify({
            "error": "Enter valid facility, date, time and purpose"
        }), 400

    if booking_date < date.today():

        return jsonify({
            "error": "Past dates cannot be booked"
        }), 400

    db = get_db()
    cur = db.cursor(dictionary=True)

    try:

        db.start_transaction()

        # LOCK FACILITY TO PREVENT SIMULTANEOUS DOUBLE BOOKINGS
        cur.execute(
            """
            SELECT id
            FROM facilities
            WHERE id = %s AND active = 1
            FOR UPDATE
            """,
            (facility_id,)
        )

        if not cur.fetchone():

            db.rollback()

            return jsonify({
                "error": "Facility not found"
            }), 404

        # CHECK FOR OVERLAPPING BOOKINGS
        cur.execute(
            """
            SELECT id
            FROM bookings
            WHERE facility_id = %s
              AND booking_date = %s
              AND status = 'Booked'
              AND start_time < %s
              AND end_time > %s
            FOR UPDATE
            """,
            (facility_id, booking_date, end_time, start_time)
        )

        if cur.fetchone():

            db.rollback()

            return jsonify({
                "error": "This slot is already booked. Please choose another time."
            }), 409

        # INSERT BOOKING
        cur.execute(
            """
            INSERT INTO bookings
            (
                user_id,
                facility_id,
                booking_date,
                start_time,
                end_time,
                purpose
            )
            VALUES (%s, %s, %s, %s, %s, %s)
            """,
            (
                session["user_id"],
                facility_id,
                booking_date,
                start_time,
                end_time,
                purpose
            )
        )

        booking_id = cur.lastrowid

        db.commit()

        return jsonify({
            "message": "Booking successful",
            "booking_id": booking_id
        }), 201

    except Error as e:

        db.rollback()

        print("Booking error:", e)

        return jsonify({
            "error": "Booking failed. Check the database and try again."
        }), 500

    finally:

        cur.close()
        db.close()


# =====================================
# CANCEL BOOKING
# =====================================

@app.put("/api/bookings/<int:booking_id>/cancel")
@login_required
def cancel_booking(booking_id):

    db = get_db()
    cur = db.cursor(dictionary=True)

    try:

        # CHECK BOOKING BELONGS TO CURRENT USER
        cur.execute(
            """
            SELECT id, status
            FROM bookings
            WHERE id = %s AND user_id = %s
            FOR UPDATE
            """,
            (booking_id, session["user_id"])
        )

        booking = cur.fetchone()

        if not booking:

            return jsonify({
                "error": "Booking not found"
            }), 404

        if booking["status"] != "Booked":

            return jsonify({
                "error": "This booking is already cancelled"
            }), 400

        # UPDATE BOOKING STATUS
        cur.execute(
            """
            UPDATE bookings
            SET status = 'Cancelled'
            WHERE id = %s AND user_id = %s
            """,
            (booking_id, session["user_id"])
        )

        db.commit()

        return jsonify({
            "message": "Booking cancelled successfully"
        }), 200

    except Error as e:

        db.rollback()

        print("Cancellation error:", e)

        return jsonify({
            "error": "Unable to cancel booking"
        }), 500

    finally:

        cur.close()
        db.close()


# =====================================
# GET CURRENT USER BOOKINGS
# =====================================

@app.get("/api/my-bookings")
@login_required
def my_bookings():

    db = get_db()
    cur = db.cursor(dictionary=True)

    try:

        cur.execute(
            """
            SELECT
                b.id,
                f.name AS facility_name,
                f.location,
                b.booking_date,
                b.start_time,
                b.end_time,
                b.purpose,
                b.status,
                b.created_at
            FROM bookings b
            JOIN facilities f ON f.id = b.facility_id
            WHERE b.user_id = %s
            ORDER BY b.booking_date DESC, b.start_time
            """,
            (session["user_id"],)
        )

        bookings = cur.fetchall()

        for booking in bookings:

            booking["start_time"] = format_time(
                booking["start_time"]
            )

            booking["end_time"] = format_time(
                booking["end_time"]
            )

        return jsonify(bookings)

    except Error as e:

        print("My bookings error:", e)

        return jsonify({
            "error": "Unable to load bookings"
        }), 500

    finally:

        cur.close()
        db.close()


# =====================================
# ADMIN DASHBOARD STATISTICS
# =====================================

@app.get("/api/stats")
def stats():

    db = get_db()
    cur = db.cursor(dictionary=True)

    try:

        # TOTAL REGISTERED USERS
        cur.execute(
            "SELECT COUNT(*) AS total_users FROM users"
        )

        users = cur.fetchone()["total_users"]

        # TOTAL ACTIVE BOOKINGS
        cur.execute(
            """
            SELECT COUNT(*) AS total_bookings
            FROM bookings
            WHERE status = 'Booked'
            """
        )

        bookings = cur.fetchone()["total_bookings"]

        # TOTAL SUCCESSFUL LOGIN EVENTS
        cur.execute(
            """
            SELECT COUNT(*) AS logged_users
            FROM login_history
            """
        )

        logged_users = cur.fetchone()["logged_users"]

        return jsonify({
            "total_users": users,
            "total_bookings": bookings,
            "logged_users": logged_users
        })

    finally:

        cur.close()
        db.close()


# =====================================
# RUN SERVER
# =====================================

if __name__ == "__main__":

    app.run(
        host="0.0.0.0",
        port=5000,
        debug=True
    )
