const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const morgan = require('morgan');
const mysql = require('mysql2/promise');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const multer = require('multer');

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Static folder for uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads-simlaun')));

// Database Connection Pool
const db = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'simlaun_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Multer Setup for File Uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads-simlaun/');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage });

// Authentication Middleware
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) return res.status(401).json({ success: false, message: 'Akses ditolak. Token tidak ditemukan.' });

    jwt.verify(token, process.env.JWT_SECRET || 'supersecretkey_simlaun_2026', (err, user) => {
        if (err) return res.status(403).json({ success: false, message: 'Token tidak valid.' });
        req.user = user;
        next();
    });
};

// Helper: Response Formatter
const sendResponse = (res, statusCode, success, dataOrMessage, pagination = null) => {
    const response = { success };
    if (success) {
        if (typeof dataOrMessage === 'string') {
            response.message = dataOrMessage;
        } else {
            response.data = dataOrMessage;
        }
        if (pagination) {
            response.pagination = pagination;
        }
    } else {
        response.message = dataOrMessage;
    }
    return res.status(statusCode).json(response);
};

// ==========================================
// ROUTES
// ==========================================

app.get('/', (req, res) => {
    res.json({ message: 'Welcome to SIMLAUN API' });
});

// --- 1. AUTH API ---
app.post('/api/auth/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const [users] = await db.execute(`
            SELECT u.*, r.name as role_name 
            FROM users u 
            JOIN roles r ON u.role_id = r.id 
            WHERE u.username = ? AND u.is_active = 1 AND u.deleted_at IS NULL
        `, [username]);

        if (users.length === 0) {
            return sendResponse(res, 401, false, 'Username atau password salah.');
        }

        const user = users[0];
        const validPassword = await bcrypt.compare(password, user.password_hash).catch(() => password === user.password_hash);
        
        if (!validPassword && password !== user.password_hash) {
            return sendResponse(res, 401, false, 'Username atau password salah.');
        }

        const token = jwt.sign(
            { id: user.id, role_id: user.role_id, role_name: user.role_name, username: user.username },
            process.env.JWT_SECRET || 'supersecretkey_simlaun_2026',
            { expiresIn: '24h' }
        );

        sendResponse(res, 200, true, {
            id: user.id,
            username: user.username,
            full_name: user.full_name,
            role: user.role_name,
            token
        });
    } catch (error) {
        console.error(error);
        sendResponse(res, 500, false, 'Terjadi kesalahan pada server.');
    }
});

// Create initial user (For Setup)
app.post('/api/auth/setup', async (req, res) => {
    try {
        const { username, password, full_name, role_name, gender } = req.body;
        const hashedPassword = await bcrypt.hash(password, 10);
        
        const [roles] = await db.execute('SELECT id FROM roles WHERE name = ?', [role_name || 'Owner']);
        if(roles.length === 0) return sendResponse(res, 400, false, 'Role tidak ditemukan');

        await db.execute(
            'INSERT INTO users (role_id, username, password_hash, full_name, gender) VALUES (?, ?, ?, ?, ?)',
            [roles[0].id, username, hashedPassword, full_name, gender || 'L']
        );
        sendResponse(res, 200, true, 'User berhasil dibuat.');
    } catch (error) {
        console.error(error);
        sendResponse(res, 500, false, 'Gagal membuat user.');
    }
});

// --- ROLES & USERS API ---
app.get('/api/roles', authenticateToken, async (req, res) => {
    try {
        const [rows] = await db.execute('SELECT * FROM roles WHERE deleted_at IS NULL');
        sendResponse(res, 200, true, rows);
    } catch (error) {
        sendResponse(res, 500, false, 'Gagal mengambil data role.');
    }
});

app.get('/api/users', authenticateToken, async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const search = req.query.search || '';
        const offset = (page - 1) * limit;

        let query = `
            SELECT u.id, u.role_id, u.username, u.full_name, u.gender, u.is_active, u.created_at, r.name as role_name 
            FROM users u
            JOIN roles r ON u.role_id = r.id
            WHERE u.deleted_at IS NULL
        `;
        const params = [];
        if (search) {
            query += ` AND (u.username LIKE ? OR u.full_name LIKE ?)`;
            params.push(`%${search}%`, `%${search}%`);
        }

        const [countRow] = await db.query(query.replace('u.id, u.role_id, u.username, u.full_name, u.gender, u.is_active, u.created_at, r.name as role_name', 'COUNT(*) as total'), params);
        const total = countRow[0].total;

        query += ` LIMIT ? OFFSET ?`;
        params.push(limit, offset);

        const [rows] = await db.query(query, params);
        const pagination = { page, limit, total, totalPages: Math.ceil(total / limit) };
        sendResponse(res, 200, true, rows, pagination);
    } catch (error) {
        console.error(error);
        sendResponse(res, 500, false, 'Gagal mengambil data user.');
    }
});

app.post('/api/users', authenticateToken, async (req, res) => {
    try {
        const { username, password, full_name, role_id, gender } = req.body;
        const password_hash = await bcrypt.hash(password, 10);
        await db.execute(
            'INSERT INTO users (role_id, username, password_hash, full_name, gender) VALUES (?, ?, ?, ?, ?)',
            [role_id, username, password_hash, full_name, gender]
        );
        sendResponse(res, 200, true, 'User berhasil dibuat.');
    } catch (error) {
        console.error(error);
        sendResponse(res, 500, false, 'Gagal membuat user.');
    }
});

app.put('/api/users/:id', authenticateToken, async (req, res) => {
    try {
        const { username, password, full_name, role_id, gender, is_active } = req.body;
        let query = 'UPDATE users SET username = ?, full_name = ?, role_id = ?, gender = ?, is_active = ?';
        const params = [username, full_name, role_id, gender, is_active === 'false' || is_active === 0 ? 0 : 1];
        if (password) {
            const password_hash = await bcrypt.hash(password, 10);
            query += ', password_hash = ?';
            params.push(password_hash);
        }
        query += ' WHERE id = ?';
        params.push(req.params.id);
        await db.execute(query, params);
        sendResponse(res, 200, true, 'User berhasil diupdate.');
    } catch (error) {
        console.error(error);
        sendResponse(res, 500, false, 'Gagal mengupdate user.');
    }
});

app.delete('/api/users/:id', authenticateToken, async (req, res) => {
    try {
        await db.execute('UPDATE users SET deleted_at = NOW() WHERE id = ?', [req.params.id]);
        sendResponse(res, 200, true, 'User berhasil dihapus.');
    } catch (error) {
        sendResponse(res, 500, false, 'Gagal menghapus user.');
    }
});

// --- SETTINGS API ---
app.get('/api/settings', authenticateToken, async (req, res) => {
    try {
        const [rows] = await db.execute('SELECT * FROM settings');
        const settingsMap = {};
        rows.forEach(r => {
            settingsMap[r.setting_key] = r.setting_value;
        });
        sendResponse(res, 200, true, settingsMap);
    } catch (error) {
        sendResponse(res, 500, false, 'Gagal mengambil settings.');
    }
});

app.post('/api/settings', authenticateToken, upload.single('logo'), async (req, res) => {
    try {
        const settings = req.body;
        for (const [key, val] of Object.entries(settings)) {
            await db.execute(
                'INSERT INTO settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = ?',
                [key, val, val]
            );
        }
        if (req.file) {
            const logoPath = `/uploads/${req.file.filename}`;
            await db.execute(
                'INSERT INTO settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = ?',
                ['logo', logoPath, logoPath]
            );
        }
        sendResponse(res, 200, true, 'Settings berhasil diperbarui.');
    } catch (error) {
        console.error(error);
        sendResponse(res, 500, false, 'Gagal mengupdate settings.');
    }
});

// --- REPORTS API ---
app.get('/api/reports', authenticateToken, async (req, res) => {
    try {
        const { start_date, end_date, type, admin_id, asrama_id, status, gender } = req.query;
        let query = `
            SELECT t.*, s.full_name as santri_name, s.nis as santri_nis, s.gender as santri_gender, s.kelas,
                   a.name as asrama_name, k.name as kamar_name, p.name as package_name, u.full_name as admin_name
            FROM laundry_transactions t
            JOIN santri s ON t.santri_id = s.id
            LEFT JOIN asrama a ON s.asrama_id = a.id
            LEFT JOIN kamar k ON s.kamar_id = k.id
            JOIN laundry_packages p ON t.laundry_package_id = p.id
            JOIN users u ON t.admin_id = u.id
            WHERE t.deleted_at IS NULL
        `;
        const params = [];
        if (start_date) {
            query += ' AND DATE(t.created_at) >= ?';
            params.push(start_date);
        }
        if (end_date) {
            query += ' AND DATE(t.created_at) <= ?';
            params.push(end_date);
        }
        if (type) {
            query += ' AND t.transaction_type = ?';
            params.push(type);
        }
        if (admin_id) {
            query += ' AND t.admin_id = ?';
            params.push(admin_id);
        }
        if (asrama_id) {
            query += ' AND s.asrama_id = ?';
            params.push(asrama_id);
        }
        if (status) {
            query += ' AND t.current_status = ?';
            params.push(status);
        }
        if (gender) {
            query += ' AND s.gender = ?';
            params.push(gender);
        }

        query += ' ORDER BY t.created_at DESC';
        const [rows] = await db.query(query, params);

        if (rows.length > 0) {
            const trxIds = rows.map(r => r.id);
            const [itemRows] = await db.query(`
                SELECT ti.transaction_id, ti.quantity, ct.name as clothing_type_name, cc.name as clothing_color_name
                FROM laundry_transaction_items ti
                JOIN clothing_types ct ON ti.clothing_type_id = ct.id
                LEFT JOIN clothing_colors cc ON ti.clothing_color_id = cc.id
                WHERE ti.transaction_id IN (?)
            `, [trxIds]);

            const itemMap = {};
            itemRows.forEach(item => {
                if (!itemMap[item.transaction_id]) itemMap[item.transaction_id] = [];
                itemMap[item.transaction_id].push(item);
            });

            rows.forEach(r => {
                const items = itemMap[r.id] || [];
                r.items = items;
                r.total_items = items.reduce((sum, i) => sum + Number(i.quantity), 0);
                r.items_detail = items.map(i => `${i.clothing_type_name}${i.clothing_color_name ? ` (${i.clothing_color_name})` : ''} x${i.quantity}`).join(', ');
            });
        }

        sendResponse(res, 200, true, rows);
    } catch (error) {
        console.error(error);
        sendResponse(res, 500, false, 'Gagal membuat laporan.');
    }
});

// --- 2. ASRAMA & KAMAR API ---
app.get('/api/asrama', authenticateToken, async (req, res) => {
    try {
        const [rows] = await db.execute('SELECT * FROM asrama WHERE deleted_at IS NULL');
        sendResponse(res, 200, true, rows);
    } catch (error) {
        sendResponse(res, 500, false, 'Gagal mengambil data asrama.');
    }
});

app.post('/api/asrama', authenticateToken, async (req, res) => {
    try {
        const { name, gender } = req.body;
        await db.execute('INSERT INTO asrama (name, gender) VALUES (?, ?)', [name, gender]);
        sendResponse(res, 200, true, 'Asrama berhasil ditambahkan.');
    } catch (error) {
        sendResponse(res, 500, false, 'Gagal menambahkan asrama.');
    }
});

app.put('/api/asrama/:id', authenticateToken, async (req, res) => {
    try {
        const { name, gender } = req.body;
        await db.execute('UPDATE asrama SET name = ?, gender = ? WHERE id = ?', [name, gender, req.params.id]);
        sendResponse(res, 200, true, 'Asrama berhasil diupdate.');
    } catch (error) {
        sendResponse(res, 500, false, 'Gagal mengupdate asrama.');
    }
});

app.delete('/api/asrama/:id', authenticateToken, async (req, res) => {
    try {
        await db.execute('UPDATE asrama SET deleted_at = NOW() WHERE id = ?', [req.params.id]);
        sendResponse(res, 200, true, 'Asrama berhasil dihapus.');
    } catch (error) {
        sendResponse(res, 500, false, 'Gagal menghapus asrama.');
    }
});

app.get('/api/kamar', authenticateToken, async (req, res) => {
    try {
        const asramaId = req.query.asrama_id;
        let query = `
            SELECT k.*, a.name as asrama_name 
            FROM kamar k 
            JOIN asrama a ON k.asrama_id = a.id 
            WHERE k.deleted_at IS NULL
        `;
        const params = [];
        if (asramaId) {
            query += ' AND k.asrama_id = ?';
            params.push(asramaId);
        }
        const [rows] = await db.execute(query, params);
        sendResponse(res, 200, true, rows);
    } catch (error) {
        sendResponse(res, 500, false, 'Gagal mengambil data kamar.');
    }
});

app.post('/api/kamar', authenticateToken, async (req, res) => {
    try {
        const { asrama_id, name } = req.body;
        await db.execute('INSERT INTO kamar (asrama_id, name) VALUES (?, ?)', [asrama_id, name]);
        sendResponse(res, 200, true, 'Kamar berhasil ditambahkan.');
    } catch (error) {
        sendResponse(res, 500, false, 'Gagal menambahkan kamar.');
    }
});

app.put('/api/kamar/:id', authenticateToken, async (req, res) => {
    try {
        const { asrama_id, name } = req.body;
        await db.execute('UPDATE kamar SET asrama_id = ?, name = ? WHERE id = ?', [asrama_id, name, req.params.id]);
        sendResponse(res, 200, true, 'Kamar berhasil diupdate.');
    } catch (error) {
        sendResponse(res, 500, false, 'Gagal mengupdate kamar.');
    }
});

app.delete('/api/kamar/:id', authenticateToken, async (req, res) => {
    try {
        await db.execute('UPDATE kamar SET deleted_at = NOW() WHERE id = ?', [req.params.id]);
        sendResponse(res, 200, true, 'Kamar berhasil dihapus.');
    } catch (error) {
        sendResponse(res, 500, false, 'Gagal menghapus kamar.');
    }
});

// --- 3. CLOTHING TYPES API ---
app.get('/api/master/clothing-types', authenticateToken, async (req, res) => {
    try {
        const [rows] = await db.execute('SELECT * FROM clothing_types WHERE deleted_at IS NULL ORDER BY code ASC');
        sendResponse(res, 200, true, rows);
    } catch (error) {
        sendResponse(res, 500, false, 'Gagal mengambil jenis pakaian.');
    }
});

app.post('/api/master/clothing-types', authenticateToken, async (req, res) => {
    try {
        const { code, name } = req.body;
        await db.execute('INSERT INTO clothing_types (code, name) VALUES (?, ?)', [code, name]);
        sendResponse(res, 200, true, 'Jenis pakaian berhasil ditambahkan.');
    } catch (error) {
        sendResponse(res, 500, false, 'Gagal menambahkan jenis pakaian.');
    }
});

app.put('/api/master/clothing-types/:id', authenticateToken, async (req, res) => {
    try {
        const { code, name } = req.body;
        await db.execute('UPDATE clothing_types SET code = ?, name = ? WHERE id = ?', [code, name, req.params.id]);
        sendResponse(res, 200, true, 'Jenis pakaian berhasil diupdate.');
    } catch (error) {
        sendResponse(res, 500, false, 'Gagal mengupdate jenis pakaian.');
    }
});

app.delete('/api/master/clothing-types/:id', authenticateToken, async (req, res) => {
    try {
        await db.execute('UPDATE clothing_types SET deleted_at = NOW() WHERE id = ?', [req.params.id]);
        sendResponse(res, 200, true, 'Jenis pakaian berhasil dihapus.');
    } catch (error) {
        sendResponse(res, 500, false, 'Gagal menghapus jenis pakaian.');
    }
});

// --- 4. CLOTHING COLORS API ---
app.get('/api/master/clothing-colors', authenticateToken, async (req, res) => {
    try {
        const [rows] = await db.execute('SELECT * FROM clothing_colors WHERE deleted_at IS NULL ORDER BY name ASC');
        sendResponse(res, 200, true, rows);
    } catch (error) {
        sendResponse(res, 500, false, 'Gagal mengambil warna pakaian.');
    }
});

app.post('/api/master/clothing-colors', authenticateToken, async (req, res) => {
    try {
        const { name, hex_code } = req.body;
        await db.execute('INSERT INTO clothing_colors (name, hex_code) VALUES (?, ?)', [name, hex_code]);
        sendResponse(res, 200, true, 'Warna pakaian berhasil ditambahkan.');
    } catch (error) {
        sendResponse(res, 500, false, 'Gagal menambahkan warna pakaian.');
    }
});

app.put('/api/master/clothing-colors/:id', authenticateToken, async (req, res) => {
    try {
        const { name, hex_code } = req.body;
        await db.execute('UPDATE clothing_colors SET name = ?, hex_code = ? WHERE id = ?', [name, hex_code, req.params.id]);
        sendResponse(res, 200, true, 'Warna pakaian berhasil diupdate.');
    } catch (error) {
        sendResponse(res, 500, false, 'Gagal mengupdate warna pakaian.');
    }
});

app.delete('/api/master/clothing-colors/:id', authenticateToken, async (req, res) => {
    try {
        await db.execute('UPDATE clothing_colors SET deleted_at = NOW() WHERE id = ?', [req.params.id]);
        sendResponse(res, 200, true, 'Warna pakaian berhasil dihapus.');
    } catch (error) {
        sendResponse(res, 500, false, 'Gagal menghapus warna pakaian.');
    }
});

// --- 5. LAUNDRY PACKAGES API ---
app.get('/api/master/packages', authenticateToken, async (req, res) => {
    try {
        const [rows] = await db.execute('SELECT * FROM laundry_packages WHERE deleted_at IS NULL');
        sendResponse(res, 200, true, rows);
    } catch (error) {
        sendResponse(res, 500, false, 'Gagal mengambil paket laundry.');
    }
});

app.post('/api/master/packages', authenticateToken, async (req, res) => {
    try {
        const { type, name, price, active_days, min_weight, estimated_hours } = req.body;
        await db.execute(
            'INSERT INTO laundry_packages (type, name, price, active_days, min_weight, estimated_hours) VALUES (?, ?, ?, ?, ?, ?)',
            [type, name, price, active_days || null, min_weight || null, estimated_hours || null]
        );
        sendResponse(res, 200, true, 'Paket laundry berhasil ditambahkan.');
    } catch (error) {
        sendResponse(res, 500, false, 'Gagal menambahkan paket laundry.');
    }
});

app.put('/api/master/packages/:id', authenticateToken, async (req, res) => {
    try {
        const { type, name, price, active_days, min_weight, estimated_hours, is_active } = req.body;
        await db.execute(
            'UPDATE laundry_packages SET type = ?, name = ?, price = ?, active_days = ?, min_weight = ?, estimated_hours = ?, is_active = ? WHERE id = ?',
            [type, name, price, active_days || null, min_weight || null, estimated_hours || null, is_active === 'false' || is_active === 0 ? 0 : 1, req.params.id]
        );
        sendResponse(res, 200, true, 'Paket laundry berhasil diupdate.');
    } catch (error) {
        sendResponse(res, 500, false, 'Gagal mengupdate paket laundry.');
    }
});

app.delete('/api/master/packages/:id', authenticateToken, async (req, res) => {
    try {
        await db.execute('UPDATE laundry_packages SET deleted_at = NOW() WHERE id = ?', [req.params.id]);
        sendResponse(res, 200, true, 'Paket laundry berhasil dihapus.');
    } catch (error) {
        sendResponse(res, 500, false, 'Gagal menghapus paket laundry.');
    }
});

// --- 6. SANTRI API ---
// Search Santri (React Select Async)
app.get('/api/santri/search', authenticateToken, async (req, res) => {
    try {
        const q = req.query.q || '';
        const limit = 20;

        const query = `
            SELECT s.*, a.name as asrama_name, k.name as kamar_name 
            FROM santri s
            LEFT JOIN asrama a ON s.asrama_id = a.id
            LEFT JOIN kamar k ON s.kamar_id = k.id
            WHERE s.deleted_at IS NULL 
              AND s.is_active = 1
              AND (s.full_name LIKE ? OR s.nis LIKE ? OR s.laundry_card_number LIKE ? OR s.qr_code LIKE ?)
            LIMIT ?
        `;
        const searchVal = `%${q}%`;
        const [rows] = await db.query(query, [searchVal, searchVal, searchVal, searchVal, limit]);
        sendResponse(res, 200, true, rows);
    } catch (error) {
        console.error(error);
        sendResponse(res, 500, false, 'Gagal melakukan pencarian santri.');
    }
});

// List all Santri (With Pagination & Server Search)
app.get('/api/santri', authenticateToken, async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const search = req.query.search || '';
        const offset = (page - 1) * limit;

        let query = `
            SELECT s.*, a.name as asrama_name, k.name as kamar_name 
            FROM santri s
            LEFT JOIN asrama a ON s.asrama_id = a.id
            LEFT JOIN kamar k ON s.kamar_id = k.id
            WHERE s.deleted_at IS NULL
        `;
        const params = [];

        if (search) {
            query += ` AND (s.full_name LIKE ? OR s.nis LIKE ? OR s.qr_code LIKE ? OR s.laundry_card_number LIKE ?)`;
            params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
        }

        // Count Query
        const [countResult] = await db.query(query.replace('SELECT s.*, a.name as asrama_name, k.name as kamar_name', 'SELECT COUNT(*) as total'), params);
        const total = countResult[0].total;

        // Sorting & Limit
        query += ` ORDER BY s.created_at DESC LIMIT ? OFFSET ?`;
        params.push(limit, offset);

        const [rows] = await db.query(query, params);

        const pagination = {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit)
        };

        sendResponse(res, 200, true, rows, pagination);
    } catch (error) {
        console.error(error);
        sendResponse(res, 500, false, 'Gagal mengambil data santri.');
    }
});

// Create Santri
app.post('/api/santri', authenticateToken, upload.single('photo'), async (req, res) => {
    try {
        const { nis, laundry_card_number, qr_code, full_name, gender, asrama_id, kamar_id, kelas } = req.body;
        const photo_url = req.file ? `/uploads/${req.file.filename}` : null;

        await db.execute(`
            INSERT INTO santri (nis, laundry_card_number, qr_code, full_name, gender, asrama_id, kamar_id, kelas, photo_url)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [nis, laundry_card_number, qr_code, full_name, gender, asrama_id || null, kamar_id || null, kelas || null, photo_url]);

        sendResponse(res, 200, true, 'Data santri berhasil ditambahkan.');
    } catch (error) {
        console.error(error);
        sendResponse(res, 500, false, 'Gagal menambah data santri.');
    }
});

