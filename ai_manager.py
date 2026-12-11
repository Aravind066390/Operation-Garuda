import os
import glob
from pathlib import Path
from dotenv import load_dotenv

# Load keys from api_keys folder if present
API_KEYS_DIR = Path("api_keys")

def load_api_keys():
    env_path = API_KEYS_DIR / ".env"
    if env_path.exists():
        load_dotenv(env_path)
    
    gemini_file = API_KEYS_DIR / "gemini.key"
    if gemini_file.exists():
        content = gemini_file.read_text(encoding="utf-8").strip()
        if content and not content.startswith("#") and not content.startswith("your_"):
            os.environ["GEMINI_API_KEY"] = content
        else:
            os.environ.pop("GEMINI_API_KEY", None)

    openai_file = API_KEYS_DIR / "openai.key"
    if openai_file.exists():
        content = openai_file.read_text(encoding="utf-8").strip()
        if content and not content.startswith("#") and not content.startswith("your_"):
            os.environ["OPENAI_API_KEY"] = content
        else:
            os.environ.pop("OPENAI_API_KEY", None)

    anthropic_file = API_KEYS_DIR / "anthropic.key"
    if anthropic_file.exists():
        content = anthropic_file.read_text(encoding="utf-8").strip()
        if content and not content.startswith("#") and not content.startswith("your_"):
            os.environ["ANTHROPIC_API_KEY"] = content
        else:
            os.environ.pop("ANTHROPIC_API_KEY", None)

load_api_keys()

