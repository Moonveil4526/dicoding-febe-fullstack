const jwt = require('jsonwebtoken');
require('dotenv').config(); 

const verifyToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; 

    if (token == null) {
        return res.status(401).json({ message: 'Akses ditolak, token tidak ada' });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {

        if (err) {
            console.error('Error verifikasi token:', err.message);
            return res.status(403).json({ message: 'Token tidak valid' });
        }

        req.user = user; 
        next(); 
    });
};

module.exports = verifyToken;
