# Accuracy report, set 1

30 made-up documents, 30 read. Agent actions fully right: **30 of 30**.

Key values are the amount to pay, due date, reference number and payment status.

| | Values | Correct | Right | Right, asked | Wrong, asked | Missed | **Wrong, no warning** |
|---|---|---|---|---|---|---|---|
| **Key values** | 120 | 90.8% | 81 | 28 | 0 | 11 | 0 |
| All values | 240 | 95.4% | 186 | 43 | 0 | 11 | 0 |

## By value

| | Values | Correct | Right | Right, asked | Wrong, asked | Missed | **Wrong, no warning** |
|---|---|---|---|---|---|---|---|
| amount_due | 30 | 63.3% | 14 | 5 | 0 | 11 | 0 |
| due_date | 30 | 100.0% | 20 | 10 | 0 | 0 | 0 |
| reference_number | 30 | 100.0% | 19 | 11 | 0 | 0 | 0 |
| total_amount | 30 | 100.0% | 19 | 11 | 0 | 0 | 0 |
| amount_paid | 30 | 100.0% | 26 | 4 | 0 | 0 | 0 |
| payment_status | 30 | 100.0% | 28 | 2 | 0 | 0 | 0 |
| document_type | 30 | 100.0% | 30 | 0 | 0 | 0 | 0 |
| sender | 30 | 100.0% | 30 | 0 | 0 | 0 | 0 |

## Key values by kind of page

| | Values | Correct | Right | Right, asked | Wrong, asked | Missed | **Wrong, no warning** |
|---|---|---|---|---|---|---|---|
| English, printed | 52 | 92.3% | 33 | 15 | 0 | 4 | 0 |
| English, handwriting fonts | 20 | 90.0% | 11 | 7 | 0 | 2 | 0 |
| Tamil | 24 | 87.5% | 19 | 2 | 0 | 3 | 0 |
| Hindi | 24 | 91.7% | 18 | 4 | 0 | 2 | 0 |
| Clean | 56 | 92.9% | 41 | 11 | 0 | 4 | 0 |
| Tilted, blurred, small, dark or creased | 64 | 89.1% | 40 | 17 | 0 | 7 | 0 |

## Every mistake

| Document | Value | On the page | App read | Result |
|---|---|---|---|---|
| 01-en-bill-clean | amount_due | 1827 | (none) | missed |
| 03-en-bill-blurred | amount_due | 1134 | (none) | missed |
| 04-en-bill-small | amount_due | 1064 | (none) | missed |
| 05-en-bill-dark | amount_due | 1049 | (none) | missed |
| 13-en-no-date-handwritten-clean | amount_due | 5800 | (none) | missed |
| 14-en-no-date-handwritten-small | amount_due | 7700 | (none) | missed |
| 19-ta-bill-clean | amount_due | 871 | (none) | missed |
| 20-ta-bill-tilted | amount_due | 566 | (none) | missed |
| 21-ta-bill-small | amount_due | 1407 | (none) | missed |
| 25-hi-bill-clean | amount_due | 1877 | (none) | missed |
| 27-hi-bill-small | amount_due | 646 | (none) | missed |
