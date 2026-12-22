# Run on your PC (step by step)

1. Install Node.js LTS from https://nodejs.org
2. Install MongoDB Community, or create a free MongoDB Atlas cluster and copy its connection string.
3. Open a terminal in server/, then:
   copy .env.example .env      (Windows)   or   cp .env.example .env   (Mac/Linux)
   Edit server/.env: set MONGO_URI, JWT_SECRET, SMTP_USER, SMTP_PASS, ADMIN_EMAIL, ADMIN_PASSWORD.
4. In server/:   npm install
5. In server/:   npm run seed     (creates the admin account once)
6. In server/:   npm run dev      (leave it running; you should see "API running")
7. Open a second terminal in client/:   npm install   then   npm run dev
8. Open http://localhost:5173 and log in with ADMIN_EMAIL / ADMIN_PASSWORD.
9. Test: register an employee, create a training (date between 1st and 15th) with a OneDrive/SharePoint
   link and at least one quiz question, then log in as that employee and complete it.

Notes:
- Emails fail until SMTP works. Your Microsoft 365 account may need an app password or admin approval.
- Never commit server/.env.
- Runs only on your PC (localhost) until you deploy it.
