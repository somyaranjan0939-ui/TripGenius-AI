import React, { useState } from "react";

function HotelBooking({ userId }) {
  const [destination, setDestination] = useState("Goa");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState(2);
  const [loading, setLoading] = useState(false);

  const hotels = [
    {
      name: "Luxury Beach Resort",
      location: "Goa",
      price: 3500,
      rating: "4.8 ⭐",
      image: "https://images.unsplash.com/photo-1566073771259-6a8506099945"
    },
    {
      name: "Mountain View Hotel",
      location: "Manali",
      price: 2800,
      rating: "4.7 ⭐",
      image: "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb"
    },
    {
      name: "Royal Heritage Hotel",
      location: "Jaipur",
      price: 3200,
      rating: "4.9 ⭐",
      image: "https://images.unsplash.com/photo-1564501049412-61c2a3083791"
    }
  ];

  const filteredHotels = hotels.filter(
    hotel => hotel.location === destination
  );

  const handleBooking = async (hotel) => {
    if (!userId) {
      alert("Please login before booking a hotel.");
      return;
    }

    if (!checkIn || !checkOut) {
      alert("Please select check-in and check-out dates.");
      return;
    }

    const startDate = new Date(checkIn);
    const endDate = new Date(checkOut);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (startDate < today || endDate <= startDate) {
      alert("Please select valid booking dates.");
      return;
    }

    const nights = Math.ceil(
      (endDate - startDate) / (1000 * 60 * 60 * 24)
    );

    const totalPrice = hotel.price * nights;

    setLoading(true);

    try {
        const response = await fetch(
        "https://tripgenius-ai-fasd.onrender.com/api/book-hotel",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            user_id: userId,
            hotel_name: hotel.name,
            destination: hotel.location,
            check_in: checkIn,
            check_out: checkOut,
            guests: Number(guests),
            price_per_night: hotel.price,
            total_price: totalPrice
          })
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Booking failed");
      }

      alert(
        `Hotel booking successful!\n\nHotel: ${hotel.name}\nDestination: ${hotel.location}\nTotal: ₹${totalPrice}`
      );

    } catch (error) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      padding: "40px 20px",
      textAlign: "center",
      background: "#f5f8fc"
    }}>

      <h1 style={{ color: "#087f8c" }}>
        🏨 Book Your Perfect Hotel
      </h1>

      <p>Find comfortable hotels for your next adventure.</p>

      <select
        value={destination}
        onChange={(e) => setDestination(e.target.value)}
        style={{ padding: "12px", margin: "15px", borderRadius: "8px" }}
      >
        <option value="Goa">Goa</option>
        <option value="Manali">Manali</option>
        <option value="Jaipur">Jaipur</option>
      </select>

      <div style={{ margin: "20px" }}>
        <label>Check-in: </label>
        <input
          type="date"
          value={checkIn}
          onChange={(e) => setCheckIn(e.target.value)}
        />

        <label style={{ marginLeft: "15px" }}>Check-out: </label>
        <input
          type="date"
          value={checkOut}
          onChange={(e) => setCheckOut(e.target.value)}
        />

        <label style={{ marginLeft: "15px" }}>Guests: </label>
        <input
          type="number"
          min="1"
          max="20"
          value={guests}
          onChange={(e) => setGuests(e.target.value)}
          style={{ width: "55px", padding: "8px" }}
        />
      </div>

      <div style={{
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: "25px"
      }}>

        {filteredHotels.map((hotel, index) => (

          <div key={index} style={{
            width: "300px",
            background: "white",
            borderRadius: "15px",
            overflow: "hidden",
            boxShadow: "0 4px 15px rgba(0,0,0,0.12)"
          }}>

            <img
              src={hotel.image}
              alt={hotel.name}
              style={{
                width: "100%",
                height: "190px",
                objectFit: "cover"
              }}
            />

            <div style={{ padding: "20px" }}>
              <h2>{hotel.name}</h2>
              <p>📍 {hotel.location}</p>
              <p>{hotel.rating}</p>

              <h2 style={{ color: "#087f8c" }}>
                ₹{hotel.price} / night
              </h2>

              <button
                onClick={() => handleBooking(hotel)}
                disabled={loading}
                style={{
                  background: "#087f8c",
                  color: "white",
                  border: "none",
                  padding: "12px 25px",
                  borderRadius: "8px",
                  cursor: "pointer",
                  fontSize: "16px"
                }}
              >
                {loading ? "Booking..." : "Book Now"}
              </button>
            </div>
          </div>
        ))}

      </div>

    </div>
  );
}

export default HotelBooking;