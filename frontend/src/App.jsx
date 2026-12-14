import { useState } from "react";
import ReactMarkdown from "react-markdown";

import Login from "./pages/Login";
import Register from "./pages/Register";
import TravelMap from "./components/TravelMap";
import HotelBooking from "./components/HotelBooking";

import "./App.css";

function App() {
  const [destination, setDestination] = useState("");
  const [days, setDays] = useState("3");
  const [budget, setBudget] = useState("Medium");
  const [travellers, setTravellers] = useState("2");

  const [plan, setPlan] = useState("");
  const [estimatedCost, setEstimatedCost] = useState(null);
  const [loading, setLoading] = useState(false);

  const [authPage, setAuthPage] = useState("home");
  const [currentUser, setCurrentUser] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [showBookings, setShowBookings] = useState(false);
  const [bookingsError, setBookingsError] = useState("");

  const formatINR = (amount) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount || 0);

  // Generate AI Travel Plan
  const handleSearch = async () => {
    if (!destination.trim()) {
      alert("Please enter a destination!");
      return;
    }

    setLoading(true);
    setPlan("");
    setEstimatedCost(null);

    try {
      const response = await fetch(
        "https://tripgenius-ai-fasd.onrender.com/api/plan-trip",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            destination: destination.trim(),
            days,
            budget,
            travellers,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to generate travel plan");
      }

      setPlan(data.plan || "No travel plan received.");
      setEstimatedCost(data.estimated_cost || null);

    } catch (error) {
      setPlan("⚠️ " + error.message);
    } finally {
      setLoading(false);
    }
  };

  // LOGIN SUCCESS
  const handleLoginSuccess = (user) => {
    // Handle different possible response formats
    const loggedInUser =
      user?.user ||
      user?.data?.user ||
      user?.data ||
      user;

    const userId =
      loggedInUser?.id ??
      loggedInUser?.user_id ??
      loggedInUser?.userId ??
      user?.user_id ??
      user?.userId;

    if (!userId) {
      console.error("Login response does not contain a user ID:", user);

      alert(
        "Login successful, but user ID was not received. Please check Login.jsx."
      );

      return;
    }

    const updatedUser = {
      ...loggedInUser,
      id: userId,
    };

    setCurrentUser(updatedUser);
    setAuthPage("home");

    console.log("Logged in user:", updatedUser);
    console.log("User ID:", updatedUser.id);

    alert("Login successful!");
  };

  // LOGOUT
  const handleLogout = () => {
    setCurrentUser(null);
    setPlan("");
    setEstimatedCost(null);
    setAuthPage("home");

    alert("You have logged out successfully!");
  };
  // FETCH USER BOOKING HISTORY
