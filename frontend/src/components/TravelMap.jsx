import React from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";

function TravelMap({ destination = "Manali" }) {

  const locations = {
    Manali: [32.2432, 77.1892],
    Goa: [15.2993, 74.1240],
    Jaipur: [26.9124, 75.7873],
    Delhi: [28.6139, 77.2090],
    Mumbai: [19.0760, 72.8777],
    Bhubaneswar: [20.2961, 85.8245],
  };

  const position = locations[destination] || locations.Manali;

  return (
    <div style={{ width: "100%", margin: "30px auto" }}>
      <h2 style={{ textAlign: "center" }}>
        🗺️ Explore {destination}
      </h2>

      <MapContainer
        center={position}
        zoom={12}
        style={{
          height: "450px",
          width: "90%",
          margin: "20px auto",
          borderRadius: "15px",
        }}
      >
        <TileLayer
          attribution='&copy; OpenStreetMap'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <Marker position={position}>
          <Popup>Welcome to {destination}! ✈️</Popup>
        </Marker>
      </MapContainer>
    </div>
  );
}

export default TravelMap;