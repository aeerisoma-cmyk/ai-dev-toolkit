# devicecheck bench

URL: https://example.com, runs per device: 3

| device | step | n | min ms | median ms | p95 ms | max ms |
|---|---|---|---|---|---|---|
| ios | create | 3 | 491 | 779 | 937 | 937 |
| ios | openUrl | 3 | 442 | 462 | 477 | 477 |
| ios | screenshot | 3 | 665 | 753 | 836 | 836 |
| ios | accessibilityTree | 3 | 2115 | 2779 | 4188 | 4188 |
| ios | wholeRun | 3 | 4551 | 5077 | 6308 | 6308 |
| android | create | 3 | 1070 | 1489 | 1748 | 1748 |
| android | openUrl | 3 | 251 | 259 | 265 | 265 |
| android | screenshot | 3 | 1119 | 1400 | 1454 | 1454 |
| android | accessibilityTree | 3 | 484 | 487 | 499 | 499 |
| android | wholeRun | 3 | 3198 | 3888 | 4257 | 4257 |
