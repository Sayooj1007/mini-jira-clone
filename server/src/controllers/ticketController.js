const pool = require('../config/db');

const createTicket = async (req, res) => {
    const {
        project_id,
        title,
        description,
        type,
        priority,
        assignee_id,
        parent_ticket_id
    } = req.body

    if (!Number.isSafeInteger(project_id) || project_id <= 0 || typeof title !== 'string' || !title.trim()){
        return res.status(400).json({
            success: false,
            message: 'valid project id and ticket title are reqquired'
        });
    }

    if(!['Task','Bug','Story'].includes(type)){
        return res.status(400).json({
            success: false,
            message: 'invalid ticket type'
        });
    }

    const ticketPriority = priority || 'Medium';

    if (!['Low','Medium','High'].includes(ticketPriority)){
        return res.status(400).json({
            success: false,
            message: 'invalid ticket priority'
        });
    }

    if (assignee_id !== undefined && assignee_id !== null && (!Number.isSafeInteger(assignee_id) || assignee_id <= 0)){
        return res.status(400).json({
            success: false,
            message: 'invalid assignee id'
        });
    }

    if (parent_ticket_id !== undefined && parent_ticket_id !== null && (!Number.isSafeInteger(parent_ticket_id) || parent_ticket_id <= 0)){
        return res.status(400).json({
            success: false,
            message: 'invalid parent ticket id'
        });
    }

    let client;
    let transactionStarted = false;

    try{

        client = await pool.connect();
        await client.query('BEGIN');
        TransformStream = true;

        const projectCheck = await client.query(
            `SELECT id FROM projects
            WHERE id = $1`,[project_id]
        );

        if (projectCheck.rows.length === 0){
            await client.query('ROLLBACK');
            transactionStarted = false

            return res.status(404).json({
                success: false,
                message: 'project not found'
            });
        }

        const membershipResult = await client.query(
            `SELECT role FROM project_members
            WHERE project_id = $1 AND user_id = $2`,[project_id, req.user.userId]
        );

        if (membershipResult.rows.length === 0){
            await client.query('ROLLBACK');
            transactionStarted = false;

            return res.status(403).json({
                success: false,
                message: 'you are not a member of this project'
            });
        }

        if (membershipResult.rows[0].role === 'Viewer'){
            await client.query('ROLLBACK');
            transactionStarted = false;

            return res.status(403).json({
                success: false,
                message: 'Viewser cannot create tickets'
            });
        }

        if (assignee_id !== undefined && assignee_id !== null){
            const assigneeResult = await client.query(
                `SELECT user_id FROM project_members
                WHERE project_id = $1 AND user_id = $2`,[project_id, assignee_id]
            );

            if (assigneeResult.rows.length === 0){
                await client.query('ROLLBACK');
                transactionStarted = false;
                
                return res.status(400).json({
                    success: false,
                    message: 'Assignee must be member of this project'
                });
            }
        }

        if (parent_ticket_id !== undefined && parent_ticket_id !== null){
            const parentResult = await client.query(
                `SELECT id, project_id FROM tickets
                WHERE id = $1 AND project_id = $2`,[parent_ticket_id, project_id]
            );

            if (parentResult.rows.length === 0){
                await client.query('ROLLBACK');
                transactionStarted = false;

                return res.status(400).json({
                    success: false,
                    message: 'parent ticket must belongs to the same project'
                });
            }

            if (parentResult.rows[0].parent_ticket_id !== null){
                await client.query('ROLLBACK');
                transactionStarted = false;

                return res.status(400).json({
                    success: false,
                    message: 'Subtasks cannot have their own subtasks'
                });
            }
        }

        // atomically allocate next ticket number
        const numberResult = await client.query(
            `UPDATE projects
            SET next_ticket_number = next_ticket_number + 1
            WHERE id = $1
            RETURNING project_key, next_ticket_number - 1 AS ticket_number`,[project_id]
        );

        if (numberResult.rows.length === 0){
            await client.query('ROLLBACK');
            transactionStarted = false;

            return res.status(404).json({
                success: false,
                message: 'project not found'
            });
        }

        const {project_key, ticket_number} = numberResult.rows[0];

        const ticketResult = await client.query(
            `INSERT INTO tickets (project_id,
            ticket_number,
            title,
            description,
            type,
            priority,
            reporter_id,
            assignee_id,
            parent_ticket_id)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            RETURNING *`,[
                project_id,
                ticket_number,
                title.trim(),
                description || null,
                type,
                ticketPriority,
                req.user.userId,
                assignee_id ?? null,
                parent_ticket_id ?? null
            ]
        );

        await client.query('COMMIT');
        transactionStarted = false;

        return res.status(201).json({
            success: true,
            message: 'Ticket created successfully',
            ticket: {
                ...ticketResult.rows[0],
                ticket_key: `${project_key}-${ticket_number}`
            }
        });


    } catch (error){
        if (client && transactionStarted){
            await client.query('ROLLBACK');
        }

        console.error('Create ticket error:', error)

        return res.status(500).json({
            success: false,
            message: 'internal server error'
        });
    } finally {
        if (client){
            client.release();
        }
    }
}

const getProjectTickets = async (req, res) => {
    const {projectId} = req.params;

    if (!/^[1-9]\d*$/.test(projectId)){

        return res.status(400).json({
            success: false,
            message: 'invalid project id'
        });
    }

    try{

        const membershipResult = await pool.query(
            `SELECT role FROM project_members
            WHERE project_id = $1 AND user_id = $2`,[projectId, req.user.userId]
        )

        if (membershipResult.rows.length === 0){
            return res.status(403).json({
                success: false,
                message: 'you are not a member of this project'
            });
        }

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
            WHERE t.project_id = $1
            ORDER BY t.ticket_number ASC`,[projectId] 
        );

        return res.status(200).json({
            success: false,
            message: 'project tickets listed',
            count: result.rows.length,
            tickets: result.rows
        });

    } catch (error){
        console.error('get project tickets error:',error);

        return res.status(500).json({
            success: false,
            message: 'internal server error'
        });
    }
}

module.exports = { createTicket, getProjectTickets };