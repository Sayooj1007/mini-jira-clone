const pool = require("../config/db");

const createTicket = async (req, res) => {
  const {
    project_id,
    title,
    description,
    type,
    priority,
    assignee_id,
    parent_ticket_id,
    labels = [],
    due_date = null,
  } = req.body;

  if (
    !Number.isSafeInteger(project_id) ||
    project_id <= 0 ||
    typeof title !== "string" ||
    !title.trim()
  ) {
    return res.status(400).json({
      success: false,
      message: "valid project id and ticket title are reqquired",
    });
  }

  if (!["Task", "Bug", "Story"].includes(type)) {
    return res.status(400).json({
      success: false,
      message: "invalid ticket type",
    });
  }

  const ticketPriority = priority || "Medium";

  if (!["Low", "Medium", "High"].includes(ticketPriority)) {
    return res.status(400).json({
      success: false,
      message: "invalid ticket priority",
    });
  }
  if (
    !Array.isArray(labels) ||
    !labels.every(
      (label) => typeof label === "string" && label.trim().length > 0,
    )
  ) {
    return res.status(400).json({
      success: false,
      message: "labels must be an array of non-empty strings",
    });
  }
  if (due_date !== null) {
    if (
      typeof due_date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(due_date) ||
      !Number.isFinite(Date.parse(`${due_date}T00:00:00Z`)) ||
      new Date(`${due_date}T00:00:00Z`).toISOString().slice(0, 10) !== due_date
    ) {
      return res.status(400).json({
        success: false,
        message: "invalid due date. Expected YYYY-MM-DD",
      });
    }
  }

  if (
    assignee_id !== undefined &&
    assignee_id !== null &&
    (!Number.isSafeInteger(assignee_id) || assignee_id <= 0)
  ) {
    return res.status(400).json({
      success: false,
      message: "invalid assignee id",
    });
  }

  if (
    parent_ticket_id !== undefined &&
    parent_ticket_id !== null &&
    (!Number.isSafeInteger(parent_ticket_id) || parent_ticket_id <= 0)
  ) {
    return res.status(400).json({
      success: false,
      message: "invalid parent ticket id",
    });
  }

  let client;
  let transactionStarted = false;

  try {
    client = await pool.connect();
    await client.query("BEGIN");
    transactionStarted = true;

    const projectCheck = await client.query(
      `SELECT id FROM projects
            WHERE id = $1`,
      [project_id],
    );

    if (projectCheck.rows.length === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(404).json({
        success: false,
        message: "project not found",
      });
    }

    const membershipResult = await client.query(
      `SELECT role FROM project_members
            WHERE project_id = $1 AND user_id = $2`,
      [project_id, req.user.userId],
    );

    if (membershipResult.rows.length === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(403).json({
        success: false,
        message: "you are not a member of this project",
      });
    }

    if (membershipResult.rows[0].role === "Viewer") {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(403).json({
        success: false,
        message: "Viewser cannot create tickets",
      });
    }

    if (assignee_id !== undefined && assignee_id !== null) {
      const assigneeResult = await client.query(
        `SELECT user_id FROM project_members
                WHERE project_id = $1 AND user_id = $2`,
        [project_id, assignee_id],
      );

      if (assigneeResult.rows.length === 0) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(400).json({
          success: false,
          message: "Assignee must be member of this project",
        });
      }
    }

    if (parent_ticket_id !== undefined && parent_ticket_id !== null) {
      const parentResult = await client.query(
        `SELECT id, parent_ticket_id FROM tickets
                WHERE id = $1 AND project_id = $2`,
        [parent_ticket_id, project_id],
      );

      if (parentResult.rows.length === 0) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(400).json({
          success: false,
          message: "parent ticket must belongs to the same project",
        });
      }

      if (parentResult.rows[0].parent_ticket_id !== null) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(400).json({
          success: false,
          message: "Subtasks cannot have their own subtasks",
        });
      }
    }

    // atomically allocate next ticket number
    const numberResult = await client.query(
      `UPDATE projects
            SET next_ticket_number = next_ticket_number + 1
            WHERE id = $1
            RETURNING project_key, next_ticket_number - 1 AS ticket_number`,
      [project_id],
    );

    if (numberResult.rows.length === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(404).json({
        success: false,
        message: "project not found",
      });
    }

    const { project_key, ticket_number } = numberResult.rows[0];

    const ticketResult = await client.query(
      `INSERT INTO tickets (
    project_id,
    ticket_number,
    title,
    description,
    type,
    priority,
    reporter_id,
    assignee_id,
    parent_ticket_id,
    labels,
    due_date
  )
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
  RETURNING *`,
      [
        project_id,
        ticket_number,
        title.trim(),
        description || null,
        type,
        ticketPriority,
        req.user.userId,
        assignee_id ?? null,
        parent_ticket_id ?? null,
        labels.map((label) => label.trim()),
        due_date,
      ],
    );

    const ticket = ticketResult.rows[0];

    // record ticket creation activity
    await client.query(
      `INSERT INTO ticket_activities(
            ticket_id, user_id, action, field_name, old_value, new_value)
            VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        ticket.id,
        req.user.userId,
        "created",
        null,
        null,
        `Ticket ${project_key}-${ticket.ticket_number} created`,
      ],
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return res.status(201).json({
      success: true,
      message: "Ticket created successfully",
      ticket: {
        ...ticketResult.rows[0],
        ticket_key: `${project_key}-${ticket_number}`,
      },
    });
  } catch (error) {
    if (client && transactionStarted) {
      await client.query("ROLLBACK");
    }

    console.error("Create ticket error:", error);

    return res.status(500).json({
      success: false,
      message: "internal server error",
    });
  } finally {
    if (client) {
      client.release();
    }
  }
};

const getProjectTickets = async (req, res) => {
  const { projectId } = req.params;

  if (!/^[1-9]\d*$/.test(projectId)) {
    return res.status(400).json({
      success: false,
      message: "invalid project id",
    });
  }

  // read query parameters
  const {
    status,
    priority,
    type,
    assignee_id,
    label,
    due_from,
    due_to,
    search,
    sort_by = "ticket_number",
    sort_order = "ASC",
  } = req.query;

  const page = req.query.page === undefined ? 1 : Number(req.query.page);

  const limit = req.query.limit === undefined ? 20 : Number(req.query.limit);

  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > 100
  ) {
    return res.status(400).json({
      success: false,
      message: "invalid page or limit. Limit must be between 1 and 100",
    });
  }

  if (
    status &&
    !["To Do", "In Progress", "In Review", "Done"].includes(status)
  ) {
    return res.status(400).json({
      success: false,
      message: "invalid status",
    });
  }

  if (priority && !["Low", "Medium", "High"].includes(priority)) {
    return res.status(400).json({
      success: false,
      message: "invalid priority",
    });
  }

  if (type && !["Task", "Bug", "Story"].includes(type)) {
    return res.status(400).json({
      success: false,
      message: "invalid type",
    });
  }

  if (
    assignee_id !== undefined &&
    (!/^[1-9]\d*$/.test(assignee_id) ||
      !Number.isSafeInteger(Number(assignee_id)))
  ) {
    return res.status(400).json({
      success: false,
      message: "invalid assignee id",
    });
  }
  if (label !== undefined && (typeof label !== "string" || !label.trim())) {
    return res.status(400).json({
      success: false,
      message: "invalid label filter",
    });
  }

  const isValidDate = (date) =>
    typeof date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    Number.isFinite(Date.parse(`${date}T00:00:00Z`)) &&
    new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date;

  if (due_from !== undefined && !isValidDate(due_from)) {
    return res.status(400).json({
      success: false,
      message: "invalid due_from date. Expected YYYY-MM-DD",
    });
  }

  if (due_to !== undefined && !isValidDate(due_to)) {
    return res.status(400).json({
      success: false,
      message: "invalid due_to date. Expected YYYY-MM-DD",
    });
  }

  if (due_from && due_to && due_from > due_to) {
    return res.status(400).json({
      success: false,
      message: "due_from cannot be later than due_to",
    });
  }

  if (search !== undefined && typeof search !== "string") {
    return res.status(400).json({
      success: false,
      message: "invalid search value",
    });
  }

  const sortColumns = {
    ticket_number: "t.ticket_number",
    title: "t.title",
    priority: "t.priority",
    status: "t.status",
    type: "t.type",
    created_at: "t.created_at",
    updated_at: "t.updated_at",
  };

  if (!sortColumns[sort_by]) {
    return res.status(400).json({
      success: false,
      message: "invalid sort field",
    });
  }

  if (
    typeof sort_order !== "string" ||
    !["ASC", "DESC"].includes(sort_order.toUpperCase())
  ) {
    return res.status(400).json({
      success: false,
      message: "invalid sort order",
    });
  }

  const sortOrder = sort_order.toUpperCase();

  try {
    const membershipResult = await pool.query(
      `SELECT role FROM project_members
            WHERE project_id = $1 AND user_id = $2`,
      [projectId, req.user.userId],
    );

    if (membershipResult.rows.length === 0) {
      return res.status(403).json({
        success: false,
        message: "you are not a member of this project",
      });
    }

    const filterValues = [projectId];
    const conditions = ["t.project_id = $1"];

    if (status) {
      filterValues.push(status);
      conditions.push(`t.status = $${filterValues.length}`);
    }

    if (priority) {
      filterValues.push(priority);
      conditions.push(`t.priority = $${filterValues.length}`);
    }

    if (type) {
      filterValues.push(type);
      conditions.push(`t.type = $${filterValues.length}`);
    }

    if (assignee_id) {
      filterValues.push(assignee_id);
      conditions.push(`t.assignee_id = $${filterValues.length}`);
    }
    if (label) {
      filterValues.push(label);
      conditions.push(`$${filterValues.length} = ANY(t.labels)`);
    }

    if (due_from) {
      filterValues.push(due_from);
      conditions.push(`t.due_date >= $${filterValues.length}`);
    }

    if (due_to) {
      filterValues.push(due_to);
      conditions.push(`t.due_date <= $${filterValues.length}`);
    }

    if (search && search.trim()) {
      filterValues.push(`%${search.trim()}%`);
      const searchPlaceholder = `$${filterValues.length}`;
      conditions.push(
        `(t.title ILIKE ${searchPlaceholder} OR t.description ILIKE ${searchPlaceholder})`,
      );
    }

    const whereClause = conditions.join(" AND ");
    // total matching ticket count
    const countResult = await pool.query(
      `SELECT COUNT(*) AS total
            FROM tickets t
            WHERE ${whereClause}`,
      filterValues,
    );

    const total = Number(countResult.rows[0].total);
    // calculate pagination
    const offset = (page - 1) * limit;

    const ticketValues = [...filterValues, limit, offset];

    const result = await pool.query(
      `SELECT t.id,
            t.project_id,
            t.ticket_number,
            p.project_key || '-' || t.ticket_number AS ticket_key,
            t.title,
            t.description,
            t.type,
            t.priority,
            t.status,
            t.labels,
            t.due_date,
            t.reporter_id,
            reporter.name AS reporter_name,
            t.assignee_id,
            assignee.name AS assignee_name,
            t.parent_ticket_id,
            t.version,
            t.created_at,
            t.updated_at
            FROM tickets t INNER JOIN projects p ON t.project_id = p.id
            INNER JOIN users reporter ON t.reporter_id = reporter.id
            LEFT JOIN users assignee ON t.assignee_id = assignee.id
            WHERE ${whereClause}
            ORDER BY ${sortColumns[sort_by]} ${sortOrder}, t.ticket_number ASC
            LIMIT $${filterValues.length + 1}
            OFFSET $${filterValues.length + 2}`,
      ticketValues,
    );

    return res.status(200).json({
      success: true,
      message: "project tickets listed",
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      count: result.rows.length,
      tickets: result.rows,
    });
  } catch (error) {
    console.error("get project tickets error:", error);

    return res.status(500).json({
      success: false,
      message: "internal server error",
    });
  }
};

const getTicketById = async (req, res) => {
  const { ticketId } = req.params;

  if (!/^[1-9]\d*$/.test(ticketId)) {
    return res.status(400).json({
      success: false,
      message: "invalid ticket id",
    });
  }

  try {
    const result = await pool.query(
      `SELECT t.id,
            t.project_id,
            p.project_key || '-' || t.ticket_number AS ticket_key,
            t.ticket_number,
            t.title,
            t.description,
            t.type,
            t.priority,
            t.status,
            t.labels,
            t.due_date,
            t.reporter_id,
            reporter.name AS reporter_name,
            t.assignee_id,
            assignee.name AS assignee_name,
            t.parent_ticket_id,
            t.version,
            t.created_at,
            t.updated_at
            FROM tickets t INNER JOIN projects p ON t.project_id = p.id
            INNER JOIN users reporter ON t.reporter_id = reporter.id
            LEFT JOIN users assignee ON t.assignee_id = assignee.id
            WHERE t.id = $1`,
      [ticketId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "ticket not found",
      });
    }

    const ticket = result.rows[0];

    const membershipResult = await pool.query(
      `SELECT id FROM project_members
            WHERE project_id = $1 AND user_id = $2`,
      [ticket.project_id, req.user.userId],
    );

    if (membershipResult.rows.length === 0) {
      return res.status(403).json({
        success: false,
        message: "you are not member of this project",
      });
    }

    return res.status(200).json({
      success: true,
      message: "ticket listed by id",
      ticket,
    });
  } catch (error) {
    console.error("get ticket by id error:", error);

    return res.status(500).json({
      success: false,
      message: "internal server error",
    });
  }
};

const updateTicket = async (req, res) => {
  const { ticketId } = req.params;

  const {
    title,
    description,
    type,
    priority,
    status,
    assignee_id,
    labels,
    due_date,
    version,
  } = req.body || {};

  if (!/^[1-9]\d*$/.test(ticketId)) {
    return res.status(400).json({
      success: false,
      message: "invalid ticket id",
    });
  }

  if (!Number.isSafeInteger(version) || version < 1) {
    return res.status(400).json({
      success: false,
      message: "a valid ticket version is required",
    });
  }

  const updates = [];

  if (title !== undefined) {
    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "ticket title cannot be empty",
      });
    }
    updates.push({ column: "title", value: title.trim() });
  }

  if (description !== undefined) {
    if (description !== null && typeof description !== "string") {
      return res.status(400).json({
        success: false,
        message: "invalid description",
      });
    }
    updates.push({ column: "description", value: description });
  }

  if (type !== undefined) {
    if (!["Task", "Bug", "Story"].includes(type)) {
      return res.status(400).json({
        success: false,
        message: "invalid ticket type",
      });
    }
    updates.push({ column: "type", value: type });
  }

  if (priority !== undefined) {
    if (!["Low", "Medium", "High"].includes(priority)) {
      return res.status(400).json({
        success: false,
        message: "invalid ticket priority",
      });
    }
    updates.push({ column: "priority", value: priority });
  }

  if (status !== undefined) {
    if (!["To Do", "In Progress", "In Review", "Done"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "invalid ticket status",
      });
    }
    updates.push({ column: "status", value: status });
  }

  if (assignee_id !== undefined) {
    if (
      assignee_id !== null &&
      (!Number.isSafeInteger(assignee_id) || assignee_id <= 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "invalid assignee id",
      });
    }

    updates.push({ column: "assignee_id", value: assignee_id });
  }
  if (labels !== undefined) {
    if (
      !Array.isArray(labels) ||
      !labels.every(
        (label) => typeof label === "string" && label.trim().length > 0,
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "labels must be an array of non-empty strings",
      });
    }

    updates.push({
      column: "labels",
      value: labels.map((label) => label.trim()),
    });
  }
  if (due_date !== undefined) {
    if (due_date !== null) {
      if (
        typeof due_date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(due_date) ||
        !Number.isFinite(Date.parse(`${due_date}T00:00:00Z`)) ||
        new Date(`${due_date}T00:00:00Z`).toISOString().slice(0, 10) !==
          due_date
      ) {
        return res.status(400).json({
          success: false,
          message: "invalid due date. Expected YYYY-MM-DD",
        });
      }
    }

    updates.push({
      column: "due_date",
      value: due_date,
    });
  }

  if (updates.length === 0) {
    return res.status(400).json({
      success: false,
      message: "At least one ticket field must be provided",
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const ticketResult = await client.query(
      `SELECT *
            FROM tickets 
            WHERE id = $1`,
      [ticketId],
    );

    if (ticketResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "ticket not found",
      });
    }

    const currentTicket = ticketResult.rows[0];

    const membershipResult = await client.query(
      `SELECT role FROM project_members
            WHERE project_id = $1 AND user_id = $2`,
      [currentTicket.project_id, req.user.userId],
    );

    if (membershipResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(403).json({
        success: false,
        message: "you are not a member of this project",
      });
    }

    const userRole = membershipResult.rows[0].role;

    if (userRole === "Viewer") {
      await client.query("ROLLBACK");

      return res.status(403).json({
        success: false,
        message: "Viewers cannot update tickets",
      });
    }

    // only admin reopen completed tickets
    if (
      currentTicket.status === "Done" &&
      status !== undefined &&
      status !== "Done" &&
      userRole !== "Admin"
    ) {
      await client.query("ROLLBACK");

      return res.status(403).json({
        success: false,
        message: "only admins can reopen completed tickets",
      });
    }

    //validating assignee's project membership
    if (assignee_id !== undefined && assignee_id !== null) {
      const assigneeResult = await client.query(
        `SELECT user_id FROM project_members
                WHERE project_id = $1 AND user_id = $2`,
        [currentTicket.project_id, assignee_id],
      );

      if (assigneeResult.rows.length === 0) {
        await client.query("ROLLBACK");
        return res.status(400).json({
          success: false,
          message: "Assignee must be member of this project",
        });
      }
    }

    //prvent completing a parent with unfinished subtasks
    if (status === "Done") {
      const subtaskResult = await client.query(
        `SELECT id, ticket_number, status FROM tickets
                WHERE parent_ticket_id = $1 AND status <> 'Done'`,
        [ticketId],
      );

      if (subtaskResult.rows.length > 0) {
        await client.query("ROLLBACK");

        return res.status(400).json({
          success: false,
          message:
            "Cannot complete this ticket while it has unfinished subtasks",
          unfinished_subtasks: subtaskResult.rows,
        });
      }
    }

    //parameterized update query
    const setClauses = [];
    const values = [];

    for (const update of updates) {
      values.push(update.value);
      setClauses.push(`${update.column} = $${values.length}`);
    }

    values.push(version);
    const versionPlaceholder = `$${values.length}`;

    values.push(ticketId);
    const ticketIdPlaceholder = `$${values.length}`;

    setClauses.push("version = version + 1");
    setClauses.push("updated_at = CURRENT_TIMESTAMP");

    const updateResult = await client.query(
      `UPDATE tickets
            SET ${setClauses.join(", ")}
            WHERE id = ${ticketIdPlaceholder} AND version = ${versionPlaceholder}
            RETURNING *`,
      values,
    );

    if (updateResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(409).json({
        success: false,
        message:
          "Ticket has been modified by another user. Please refresh and try again",
      });
    }

    const updatedTicket = updateResult.rows[0];

    //record changes

    for (const update of updates) {
      const field = update.column;

      const oldValue = currentTicket[field];
      const newValue = updatedTicket[field];

      const valuesAreEqual =
        Array.isArray(oldValue) && Array.isArray(newValue)
          ? JSON.stringify(oldValue) === JSON.stringify(newValue)
          : oldValue === newValue;

      if (valuesAreEqual) {
        continue;
      }

      await client.query(
        `INSERT INTO ticket_activities(
                ticket_id, user_id, action, field_name, old_value, new_value)
                VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          ticketId,
          req.user.userId,
          "updated",
          field,
          oldValue === null
            ? null
            : Array.isArray(oldValue)
              ? JSON.stringify(oldValue)
              : String(oldValue),

          newValue === null
            ? null
            : Array.isArray(newValue)
              ? JSON.stringify(newValue)
              : String(newValue),
        ],
      );
    }

    const updatedTicketResult = await client.query(
      `SELECT
      t.*,
      u.name AS assignee_name,
      r.name AS reporter_name,
      p.project_key,
      p.project_key || '-' || t.ticket_number AS ticket_key
   FROM tickets t
   LEFT JOIN users u ON t.assignee_id = u.id
   JOIN users r ON t.reporter_id = r.id
   JOIN projects p ON t.project_id = p.id
   WHERE t.id = $1`,
      [ticketId],
    );

    await client.query("COMMIT");

    return res.status(200).json({
      success: true,
      message: "Ticket updated successfully",
      ticket: updatedTicketResult.rows[0],
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("update ticket error:", error);
    return res.status(500).json({
      success: false,
      message: "internal server error",
    });
  } finally {
    client.release();
  }
};

module.exports = {
  createTicket,
  getProjectTickets,
  getTicketById,
  updateTicket,
};
