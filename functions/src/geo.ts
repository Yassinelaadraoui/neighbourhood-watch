import { distanceBetween, geohashForLocation } from 'geofire-common';

export function geohash(lat: number, lng: number, precision = 10) {
  return geohashForLocation([lat, lng], precision);
}

export function distanceMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  return distanceBetween([a.lat, a.lng], [b.lat, b.lng]) * 1000;
}

export function isValidLatLng(lat: unknown, lng: unknown): lat is number {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
  );
}
