# Expense Categorizer API

A Cloudflare Worker that exposes a small API to list expense categories and uses Cloudflare AI to categorize expenses by merchant name (and optional amount) with API key protection.

## Setup

1. **Deploy the worker:**
   ```bash
   wrangler deploy
   ```

2. **Set your API key:**
   ```bash
   wrangler secret put API_KEY
   # Enter your secret key when prompted (e.g., use: openssl rand -base64 32)
   ```

Your worker URL will be: `https://cf-expense-categorize.YOUR-SUBDOMAIN.workers.dev`

---

## API Endpoints

### 1. GET /categories
Get list of all available categories (no auth required)

**cURL:**
```bash
curl https://cf-expense-categorize.YOUR-SUBDOMAIN.workers.dev/categories
```

**Response:**
```json
{
  "categories": [
    "Housing",
    "Phone Plan",
    "Subscriptions",
    "Groceries",
    "Dining Out",
    "Jetta Gas",
    "Jetta Maintenance",
    "Transportation",
    "Social & Fun",
    "Clothing",
    "Education",
    "Generosity",
    "Other"
  ]
}
```

---

### 2. POST /categorize
Categorize an expense (requires API key)

**cURL Examples:**

```bash
# Basic example with just merchant name
curl -X POST https://cf-expense-categorize.YOUR-SUBDOMAIN.workers.dev/categorize \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-secret-api-key-here" \
  -d '{"merchant": "Shell Gas Station"}'

# With amount included
curl -X POST https://cf-expense-categorize.YOUR-SUBDOMAIN.workers.dev/categorize \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-secret-api-key-here" \
  -d '{"merchant": "Shell Gas Station", "amount": 45.23}'
```

**Response:**
```json
{
  "merchant": "Shell Gas Station",
  "amount": 45.23,
  "category": "Jetta Gas",
  "confidence": "high"
}
```
Note: confidence is currently hard-coded. This is a TODO point.

---

## Example Calls for Different Merchants

```bash
# Grocery store
curl -X POST https://cf-expense-categorize.YOUR-SUBDOMAIN.workers.dev/categorize \
  -H "Content-Type: application/json" \
  -H "X-API-Key: YOUR_KEY" \
  -d '{"merchant": "Safeway", "amount": 127.45}'
# Returns: "Groceries"

# Restaurant
curl -X POST https://cf-expense-categorize.YOUR-SUBDOMAIN.workers.dev/categorize \
  -H "Content-Type: application/json" \
  -H "X-API-Key: YOUR_KEY" \
  -d '{"merchant": "Chipotle", "amount": 12.50}'
# Returns: "Dining Out"

# Subscription service
curl -X POST https://cf-expense-categorize.YOUR-SUBDOMAIN.workers.dev/categorize \
  -H "Content-Type: application/json" \
  -H "X-API-Key: YOUR_KEY" \
  -d '{"merchant": "Netflix", "amount": 15.99}'
# Returns: "Subscriptions"

# Phone bill
curl -X POST https://cf-expense-categorize.YOUR-SUBDOMAIN.workers.dev/categorize \
  -H "Content-Type: application/json" \
  -H "X-API-Key: YOUR_KEY" \
  -d '{"merchant": "Verizon Wireless", "amount": 85.00}'
# Returns: "Phone Plan"

# Clothing store
curl -X POST https://cf-expense-categorize.YOUR-SUBDOMAIN.workers.dev/categorize \
  -H "Content-Type: application/json" \
  -H "X-API-Key: YOUR_KEY" \
  -d '{"merchant": "H&M", "amount": 42.99}'
# Returns: "Clothing"
```

---

## Using in Google Sheets / Apps Script

```javascript
function categorizeExpense(merchant, amount) {
  const url = 'https://cf-expense-categorize.YOUR-SUBDOMAIN.workers.dev/categorize';
  
  const options = {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': 'your-secret-api-key-here'
    },
    payload: JSON.stringify({
      merchant: merchant,
      amount: amount
    })
  };
  
  const response = UrlFetchApp.fetch(url, options);
  const data = JSON.parse(response.getContentText());
  
  return data.category;
}

// Usage in a cell:
// =categorizeExpense(A2, B2)
// Where A2 = merchant name, B2 = amount
```

---

## Using in JavaScript/Node.js

```javascript
async function categorizeExpense(merchant, amount) {
  const response = await fetch('https://cf-expense-categorize.YOUR-SUBDOMAIN.workers.dev/categorize', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': 'your-secret-api-key-here'
    },
    body: JSON.stringify({
      merchant,
      amount
    })
  });
  
  const data = await response.json();
  return data.category;
}

// Usage
const category = await categorizeExpense('Starbucks', 6.75);
console.log(category); // "Dining Out"
```

---

## Using in Python

```python
import requests

def categorize_expense(merchant, amount=None):
    url = 'https://cf-expense-categorize.YOUR-SUBDOMAIN.workers.dev/categorize'
    headers = {
        'Content-Type': 'application/json',
        'X-API-Key': 'your-secret-api-key-here'
    }
    payload = {'merchant': merchant}
    if amount:
        payload['amount'] = amount
    
    response = requests.post(url, json=payload, headers=headers)
    data = response.json()
    return data['category']

# Usage
category = categorize_expense('Target', 89.32)
print(category)  # "Other" or "Groceries" depending on context
```

---

## Error Responses

**Missing API Key:**
```json
{
  "error": "Invalid or missing API key. Include X-API-Key header."
}
```
Status: 401

**Missing Merchant:**
```json
{
  "error": "merchant is required"
}
```
Status: 400

---

## Other Notes

- The `amount` parameter is optional but can help with categorization
- Categories are case-sensitive and match exactly as listed
- If the AI is unsure, it defaults to "Other"
- The API uses Cloudflare's Workers AI (Llama 3.1) for intelligent categorization
- API KEY is stored in Cloudflare's Secrets