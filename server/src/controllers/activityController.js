const pool = require('../config/db');

const getTicketActivities = async (req, res) => {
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
                message: 'Ticket not found'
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

        const activityResult = await pool.query(
            `SELECT a.id,
            a.ticket_id,
            a.user_id,
            u.name AS actor_name,
            a.action,
            a.field_name,
            a.old_value,
            a.new_value,
            a.created_at
            FROM ticket_activities a
            INNER JOIN users u ON a.user_id = u.id
            WHERE a.ticket_id = $1
            ORDER BY a.created_at DESC, a.id DESC`,[ticketId]
        );

        return res.status(200).json({
            success: true,
            message: 'listed activities',
            count: activityResult.rows.length,
            activities: activityResult.rows
        });

    } catch (error){
        console.error('get ticket activities error:', error);

        return res.status(500).json({
            success: false,
            message: 'internal server error'
        });
    }
}

module.exports = {getTicketActivities};