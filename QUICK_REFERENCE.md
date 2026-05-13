# Kitchen Pro - File Structure & Quick Reference

## 📁 Project Structure

```
kitchen-pro/
├── database/
│   ├── kitchen_pro_schema.sql          (PostgreSQL - old)
│   └── kitchen_pro_mysql.sql           (MySQL - USE THIS - new)
│
├── api/                                (To upload to cPanel)
│   ├── config/
│   │   ├── db.php                      (Database connection)
│   │   └── cors.php                    (CORS & helpers)
│   └── endpoints/
│       ├── clients.php                 (CRUD clients)
│       ├── documents.php               (CRUD documents/quotations)
│       ├── zones.php                   (CRUD kitchen zones)
│       ├── segments.php                (CRUD cabinet segments)
│       ├── appliances.php              (CRUD appliances/extras)
│       └── catalogs.php                (GET catalogs - shapes, materials)
│
├── src/
│   ├── context/
│   │   └── CompanyContext.jsx          (Company & user session)
│   ├── services/
│   │   └── apiClient.js                (API client layer)
│   ├── App.jsx                         (Main app - existing)
│   ├── main.jsx                        (Entry point)
│   └── index.css
│
├── .env                                (Environment config)
├── index.html                          (Entry HTML)
├── package.json                        (Dependencies)
├── vite.config.js                      (Vite config)
├── IMPLEMENTATION_GUIDE.md             (Full deployment guide)
├── API_INTEGRATION_GUIDE.md            (Code examples to add)
└── QUICK_REFERENCE.md                  (This file)
```

---

## 🔗 API Endpoints Quick Reference

All endpoints require `company_id` parameter. Base URL: `https://vatsinsoft.com/kitchenPro/api/endpoints/`

### Clients

```
GET    /clients.php?company_id=1              → List clients
POST   /clients.php                            → Create client
PUT    /clients.php                            → Update client
DELETE /clients.php                            → Delete client
```

**POST/PUT Body:**

```json
{
  "company_id": 1,
  "client_name": "John Doe",
  "email": "john@example.com",
  "phone": "9876543210",
  "address": "123 Main St",
  "city": "Mumbai",
  "state": "Maharashtra",
  "pincode": "400001",
  "gst_number": "27XXXXX0001",
  "client_type": "residential" // or "commercial", "builder"
}
```

### Documents (Quotations/Invoices)

```
GET    /documents.php?company_id=1                    → List documents
GET    /documents.php?company_id=1&document_id=5     → Get single document
POST   /documents.php                                 → Create document
PUT    /documents.php                                 → Update document
DELETE /documents.php                                 → Delete document
```

**POST Body:**

```json
{
  "company_id": 1,
  "client_id": 5,
  "doc_number": "KQ-001",
  "doc_type": "quotation",
  "title": "Kitchen Design",
  "created_by": 1
}
```

### Kitchen Zones (Lines)

```
GET    /zones.php?document_id=10&company_id=1       → List zones
POST   /zones.php                                     → Create zone
PUT    /zones.php                                     → Update zone
DELETE /zones.php                                     → Delete zone
```

### Segments (Runs)

```
GET    /segments.php?zone_id=15&company_id=1        → List segments
POST   /segments.php                                  → Create segment
PUT    /segments.php                                  → Update segment
DELETE /segments.php                                  → Delete segment
```

### Appliances/Extras

```
GET    /appliances.php?document_id=10&company_id=1  → List appliances
POST   /appliances.php                               → Add appliance
PUT    /appliances.php                               → Update appliance
DELETE /appliances.php                               → Delete appliance
```

### Catalogs (Read-Only)

```
GET /catalogs.php?company_id=1                       → All catalogs
GET /catalogs.php?company_id=1&type=shapes          → Just shapes
GET /catalogs.php?company_id=1&type=carcass         → Just carcass options
GET /catalogs.php?company_id=1&type=finish          → Just finishes
GET /catalogs.php?company_id=1&type=countertop      → Just countertops
GET /catalogs.php?company_id=1&type=hardware        → Just hardware
GET /catalogs.php?company_id=1&type=appliances     → Just appliances
```

---

## 💾 Database Tables Overview