// Update Santri
app.put('/api/santri/:id', authenticateToken, upload.single('photo'), async (req, res) => {
    try {
        const { nis, laundry_card_number, qr_code, full_name, gender, asrama_id, kamar_id, kelas, is_active } = req.body;
        
        let query = `
            UPDATE santri 
            SET nis = ?, laundry_card_number = ?, qr_code = ?, full_name = ?, gender = ?, asrama_id = ?, kamar_id = ?, kelas = ?, is_active = ?
        `;
        const params = [nis, laundry_card_number, qr_code, full_name, gender, asrama_id || null, kamar_id || null, kelas || null, is_active === 'false' ? 0 : 1];

        if (req.file) {
            query += `, photo_url = ?`;
            params.push(`/uploads/${req.file.filename}`);
        }

        query += ` WHERE id = ?`;
        params.push(req.params.id);

        await db.execute(query, params);
        sendResponse(res, 200, true, 'Data santri berhasil diupdate.');
    } catch (error) {
        console.error(error);
        sendResponse(res, 500, false, 'Gagal mengupdate data santri.');
    }
});

// Delete Santri (Soft Delete)
app.delete('/api/santri/:id', authenticateToken, async (req, res) => {
    try {
        await db.execute('UPDATE santri SET deleted_at = NOW() WHERE id = ?', [req.params.id]);
        sendResponse(res, 200, true, 'Data santri berhasil dihapus (soft-delete).');
    } catch (error) {
        sendResponse(res, 500, false, 'Gagal menghapus data santri.');
    }
});

