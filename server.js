require('dotenv').config();
const express = require('express');
const session = require('express-session');
const SQLiteStore = require('connect-sqlite3')(session);
const path = require('path');
const db = require('./config/db');
const { requireAuth } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3000;

// ============ الإعدادات العامة ============
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ============ الجلسات (Sessions) ============
app.use(session({
    store: new SQLiteStore({ db: 'sessions.db', dir: path.join(__dirname, 'database') }),
    secret: process.env.SESSION_SECRET || 'dev_secret_change_me',
    resave: false,
    saveUninitialized: false,
    cookie: {
        maxAge: 1000 * 60 * 60 * 24 * 7 // أسبوع
    }
}));

// إتاحة بيانات المستخدم الحالي لكل الصفحات (EJS)
app.use((req, res, next) => {
    res.locals.currentUser = req.session.userId ? {
        id: req.session.userId,
        name: req.session.userName
    } : null;
    next();
});

// ============ الصفحة الرئيسية ============
app.get('/', (req, res) => {
    if (req.session.userId) return res.redirect('/dashboard');
    res.redirect('/login');
});

// ============ المسارات ============
app.use('/', require('./routes/auth'));
app.use('/products', require('./routes/products'));
app.use('/orders', require('./routes/orders'));
app.use('/customers', require('./routes/customers'));
app.use('/stats', require('./routes/stats'));
app.use('/profile', require('./routes/profile'));

// ============ لوحة التحكم الرئيسية ============
app.get('/dashboard', requireAuth, (req, res) => {
    const userId = req.session.userId;

    const productsCount = db.prepare('SELECT COUNT(*) AS count FROM Products WHERE UserID = ?').get(userId).count;
    const ordersCount = db.prepare('SELECT COUNT(*) AS count FROM Orders WHERE UserID = ?').get(userId).count;
    const customersCount = db.prepare('SELECT COUNT(*) AS count FROM Customers WHERE UserID = ?').get(userId).count;
    const totalSales = db.prepare(`SELECT COALESCE(SUM(TotalPrice), 0) AS total FROM Orders WHERE UserID = ? AND Status != 'ملغي'`).get(userId).total;

    const recentOrders = db.prepare(`
        SELECT Orders.*, Products.ProductName
        FROM Orders JOIN Products ON Orders.ProductID = Products.ProductID
        WHERE Orders.UserID = ?
        ORDER BY Orders.OrderDate DESC LIMIT 5
    `).all(userId);

    res.render('dashboard', { productsCount, ordersCount, customersCount, totalSales, recentOrders });
});

// ============ صفحة 404 ============
app.use((req, res) => {
    res.status(404).send('الصفحة غير موجودة - 404');
});

// ============ معالج الأخطاء العام ============
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).send('حدث خطأ في الخادم: ' + err.message);
});

app.listen(PORT, () => {
    console.log(`✅ الخادم يعمل الآن على: http://localhost:${PORT}`);
});
