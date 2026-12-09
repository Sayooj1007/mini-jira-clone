const express = require('express');
const authMiddleware = require('../middlewares/authMiddleware');
const { createTicket, getProjectTickets, getTicketById } = require('../controllers/ticketController');

const router = express.Router();

router.post('/',authMiddleware, createTicket);
router.get('/project/:projectId', authMiddleware, getProjectTickets);
router.get('/:ticketId', authMiddleware, getTicketById);

module.exports = router;