// --- 7. TRANSACTIONS API ---

// Create Transaction
app.post('/api/transactions', authenticateToken, upload.array('photos', 5), async (req, res) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        const {
            santri_id,
            laundry_package_id,
            transaction_type,
            total_weight,
            price_per_kg,
            discount,
            additional_fee,
            total_amount,
            payment_status,
            payment_method,
            admin_notes,
            items // JSON string of items: [{clothing_type_id, clothing_color_id, quantity}]
        } = req.body;

        // Generate Transaction Number (LDR-YYYYMMDD-XXXXXX)
        const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, ''); // YYYYMMDD
        const [countRow] = await connection.execute(
            "SELECT COUNT(*) as count FROM laundry_transactions WHERE transaction_number LIKE ?",
            [`LDR-${dateStr}-%`]
        );
        const nextNum = String(countRow[0].count + 1).padStart(6, '0');
        const transaction_number = `LDR-${dateStr}-${nextNum}`;
        const transaction_id = require('crypto').randomUUID();

        // Process Uploaded Photos
        const photoPaths = req.files ? req.files.map(f => `/uploads/${f.filename}`) : [];

        // Insert Transaction
        await connection.execute(`
            INSERT INTO laundry_transactions (
                id, transaction_number, santri_id, laundry_package_id, admin_id, 
                transaction_type, total_weight, price_per_kg, discount, additional_fee, 
                total_amount, payment_status, current_status, admin_notes, photos_url
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'DITERIMA_ADMIN', ?, ?)
        `, [
            transaction_id, transaction_number, santri_id, laundry_package_id, req.user.id,
            transaction_type, total_weight || null, price_per_kg || null, discount || 0, additional_fee || 0,
            total_amount, payment_status || 'UNPAID', admin_notes || null, JSON.stringify(photoPaths)
        ]);

        // Insert items
        const parsedItems = JSON.parse(items || '[]');
        for (const item of parsedItems) {
            await connection.execute(`
                INSERT INTO laundry_transaction_items (transaction_id, clothing_type_id, clothing_color_id, quantity)
                VALUES (?, ?, ?, ?)
            `, [transaction_id, item.clothing_type_id, item.clothing_color_id || null, item.quantity]);
        }

        // Insert Payment if PAID
        if (payment_status === 'PAID') {
            await connection.execute(`
                INSERT INTO laundry_payments (transaction_id, amount, payment_method, cashier_id)
                VALUES (?, ?, ?, ?)
            `, [transaction_id, total_amount, payment_method || 'CASH', req.user.id]);
        }

        // Insert Status Log
        await connection.execute(`
            INSERT INTO laundry_status_logs (transaction_id, status, changed_by, notes)
            VALUES (?, 'DITERIMA_ADMIN', ?, 'Transaksi berhasil didaftarkan.')
        `, [transaction_id, req.user.id]);

        await connection.commit();
        sendResponse(res, 200, true, { transaction_id, transaction_number });
    } catch (error) {
        await connection.rollback();
        console.error(error);
        sendResponse(res, 500, false, 'Gagal memproses transaksi laundry.');
    } finally {
        connection.release();
    }
});

