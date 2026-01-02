import React from 'react';

export default function LatLngDisplay({ lat, lng }) {
  const formattedLat = lat.toFixed(6);
  const formattedLng = lng.toFixed(6);

  const googleMapsUrl = "https://www.google.com/maps/search/?api=1&query=${lat},${lng}";

  return (
    <div style={{ fontFamily: 'Arial, sans-serif', padding: '10px', border: '1px solid #ccc', borderRadius: '8px' }}>
      <div><strong>Latitude:</strong> {formattedLat}</div>
      <div><strong>Longitude:</strong> {formattedLng}</div>
      <button
        style={{ marginTop: '10px', padding: '8px 12px', background: '#4285F4', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
        onClick={() => {
          window.open(googleMapsUrl, '_blank');
        }}
      >
        View in Google Maps
      </button>
    </div>
  );
}