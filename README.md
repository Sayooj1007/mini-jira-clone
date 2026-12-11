# Mini Jira Clone

A lightweight project and ticket management application inspired by Jira. It allows users to manage projects, create and assign tickets, track progress using a Kanban board, collaborate through comments, and maintain ticket activity history.

## 1. Tech Stack

**Frontend**
- React 19
- React Router
- Tailwind CSS 4
- Axios
- Vite

**Backend**
- Node.js
- Express 5
- PostgreSQL
- `pg` (parameterized SQL queries)
- JWT authentication
- bcrypt for password hashing

## 2. Features Implemented

### Authentication
- User registration and login.
- Password hashing using bcrypt.
- JWT-based authentication.
- Protected application routes.

### Project Management
- Create and list projects.
- Unique project keys, such as PAY and EMP.
- Project-specific Admin, Member, and Viewer roles.
- Add and remove project members.
- Prevent removal of the last project Admin.

### Ticket Management
- Create, view, and update tickets.
- Automatically generated project-specific ticket keys (PAY-1, PAY-2, etc.).
- Ticket types: Task, Bug, Story.
- Priorities: Low, Medium, High.
- Statuses: To Do, In Progress, In Review, Done.
- Assign tickets to project members.
- Add labels and due dates.
- Create one-level subtasks.
- Kanban board with drag-and-drop status updates.

### Collaboration and Tracking
- Add ticket comments.
- View ticket activity history.
- Track changes to individual ticket fields.
- Optimistic locking to prevent conflicting updates.

### Filtering and Pagination
- Filter tickets by status, priority, type, assignee, label, and due-date range.
- Search ticket titles and descriptions.
- Combine multiple filters.
- Sort tickets.
- Server-side pagination.
- Pagination state reflected in URL query parameters.

### Role-Based Permissions

| Action | Admin | Member | Viewer |
|---|---|---|---|
| View tickets | Yes | Yes | Yes |
| Create tickets | Yes | Yes | No |
| Update tickets | Yes | Yes | No |
| Create subtasks | Yes | Yes | No |
| View project members | Yes | Yes | Yes |
| Add project members | Yes | No | No |
| Remove project members | Yes | No | No |

Permissions are enforced by backend authorization checks. Frontend visibility restrictions provide an additional user-interface layer.

## 3. Project Structure

```text
Mini-Jira-Clone/
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── App.jsx
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── seed.js
│   │   └── server.js
│   └── package.json
│
└── README.md
```

## 4. Setup Instructions

### Prerequisites

Install the following:
- Node.js and npm
- PostgreSQL
- Git

### Step 1: Clone the repository

```bash
git clone <https://github.com/Sayooj1007/mini-jira-clone.git>
cd Mini-Jira-Clone
```

### Step 2: Create the PostgreSQL database

Create a database named:

```sql
CREATE DATABASE mini_jira;
```

Execute the project's database schema SQL in the new database using pgAdmin or PostgreSQL's command-line tools.

### Step 3: Configure the backend

Navigate to the server directory:

```bash
cd server
npm install
```

Create a `.env` file inside the `server` directory:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=mini_jira
DB_USER=your_postgres_username
DB_PASSWORD=your_postgres_password

JWT_SECRET=your_secret_key
PORT=5000
```

Use your own PostgreSQL credentials and a secure JWT secret. Do not commit `.env` to Git.

### Step 4: Seed the database

From the `server` directory, run:

```bash
node src/seed.js
```

The seed script creates:
- 6 demo users
- 2 projects
- Project memberships with different roles
- Approximately 200 sample tickets
- Sample ticket activity records

**Note:** The seed script is intended for initial database setup. Reset the database before running it again if the script is not configured to handle existing records.

### Step 5: Start the backend

From the `server` directory:

```bash
npm run dev
```

The backend runs at:

```text
http://localhost:5000
```

### Step 6: Start the frontend

Open another terminal:

```bash
cd client
npm install
npm run dev
```

The frontend runs at:

```text
http://localhost:5173
```

Open the frontend URL in your browser and log in using one of the demo accounts below.

## 5. Demo Login Credentials

All demo accounts use the following password:

```text
Seed@123
```

| Name | Email | Project | Role |
|---|---|---|---|
| Alex Johnson | alex@example.com | PAY | Admin |
| Sarah Williams | sarah@example.com | PAY | Member |
| David Brown | david@example.com | PAY | Member |
| Emma Davis | emma@example.com | PAY | Viewer |
| James Wilson | james@example.com | EMP | Admin |
| Olivia Martin | olivia@example.com | EMP | Member |
| Sarah Williams | sarah@example.com | EMP | Member |
| Emma Davis | emma@example.com | EMP | Viewer |

The six accounts have different project memberships. Sarah and Emma belong to both projects with different project-specific memberships.

**Projects:**
- PAY – Payment Management
- EMP – Employee Management

These credentials are for local demonstration only.

## 6. Data Model

The application uses a relational PostgreSQL database.

### Main entities

- **users:** Stores user information and hashed passwords.
- **projects:** Stores project details, unique project keys, and the next ticket number.
- **project_members:** Connects users to projects and stores their project-specific roles.
- **tickets:** Stores ticket details, status, priority, assignee, reporter, labels, due date, and parent-ticket relationship.
- **ticket_comments:** Stores comments associated with tickets.
- **ticket_activities:** Records changes made to tickets.

### Relationship diagram

![Entity Relationship Diagram](docs/ERD_mini_jira.png)

### Important relationships

- A user can belong to multiple projects.
- A project can contain multiple users.
- Project roles are stored in `project_members`, rather than globally in the users table.
- A project can contain multiple tickets.
- Each ticket belongs to one project and has a reporter.
- A ticket may have an assignee or remain unassigned.
- A ticket can have comments and activity records.
- A parent ticket can have subtasks, with only one subtask level supported.

## 7. Key Technical Decisions and Trade-offs

### A. Unique Ticket Number Generation

Each project maintains its own `next_ticket_number`.

For example:

```text
PAY-1
PAY-2
PAY-3