// List Transactions (with search, filter, pagination)
app.get('/api/transactions', authenticateToken, async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const search = req.query.search || '';
        const status = req.query.status || '';
        const type = req.query.type || '';
        const offset = (page - 1) * limit;

        let query = `
            SELECT t.*, s.full_name as santri_name, s.nis as santri_nis, p.name as package_name, u.full_name as admin_name
            FROM laundry_transactions t
            JOIN santri s ON t.santri_id = s.id
            JOIN laundry_packages p ON t.laundry_package_id = p.id
            JOIN users u ON t.admin_id = u.id
            WHERE t.deleted_at IS NULL
        `;
        const params = [];

        if (search) {
            query += ` AND (t.transaction_number LIKE ? OR s.full_name LIKE ?)`;
            params.push(`%${search}%`, `%${search}%`);
        }
        if (status) {
            query += ` AND t.current_status = ?`;
            params.push(status);
        }
        if (type) {
            query += ` AND t.transaction_type = ?`;
            params.push(type);
        }

        // Count Total
        const [countRow] = await db.query(query.replace('SELECT t.*, s.full_name as santri_name, s.nis as santri_nis, p.name as package_name, u.full_name as admin_name', 'SELECT COUNT(*) as total'), params);
        const total = countRow[0].total;

        // Apply Pagination
        query += ` ORDER BY t.created_at DESC LIMIT ? OFFSET ?`;
        params.push(limit, offset);

        const [rows] = await db.query(query, params);
        const pagination = { page, limit, total, totalPages: Math.ceil(total / limit) };

        sendResponse(res, 200, true, rows, pagination);
    } catch (error) {
        console.error(error);
        sendResponse(res, 500, false, 'Gagal mengambil riwayat transaksi.');
    }
});

