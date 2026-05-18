from garminconnect import Garmin
import json
import requests
from datetime import date, datetime, timedelta
import os

EMAIL = "kilian.franz18@gmail.com"
PASSWORD = "f.^Wg3PfJTXW.&M"
NTFY_TOPIC = "kilian-dashboard"
DASHBOARD_PATH = os.path.expanduser("~/mein-dashboard/public")

def notify(title, message, priority="default", tags=""):
    try:
        headers = {
            "Title": title,
            "Priority": priority,
            "Content-Type": "text/plain; charset=utf-8",
        }
        if tags:
            headers["Tags"] = tags
        requests.post(f"https://ntfy.sh/{NTFY_TOPIC}",
            data=message.encode("utf-8"),
            headers=headers,
            timeout=10)
        print(f"  -> Nachricht: {title}")
    except Exception as e:
        print(f"  -> Nachricht fehlgeschlagen: {e}")

def get_recommendation(body_battery, sleep_hours, avg_stress):
    if body_battery is not None:
        if body_battery >= 70:
            return {"text": "Body Battery hoch - perfekter Tag fuer intensives Training!", "level": "high"}
        elif body_battery >= 40:
            return {"text": "Mittlere Energie - leichter Lauf oder moderate Aktivitaet passt gut.", "level": "medium"}
        else:
            return {"text": "Body Battery niedrig - heute Erholung, Yoga oder Spaziergang.", "level": "low"}
    if sleep_hours is not None:
        if sleep_hours >= 7.5:
            return {"text": "Gut geschlafen - du bist erholt und bereit fuer intensives Training!", "level": "high"}
        elif sleep_hours >= 6:
            return {"text": "Ausreichend Schlaf - moderate Aktivitaet empfohlen.", "level": "medium"}
        else:
            return {"text": "Wenig Schlaf - lieber leichte Bewegung und frueh schlafen.", "level": "low"}
    return {"text": "Nicht genug Daten fuer eine Empfehlung.", "level": "unknown"}

def get_optimal_sleep(body_battery, avg_stress):
    # Bedtime based on body battery
    if body_battery is not None:
        if body_battery >= 60:
            bedtime, wakeup, duration = "23:00", "07:00", "8.0h"
        elif body_battery >= 40:
            bedtime, wakeup, duration = "22:30", "06:30", "8.0h"
        else:
            bedtime, wakeup, duration = "22:00", "06:00", "8.0h"
    else:
        bedtime, wakeup, duration = "22:30", "06:30", "7.5h"
    # More sleep if stressed
    if avg_stress and avg_stress > 50:
        duration = "8.5h"
    return {"bedtime": bedtime, "wakeup": wakeup, "duration": duration}

def check_reminders():
    """Check reminders JSON and send notifications 30 min before"""
    reminders_path = os.path.join(DASHBOARD_PATH, "reminders_data.json")
    if not os.path.exists(reminders_path):
        return
    try:
        with open(reminders_path) as f:
            data = json.load(f)
        now = datetime.now()
        today = date.today().isoformat()
        for r in data.get("reminders", []):
            if r.get("done"):
                continue
            r_date = r.get("date", "")
            r_time = r.get("time", "")
            if r_date != today or not r_time:
                continue
            # Parse reminder time
            try:
                r_dt = datetime.strptime(f"{today} {r_time}", "%Y-%m-%d %H:%M")
                minutes_until = (r_dt - now).total_seconds() / 60
                # Notify 30 min before
                if 25 <= minutes_until <= 35:
                    notify(
                        "Reminder in 30 Min",
                        f"{r.get('text', '')} um {r_time}",
                        priority="high",
                        tags="bell"
                    )
            except:
                pass
    except Exception as e:
        print(f"  -> Reminder check fehlgeschlagen: {e}")

def check_chores():
    """Check overdue chores and notify"""
    chores_path = os.path.join(DASHBOARD_PATH, "reminders_data.json")
    if not os.path.exists(chores_path):
        return
    try:
        with open(chores_path) as f:
            data = json.load(f)
        today = date.today().isoformat()
        overdue = [c for c in data.get("chores", []) if c.get("nextDue", "") <= today and c.get("lastDone") != today]
        if overdue:
            names = ", ".join(c["name"] for c in overdue[:3])
            if len(overdue) > 3:
                names += f" +{len(overdue)-3} weitere"
            notify(
                f"{len(overdue)} Aufgabe(n) faellig",
                f"Heute zu erledigen: {names}",
                priority="default",
                tags="broom"
            )
    except Exception as e:
        print(f"  -> Chores check fehlgeschlagen: {e}")

def send_weekly_summary():
    """Send weekly summary every Sunday"""
    if datetime.now().weekday() != 6:  # 6 = Sunday
        return
    garmin_path = os.path.join(DASHBOARD_PATH, "garmin_data.json")
    if not os.path.exists(garmin_path):
        return
    try:
        with open(garmin_path) as f:
            data = json.load(f)
        msg = "Wochen-Zusammenfassung:\n"
        if data.get("steps"):
            msg += f"Schritte heute: {data['steps']}\n"
        if data.get("sleep_hours"):
            msg += f"Schlaf letzte Nacht: {data['sleep_hours']}h\n"
        if data.get("body_battery"):
            msg += f"Body Battery: {data['body_battery']}%\n"
        if data.get("avg_stress"):
            msg += f"Stress Durchschnitt: {data['avg_stress']}\n"
        notify("Wochen-Zusammenfassung", msg.strip(), priority="default", tags="calendar")
    except Exception as e:
        print(f"  -> Wochenzusammenfassung fehlgeschlagen: {e}")

