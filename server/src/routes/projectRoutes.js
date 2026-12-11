const express = require('express');
const authMiddleware = require('../middlewares/authMiddleware');
const { createProject, getProjects, addProjectMember, RemoveProjectMember, getProjectMembers } = require('../controllers/projectController');

const router = express.Router();

router.post('/', authMiddleware, createProject);
router.get('/', authMiddleware, getProjects);
router.post('/:projectId/members', authMiddleware, addProjectMember);
router.get('/:projectId/members', authMiddleware, getProjectMembers);
router.delete('/:projectId/members/:userId', authMiddleware, RemoveProjectMember);

module.exports = router;