// Update Status Workflow
app.put('/api/transactions/:id/status', authenticateToken, async (req, res) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const { status, notes } = req.body;
        const trxId = req.params.id;

        // Update transaction current status
        await connection.execute(
            'UPDATE laundry_transactions SET current_status = ? WHERE id = ?',
            [status, trxId]
        );

        // Insert Status log
        await connection.execute(`
            INSERT INTO laundry_status_logs (transaction_id, status, changed_by, notes)
            VALUES (?, ?, ?, ?)
        `, [trxId, status, req.user.id, notes || 'Status diupdate oleh admin']);

        await connection.commit();
        sendResponse(res, 200, true, 'Status cucian berhasil diupdate.');
    } catch (error) {
        await connection.rollback();
        console.error(error);
        sendResponse(res, 500, false, 'Gagal mengupdate status transaksi.');
    } finally {
        connection.release();
    }
});

app.get('/api/transactions/:id', authenticateToken, async (req, res) => {
    try {
        const [trxRows] = await db.execute(`
            SELECT t.*, s.full_name as santri_name, s.nis as santri_nis, 
                   a.name as asrama_name, k.name as kamar_name,
                   p.name as package_name, p.price as package_price
            FROM laundry_transactions t
            JOIN santri s ON t.santri_id = s.id
            LEFT JOIN asrama a ON s.asrama_id = a.id
            LEFT JOIN kamar k ON s.kamar_id = k.id
            JOIN laundry_packages p ON t.laundry_package_id = p.id
            WHERE t.id = ? AND t.deleted_at IS NULL
        `, [req.params.id]);

        if (trxRows.length === 0) {
            return sendResponse(res, 404, false, 'Transaksi tidak ditemukan.');
        }

        const transaction = trxRows[0];

        const [itemRows] = await db.execute(`
            SELECT ti.*, ct.name as clothing_type_name, cc.name as clothing_color_name, cc.hex_code as clothing_color_hex
            FROM laundry_transaction_items ti
            JOIN clothing_types ct ON ti.clothing_type_id = ct.id
            LEFT JOIN clothing_colors cc ON ti.clothing_color_id = cc.id
            WHERE ti.transaction_id = ?
        `, [req.params.id]);

        transaction.items = itemRows;

        sendResponse(res, 200, true, transaction);
    } catch (error) {
        console.error(error);
        sendResponse(res, 500, false, 'Gagal mengambil detail transaksi.');
    }
});

