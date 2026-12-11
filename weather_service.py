import httpx

async def get_live_weather(lat: float = 12.9716, lon: float = 77.5946):
    """
    Fetches real-time weather and precipitation data from Open-Meteo (100% free, no API key required).
    Default coordinates set to a major metropolitan center (Bangalore / customizable).
    """
    url = f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&current=temperature_2m,precipitation,rain,weather_code,wind_speed_10m"
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            response = await client.get(url)
            if response.status_code == 200:
                data = response.json()
                current = data.get("current", {})
                return {
                    "success": True,
                    "temperature": current.get("temperature_2m", 25.0),
                    "precipitation_mm": current.get("precipitation", 0.0),
                    "rain_mm": current.get("rain", 0.0),
                    "wind_speed": current.get("wind_speed_10m", 5.0),
                    "weather_code": current.get("weather_code", 0)
                }
    except Exception as e:
        pass
    
    # Fallback default telemetry if offline
    return {
        "success": False,
        "temperature": 27.5,
        "precipitation_mm": 12.5,
        "rain_mm": 10.2,
        "wind_speed": 14.2,
        "weather_code": 63 # Moderate rain
    }
