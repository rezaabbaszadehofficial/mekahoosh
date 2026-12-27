---
slug: ml-02-knn
title: ۲. ساخت اولین مدل با پایتون
author: مکاهوش
date: '2026-12-27'
category: یادگیری ماشین
description: با روش نزدیک‌ترین همسایه‌ها، رأی پنج نمونه مشابه را برای یک موتور حساب
  کن.
tags:
- Python
- KNN
- scikit-learn
featured: false
draft: false
---
## نزدیک بودن یعنی چه؟

اگر دما ۱۰ درجه و لرزش ۱ واحد تفاوت داشته باشند، مقایسه مستقیم عددها به دما وزن زیادی می‌دهد. برای این تمرین بازه‌های فرضی ۴۰ تا ۹۰ درجه و صفر تا ۵ را از پیش تعیین کرده‌ایم. دما را پس از کم کردن ۴۰ بر ۵۰ و لرزش را بر ۵ تقسیم می‌کنیم. حالا اختلاف هر دو ویژگی در مثال بالا ۰٫۲ است.

## مدل را اجرا کن

فایل motors.csv را کنار برنامه قرار بده. این مثال به pandas و scikit-learn نیاز دارد. ستون آخر خروجی، سهم رأی همسایه‌های مشکل‌دار را نشان می‌دهد.

```python
import pandas as pd
from sklearn.neighbors import KNeighborsClassifier

data = pd.read_csv("motors.csv")
train = data["split"].eq("train")
X = data[["temp_c", "vibration_mm_s"]].copy()
X["temp_c"] = (X["temp_c"] - 40) / 50
X["vibration_mm_s"] = X["vibration_mm_s"] / 5
model = KNeighborsClassifier(n_neighbors=5)
model.fit(X[train], data.loc[train, "label"])
score = model.predict_proba(X[~train])[:, 1]
print(data.loc[~train, ["temp_c", "label"]].assign(vote=score))
```

## خروجی را تفسیر کن

برای نمونه ۶۲ درجه‌ای دو همسایه از پنج همسایه مشکل دارند. بنابراین سهم رأی مثبت ۰٫۴ است. این عدد به تنهایی به معنی احتمال واقعی ۴۰ درصد برای خرابی موتور نیست. اگر آستانه ۰٫۵ باشد، مدل به این نمونه هشدار نمی‌دهد.

## آزمایش دوم

تعداد همسایه‌ها را به یک تغییر بده. چرا حالا همه رأی‌ها صفر یا یک هستند؟ وقتی فقط یک نمونه تصمیم می‌گیرد، یک برچسب نادرست در همسایگی می‌تواند خروجی را عوض کند.

[راهنمای الگوریتم نزدیک‌ترین همسایه‌ها](https://scikit-learn.org/stable/modules/neighbors.html)
