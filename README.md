# Kitchen Pro - Multi-Tenant Kitchen Design & Quotation Software

A **multi-company, multi-tenant** kitchen design and quotation management system built with React (Vite), PHP, and MySQL.

## 🎯 Overview

Kitchen Pro allows interior design companies to:

- ✨ Design modular kitchens with drag-and-drop zones and segments
- 📐 Calculate material costs (carcass, finish, countertop, hardware)
- 📊 Add appliances and extras to quotations
- 💰 Generate professional quotations with automatic GST calculations
- 👥 Manage clients and multiple companies on a single platform
- 📱 Responsive design - works on desktop and mobile

## 🚀 Quick Start (3 minutes)

### 1. Install Dependencies

```bash
cd kitchen-pro
npm install
```

### 2. Configure Database

- Edit `api/config/db.php` with your cPanel credentials
- Import `database/kitchen_pro_mysql.sql` into cPanel phpMyAdmin

### 3. Deploy

```bash
npm run build
# Upload dist/ folder + api/ folder to https://vatsinsoft.com/kitchenPro/
```

## 📋 Complete Setup Guide

See **[IMPLEMENTATION_GUIDE.md](IMPLEMENTATION_GUIDE.md)** for:

- Step-by-step cPanel database setup
- API file deployment instructions
- Testing endpoints
- Troubleshooting

## 💻 Integration with Existing App

See **[API_INTEGRATION_GUIDE.md](API_INTEGRATION_GUIDE.md)** for:

- Code examples to add API persistence
- Workflow demonstrations
- Error handling patterns

## 📚 API Reference

See **[QUICK_REFERENCE.md](QUICK_REFERENCE.md)** for:

- Complete endpoint reference
- Database schema overview
- JavaScript API usage
- Configuration options

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                 BROWSER (React App)                     │
│       Vite + React (Local State & UI)                   │
│       - Kitchen design builder                          │
│       - Quotation editor                                │
│       - Client management                               │
└──────────────┬──────────────────────────────────────────┘
              │ (Fetch / CORS)
              ↓
┌─────────────────────────────────────────────────────────┐
│         cPanel Web Server (PHP REST API)                 │
│  https://vatsinsoft.com/kitchenPro/api/endpoints/       │
│       - /clients.php          (CRUD clients)            │
│       - /documents.php        (CRUD documents)          │
│       - /zones.php            (CRUD zones)              │
│       - /segments.php         (CRUD segments)           │
│       - /appliances.php       (CRUD appliances)         │
│       - /catalogs.php         (GET catalogs)            │
└──────────────┬──────────────────────────────────────────┘
              │ (MySQL Queries)
              ↓
  ┌───────────────────────────────┐
  │   cPanel MySQL Database        │
  │   kitchen_pro (Multi-Tenant)   │
  │  - All tables have company_id  │
  │  - Data isolation per company  │
  └───────────────────────────────┘
```

## 📁 Project Structure

```
kitchen-pro/
├── database/
│   └── kitchen_pro_mysql.sql       ← Run this in phpMyAdmin
├── api/                            ← Upload to cPanel
│   ├── config/
│   │   ├── db.php                 (Update credentials here)
│   │   └── cors.php
│   └── endpoints/                 (CRUD endpoints)
├── src/
│   ├── services/apiClient.js      ← API wrapper
│   ├── context/CompanyContext.jsx ← Tenant/user session
│   ├── App.jsx                    ← Main kitchen builder
│   └── main.jsx
├── .env                           ← Configuration
├── IMPLEMENTATION_GUIDE.md        ← Full setup guide
├── API_INTEGRATION_GUIDE.md       ← Code examples
└── QUICK_REFERENCE.md             ← Cheat sheet
```

## 🔐 Multi-Tenant Security

- ✅ **Company Isolation**: Every table has `company_id`
- ✅ **No Cross-Tenant Data Access**: API validates `company_id` on every request
- ✅ **Session Management**: CompanyContext stores `company_id` + `user`
- ✅ **Prepared Statements**: All SQL queries use prepared statements
- ✅ **CORS Enabled**: API accepts same-domain or configured origins

## 📊 Database Schema

### Core Tables

- **companies** - Tenants
- **users** - User accounts
- **clients** - Customers
- **documents** - Quotations/Invoices
- **kitchen_zones** - Kitchen areas/lines
- **segments** - Cabinet runs

### Catalog Tables (Shared/Customizable)

- **shape_catalog** - Kitchen shapes (straight, L, U, etc.)
- **carcass_catalog** - Materials (BWP, MDF, HDHMR, etc.)
- **finish_catalog** - Finishes (Laminate, Acrylic, Veneer, etc.)
- **countertop_catalog** - Countertops (Granite, Quartz, Marble, etc.)
- **hardware_catalog** - Hardware (Ebco, Hettich, Blum)
- **appliance_catalog** - Appliances (Chimney, Hob, Sink, etc.)

## 🧪 API Testing

```bash
# Test catalogs endpoint (no auth needed)
curl "https://vatsinsoft.com/kitchenPro/api/endpoints/catalogs.php?company_id=1"

