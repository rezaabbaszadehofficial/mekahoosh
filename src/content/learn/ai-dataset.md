---
slug: "ai-dataset"
title: "دیتاست، ویژگی و برچسب"
description: "فایل داده موتور را بخوان و مرز آموزش و ارزیابی را پیدا کن."
tags: ["Dataset", "CSV"]
category: "هوش مصنوعی"
author: "مکاهوش"
date: "2026-12-28"
draft: false
featured: false
chapter: 2
quiz: {"question": "کدام ستون پاسخ مورد انتظار مدل است؟", "answer": "label", "alternative": "split", "why": "ستون split نقش نمونه را در آزمایش تعیین می‌کند و label هدف پیش‌بینی است."}
---
## یک سطر را بخوان

[داده تمرینی موتور را دانلود کن](/motors.csv). هر ردیف یک نمونه ساختگی است. ستون split بخش داده را مشخص می‌کند. temp_c و vibration_mm_s دو ویژگی‌اند. در ستون label عدد یک یعنی نمونه دارای مشکل و صفر یعنی نمونه عادی.

```csv
split,temp_c,vibration_mm_s,label
train,43,0.7,0
train,58,3.2,1
validation,62,2.6,1
```

## کیفیت را قبل از آموزش بسنج

با پایتون، بدون نصب بسته اضافی، تعداد نمونه‌ها و خانه‌های خالی را پیدا کن. فایل را کنار برنامه بگذار.

```python
import csv
from collections import Counter

with open("motors.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
print(Counter(row["split"] for row in rows))
print(sum("" in row.values() for row in rows))
```

۱۲ ردیف برای آموزش و ۱۰ ردیف برای اعتبارسنجی داریم. خالی نبودن خانه‌ها تضمین نمی‌کند که واحدها یا برچسب‌ها درست‌اند. اگر یک حسگر لرزش را بر حسب متر بر ثانیه ثبت کرده باشد، باید پیش از مقایسه واحدها را یکسان کنی.

## تمرین

یک ستون به نام شناسه دستگاه پیشنهاد بده. چگونه مطمئن می‌شوی ردیف‌های یک موتور مشترک بین آموزش و آزمون پخش نشده‌اند؟ برای سنجش تعمیم به موتور جدید، تقسیم را بر اساس شناسه موتور انجام بده.
