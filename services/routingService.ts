import { Coordinates } from "../types";

export const fetchRoute = async (start: Coordinates, end: Coordinates): Promise<[number, number][]> => {
  try {
    // OSRM Public Demo API (Free, suitable for demos)
    // Format: /route/v1/walking/{lon},{lat};{lon},{lat}?overview=full&geometries=geojson
    const url = `https://router.project-osrm.org/route/v1/walking/${start.lng},${start.lat};${end.lng},${end.lat}?overview=full&geometries=geojson`;
    
    const response = await fetch(url);
    const data = await response.json();

    if (data.routes && data.routes.length > 0) {
      // OSRM returns [lon, lat], Leaflet needs [lat, lon]
      return data.routes[0].geometry.coordinates.map((coord: number[]) => [coord[1], coord[0]]);
    }
    
    return [];
  } catch (error) {
    console.warn("Routing failed, falling back to straight line", error);
    return [];
  }
};