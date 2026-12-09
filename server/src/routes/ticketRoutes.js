const express = require('express');
const authMiddleware = require('../middlewares/authMiddleware');
const { createTicket, getProjectTickets, getTicketById, updateTicket } = require('../controllers/ticketController');
const { addTicketComment, getTicketComment } = require('../controllers/ticketCommentController');
const { getTicketActivities } = require('../controllers/activityController');

const router = express.Router();

router.post('/',authMiddleware, createTicket);
router.get('/project/:projectId', authMiddleware, getProjectTickets);
router.get('/:ticketId', authMiddleware, getTicketById);
router.patch('/:ticketId', authMiddleware, updateTicket);
router.post('/:ticketId/comments', authMiddleware, addTicketComment);
router.get('/:ticketId/comments', authMiddleware, getTicketComment);
router.get('/:ticketId/activities', authMiddleware, getTicketActivities);

module.exports = router;