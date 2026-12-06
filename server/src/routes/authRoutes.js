const express = require('express');
const {signup, signin} = require('../controllers/authController');

const router = express.Router();

//Signup API
router.post('/signup', signup);

//Signin API
router.post('/signin', signin);

module.exports = router;