# ── Main: Garmin Sync ──────────────────────────────────────────────────────────
print(f"Garmin Sync gestartet: {datetime.now().strftime('%H:%M:%S')}")

try:
    client = Garmin(EMAIL, PASSWORD)
    client.login()

    today = date.today().isoformat()

    steps_raw = client.get_steps_data(today)
    sleep_raw = client.get_sleep_data(today)
    battery_raw = client.get_body_battery(today)
    stress_raw = client.get_stress_data(today)
    hr_raw = client.get_rhr_day(today)

    # Process steps
    total_steps = sum(s.get("steps", 0) for s in steps_raw) if steps_raw else 0

    # Process sleep
    sleep_seconds = None
    if sleep_raw and sleep_raw.get("dailySleepDTO"):
        sleep_seconds = sleep_raw["dailySleepDTO"].get("sleepTimeSeconds")
    sleep_hours = round(sleep_seconds / 3600, 1) if sleep_seconds else None

    deep_sleep, rem_sleep = None, None
    if sleep_raw and sleep_raw.get("dailySleepDTO"):
        dto = sleep_raw["dailySleepDTO"]
        deep = dto.get("deepSleepSeconds")
        rem = dto.get("remSleepSeconds")
        deep_sleep = round(deep / 3600, 1) if deep else None
        rem_sleep = round(rem / 3600, 1) if rem else None

    # Process body battery
    body_battery = None
    if battery_raw and len(battery_raw) > 0:
        values = battery_raw[0].get("bodyBatteryValuesArray", [])
        if values:
            body_battery = values[-1][1]

    # Process stress
    avg_stress = stress_raw.get("avgStressLevel") if stress_raw else None

    # Process heart rate
    resting_hr = None
    if hr_raw:
        hr_list = hr_raw.get("allMetrics", {}).get("metricsMap", {}).get("WELLNESS_RESTING_HEART_RATE", [])
        if hr_list:
            resting_hr = int(hr_list[0].get("value", 0))

    rec = get_recommendation(body_battery, sleep_hours, avg_stress)
    optimal_sleep = get_optimal_sleep(body_battery, avg_stress)

    clean_data = {
        "date": today,
        "steps": total_steps,
        "sleep_hours": sleep_hours,
        "deep_sleep_hours": deep_sleep,
        "rem_sleep_hours": rem_sleep,
        "body_battery": body_battery,
        "avg_stress": avg_stress,
        "resting_hr": resting_hr,
        "recommendation": rec,
        "optimal_bedtime": optimal_sleep["bedtime"],
        "optimal_wakeup": optimal_sleep["wakeup"],
        "optimal_sleep_duration": optimal_sleep["duration"],
        "last_updated": datetime.now().strftime("%H:%M"),
    }

    output_path = os.path.join(DASHBOARD_PATH, "garmin_data.json")
    with open(output_path, "w") as f:
        json.dump(clean_data, f, indent=2)

    print(f"Garmin Daten gespeichert:")
    print(f"  Schritte:     {total_steps}")
    print(f"  Schlaf:       {sleep_hours}h")
    print(f"  Body Battery: {body_battery}")
    print(f"  Stress:       {avg_stress}")
    print(f"  Ruhepuls:     {resting_hr} bpm")
    print(f"  Schlafen:     {optimal_sleep['bedtime']} Uhr")

    # Send Garmin notification
    hour = datetime.now().hour
    if hour == 9:
        # Morning: full coach message + sleep recommendation
        msg = rec["text"]
        if sleep_hours:
            msg += f"\n\nLetzte Nacht: {sleep_hours}h Schlaf"
        msg += f"\nHeute Abend schlafen gehen: {optimal_sleep['bedtime']} Uhr"
        notify("Guten Morgen - Dein Coach", msg, tags="sunny")

    elif hour == 12:
        # Midday: steps update
        if total_steps < 5000:
            notify("Mittags-Update", f"Erst {total_steps} Schritte - noch {10000 - total_steps} bis zum Ziel!", tags="walking")

    elif hour == 15 or hour == 18:
        # Afternoon/Evening: body battery
        if body_battery is not None:
            notify("Energie-Update", f"Body Battery: {body_battery}% - {rec['text']}", tags="zap")

    # Check reminders and chores
    check_reminders()
    check_chores()

    # Weekly summary on Sundays
    send_weekly_summary()

    # Low battery warning
    if body_battery is not None and body_battery < 25:
        notify("Niedrige Energie!", f"Body Battery nur {body_battery}% - bitte heute ausruhen.", priority="urgent", tags="warning")

    # High stress warning
    if avg_stress and avg_stress > 65:
        notify("Hoher Stress", f"Stress Level {avg_stress} - heute bewusst Pausen einlegen.", priority="high", tags="warning")

except Exception as e:
    print(f"Fehler: {e}")
    notify("Garmin Sync Fehler", str(e)[:100], priority="low")