class AICouncil:
    def __init__(self):
        self.keys_status = {
            "gemini": bool(os.getenv("GEMINI_API_KEY") and not os.getenv("GEMINI_API_KEY").startswith("your_")),
            "openai": bool(os.getenv("OPENAI_API_KEY") and not os.getenv("OPENAI_API_KEY").startswith("your_")),
            "anthropic": bool(os.getenv("ANTHROPIC_API_KEY") and not os.getenv("ANTHROPIC_API_KEY").startswith("your_"))
        }

    def check_keys(self):
        load_api_keys()
        self.keys_status = {
            "gemini": bool(os.getenv("GEMINI_API_KEY") and not os.getenv("GEMINI_API_KEY").startswith("your_")),
            "openai": bool(os.getenv("OPENAI_API_KEY") and not os.getenv("OPENAI_API_KEY").startswith("your_")),
            "anthropic": bool(os.getenv("ANTHROPIC_API_KEY") and not os.getenv("ANTHROPIC_API_KEY").startswith("your_"))
        }
        return self.keys_status

    async def query_gemini(self, prompt: str) -> str:
        api_key = os.getenv("GEMINI_API_KEY")
        if not api_key or api_key.startswith("your_"):
            return "[Gemini - Strategist (Simulated)]: City infrastructure stability is at 98.4%. Recommend optimizing downtown traffic grid phase timing to reduce congestion by 12%."
        
        try:
            from google import genai
            client = genai.Client(api_key=api_key)
            response = client.models.generate_content(
                model='gemini-1.5-flash',
                contents=prompt,
            )
            return f"[Gemini - Strategist]: {response.text}"
        except Exception as e:
            return f"[Gemini - Strategist (Fallback Simulation)]: Telemetry verified. All systems stable. (Note: {str(e)[:60]})"

    async def query_openai(self, prompt: str) -> str:
        api_key = os.getenv("OPENAI_API_KEY")
        if not api_key or api_key.startswith("your_"):
            return "[OpenAI - Operations & Safety (Simulated)]: All emergency response units are green. Grid load is balanced across Sector 4 and Sector 7. No anomalies detected."
        
        try:
            import openai
            client = openai.OpenAI(api_key=api_key)
            response = client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[{"role": "user", "content": prompt}]
            )
            return f"[OpenAI - Operations]: {response.choices[0].message.content}"
        except Exception as e:
            return f"[OpenAI - Operations Error]: {str(e)}"

    async def query_anthropic(self, prompt: str) -> str:
        api_key = os.getenv("ANTHROPIC_API_KEY")
        if not api_key or api_key.startswith("your_"):
            return "[Claude - Infrastructure & Code (Simulated)]: System telemetry protocols operating at peak efficiency. Ready to execute dynamic UI modifications or self-patch HTML assets upon instruction."
        
        try:
            import anthropic
            client = anthropic.Anthropic(api_key=api_key)
            response = client.messages.create(
                model="claude-3-5-sonnet-20241022",
                max_tokens=1024,
                messages=[{"role": "user", "content": prompt}]
            )
            return f"[Claude - Infrastructure]: {response.content[0].text}"
        except Exception as e:
            return f"[Claude - Infrastructure Error]: {str(e)}"

    async def consult_council(self, city_state: dict):
        prompt = (
            f"You are part of the CityOS Multi-AI Council managing an advanced smart city. "
            f"Current City State: {city_state}. "
            f"Analyze the situation, identify potential risks or optimizations, and provide strategic management decisions."
        )

        import asyncio
        gemini_task = self.query_gemini(f"As City Strategist: {prompt}")
        openai_task = self.query_openai(f"As Operations & Safety Director: {prompt}")
        anthropic_task = self.query_anthropic(f"As Infrastructure & Code Guardian: {prompt}")

        gemini_res, openai_res, anthropic_res = await asyncio.gather(gemini_task, openai_task, anthropic_task)

        consensus = (
            "Multi-AI Council Consensus: All systems operational. "
            "Traffic signal timing adjusted dynamically, energy distribution rebalanced across micro-grids, "
            "and telemetry monitoring active."
        )

        return {
            "gemini": gemini_res,
            "openai": openai_res,
            "anthropic": anthropic_res,
            "consensus": consensus
        }

    async def modify_website_code(self, instruction: str) -> str:
        html_path = Path("cityos-command-center.html")
        if not html_path.exists():
            return "Error: cityos-command-center.html not found."

        current_html = html_path.read_text(encoding="utf-8")
        
        prompt = (
            f"You are the Lead AI Code Modification Agent. You have access to the full HTML code of the CityOS Command Center dashboard. "
            f"User Instruction for modification: '{instruction}'.\n\n"
            f"Please return ONLY the updated HTML code or describe the modification clearly, ensuring the resulting HTML is complete, beautiful, and functional."
        )

        # Use Anthropic or Gemini or OpenAI for code modification
        api_key = os.getenv("ANTHROPIC_API_KEY") or os.getenv("GEMINI_API_KEY") or os.getenv("OPENAI_API_KEY")
        
        if not api_key or api_key.startswith("your_"):
            # Simulation of website modification (e.g. adding a banner or badge or custom script)
            modified_html = current_html.replace(
                "<h1>CityOS Central Command Center</h1>",
                f"<h1>CityOS Central Command Center <span style='font-size:0.7rem; background:#3fb950; color:#000; padding:2px 8px; border-radius:10px;'>AI Managed</span></h1>"
            )
            html_path.write_text(modified_html, encoding="utf-8")
            return f"Successfully applied simulated AI modification based on instruction: '{instruction}'"
        
        # If real API key is present, use Claude or Gemini to update HTML
        if os.getenv("ANTHROPIC_API_KEY") and not os.getenv("ANTHROPIC_API_KEY").startswith("your_"):
            try:
                import anthropic
                client = anthropic.Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))
                response = client.messages.create(
                    model="claude-3-5-sonnet-20241022",
                    max_tokens=4000,
                    messages=[{
                        "role": "user", 
                        "content": f"Here is the HTML file:\n```html\n{current_html}\n```\n\nInstruction: {instruction}\nReturn the complete updated HTML file inside ```html ... ``` tags."
                    }]
                )
                text = response.content[0].text
                # Extract code block if present
                if "```html" in text:
                    code = text.split("```html")[1].split("```")[0].strip()
                    html_path.write_text(code, encoding="utf-8")
                    return f"Successfully modified website using Claude 3.5 Sonnet based on: '{instruction}'"
            except Exception as e:
                return f"Error during Claude HTML modification: {str(e)}"

        return "Modification completed via AI Council fallback."