const handleBookingHistory = async () => {
  if (!currentUser?.id) {
    alert("Please login first!");
    return;
  }

  setShowBookings(true);
  setBookingsLoading(true);
  setBookingsError("");

  setTimeout(() => {
    document.getElementById("booking-history")?.scrollIntoView({
      behavior: "smooth"
    });
  }, 100);

  try {
    const response = await fetch(
      `https://tripgenius-ai-fasd.onrender.com/api/my-bookings/${encodeURIComponent(currentUser.id)}`
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Unable to load booking history");
    }

    setBookings(
      Array.isArray(data.bookings) ? data.bookings : []
    );

  } catch (error) {
    setBookingsError(error.message);
  } finally {
    setBookingsLoading(false);
  }
};

  // Popular destinations
  const destinations = [
    {
      name: "Manali",
      image:
        "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23",
    },
    {
      name: "Goa",
      image:
        "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2",
    },
    {
      name: "Jaipur",
      image:
        "https://images.unsplash.com/photo-1599661046827-dacff0c0f09a",
    },
  ];

  // LOGIN PAGE
  if (authPage === "login") {
    return (
      <Login
        onRegisterClick={() => setAuthPage("register")}
        onLoginSuccess={handleLoginSuccess}
      />
    );
  }

  // REGISTER PAGE
  if (authPage === "register") {
    return (
      <Register
        onLoginClick={() => setAuthPage("login")}
      />
    );
  }

  return (
    <div className="app">

      {/* NAVBAR */}
      <nav className="navbar">

        <h2>✈ TripGenius AI</h2>

        <div className="nav-links">

          <a href="#home">Home</a>
          <a href="#explore">Explore</a>
          <a href="#hotels">Hotels</a>
          <a href="#about">About</a>

          {currentUser ? (
            <>
            <button onClick={handleBookingHistory}>
  My Bookings
</button>
              <span>
                Welcome, {currentUser.name}!
              </span>

              <button onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <a
                href="#login"
                onClick={(e) => {
                  e.preventDefault();
                  setAuthPage("login");
                }}
              >
                Login
              </a>

              <a
                href="#register"
                onClick={(e) => {
                  e.preventDefault();
                  setAuthPage("register");
                }}
              >
                Register
              </a>
            </>
          )}

        </div>
      </nav>

      {/* HERO SECTION */}
      <section className="hero" id="home">

        <div className="hero-content">

          <h1>Explore The World With AI</h1>

          <p>
            Your personal AI travel assistant.
            Plan trips, discover destinations and explore the world.
          </p>

          {/* SEARCH */}
          <div className="search-box">

            <input
              type="text"
              placeholder="Where do you want to go?"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
            />

            <button
              onClick={handleSearch}
              disabled={loading}
            >
              {loading ? "Planning..." : "Plan My Trip ✈"}
            </button>

          </div>

          {/* FILTERS */}
          <div className="filters">

            <label>
              📅 Number of Days

              <select
                value={days}
                onChange={(e) => setDays(e.target.value)}
              >
                {[1, 2, 3, 5, 7, 10, 15, 20, 30].map((day) => (
                  <option key={day} value={day}>
                    {day} Days
                  </option>
                ))}
              </select>
            </label>

            <label>
              💰 Travel Budget

              <select
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
              >
                <option value="Low">Low Budget</option>
                <option value="Medium">Medium Budget</option>
                <option value="High">High Budget</option>
              </select>
            </label>

            <label>
              👥 Travellers

              <select
                value={travellers}
                onChange={(e) => setTravellers(e.target.value)}
              >
                {Array.from({ length: 20 }, (_, i) => i + 1).map(
                  (person) => (
                    <option key={person} value={person}>
                      {person} {person === 1 ? "Person" : "Persons"}
                    </option>
                  )
                )}
              </select>
            </label>

          </div>

          {/* LOADING */}
          {loading && (
            <div className="loading">
              ✈ TripGenius AI is creating your travel plan...
            </div>
          )}

          {/* TRAVEL PLAN */}
          {plan && (
            <div className="plan-card">

              <h2>✈ Your Personalized Travel Plan</h2>

              <h3>Destination: {destination}</h3>

              <p>
                📅 {days} Days |
                💰 {budget} Budget |
                👥 {travellers} Travellers
              </p>

              {/* BUDGET */}
              {estimatedCost && (
                <div className="budget-card">

                  <h2>💰 Estimated Travel Expenses</h2>

                  <div className="budget-total">
                    <span>Total Trip Budget</span>

                    <h1>
                      {formatINR(estimatedCost.total)}
                    </h1>

                    <p>
                      {formatINR(estimatedCost.per_person)}
                      {" "}per person
                    </p>
                  </div>

                  <div className="budget-grid">

                    <div className="budget-item">
                      <span>🏨 Hotel</span>
                      <h3>{formatINR(estimatedCost.hotel)}</h3>
                    </div>

                    <div className="budget-item">
                      <span>🍽️ Food</span>
                      <h3>{formatINR(estimatedCost.food)}</h3>
                    </div>

                    <div className="budget-item">
                      <span>🚕 Transport</span>
                      <h3>{formatINR(estimatedCost.transport)}</h3>
                    </div>

                    <div className="budget-item">
                      <span>🎯 Activities</span>
                      <h3>{formatINR(estimatedCost.activities)}</h3>
                    </div>

                  </div>

                  <p className="budget-note">
                    These are estimated expenses,
                    not confirmed booking prices.
                  </p>

                </div>
              )}

              {/* AI ITINERARY */}
              <div className="plan-content">
                <ReactMarkdown>
                  {plan}
                </ReactMarkdown>
              </div>

              {/* TRAVEL MAP */}
              <TravelMap destination={destination.trim()} />

            </div>
          )}

        </div>

      </section>

      {/* POPULAR DESTINATIONS */}
      <section className="destinations" id="explore">

        <h2>Popular Destinations</h2>

        <div className="destination-grid">

          {destinations.map((place) => (
            <div className="destination-card" key={place.name}>

              <img
                src={place.image}
                alt={place.name}
              />

              <h3>{place.name}</h3>

              <button
                onClick={() => {
                  setDestination(place.name);

                  window.scrollTo({
                    top: 0,
                    behavior: "smooth",
                  });
                }}
              >
                Explore Now
              </button>

            </div>
          ))}

        </div>

      </section>

      {/* HOTEL BOOKING */}
      <section id="hotels">
        <HotelBooking userId={currentUser?.id} />
      </section>
      {/* MY BOOKING HISTORY */}
{showBookings && (
  <section id="booking-history" className="about">

    <h2>📋 My Booking History</h2>

    {bookingsLoading && <p>Loading your bookings...</p>}

    {bookingsError && (
      <p style={{ color: "red" }}>{bookingsError}</p>
    )}

    {!bookingsLoading &&
      !bookingsError &&
      bookings.length === 0 && (
        <p>No bookings found.</p>
      )}

    {!bookingsLoading &&
      bookings.map((booking) => (
        <div
          key={booking.id}
          style={{
            background: "white",
            padding: "20px",
            margin: "15px auto",
            maxWidth: "650px",
            borderRadius: "12px",
            boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
            textAlign: "left"
          }}
        >
          <h3>{booking.title}</h3>
          <p>📍 Destination: {booking.location}</p>
          <p>📅 Dates: {booking.dates}</p>
          <p>🌙 Nights: {booking.nights}</p>
          <p>👥 Guests: {booking.guests}</p>

          <h3>Total: {formatINR(booking.total_amount)}</h3>

          <p>Status: <strong>{booking.status}</strong></p>
          <p>Booking Date: {booking.booking_date}</p>
        </div>
      ))}

    <button onClick={() => setShowBookings(false)}>
      Close Booking History
    </button>

  </section>
)}

      {/* ABOUT */}
      <section className="about" id="about">

        <h2>About TripGenius AI</h2>

        <p>
          TripGenius AI is an intelligent travel planning
          application that helps users generate personalized
          travel itineraries using Artificial Intelligence.

          It also provides estimated travel expenses based
          on the selected destination, budget and number
          of travellers.
        </p>

      </section>

      {/* FOOTER */}
      <footer>

        <p>
          © 2026 TripGenius AI | AI Powered Travel Planner
        </p>

      </footer>

    </div>
  );
}

export default App;