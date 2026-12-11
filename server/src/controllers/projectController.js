const pool = require("../config/db");

const createProject = async (req, res) => {
  const { name, project_key } = req.body;

  if (!name || !project_key) {
    return res.status(400).json({
      success: false,
      message: "Project name and key are required",
    });
  }

  const projectName = name.trim();
  const projectKey = project_key.trim().toUpperCase();

  if (!projectName || !/^[A-Z][A-Z0-9]{1,9}$/.test(projectKey)) {
    return res.status(400).json({
      success: false,
      message: "Invalid project name or key",
    });
  }

  const client = await pool.connect();
  let transcationStarted = false;

  try {
    await client.query("BEGIN");
    transcationStarted = true;

    const projectResult = await client.query(
      `INSERT INTO projects (name, project_key, created_by)
            VALUES ($1, $2, $3)
            RETURNING *`,
      [projectName, projectKey, req.user.userId],
    );

    const project = projectResult.rows[0];

    await client.query(
      `INSERT INTO project_members (project_id, user_id, role)
            VALUES ($1, $2, $3)`,
      [project.id, req.user.userId, "Admin"],
    );

    await client.query("COMMIT");
    transcationStarted = false;

    return res.status(201).json({
      success: true,
      message: "project created successfully",
      project,
    });
  } catch (error) {
    if (transcationStarted) {
      await client.query("ROLLBACK");
    }
    console.error("project creation error:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "project key already exist",
      });
    }
    return res.status(500).json({
      success: false,
      message: "internal server error",
    });
  } finally {
    client.release();
  }
};

const getProjects = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT p.id, p.name, p.project_key, p.created_by, p.created_at, pm.role
            FROM projects p
            INNER JOIN project_members pm ON p.id = pm.project_id
            WHERE pm.user_id = $1
            ORDER BY p.created_at DESC`,
      [req.user.userId],
    );

    return res.status(200).json({
      success: true,
      message: "Listed projects",
      count: result.rows.length,
      projects: result.rows,
    });
  } catch (error) {
    console.error("Get projects error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

const addProjectMember = async (req, res) => {
  const { projectId } = req.params;
  const { email, role } = req.body;
  // validating the project id
  if (!/^[1-9]\d*$/.test(projectId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid project id",
    });
  }
  //validating the request body
  if (
    typeof email !== "string" ||
    !email.trim() ||
    !["Admin", "Member", "Viewer"].includes(role)
  ) {
    return res.status(400).json({
      success: false,
      message: "valid email or role is required",
    });
  }

  try {
    const projectResult = await pool.query(
      `SELECT id FROM projects
            WHERE id = $1`,
      [projectId],
    );

    if (projectResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "project not found",
      });
    }

    const adminResult = await pool.query(
      `SELECT role FROM project_members
            WHERE project_id = $1 AND user_id = $2`,
      [projectId, req.user.userId],
    );

    if (adminResult.rows.length === 0 || adminResult.rows[0].role !== "Admin") {
      return res.status(403).json({
        success: false,
        message: "only admins can add members",
      });
    }

    const userResult = await pool.query(
      `SELECT id, name, email FROM users
            WHERE email = $1`,
      [email.trim()],
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const newUser = userResult.rows[0];

    const memberResult = await pool.query(
      `INSERT INTO project_members (project_id, user_id, role)
            VALUES ($1, $2, $3)
            RETURNING project_id, user_id, role, joined_at`,
      [projectId, newUser.id, role],
    );

    return res.status(201).json({
      success: true,
      message: "added members successfully",
      member: {
        ...memberResult.rows[0],
        name: newUser.name,
        email: newUser.email,
      },
    });
  } catch (error) {
    console.error("add project member error:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "user is already member of this project",
      });
    }
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

const RemoveProjectMember = async (req, res) => {
  const { projectId, userId } = req.params;

  if (!/^[1-9]\d*$/.test(projectId) || !/^[1-9]\d*$/.test(userId)) {
    return res.status(400).json({
      success: false,
      message: "invalid project id or user id",
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const projectResult = await client.query(
      `SELECT id FROM projects
            WHERE id = $1`,
      [projectId],
    );

    if (projectResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "project not found",
      });
    }

    const adminResult = await client.query(
      `SELECT role FROM project_members
            WHERE project_id = $1 AND user_id =$2`,
      [projectId, req.user.userId],
    );

    if (adminResult.rows.length === 0 || adminResult.rows[0].role !== "Admin") {
      await client.query("ROLLBACK");

      return res.status(403).json({
        success: false,
        message: "Only project admin can remove members",
      });
    }

    const memberResult = await client.query(
      `SELECT role FROM project_members
            WHERE project_id = $1 AND user_id = $2`,
      [projectId, userId],
    );

    if (memberResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "user is not a member of this project",
      });
    }

    if (memberResult.rows[0].role === "Admin") {
      const adminCountResult = await client.query(
        `SELECT COUNT(*) AS count FROM project_members
                WHERE project_id = $1 AND role = 'Admin'`,
        [projectId],
      );

      if (Number(adminCountResult.rows[0].count) <= 1) {
        await client.query("ROLLBACK");

        return res.status(400).json({
          success: false,
          message: "Cannot remove the last admin of the project",
        });
      }
    }

    await client.query(
      `DELETE FROM project_members
            WHERE project_id = $1 AND user_id = $2`,
      [projectId, userId],
    );

    await client.query("COMMIT");

    return res.status(200).json({
      success: true,
      message: "removed project member successfully",
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("remove project member error:", error);

    return res.status(500).json({
      success: false,
      message: "internal server error",
    });
  } finally {
    client.release();
  }
};

const getProjectMembers = async (req, res) => {
  const { projectId } = req.params;

  if (!/^[1-9]\d*$/.test(projectId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid project id",
    });
  }

  try {
    const projectResult = await pool.query(
      `SELECT id FROM projects WHERE id = $1`,
      [projectId],
    );

    if (projectResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    const membershipResult = await pool.query(
      `SELECT role FROM project_members
             WHERE project_id = $1 AND user_id = $2`,
      [projectId, req.user.userId],
    );

    if (membershipResult.rows.length === 0) {
      return res.status(403).json({
        success: false,
        message: "You are not a member of this project",
      });
    }

    const membersResult = await pool.query(
      `SELECT
                u.id,
                u.name,
                u.email,
                pm.role
             FROM project_members pm
             INNER JOIN users u ON pm.user_id = u.id
             WHERE pm.project_id = $1
             ORDER BY u.name ASC`,
      [projectId],
    );

    return res.status(200).json({
      success: true,
      count: membersResult.rows.length,
      members: membersResult.rows,
    });
  } catch (error) {
    console.error("Get project members error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

module.exports = {
  createProject,
  getProjects,
  addProjectMember,
  RemoveProjectMember,
  getProjectMembers,
};
