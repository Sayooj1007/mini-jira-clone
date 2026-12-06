const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/authRoutes');

const app = express();

app.use(cors({
    origin: 'https://localhost:5173'
}));

app.use(express.json());

app.use('/api/auth', authRoutes);


app.get('/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Mini Jira API is running'
    });
});


const PORT = process.env.PORT;

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
})