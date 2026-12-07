const express = require('express');
const pool = require('../config/db');
const {signup, signin} = require('../controllers/authController');
const authMiddleware = require('../middlewares/authMiddleware');

const router = express.Router();

//Signup API
router.post('/signup', signup);

//Signin API
router.post('/signin', signin);

router.get('/profile',authMiddleware, async (req, res) => {
    try{

        const result = await pool.query(
            `SELECT id, name, email
            FROM users
            WHERE id = $1`,[req.user.userId]
        );

        if (result.rows.length === 0){
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        return res.status(200).json({
            success: true,
            user: result.rows[0],
            message: 'User found'
        })

    } catch(error){
        console.error('Profile Error:',error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
})

module.exports = router;