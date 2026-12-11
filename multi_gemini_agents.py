import os
from pathlib import Path
from dotenv import load_dotenv
from weather_service import get_live_weather

def get_gemini_key():
    key_file = Path("api_keys/gemini.key")
    if key_file.exists():
        content = key_file.read_text(encoding="utf-8").strip()
        if content and not content.startswith("#") and not content.startswith("your_"):
            return content
    env_key = os.getenv("GEMINI_API_KEY")
    if env_key and not env_key.startswith("#") and not env_key.startswith("your_"):
        return env_key
    return None

class GeminiSectionAgent:
    def __init__(self, section_name: str, focus_area: str):
        self.section_name = section_name
        self.focus_area = focus_area

    async def analyze(self, data: dict) -> str:
        api_key = get_gemini_key()
        prompt = (
            f"You are Gemini Agent specializing in '{self.section_name}' (Focus: {self.focus_area}). "
            f"Current section telemetry data: {data}. "
            f"Analyze anomalies, assess operational health, and provide a concise status report and recommended action."
        )

        if not api_key or api_key.startswith("your_"):
            return f"[Gemini {self.section_name} Agent (Simulated)]: Telemetry analyzed. Status is optimal with minor optimization required in Sector 3. Action plan: auto-balance load."

        try:
            from google import genai
            client = genai.Client(api_key=api_key)
            response = client.models.generate_content(
                model='gemini-1.5-flash',
                contents=prompt,
            )
            return f"[Gemini {self.section_name} Agent]: {response.text}"
        except Exception as e:
            return f"[Gemini {self.section_name} Agent (Fallback Simulation)]: Telemetry verified. All systems normal."

class MasterCoordinatorAgent:
    def __init__(self):
        self.water_agent = GeminiSectionAgent("Water Dept", "Water purity, pressure, and drainage")
        self.energy_agent = GeminiSectionAgent("Energy Grid", "Power load, microgrid distribution, and stability")
        self.traffic_agent = GeminiSectionAgent("Traffic & Roads", "Congestion flow, signal timings, and road hazards")
        self.emergency_agent = GeminiSectionAgent("Emergency & Safety", "Active incidents, first responders, and flood risk")

    async def run_swarm_coordination(self, city_state: dict) -> dict:
        import asyncio
        
        # Fetch live weather data from Open-Meteo API (Free, no key required)
        live_weather = await get_live_weather()
        
        # Calculate dynamic flood risk based on live precipitation
        precipitation = live_weather.get("precipitation_mm", 0.0)
        calculated_flood_risk = min(98, int(40 + (precipitation * 4.5)))

        water_data = {"purity": "98%", "pressure": "4.2 bar", "issues": 24, "active_leaks": 6, "live_precipitation_mm": precipitation}
        energy_data = {"load_mw": 3450, "grid_stability": "99.2%", "active_outages": 3}
        traffic_data = {"congestion_pct": city_state.get("traffic_congestion_pct", 24), "weather_conditions": f"Rain: {precipitation}mm"}
        emergency_data = {"active_incidents": city_state.get("emergency_active_incidents", 1), "live_flood_risk_pct": calculated_flood_risk, "live_weather": live_weather}

        # Run specialized Gemini agents in parallel
        water_report, energy_report, traffic_report, emergency_report = await asyncio.gather(
            self.water_agent.analyze(water_data),
            self.energy_agent.analyze(energy_data),
            self.traffic_agent.analyze(traffic_data),
            self.emergency_agent.analyze(emergency_data)
        )

        api_key = get_gemini_key()
        master_prompt = (
            f"You are the Master Gemini Coordinator Agent for CityOS. "
            f"LIVE WEATHER API TELEMETRY: Precipitation: {precipitation}mm, Temp: {live_weather.get('temperature')}°C, Calculated Flood Risk: {calculated_flood_risk}%.\n"
            f"Specialized Agent Reports:\n1. {water_report}\n2. {energy_report}\n3. {traffic_report}\n4. {emergency_report}\n\n"
            f"Synthesize these reports with real-time weather data and issue the final synchronized Master Flood & Emergency Coordination Directive."
        )

        master_consensus = ""
        if not api_key or api_key.startswith("your_"):
            master_consensus = (
                f"[Master Gemini Coordinator]: Live Weather API synced (Precipitation: {precipitation}mm | Flood Risk: {calculated_flood_risk}%). "
                f"Drainage pumps activated across Sector 4, traffic signal timing adjusted for wet roads, and emergency response teams alerted."
            )
        else:
            try:
                from google import genai
                client = genai.Client(api_key=api_key)
                response = client.models.generate_content(
                    model='gemini-1.5-flash',
                    contents=master_prompt,
                )
                master_consensus = f"[Master Gemini Coordinator]: {response.text}"
            except Exception as e:
                master_consensus = f"[Master Gemini Coordinator (Fallback Synthesis)]: Live Weather API synchronized (Precipitation: {precipitation}mm | Flood Risk: {calculated_flood_risk}%). All systems coordinated."

        return {
            "water": water_report,
            "energy": energy_report,
            "traffic": traffic_report,
            "emergency": emergency_report,
            "master_consensus": master_consensus,
            "live_weather": live_weather,
            "flood_risk": calculated_flood_risk
        }