# Create a client
curl -X POST https://vatsinsoft.com/kitchenPro/api/endpoints/clients.php \
  -H "Content-Type: application/json" \
  -d '{"company_id":1,"client_name":"John Doe"}'

# Get all documents
curl "https://vatsinsoft.com/kitchenPro/api/endpoints/documents.php?company_id=1"
```

## 🛠️ Technology Stack

| Layer            | Technology              |
| ---------------- | ----------------------- |
| **Frontend**     | React 18 + Vite         |
| **UI Framework** | Custom CSS (dark theme) |
| **Backend**      | PHP 7.4+                |
| **Database**     | MySQL 5.7+ (via cPanel) |
| **Hosting**      | Shared hosting (cPanel) |
| **API**          | REST with JSON          |

## 📦 Installation Steps

### Prerequisites

- Node.js 16+
- cPanel hosting with MySQL & PHP
- FTP or File Manager access

### Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in browser.

### Production Deployment

1. Update `.env` with your domain
2. Edit `api/config/db.php` with cPanel credentials
3. Upload `api/` to `public_html/kitchenPro/api/`
4. Import SQL schema via phpMyAdmin
5. Run `npm run build`
6. Upload `dist/` to `public_html/kitchenPro/`

## 🔄 API Response Format

### Success

```json
{
  "success": true,
  "data": [],
  "message": "Operation successful"
}
```

### Error

```json
{
  "error": "Error message here"
}
```

HTTP Status Codes:

- `200` OK
- `201` Created
- `400` Bad Request
- `404` Not Found
- `500` Server Error

## 🎨 Features

### Kitchen Builder

- 8 pre-designed layouts (straight, L-shape, U-shape, island, peninsula, etc.)
- Custom segments with configurable dimensions
- Real-time 2D plan view
- Material selection (carcass, finish, countertops, hardware)
- Automatic cost calculation

### Quotations

- Client management
- Multi-zone kitchens
- Appliance/extras add-on
- Professional PDF export
- GST calculation (configurable)
- Payment terms & notes

### Multi-Tenant

- Unlimited companies
- Isolated data per company
- Shared/custom catalogs
- Audit logs & snapshots

## 📝 Documentation

| Document                                             | Purpose                          |
| ---------------------------------------------------- | -------------------------------- |
| [IMPLEMENTATION_GUIDE.md](IMPLEMENTATION_GUIDE.md)   | Complete deployment instructions |
| [API_INTEGRATION_GUIDE.md](API_INTEGRATION_GUIDE.md) | Code examples & workflows        |
| [QUICK_REFERENCE.md](QUICK_REFERENCE.md)             | API cheat sheet                  |

## 🚨 Important Notes

1. **Database Credentials**: Update `api/config/db.php` with your cPanel details
2. **API URL**: Update `.env` VITE_API_URL to your domain
3. **CORS**: Configure allowed origins in `api/config/cors.php`
4. **Authentication**: Currently using sessionStorage - implement proper login before production
5. **File Permissions**: Ensure API folder is readable/writable on server

## 🐛 Troubleshooting

| Issue           | Solution                                                    |
| --------------- | ----------------------------------------------------------- |
| API returns 404 | Verify files are at `public_html/kitchenPro/api/endpoints/` |
| Database errors | Check credentials in `api/config/db.php`                    |
| CORS errors     | Check `api/config/cors.php` headers                         |
| Empty data      | SQL import may have failed - re-run in phpMyAdmin           |

## 📞 Support

- Check [IMPLEMENTATION_GUIDE.md](IMPLEMENTATION_GUIDE.md) for FAQs
- Review PHP error logs in cPanel
- Check browser console for network errors
- Test API directly with cURL

## 📄 License

Private project - Vatsin Soft

---

**Ready to deploy?** Follow the [IMPLEMENTATION_GUIDE.md](IMPLEMENTATION_GUIDE.md)