app.put('/api/transactions/:id', authenticateToken, async (req, res) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const { 
            current_status, payment_status, total_weight, 
            discount, additional_fee, total_amount, admin_notes, 
            items 
        } = req.body;
        const trxId = req.params.id;

        await connection.execute(`
            UPDATE laundry_transactions 
            SET current_status = ?, payment_status = ?, total_weight = ?, discount = ?, additional_fee = ?, total_amount = ?, admin_notes = ?
            WHERE id = ?
        `, [
            current_status, payment_status, total_weight || null, discount || 0, additional_fee || 0, total_amount, admin_notes || null,
            trxId
        ]);

        if (items) {
            await connection.execute('DELETE FROM laundry_transaction_items WHERE transaction_id = ?', [trxId]);

            for (const item of items) {
                await connection.execute(`
                    INSERT INTO laundry_transaction_items (transaction_id, clothing_type_id, clothing_color_id, quantity)
                    VALUES (?, ?, ?, ?)
                `, [trxId, item.clothing_type_id, item.clothing_color_id || null, item.quantity]);
            }
        }

        await connection.commit();
        sendResponse(res, 200, true, 'Transaksi laundry berhasil diperbarui.');
    } catch (error) {
        await connection.rollback();
        console.error(error);
        sendResponse(res, 500, false, 'Gagal memperbarui transaksi laundry.');
    } finally {
        connection.release();
    }
});

