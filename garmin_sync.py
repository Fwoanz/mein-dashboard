from garminconnect import Garmin
import json
from datetime import date

email = "kilian.franz18@gmail.com"
password = "f.^Wg3PfJTXW.&M"

try:
    client = Garmin(email, password)
    client.login()

    today = date.today().isoformat()

    # Rohdaten abrufen
    steps_raw = client.get_steps_data(today)
    sleep_raw = client.get_sleep_data(today)
    battery_raw = client.get_body_battery(today)
    stress_raw = client.get_stress_data(today)
    hr_raw = client.get_rhr_day(today)

    # Schritte summieren
    total_steps = sum(s.get("steps", 0) for s in steps_raw) if steps_raw else 0

    # Schlaf in Stunden
    sleep_seconds = None
    if sleep_raw and sleep_raw.get("dailySleepDTO"):
        sleep_seconds = sleep_raw["dailySleepDTO"].get("sleepTimeSeconds")
    sleep_hours = round(sleep_seconds / 3600, 1) if sleep_seconds else None

    # Body Battery aktueller Wert
    body_battery = None
    if battery_raw and len(battery_raw) > 0:
        values = battery_raw[0].get("bodyBatteryValuesArray", [])
        if values:
            body_battery = values[-1][1]  # letzter Wert

    # Stress Durchschnitt
    avg_stress = None
    if stress_raw:
        avg_stress = stress_raw.get("avgStressLevel")

    # Ruhepuls
    resting_hr = None
    if hr_raw:
        metrics = hr_raw.get("allMetrics", {}).get("metricsMap", {})
        hr_list = metrics.get("WELLNESS_RESTING_HEART_RATE", [])
        if hr_list:
            resting_hr = int(hr_list[0].get("value", 0))

    # Tiefschlaf / REM
    deep_sleep = None
    rem_sleep = None
    if sleep_raw and sleep_raw.get("dailySleepDTO"):
        dto = sleep_raw["dailySleepDTO"]
        deep = dto.get("deepSleepSeconds")
        rem = dto.get("remSleepSeconds")
        deep_sleep = round(deep / 3600, 1) if deep else None
        rem_sleep = round(rem / 3600, 1) if rem else None

    # KI Empfehlung generieren
    def get_recommendation():
        if body_battery is not None:
            if body_battery >= 70:
                return {"text": "💪 Body Battery hoch – perfekter Tag für intensives Training!", "level": "high"}
            elif body_battery >= 40:
                return {"text": "🏃 Mittlere Energie – leichter Lauf oder moderate Aktivität passt gut.", "level": "medium"}
            else:
                return {"text": "😴 Body Battery niedrig – heute Erholung, Yoga oder Spaziergang.", "level": "low"}
        if sleep_hours is not None:
            if sleep_hours >= 7.5:
                return {"text": "💪 Gut geschlafen – du bist erholt und bereit für intensives Training!", "level": "high"}
            elif sleep_hours >= 6:
                return {"text": "🏃 Ausreichend Schlaf – moderate Aktivität empfohlen.", "level": "medium"}
            else:
                return {"text": "😴 Wenig Schlaf – lieber leichte Bewegung und früh schlafen.", "level": "low"}
        return {"text": "Nicht genug Daten für eine Empfehlung.", "level": "unknown"}

    # Saubere Daten speichern
    clean_data = {
        "date": today,
        "steps": total_steps,
        "sleep_hours": sleep_hours,
        "deep_sleep_hours": deep_sleep,
        "rem_sleep_hours": rem_sleep,
        "body_battery": body_battery,
        "avg_stress": avg_stress,
        "resting_hr": resting_hr,
        "recommendation": get_recommendation(),
    }

    with open("public/garmin_data.json", "w") as f:
        json.dump(clean_data, f, indent=2)

    print(f"✓ Garmin Daten gespeichert für {today}!")
    print(f"  Schritte:      {total_steps}")
    print(f"  Schlaf:        {sleep_hours}h")
    print(f"  Body Battery:  {body_battery}")
    print(f"  Stress Ø:      {avg_stress}")
    print(f"  Ruhepuls:      {resting_hr} bpm")
    print(f"  Empfehlung:    {get_recommendation()['text']}")

except Exception as e:
    print(f"Fehler: {e}")