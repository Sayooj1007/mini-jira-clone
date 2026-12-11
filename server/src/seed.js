const pool = require("./config/db");
const bcrypt = require("bcrypt");

const seedDatabase = async () => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    console.log("Starting database seeding...");

    const passwordHash = await bcrypt.hash("Seed@123", 10);
    const users = [
      ["Alex Johnson", "alex@example.com"],
      ["Sarah Williams", "sarah@example.com"],
      ["David Brown", "david@example.com"],
      ["Emma Davis", "emma@example.com"],
      ["James Wilson", "james@example.com"],
      ["Olivia Martin", "olivia@example.com"],
    ];

    const userIds = {};

    for (const [name, email] of users) {
      const result = await client.query(
        `INSERT INTO users (name, email, password_hash)
            VALUES ($1, $2, $3)
            RETURNING id, name, email`,
        [name, email, passwordHash],
      );
      userIds[email] = result.rows[0].id;
    }
    console.log("created 6 users successfully.");

    const projects = [
      {
        name: "Payment Management",
        project_key: "PAY",
        admin: "alex@example.com",
      },
      {
        name: "Employee Management",
        project_key: "EMP",
        admin: "james@example.com",
      },
    ];

    const projectIds = {};

    for (const project of projects) {
      const result = await client.query(
        `INSERT INTO projects (name, project_key, created_by)
        VALUES ($1, $2, $3)
        RETURNING id, name, project_key`,
        [project.name, project.project_key, userIds[project.admin]],
      );

      projectIds[project.project_key] = result.rows[0].id;
    }

    console.log("Created 2 projects successfully.");
    const memberships = [
      // Payment Management
      ["PAY", "alex@example.com", "Admin"],
      ["PAY", "sarah@example.com", "Member"],
      ["PAY", "david@example.com", "Member"],
      ["PAY", "emma@example.com", "Viewer"],

      // Employee Management
      ["EMP", "james@example.com", "Admin"],
      ["EMP", "olivia@example.com", "Member"],
      ["EMP", "sarah@example.com", "Member"],
      ["EMP", "emma@example.com", "Viewer"],
    ];

    for (const [projectKey, email, role] of memberships) {
      await client.query(
        `INSERT INTO project_members (project_id, user_id, role)
        VALUES ($1, $2, $3)`,
        [projectIds[projectKey], userIds[email], role],
      );
    }

    console.log("Created project memberships successfully.");
    const ticketTypes = ["Task", "Bug", "Story"];
    const priorities = ["Low", "Medium", "High"];
    const statuses = ["To Do", "In Progress", "In Review", "Done"];
    const ticketLabels = [
      ["frontend", "ui"],
      ["backend", "api"],
      ["bug"],
      ["authentication", "security"],
      ["database"],
      ["urgent", "bug"],
      ["performance"],
      ["documentation"],
      ["testing", "qa"],
      ["enhancement"],
    ];

    const ticketTitles = [
      "Implement user authentication",
      "Fix login validation",
      "Create dashboard layout",
      "Improve API response time",
      "Add user profile management",
      "Fix navigation issue",
      "Implement search functionality",
      "Update database schema",
      "Add notification system",
      "Improve form validation",
    ];
    const projectTicketData = [
      {
        projectKey: "PAY",
        reporters: [
          "alex@example.com",
          "sarah@example.com",
          "david@example.com",
        ],
        assignees: ["sarah@example.com", "david@example.com"],
      },
      {
        projectKey: "EMP",
        reporters: [
          "james@example.com",
          "olivia@example.com",
          "sarah@example.com",
        ],
        assignees: ["olivia@example.com", "sarah@example.com"],
      },
    ];

    for (const project of projectTicketData) {
      const projectId = projectIds[project.projectKey];

      for (let i = 0; i < 100; i++) {
        const reporterEmail = project.reporters[i % project.reporters.length];

        const assigneeEmail = project.assignees[i % project.assignees.length];

        const title = `${ticketTitles[i % ticketTitles.length]} - ${i + 1}`;

        const type = ticketTypes[i % ticketTypes.length];
        const priority = priorities[i % priorities.length];
        const status = statuses[i % statuses.length];
        const labels = ticketLabels[i % ticketLabels.length];

        // Give every fifth ticket no due date.
        // Other tickets receive dates between December 2026 and January 2027.
        const dueDate =
          i % 5 === 0
            ? null
            : new Date(Date.UTC(2026, 11, 1 + (i % 60)))
                .toISOString()
                .slice(0, 10);

        const ticketResult = await client.query(
          `INSERT INTO tickets (
    project_id,
    ticket_number,
    title,
    description,
    type,
    priority,
    status,
    reporter_id,
    assignee_id,
    labels,
    due_date
  )
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
  RETURNING id`,
          [
            projectId,
            i + 1,
            title,
            `Sample description for ${title}`,
            type,
            priority,
            status,
            userIds[reporterEmail],
            userIds[assigneeEmail],
            labels,
            dueDate,
          ],
        );

        const ticketId = ticketResult.rows[0].id;

        await client.query(
          `INSERT INTO ticket_activities (
        ticket_id,
        user_id,
        action
      )
      VALUES ($1, $2, $3)`,
          [ticketId, userIds[reporterEmail], "created"],
        );
      }

      // Next ticket number should be 101.
      await client.query(
        `UPDATE projects
     SET next_ticket_number = $1
     WHERE id = $2`,
        [101, projectId],
      );

      console.log(`Created 100 tickets for ${project.projectKey}.`);
    }

    await client.query("COMMIT");
    console.log("Database seeded successfully!");
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Database seeding failed:", error);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
};

seedDatabase();
