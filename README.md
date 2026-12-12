# UniPrint

UniPrint is a university print-order management system. Students upload a PDF, choose print settings, review the price, and track their order. At the campus print centre, an operator works through the queue, prints the document, verifies the pickup code, and records payment at collection.

## Technology stack

| Layer | Technologies | Role in UniPrint |
| --- | --- | --- |
| Web app | React 19, React Router 7, Vite | Separate student and operator routes share a component library. Vite runs the development server and builds the frontend for deployment. |
| Interface | CSS, Lucide React, Recharts | CSS defines responsive layouts and role-specific themes. Lucide provides navigation icons, and Recharts displays operator reporting data. |
| API | Node.js, Express 5, Axios | The React app calls the Express REST API through Axios. The API calculates quotes, enforces order transitions, and verifies collection. |
| Database | PostgreSQL 17, node-postgres (`pg`), SQL migrations | PostgreSQL stores accounts, sessions, prices, orders, status history, and payments. Collection and payment are recorded in one transaction. |
| PDF handling | Multer, pdf-lib, local file storage | Multer receives PDF uploads. The API reads their page counts with pdf-lib and stores files privately on disk. PostgreSQL holds the document metadata. |
| Accounts | bcrypt, JSON Web Tokens, Nodemailer | bcrypt hashes passwords. A signed token in an HttpOnly cookie identifies a revocable database session. Nodemailer delivers password-reset links when SMTP is configured. |
| Verification | Node.js test runner, Playwright, ESLint | Backend tests cover pricing and the order lifecycle. Browser tests exercise portal navigation, registration, and the student-to-operator workflow. |

## How an order moves through the system

1. **Submit.** The student uploads a PDF and chooses pages, copies, paper size, colour, binding, and single- or double-sided printing.
2. **Quote.** The API applies the rates stored in PostgreSQL. The student reviews the total and confirms the order.
3. **Print.** The operator accepts the request, downloads the PDF, prints it, and marks it ready for pickup. The student sees the status in their portal.
4. **Collect.** The operator verifies the student's pickup code and confirms the amount received. The completed order appears in history.

## Run locally

Use Node.js 24, npm, and PostgreSQL 17. The commands below use PowerShell.

### 1. Create the database

Open SQL Shell (`psql`) as a PostgreSQL administrator and run the following commands. The password you choose here is the database password used in `DATABASE_URL`.

```sql
CREATE ROLE uniprint LOGIN;
\password uniprint
CREATE DATABASE uniprint OWNER uniprint;
```

### 2. Configure the backend

From the project root, install dependencies and create the local configuration file.

```powershell
cd Backend
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

Edit `Backend/.env` using the [backend configuration example](Backend/.env.example).

| Setting | Value to supply |
| --- | --- |
| `DATABASE_URL` | A connection string such as `postgresql://uniprint:YOUR_PASSWORD@127.0.0.1:5432/uniprint`. Use the port of your PostgreSQL instance and URL-encode special characters in the password. |
| `JWT_SECRET` | The random string printed by the Node.js command above. |
| `OPERATOR_EMAIL`, `OPERATOR_PASSWORD` | Credentials for the first print operator. Use a password of at least 12 characters and at most 72 UTF-8 bytes. |
| `OPERATOR_INVITE_CODE` | Optional private code for registering additional staff through the operator portal. |
| `LOCAL_PGDATA`, `PG_CTL` | Optional development settings for automatic database startup. Set the initialized cluster's data directory and the path to its `pg_ctl` executable. The backend checks connectivity before starting the API. |

Apply migrations, seed the operator account and print prices, then start the API.

```powershell
npm run migrate
npm run seed
npm run dev
```

### 3. Open the app

In a second terminal, from the project root, run:

```powershell
cd Frontend
npm ci
npm run dev
```

Open [UniPrint](http://localhost:5173). Students can create an account, and operators can sign in with the credentials configured during setup. To check the API and its database connection, open the [health endpoint](http://localhost:4000/api/health).

On Windows, after configuration, double-click [Start-UniPrint.cmd](Start-UniPrint.cmd) to apply migrations, run the seed, start the services, and open the browser.

## Project layout

| Directory | Contents |
| --- | --- |
| [Frontend/src](Frontend/src) | Portal screens, routing, components, styles, and API clients |
| [Backend/src](Backend/src) | Express routes, authentication middleware, print services, and database queries |
| [database](database) | SQL schema, versioned migrations, and the migration and seed runner |
| [Backend/tests](Backend/tests) | Pricing, error handling, and PostgreSQL integration tests |
| [Frontend/tests](Frontend/tests) | Playwright browser tests |

## Development commands

| Directory | Command | Purpose |
| --- | --- | --- |
| `Backend` | `npm test` | Run backend tests. Set `TEST_DATABASE_URL` to a disposable PostgreSQL database to include integration tests. |
| `Frontend` | `npm run lint` | Check frontend code with ESLint. |
| `Frontend` | `npm run build` | Create a production build in `Frontend/dist`. |
| `Frontend` | `npm run test:browser` | With Vite running, exercise the public screens. Set `BROWSER_PATH` to an installed Chromium or Edge executable. |
