import sys, os
sys.path.insert(0, r'D:\Ai Local Probelm Reporting\backend')
os.chdir(r'D:\Ai Local Probelm Reporting\backend')

from complaints.ai_service import classify_complaint

# (title, description, expected_category, expected_priority)
test_cases = [
    # --- Category tests ---
    ("Pothole on MG Road",         "There is a large dangerous pothole near the bus stop causing accidents",    "Damaged Roads",  "Critical"),
    ("Garbage not collected",       "Garbage has been piling up for weeks near our colony",                     "Garbage",        "High"),    # weeks = High
    ("Street light not working",    "The street lamp at the corner has been dark for 3 days",                   "Streetlights",   "Medium"),
    ("Water pipe burst",            "A major water pipe has burst on our street flooding the road urgently",    "Water Leakage",  "Critical"),
    ("Blocked drain overflowing",   "The drainage is blocked and sewage is overflowing into the street",        "Drainage",       "High"),
    ("Power electricity cut",       "There is an electricity cut in our area since morning",                    "Electricity",    "Medium"),  # new category
    ("Broken road pavement severe", "The pavement is cracked and severely damaged causing pedestrians to fall", "Damaged Roads",  "High"),
    ("Minor water leak pipe",       "There is a slight moisture from a small pipe near the wall",               "Water Leakage",  "Low"),
    ("Garbage dump stench rubbish", "People dumped trash illegally creating rubbish pile with stench",          "Garbage",        "Medium"),
    ("Emergency wall collapse",     "An emergency wall has collapsed near the road it is dangerous",            "Other",          "Critical"),
    # --- Priority edge cases ---
    ("Urgent pothole",             "Emergency! Huge pothole causing vehicle accidents on the highway",          "Damaged Roads",  "Critical"),
    ("Power outage entire area",   "No electricity for the whole street since yesterday power failure",         "Electricity",    "High"),
    ("Small light flicker",        "The streetlight flickers slightly, minor issue",                            "Streetlights",   "Low"),
    ("Sewage overflow disease",    "Sewage overflowing on road, health hazard, disease spreading",              "Drainage",       "High"),
    ("No water supply weeks",      "No water supply for the entire area for multiple days",                     "Water Leakage",  "High"),
]

PASS = 0
FAIL = 0
print(f"{'Title':<36} {'Got Cat':<18} {'Exp':<18} {'Got Pri':<10} {'Exp':<10} {'Conf'} STATUS")
print("-" * 112)
failures = []
for title, desc, exp_cat, exp_pri in test_cases:
    r = classify_complaint(title, desc)
    cat_ok = r["category"] == exp_cat
    pri_ok = r["priority"] == exp_pri
    ok = cat_ok and pri_ok
    flag = "PASS" if ok else ("CAT?" if not cat_ok and pri_ok else ("PRI?" if cat_ok else "BOTH?"))
    if ok:
        PASS += 1
    else:
        FAIL += 1
        failures.append((title, r, exp_cat, exp_pri))
    print(f"{title[:34]:<36} {r['category']:<18} {exp_cat:<18} {r['priority']:<10} {exp_pri:<10} {r['confidence']:.2f}  {flag}")

print()
print(f"Result: {PASS}/{len(test_cases)} passed, {FAIL} failed")
if failures:
    print("\nFailed cases:")
    for t, r, ec, ep in failures:
        print(f"  '{t}': got ({r['category']}, {r['priority']}), expected ({ec}, {ep})")
