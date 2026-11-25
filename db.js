require('dotenv').config({ path: require('path').join(__dirname, '.env') });

const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

const obrigatorias = ['DB_HOST', 'DB_PORT', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'];
const ausentes = obrigatorias.filter((chave) => !process.env[chave]);

if (ausentes.length) {
    throw new Error(`Variáveis ausentes no arquivo .env: ${ausentes.join(', ')}`);
}

const caPath = path.join(__dirname, 'ca.pem');
if (!fs.existsSync(caPath)) {
    throw new Error('Arquivo ca.pem não encontrado na pasta principal do projeto.');
}

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    ssl: {
        ca: fs.readFileSync(caPath),
        rejectUnauthorized: true
    }
});

module.exports = pool;