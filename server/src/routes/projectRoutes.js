const express = require('express');
const authMiddleware = require('../middlewares/authMiddleware');
const { createProject, getProjects, addProjectMember, RemoveProjectMember } = require('../controllers/projectController');

const router = express.Router();

router.post('/', authMiddleware, createProject);
router.get('/', authMiddleware, getProjects);
router.post('/:projectId/members', authMiddleware, addProjectMember);
router.delete('/:projectId/members/:userId', authMiddleware, RemoveProjectMember);

module.exports = router;