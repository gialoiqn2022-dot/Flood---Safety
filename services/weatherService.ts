
import { SensorData } from "../types";

export const fetchRealWeatherData = async (lat: number, lng: number): Promise<Partial<SensorData>> => {
  try {
    // Using Open-Meteo API (Free, Non-commercial use allowed, no key needed)
    const response = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=precipitation,rain,showers,wind_speed_10m,temperature_2m&hourly=precipitation_probability&wind_speed_unit=kmh`
    );
    
    if (!response.ok) throw new Error("Weather API failed");

    const data = await response.json();
    const current = data.current;

    // Estimate water level rise risk based on recent precipitation (Simulation based on real rain data)
    // In a real IoT scenario, this would come from a physical water sensor.
    // Here we project it: 10mm rain ~ 0.05m accumulation in low terrain
    const simulatedWaterLevel = (current.precipitation * 0.05); 

    return {
      rainfall: current.rain + current.showers, // mm
      waterLevel: Math.max(0, simulatedWaterLevel), // Baseline from rain
      windSpeed: current.wind_speed_10m // km/h
    };
  } catch (error) {
    console.warn("Weather fetch failed, using fallback", error);
    return {
      rainfall: 0,
      waterLevel: 0,
      windSpeed: 0
    };
  }
};
