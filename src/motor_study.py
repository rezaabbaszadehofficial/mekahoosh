"""MekaHoosh / Learning exercise only. Run locally with Python 3."""
import csv
from io import StringIO
from math import hypot

PENALTY = 5
CSV = """__TRAINING_CSV__"""
rows = list(csv.DictReader(StringIO(CSV)))
train = [x for x in rows if x["split"] == "train"]
test = [x for x in rows if x["split"] == "validation"]

def votes(row):
    def distance(other):
        return hypot(
            (float(row["temp_c"]) - float(other["temp_c"])) / 50,
            (float(row["vibration_mm_s"]) - float(other["vibration_mm_s"])) / 5,
        )
    return sum(int(p["label"]) for p in sorted(train, key=distance)[:5])

for name, predict in [
    ("Vibration", lambda x: float(x["vibration_mm_s"]) >= 3),
    ("KNN 50%", lambda x: votes(x) >= 3),
    ("KNN 40%", lambda x: votes(x) >= 2),
]:
    missed, extra = [], []
    for i, row in enumerate(test, 1):
        flagged = predict(row)
        truth = row["label"] == "1"
        if truth and not flagged:
            missed.append(i)
        if flagged and not truth:
            extra.append(i)
    print(name, "missed", missed, "extra", extra, "cost", PENALTY * len(missed) + len(extra))
