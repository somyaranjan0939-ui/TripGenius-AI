import os
import time
from datetime import date

from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
from google import genai
from database import get_db_connection
from werkzeug.security import generate_password_hash, check_password_hash

# Load environment variables
load_dotenv()

# Create Flask application
app = Flask(__name__)
CORS(app)

# Gemini AI connection
api_key = os.getenv("GEMINI_API_KEY")
client = genai.Client(api_key=api_key) if api_key else None


# HOME ROUTE
@app.route("/")
def home():
    return jsonify({
        "message": "TripGenius AI Backend is Running!"
    })


# TEST DATABASE CONNECTION
@app.route("/test-db")
def test_db():
    connection = get_db_connection()

    if connection:
        connection.close()
        return jsonify({
            "message": "PostgreSQL Connected Successfully!"
        })

    return jsonify({
        "error": "Database Connection Failed!"
    }), 500


# USER REGISTRATION API
@app.route("/api/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}

    name = str(data.get("name", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    mobile = str(data.get("mobile", "")).strip()
    password = data.get("password", "")

    if not name or not email or not mobile or not password:
        return jsonify({
            "error": "All fields are required"
        }), 400

    if not isinstance(password, str) or len(password) < 8:
        return jsonify({
            "error": "Password must contain at least 8 characters"
        }), 400

    if not mobile.isdigit() or len(mobile) != 10:
        return jsonify({
            "error": "Enter a valid 10-digit mobile number"
        }), 400

    hashed_password = generate_password_hash(password)
    connection = get_db_connection()

    if connection is None:
        return jsonify({
            "error": "Database connection failed"
        }), 500

    cursor = None

    try:
        cursor = connection.cursor()

        cursor.execute(
            """
            INSERT INTO users (name, email, mobile, password)
            VALUES (%s, %s, %s, %s)
            RETURNING id;
            """,
            (name, email, mobile, hashed_password)
        )

        user_id = cursor.fetchone()[0]
        connection.commit()

        return jsonify({
            "message": "Registration successful!",
            "user_id": user_id
        }), 201

    except Exception as error:
        connection.rollback()

        if getattr(error, "pgcode", None) == "23505":
            return jsonify({
                "error": "Email already registered"
            }), 409

        app.logger.error("Registration Error: %s", error)

        return jsonify({
            "error": "Registration failed"
        }), 500

    finally:
        if cursor:
            cursor.close()
        connection.close()


# USER LOGIN API
@app.route("/api/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}

    email = str(data.get("email", "")).strip().lower()
    password = data.get("password", "")

    if not email or not isinstance(password, str) or not password:
        return jsonify({
            "error": "Email and password are required"
        }), 400

    connection = get_db_connection()

    if connection is None:
        return jsonify({
            "error": "Database connection failed"
        }), 500

    cursor = None

    try:
        cursor = connection.cursor()

        cursor.execute(
            """
            SELECT id, name, email, mobile, password
            FROM users
            WHERE email = %s;
            """,
            (email,)
        )

        user = cursor.fetchone()

        if user is None or not check_password_hash(user[4], password):
            return jsonify({
                "error": "Invalid email or password"
            }), 401

        return jsonify({
            "message": "Login successful!",
            "user": {
                "id": user[0],
                "name": user[1],
                "email": user[2],
                "mobile": user[3]
            }
        }), 200

    except Exception as error:
        app.logger.error("Login Error: %s", error)

        return jsonify({
            "error": "Login failed"
        }), 500

    finally:
        if cursor:
            cursor.close()
        connection.close()


# HOTEL BOOKING API
@app.route("/api/book-hotel", methods=["POST"])
def book_hotel():
    data = request.get_json(silent=True) or {}

    user_id = data.get("user_id")
    hotel_name = str(data.get("hotel_name", "")).strip()
    destination = str(data.get("destination", "")).strip()
    check_in = data.get("check_in")
    check_out = data.get("check_out")
    guests = data.get("guests")

    # Available demo hotels and prices
    hotels = {
        "Luxury Beach Resort": {
            "destination": "Goa",
            "price": 3500
        },
        "Mountain View Hotel": {
            "destination": "Manali",
            "price": 2800
        },
        "Royal Heritage Hotel": {
            "destination": "Jaipur",
            "price": 3200
        }
    }

    # Validate required fields
    if not all([
        user_id,
        hotel_name,
        destination,
        check_in,
        check_out,
        guests
    ]):
        return jsonify({
            "error": "All booking fields are required"
        }), 400

    try:
        user_id = int(user_id)
        guests = int(guests)

        if user_id <= 0:
            raise ValueError()

        if guests < 1 or guests > 20:
            return jsonify({
                "error": "Guests must be between 1 and 20"
            }), 400

        start_date = date.fromisoformat(str(check_in))
        end_date = date.fromisoformat(str(check_out))

    except (ValueError, TypeError):
        return jsonify({
            "error": "Please enter valid booking details"
        }), 400

    # Validate booking dates
    if start_date < date.today():
        return jsonify({
            "error": "Check-in date cannot be in the past"
        }), 400

    if end_date <= start_date:
        return jsonify({
            "error": "Check-out must be after check-in"
        }), 400

    # Validate hotel
    if hotel_name not in hotels:
        return jsonify({
            "error": "Selected hotel is not available"
        }), 400

    hotel = hotels[hotel_name]

    if hotel["destination"] != destination:
        return jsonify({
            "error": "Hotel and destination do not match"
        }), 400

    # Calculate price on backend
    nights = (end_date - start_date).days
    price_per_night = hotel["price"]
    total_price = price_per_night * nights

    connection = get_db_connection()

    if connection is None:
        return jsonify({
            "error": "Database connection failed"
        }), 500

    cursor = None

    try:
        cursor = connection.cursor()

        # Check whether user exists
        cursor.execute(
            "SELECT id FROM users WHERE id = %s;",
            (user_id,)
        )

        if cursor.fetchone() is None:
            return jsonify({
                "error": "User not found. Please login again."
            }), 404

        # Save booking request
        cursor.execute(
            """
            INSERT INTO bookings (
                user_id,
                booking_type,
                booking_date,
                status,
                hotel_name,
                destination,
                check_in,
                check_out,
                guests,
                price_per_night,
                total_price
            )
            VALUES (
                %s, %s, CURRENT_TIMESTAMP, %s,
                %s, %s, %s, %s, %s, %s, %s
            )
            RETURNING id;
            """,
            (
                user_id,
                "Hotel",
                "Requested",
                hotel_name,
                destination,
                start_date,
                end_date,
                guests,
                price_per_night,
                total_price
            )
        )

        booking_id = cursor.fetchone()[0]
        connection.commit()

        return jsonify({
            "message": "Hotel booking request saved successfully!",
            "booking_id": booking_id,
            "hotel_name": hotel_name,
            "destination": destination,
            "nights": nights,
            "guests": guests,
            "price_per_night": price_per_night,
            "total_price": total_price,
            "status": "Requested"
        }), 201

    except Exception as error:
        connection.rollback()

        app.logger.error("Hotel Booking Error: %s", error)

        return jsonify({
            "error": "Unable to save hotel booking. Please try again."
        }), 500

    finally:
        if cursor:
            cursor.close()
        connection.close()

# USER BOOKING HISTORY API
@app.route("/api/my-bookings/<int:user_id>", methods=["GET"])
def my_bookings(user_id):

    connection = get_db_connection()

    if connection is None:
        return jsonify({"error": "Database connection failed"}), 500

    cursor = None

    try:
        cursor = connection.cursor()

        cursor.execute(
            """
            SELECT
                id,
                hotel_name,
                destination,
                check_in,
                check_out,
                guests,
                price_per_night,
                total_price,
                status,
                booking_date
            FROM bookings
            WHERE user_id = %s
            ORDER BY booking_date DESC;
            """,
            (user_id,)
        )

        rows = cursor.fetchall()

        bookings = []

        for row in rows:
            bookings.append({
                "id": row[0],
                "hotel_name": row[1],
                "destination": row[2],
                "check_in": str(row[3]),
                "check_out": str(row[4]),
                "guests": row[5],
                "price_per_night": float(row[6]),
                "total_price": float(row[7]),
                "status": row[8],
                "booking_date": str(row[9])
            })

        return jsonify({
            "bookings": bookings
        }), 200

    except Exception as error:
        app.logger.error("Booking History Error: %s", error)
        return jsonify({"error": "Unable to fetch bookings"}), 500

    finally:
        if cursor:
            cursor.close()

        connection.close()
# BACKUP TRAVEL PLAN
def create_backup_plan(destination, days, budget, travelers):
    plan = f"# Your {days}-Day Trip to {destination}\n\n"

    for day in range(1, days + 1):
        plan += f"""
## Day {day}

- Explore popular tourist attractions in {destination}.
- Visit local markets and famous places.
- Enjoy local food.
- Take photographs and explore the city.
"""

    plan += f"""
## Travel Information

- Destination: {destination}
- Number of Days: {days}
- Budget Category: {budget}
- Travellers: {travelers}

## Travel Tips

- Book hotels in advance.
- Carry valid identification.
- Check local transportation.
- Keep emergency contacts.

Note: This is a sample itinerary.
Prices are estimates. Verify details before travelling.
"""

    return plan


# AI TRAVEL PLANNER
@app.route("/api/plan-trip", methods=["POST"])
def plan_trip():
    data = request.get_json(silent=True) or {}

    destination = str(
        data.get("destination", "")
    ).strip().title()

    days = data.get("days", 3)
    budget = str(data.get("budget", "Medium")).strip()

    travelers = data.get(
        "travellers",
        data.get("travelers", 2)
    )

    if not destination:
        return jsonify({
            "error": "Destination is required"
        }), 400

    try:
        days = int(days)
        travelers = int(travelers)

    except (ValueError, TypeError):
        return jsonify({
            "error": "Days and travellers must be numbers"
        }), 400

    if days < 1 or days > 30:
        return jsonify({
            "error": "Days must be between 1 and 30"
        }), 400

    if travelers < 1 or travelers > 20:
        return jsonify({
            "error": "Travellers must be between 1 and 20"
        }), 400

    budget_level = budget.replace(
        " Budget", ""
    ).strip().title()

    budget_rates = {
        "Low": 1500,
        "Medium": 3000,
        "High": 6000
    }

    if budget_level not in budget_rates:
        return jsonify({
            "error": "Please select Low, Medium or High budget"
        }), 400

    daily_cost = budget_rates[budget_level]

    hotel_cost = daily_cost * 0.40
    food_cost = daily_cost * 0.25
    transport_cost = daily_cost * 0.20
    activities_cost = daily_cost * 0.15

    total_per_person = daily_cost * days
    total_budget = total_per_person * travelers

    estimated_cost = {
        "currency": "INR",
        "per_person": int(total_per_person),
        "total": int(total_budget),
        "hotel": int(hotel_cost * days * travelers),
        "food": int(food_cost * days * travelers),
        "transport": int(transport_cost * days * travelers),
        "activities": int(activities_cost * days * travelers)
    }

    prompt = f"""
You are TripGenius AI, a professional and personalized travel planner.

Create a detailed travel itinerary using the information below.

DESTINATION: {destination}
DURATION: Exactly {days} days
BUDGET CATEGORY: {budget_level}
NUMBER OF TRAVELLERS: {travelers}

IMPORTANT RULES:

1. Create an itinerary for exactly {days} days.
2. Never mention a different trip duration.
3. Do not repeat the total budget or per-person budget.
4. Do not include a separate budget breakdown.
5. Give recommendations specifically for {destination}.
6. Make every day's activities different.
7. Do not add extra days.
8. Do not invent confirmed hotel bookings or availability.

INCLUDE THESE SECTIONS:

1. Destination Introduction
2. Famous Tourist Attractions
3. Day-Wise Travel Itinerary
4. Famous Local Food
5. Hotel Recommendations
6. Transportation Options
7. Travel Safety Tips
8. Best Time to Visit

DAY-WISE ITINERARY RULES:

- Create exactly {days} days.
- Divide each day into Morning, Afternoon and Evening.
- Give practical activities for each day.

Use simple English.
Use clear headings and bullet points.
Mention that hotel prices and other travel prices are estimates.

Return only the travel itinerary.
"""

    plan = None

    if client:
        for attempt in range(3):
            try:
                response = client.models.generate_content(
                    model="gemini-3.5-flash-lite",
                    contents=prompt
                )

                if response.text:
                    plan = response.text
                    break

            except Exception as error:
                app.logger.error(
                    "Gemini API Error: %s", error
                )

                if attempt < 2:
                    time.sleep(2 ** attempt)

    if not plan:
        app.logger.warning("Using backup travel itinerary")

        plan = create_backup_plan(
            destination,
            days,
            budget_level,
            travelers
        )

    return jsonify({
        "destination": destination,
        "days": days,
        "budget": budget_level,
        "travelers": travelers,
        "plan": plan,
        "estimated_cost": estimated_cost
    }), 200
# RUN SERVER
if __name__ == "__main__":
    app.run(
        debug=True,
        port=5000
    )