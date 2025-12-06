import { GoogleGenAI, Type } from "@google/genai";
import { SensorData, Coordinates } from "../types";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzeSituation = async (
  sensors: SensorData,
  coords: Coordinates
): Promise<{ riskLevel: string; advice: string }> => {
  try {
    const prompt = `
      Analyze the following telemetry data for a person in a potential flood zone in Vietnam.
      
      Data:
      - Water Level: ${sensors.waterLevel.toFixed(2)}m
      - Rainfall: ${sensors.rainfall}mm/h
      - User Movement: ${sensors.isMoving ? "Moving" : "Stationary"}
      - Acceleration Spike: ${sensors.acceleration > 15 ? "YES (Possible Fall)" : "No"}
      - GPS: ${coords.lat}, ${coords.lng}

      Rules:
      1. Water > 0.5m OR Rain > 80mm/h is CRITICAL.
      2. Stationary + Water > 0.3m is HIGH risk.
      3. Acceleration spike implies a fall.

      Return JSON with:
      - riskLevel: "SAFE", "MODERATE", "HIGH", or "CRITICAL"
      - advice: Short, urgent advice (max 20 words) in Vietnamese.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            riskLevel: { type: Type.STRING },
            advice: { type: Type.STRING }
          }
        }
      }
    });

    const text = response.text;
    if (!text) return { riskLevel: "MODERATE", advice: "Lỗi phân tích. Hãy cẩn thận." };
    
    return JSON.parse(text);
  } catch (error) {
    console.error("AI Analysis failed", error);
    return { riskLevel: "HIGH", advice: "Hệ thống AI gián đoạn. Tìm nơi cao ngay!" };
  }
};

export const generateSOSContent = async (
  sensors: SensorData,
  coords: Coordinates
): Promise<{ smsBody: string; voiceScript: string }> => {
  try {
    const prompt = `
      Generate an emergency SOS message content in Vietnamese.
      Context: Flood/Disaster.
      Location: ${coords.lat}, ${coords.lng}
      Condition: Water ${sensors.waterLevel}m, Rain ${sensors.rainfall}mm/h.
      Battery: ${sensors.batteryLevel}%.
      
      Output JSON:
      1. smsBody: Short SMS (under 160 chars) including coords link.
      2. voiceScript: A concise instruction for the user to hear via Text-to-Speech (max 30 words), telling them where to go (assume a generic safe shelter is 200m North).
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            smsBody: { type: Type.STRING },
            voiceScript: { type: Type.STRING }
          }
        }
      }
    });

     const text = response.text;
     if (!text) throw new Error("No response");
     return JSON.parse(text);

  } catch (error) {
    return {
      smsBody: `SOS! Toi gap nan tai ${coords.lat}, ${coords.lng}. Nuoc ${sensors.waterLevel}m.`,
      voiceScript: "Di chuyển ngay lên vùng đất cao. Tránh xa dòng nước chảy xiết."
    };
  }
};

export const generateNavigation = async (
    current: Coordinates,
    hazards: string
): Promise<string> => {
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: `User is at ${current.lat}, ${current.lng}. Hazards: ${hazards}. Give 1 sentence navigation direction in Vietnamese to the nearest relative high ground (assume generic safety North-East).`,
        });
        return response.text || "Di chuyển về hướng Đông Bắc 200m.";
    } catch (e) {
        return "Di chuyển về hướng Đông Bắc 200m.";
    }
}