EMP-1
EMP-2
EMP-3
```

Ticket numbers are allocated inside a PostgreSQL transaction. The project counter is updated atomically while creating a ticket.

This prevents two concurrent requests from receiving the same ticket number within the same project.

A unique database constraint on `(project_id, ticket_number)` provides an additional safeguard.

**Trade-off:** Ticket numbers are sequential within each project, but gaps may occur if a number is allocated and the transaction subsequently fails. The design prioritizes uniqueness and concurrency safety over gapless numbering.

### B. Conflicting Ticket Edits

The application uses optimistic locking through a `version` column in the tickets table.

When a client updates a ticket, it sends the version it originally loaded.

The backend updates the ticket only if the submitted version matches the current database version. A successful update increments the version.

If another user has already updated the ticket, the request receives an HTTP `409 Conflict` response.

This prevents an older edit from silently overwriting a newer change.

**Trade-off:** Optimistic locking is suitable for this application because simultaneous edits are expected to be relatively infrequent. It avoids keeping database locks open while users edit tickets.

### C. SQL Queries

The backend uses parameterized SQL queries through the PostgreSQL `pg` library.

Dynamic sorting uses an allowlist of permitted column names, while user-supplied filter values are passed as query parameters.

This helps protect against SQL injection.

### D. Project-Specific Roles

Roles are assigned per project rather than globally.

For example, a user can be an Admin in one project and a Member in another.

This provides more flexible project-level access control.

## 8. Assumptions and Limitations

### Assumptions

- Users must register or use an existing account to access the application.
- A user must be a project member to access its tickets.
- Only Admins can manage project membership.
- Members and Admins can create and update tickets.
- Viewers have read-only access to project tickets.
- Ticket keys are unique within a project.
- Each ticket can have subtasks only one level deep.
- An unfinished subtask prevents its parent ticket from being marked Done.
- A project must retain at least one Admin.

### Limitations

- No real-time updates between multiple users.
- No email or push notifications.
- No file attachments on tickets.
- No advanced reporting or analytics dashboard.
- No nested subtasks beyond one level.
- No dedicated password-reset workflow.
- No automated deployment pipeline.
- Seed accounts and sample data are intended for demonstration rather than production use.

## 9. What I Would Improve With One More Day

Given additional development time, I would prioritize:

1. **Comment management:** Add editing and deletion of a user's own comments with appropriate authorization.
2. **Automated testing:** Add backend API tests for authentication, role permissions, ticket creation, filtering, and concurrency.
3. **Improved conflict handling:** Show a clearer message when an edit conflicts and allow users to reload the latest ticket data.
4. **UI improvements:** Improve loading states, validation messages, error handling, and responsive layouts.
5. **Security hardening:** Add rate limiting, stronger input validation, and production-ready token handling.
6. **Deployment:** Deploy the application and configure a production PostgreSQL database.

## 10. AI Tools Usage

ChatGPT was used as a development assistant during this project.

Its use included:
- Discussing application architecture and implementation approaches.
- Explaining React, Node.js, Express, and PostgreSQL concepts.
- Helping debug errors and review code.
- Discussing database transactions, unique ticket numbering, and optimistic locking.
- Assisting with API design, frontend integration, and documentation.
- Supporting implementation planning and testing scenarios.

I used AI assistance as a learning and development aid. I reviewed the suggested code, integrated changes into the project, and tested the implemented functionality locally.

The final implementation and technical decisions were reviewed and validated as part of the development process.

---

**Project:** Mini Jira Clone  
**Frontend:** React  
**Backend:** Node.js and Express  
**Database:** PostgreSQL  
