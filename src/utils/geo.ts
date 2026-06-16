import { Coordinates } from '@/types';

export function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function deg2rad(deg: number): number {
  return deg * (Math.PI / 180);
}

export function rad2deg(rad: number): number {
  return rad * (180 / Math.PI);
}

export function getBearing(start: Coordinates, end: Coordinates): number {
  const startLat = deg2rad(start.lat);
  const endLat = deg2rad(end.lat);
  const dLon = deg2rad(end.lng - start.lng);

  const y = Math.sin(dLon) * Math.cos(endLat);
  const x = Math.cos(startLat) * Math.sin(endLat) -
    Math.sin(startLat) * Math.cos(endLat) * Math.cos(dLon);

  let bearing = rad2deg(Math.atan2(y, x));
  bearing = (bearing + 360) % 360;
  return bearing;
}

export function getMidpoint(start: Coordinates, end: Coordinates): Coordinates {
  return {
    lat: (start.lat + end.lat) / 2,
    lng: (start.lng + end.lng) / 2
  };
}

export function generateRoutePoints(
  start: Coordinates,
  end: Coordinates,
  curvature: number = 0.2
): Coordinates[] {
  const mid = getMidpoint(start, end);
  const distance = haversineDistance(start.lat, start.lng, end.lat, end.lng);
  const bearing = getBearing(start, end);
  const perpendicularBearing = (bearing + 90) % 360;

  const offsetDistance = distance * curvature;
  const offsetLat = mid.lat + (offsetDistance / 111) * Math.cos(deg2rad(perpendicularBearing));
  const offsetLng = mid.lng + (offsetDistance / (111 * Math.cos(deg2rad(mid.lat)))) * Math.sin(deg2rad(perpendicularBearing));

  const controlPoint = { lat: offsetLat, lng: offsetLng };

  const points: Coordinates[] = [];
  for (let t = 0; t <= 1; t += 0.05) {
    const lat = (1 - t) * (1 - t) * start.lat + 2 * (1 - t) * t * controlPoint.lat + t * t * end.lat;
    const lng = (1 - t) * (1 - t) * start.lng + 2 * (1 - t) * t * controlPoint.lng + t * t * end.lng;
    points.push({ lat, lng });
  }
  return points;
}

export function coordToSvg(
  coord: Coordinates,
  width: number,
  height: number,
  padding: number = 40
): { x: number; y: number } {
  const x = padding + ((coord.lng + 180) / 360) * (width - 2 * padding);
  const y = padding + ((90 - coord.lat) / 180) * (height - 2 * padding);
  return { x, y };
}

export function svgToCoord(
  x: number,
  y: number,
  width: number,
  height: number,
  padding: number = 40
): Coordinates {
  const lng = ((x - padding) / (width - 2 * padding)) * 360 - 180;
  const lat = 90 - ((y - padding) / (height - 2 * padding)) * 180;
  return { lat, lng };
}

export function generateBezierPathD(
  startSvg: { x: number; y: number },
  endSvg: { x: number; y: number },
  curvature: number = 0.3
): string {
  const dx = endSvg.x - startSvg.x;
  const dy = endSvg.y - startSvg.y;
  const mx = (startSvg.x + endSvg.x) / 2;
  const my = (startSvg.y + endSvg.y) / 2;

  const normalX = -dy;
  const normalY = dx;
  const len = Math.sqrt(normalX * normalX + normalY * normalY);
  const unitX = normalX / len;
  const unitY = normalY / len;

  const curveHeight = len * curvature;
  const cx = mx + unitX * curveHeight;
  const cy = my + unitY * curveHeight;

  return `M ${startSvg.x} ${startSvg.y} Q ${cx} ${cy} ${endSvg.x} ${endSvg.y}`;
}
