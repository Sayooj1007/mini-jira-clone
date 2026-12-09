const pool = require('../config/db');

const addTicketComment = async (req, res) => {
    const { ticketId } = req.params;
    const { content } = req.body || {};

    if (!/^[1-9]\d*$/.test(ticketId)){
        return res.status(400).json({
            success: false,
            message: 'invalid ticket id'
        });
    }

    if (typeof content !== 'string' || !content.trim()){
        return res.status(400).json({
            success: false,
            message: 'comment content is required'
        });
    }

    try{

        const ticketResult = await pool.query(
            `SELECT id, project_id FROM tickets
            WHERE id = $1`,[ticketId]
        );

        if (ticketResult.rows.length === 0){
            return res.status(404).json({
                success: false,
                message: 'ticket not found'
            });
        }

        const ticket = ticketResult.rows[0];

        const membershipResult = await pool.query(
            `SELECT id FROM project_members
            WHERE project_id = $1 AND user_id = $2`,[ticket.project_id, req.user.userId]
        );

        if (membershipResult.rows.length === 0){
            return res.status(403).json({
                success: false,
                message: 'you are not a member of this project'
            });
        }

        const commentResult = await pool.query(
            `INSERT INTO ticket_comments (ticket_id, user_id, content)
            VALUES ($1, $2, $3)
            RETURNING id, ticket_id, user_id, content, created_at`,[ticketId, req.user.userId, content.trim()]
        );

        return res.status(201).json({
            success: true,
            message: 'comment added successfully',
            comment: commentResult.rows[0]
        });

    } catch (error){
        console.error('create comment error:',error);

        return res.status(500).json({
            success: false,
            message: 'internal server error'
        });
    }
}

const getTicketComment = async (req, res) => {
    const {ticketId} = req.params;

    if (!/^[1-9]\d*$/.test(ticketId)){
        return res.status(400).json({
            success: false,
            message: 'invalid ticket id'
        });
    }

    try{
        const ticketResult = await pool.query(
            `SELECT id, project_id FROM tickets
            WHERE id = $1`,[ticketId]
        );

        if (ticketResult.rows.length === 0){
            return res.status(404).json({
                success: false,
                message: 'ticket not found'
            });
        }

        const ticket = ticketResult.rows[0];

        const membershipResult = await pool.query(
            `SELECT id FROM project_members
            WHERE project_id = $1 AND user_id = $2`,[ticket.project_id, req.user.userId]
        );

        if (membershipResult.rows.length === 0){
            return res.status(403).json({
                success: false,
                message: 'you are not member of this project'
            });
        }

        const commentResult = await pool.query(
            `SELECT c.id,
            c.ticket_id,
            c.user_id,
            u.name AS author_name,
            c.content,
            c.created_at
            FROM ticket_comments c INNER JOIN users u ON c.user_id = u.id
            WHERE c.ticket_id = $1
            ORDER BY c.created_at ASC, c.id ASC`,[ticketId]
        );

        return res.status(200).json({
            success: true,
            message: 'listed ticket comments',
            count: commentResult.rows.length,
            comments: commentResult.rows
        });

    } catch (error){
        console.error('Get ticket comment error:',error);

        return res.status(500).json({
            success: false,
            message: 'internal server error'
        });
    }
}

module.exports = { addTicketComment, getTicketComment };