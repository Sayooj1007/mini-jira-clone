const pool = require('../config/db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const signup = async (req, res) => {
    try{
        const {name, email, password} = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: 'All fields are required'
            });
        }

        const result = await pool.query(
            'SELECT * FROM users WHERE email = $1',[email]
        );

        if(result.rows.length > 0){
            return res.status(409).json({
                success: false,
                message: 'Email already exists'
            });
        }

        //hash password
        const hashedPassword = await bcrypt.hash(password, 10);
        //inserting new user
        const newUser = await pool.query(
            `INSERT INTO users (name, email, password_hash)
            VALUES ($1, $2, $3)
            RETURNING id, name, email`,[name, email, hashedPassword]
        );

        return res.status(201).json({
            success: true,
            message: 'Account created successfully',
            user: newUser.rows[0]
        });

    } catch (error){
        console.error('Signup error:',error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error.'
        })
    }
};

const signin = async (req, res) => {
    try{
        const {email, password} = req.body;

        if (!email || !password){
            return res.status(400).json({
                success: false,
                message: 'Email and Password are required'
            });
        }

        const result = await pool.query(
            'SELECT * FROM users WHERE email = $1', [email]
        );

        if (result.rows.length === 0){
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        const user = result.rows[0];
        // comparing hashed password with plain passworrd
        const isPasswordValid = await bcrypt.compare(password, user.password_hash);

        if (!isPasswordValid){
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        // token generation
        const token = jwt.sign({
            userId: user.id,
            email: user.email
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN
            } 
        );

        return res.status(200).json({
            success: true,
            message: 'Signin successful',
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error){
        console.error('Signin error:', error)

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

module.exports = { signup, signin };