| Table                | Purpose                  | Key Field            |
| -------------------- | ------------------------ | -------------------- |
| `companies`          | Tenant/organization info | `company_id`         |
| `users`              | User accounts            | `user_id`            |
| `clients`            | Customers                | `client_id`          |
| `documents`          | Quotations, invoices     | `document_id`        |
| `kitchen_zones`      | Kitchen areas/lines      | `zone_id`            |
| `segments`           | Cabinet runs             | `segment_id`         |
| `doc_appliances`     | Appliances per doc       | `appliance_entry_id` |
| `shape_catalog`      | Kitchen shapes           | `shape_id`           |
| `carcass_catalog`    | Carcass materials        | `carcass_id`         |
| `finish_catalog`     | Shutter finishes         | `finish_id`          |
| `countertop_catalog` | Countertop types         | `counter_id`         |
| `hardware_catalog`   | Hardware options         | `hardware_id`        |
| `appliance_catalog`  | Appliance models         | `appliance_id`       |

**All have `company_id` for multi-tenant isolation.**

---

## 🚀 Getting Started (5 Steps)

### 1. Update API Base URL

Edit `.env`:

```
VITE_API_URL=https://vatsinsoft.com/kitchenPro/api/endpoints
VITE_DEFAULT_COMPANY_ID=1
```

### 2. Prepare Database

- Download `database/kitchen_pro_mysql.sql`
- cPanel → phpMyAdmin → Import the SQL file

### 3. Update DB Credentials

Edit `api/config/db.php`:

```php
$DB_HOST = 'localhost';
$DB_USER = 'your_cpanel_user';
$DB_PASS = 'your_cpanel_password';
$DB_NAME = 'kitchen_pro'; // Your DB name
```

### 4. Upload API Files

Upload `api/` folder to: `public_html/kitchenPro/api/`

### 5. Deploy React App

```bash
npm install
npm run build
# Upload dist/ contents to public_html/kitchenPro/
```

---

## 📡 JavaScript API Usage

### Import

```javascript
import APIClient from "./services/apiClient";
import { useCompany } from "./context/CompanyContext";
```

### Get Company ID

```javascript
function MyComponent() {
  const { companyId, user } = useCompany();
  // Use companyId for all API calls
}
```

### Common Operations

**Load data:**

```javascript
const response = await APIClient.getClients(companyId);
if (response.success) {
  const clients = response.data;
}
```

**Create:**

```javascript
const result = await APIClient.createClient(companyId, {
  client_name: "John Doe",
  email: "john@example.com",
});
if (result.success) {
  console.log("Client ID:", result.client_id);
}
```

**Update:**

```javascript
await APIClient.updateClient(companyId, clientId, {
  client_name: "Jane Doe",
});
```

**Delete:**

```javascript
await APIClient.deleteClient(companyId, clientId);
```

---

## ⚙️ Configuration Files

### `.env`

```ini
VITE_API_URL=https://vatsinsoft.com/kitchenPro/api/endpoints
VITE_APP_NAME=Kitchen Pro
VITE_DEFAULT_COMPANY_ID=1
VITE_GST_RATE=0.18
```

### `api/config/db.php`

Update these 4 variables with your cPanel details:

```php
$DB_HOST = 'localhost';
$DB_USER = 'username';
$DB_PASS = 'password';
$DB_NAME = 'database_name';
```

### `src/context/CompanyContext.jsx`

Currently uses:

- `sessionStorage['company_id']` - Get from login
- `sessionStorage['user']` - Get from auth
- Falls back to `VITE_DEFAULT_COMPANY_ID`

---

## 🧪 Testing API Endpoints

### Test Catalogs (No Auth Needed)

```bash
curl "https://vatsinsoft.com/kitchenPro/api/endpoints/catalogs.php?company_id=1"
```

### Test Create Client

```bash
curl -X POST https://vatsinsoft.com/kitchenPro/api/endpoints/clients.php \
  -H "Content-Type: application/json" \
  -d '{
    "company_id": 1,
    "client_name": "Test Client",
    "email": "test@example.com"
  }'
```

### Test Create Document

```bash
curl -X POST https://vatsinsoft.com/kitchenPro/api/endpoints/documents.php \
  -H "Content-Type: application/json" \
  -d '{
    "company_id": 1,
    "client_id": 1,
    "doc_number": "KQ-001",
    "title": "Test Quotation"
  }'
```

---

## 🔐 Security Checklist

- [ ] Change default `VITE_DEFAULT_COMPANY_ID` after setting up auth
- [ ] Add authentication to CompanyContext
- [ ] Restrict CORS origin in `config/cors.php`
- [ ] Never commit `api/config/db.php` with real credentials
- [ ] Use HTTPS only (https://vatsinsoft.com/)
- [ ] Add API key validation if needed
- [ ] Validate all user inputs in PHP

---

## 📞 Support

See `IMPLEMENTATION_GUIDE.md` for detailed deployment  
See `API_INTEGRATION_GUIDE.md` for code examples