app.delete('/api/transactions/:id', authenticateToken, async (req, res) => {
    try {
        await db.execute('UPDATE laundry_transactions SET deleted_at = NOW() WHERE id = ?', [req.params.id]);
        sendResponse(res, 200, true, 'Transaksi laundry berhasil dihapus.');
    } catch (error) {
        console.error(error);
        sendResponse(res, 500, false, 'Gagal menghapus transaksi laundry.');
    }
});

// --- DASHBOARD STATS API ---
app.get('/api/dashboard/stats', authenticateToken, async (req, res) => {
    try {
        const queries = {
            laundry_masuk_hari_ini: `SELECT COUNT(*) as count FROM laundry_transactions WHERE DATE(created_at) = CURDATE() AND deleted_at IS NULL`,
            laundry_sedang_dicuci: `SELECT COUNT(*) as count FROM laundry_transactions WHERE current_status = 'SEDANG_DICUCI' AND deleted_at IS NULL`,
            laundry_siap_diambil: `SELECT COUNT(*) as count FROM laundry_transactions WHERE current_status = 'SIAP_DIAMBIL' AND deleted_at IS NULL`,
            laundry_sudah_diambil: `SELECT COUNT(*) as count FROM laundry_transactions WHERE current_status = 'SUDAH_DIAMBIL' AND deleted_at IS NULL`,
            laundry_belum_diambil: `SELECT COUNT(*) as count FROM laundry_transactions WHERE current_status IN ('DITERIMA_ADMIN', 'MENUNGGU_DICUCI', 'SEDANG_DICUCI', 'SUDAH_DICUCI', 'QUALITY_CHECK', 'SIAP_DIAMBIL') AND deleted_at IS NULL`,
            total_pendapatan_hari_ini: `SELECT SUM(total_amount) as total FROM laundry_transactions WHERE DATE(created_at) = CURDATE() AND payment_status = 'PAID' AND deleted_at IS NULL`,
            pendapatan_bulanan: `SELECT SUM(total_amount) as total FROM laundry_transactions WHERE MONTH(created_at) = MONTH(CURDATE()) AND YEAR(created_at) = YEAR(CURDATE()) AND payment_status = 'PAID' AND deleted_at IS NULL`,
            total_santri_aktif: `SELECT COUNT(*) as count FROM santri WHERE is_active = 1 AND deleted_at IS NULL`,
            total_laundry_bulanan_aktif: `SELECT COUNT(*) as count FROM laundry_transactions WHERE transaction_type = 'BULANAN' AND DATE(created_at) = CURDATE() AND deleted_at IS NULL`,
            total_laundry_kiloan_hari_ini: `SELECT COUNT(*) as count FROM laundry_transactions WHERE transaction_type = 'KILOAN' AND DATE(created_at) = CURDATE() AND deleted_at IS NULL`
        };

        const results = {};
        for (const [key, sql] of Object.entries(queries)) {
            const [rows] = await db.execute(sql);
            if (key.includes('total') || key.includes('pendapatan')) {
                results[key] = Number(rows[0].total || rows[0].count || 0);
            } else {
                results[key] = Number(rows[0].count || 0);
            }
        }

        const [genderRows] = await db.execute(`
            SELECT s.gender, COUNT(*) as count 
            FROM laundry_transactions t 
            JOIN santri s ON t.santri_id = s.id 
            WHERE t.deleted_at IS NULL 
            GROUP BY s.gender
        `);
        
        results.gender_stats = { L: 0, P: 0 };
        genderRows.forEach(r => {
            results.gender_stats[r.gender] = Number(r.count);
        });

        sendResponse(res, 200, true, results);
    } catch (error) {
        console.error(error);
        sendResponse(res, 500, false, 'Gagal mengambil statistik dashboard.');
    }
});

// ==========================================
// ERROR HANDLING
// ==========================================
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server!', error: err.message });
});

// Start Server
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
