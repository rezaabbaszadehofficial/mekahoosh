---
slug: sql-data
title: قبل از آموزش مدل، داده را با SQL بررسی کن
author: مکاهوش
date: '2026-12-28'
category: هوش مصنوعی
description: با SQLite سهم نمونه‌های مشکل‌دار را در آموزش و اعتبارسنجی محاسبه کن و خطای میانگین‌گیری را بشناس.
tags: [SQL, SQLite, Python, دیتاست]
draft: false
featured: false
---
## چرا تعداد کافی نیست؟

اگر یک مجموعه پنج مورد مشکل‌دار و دیگری چهار مورد داشته باشد، کدام نسبت بیشتری دارد؟ برای پاسخ باید اندازه هر گروه را هم بدانیم. به همین دلیل داده‌ها را با ستون split گروه‌بندی می‌کنیم.

[فایل داده](/motors.csv) را کنار فایل audit.py قرار بده. کد زیر را در audit.py ذخیره و با Python 3 اجرا کن. پایگاه داده موقت در حافظه ساخته می‌شود و به نصب سرور نیاز نداری.

```python
import csv
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE motors (split TEXT, label INTEGER)")
with open("motors.csv", encoding="utf-8-sig", newline="") as f:
    rows = [(r["split"], int(r["label"])) for r in csv.DictReader(f)]
db.executemany("INSERT INTO motors VALUES (?, ?)", rows)

query = """
SELECT split, COUNT(*), SUM(label), ROUND(100.0 * AVG(label), 1)
FROM motors
GROUP BY split
ORDER BY split
"""
for result in db.execute(query):
    print(result)
db.close()
```

## خروجی را بخوان

گروه train شامل ۱۲ نمونه است و ۵ مورد برچسب یک دارند، یعنی حدود ۴۱٫۷ درصد. گروه validation شامل ۱۰ نمونه است که ۴ مورد آن مشکل دارند، یعنی ۴۰ درصد. چون برچسب‌ها صفر و یک‌اند، میانگین برچسب برابر سهم موارد مثبت است.

## یک خطای عمدی بساز

فقط در حافظه، قبل از اجرای پرس‌وجو، دستور زیر را اضافه کن.

```python
db.execute("INSERT INTO motors VALUES ('validation', NULL)")
```

هیچ مورد سالمی اضافه نکردیم. تعداد ردیف‌ها به ۱۱ رسیده، اما میانگین هنوز ۴۰ درصد است چون AVG مقدار نامعلوم را کنار می‌گذارد. برای پیدا کردن برچسب‌های گمشده، عبارت `COUNT(*) - COUNT(label)` را به ستون‌های SELECT اضافه کن. برای گروه اعتبارسنجی باید عدد ۱ را ببینی.

در گزارش تیم، تعداد ردیف، تعداد برچسب معتبر و درصد مثبت را کنار هم بنویس. شباهت دو درصد به‌تنهایی استقلال نمونه‌ها را ثابت نمی‌کند. [تمرین ارزیابی روی موتور تازه](/blog/motor-validation/) را هم بخوان.
