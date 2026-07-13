const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);

router.get('/', (req, res) => {
    const userId = req.session.userId;

    const productsCount = db.prepare('SELECT COUNT(*) AS count FROM Products WHERE UserID = ?').get(userId).count;
    const ordersCount = db.prepare('SELECT COUNT(*) AS count FROM Orders WHERE UserID = ?').get(userId).count;
    const customersCount = db.prepare('SELECT COUNT(*) AS count FROM Customers WHERE UserID = ?').get(userId).count;
    const totalSales = db.prepare(`SELECT COALESCE(SUM(TotalPrice), 0) AS total FROM Orders WHERE UserID = ? AND Status != 'ملغي'`).get(userId).total;

    const bestSelling = db.prepare(`
        SELECT Products.ProductName, SUM(Orders.Quantity) AS TotalSold
        FROM Orders
        JOIN Products ON Products.ProductID = Orders.ProductID
        WHERE Orders.UserID = ?
        GROUP BY Orders.ProductID
        ORDER BY TotalSold DESC
        LIMIT 1
    `).get(userId);

    const salesByStatus = db.prepare(`
        SELECT Status, COUNT(*) AS count
        FROM Orders
        WHERE UserID = ?
        GROUP BY Status
    `).all(userId);

    res.render('stats', {
        productsCount,
        ordersCount,
        customersCount,
        totalSales,
        bestSelling,
        salesByStatus
    });
});

// API JSON للإحصائيات (يمكن استخدامها لعرض رسوم بيانية عبر JavaScript)
router.get('/api', (req, res) => {
    const userId = req.session.userId;

    const productsCount = db.prepare('SELECT COUNT(*) AS count FROM Products WHERE UserID = ?').get(userId).count;
    const ordersCount = db.prepare('SELECT COUNT(*) AS count FROM Orders WHERE UserID = ?').get(userId).count;
    const customersCount = db.prepare('SELECT COUNT(*) AS count FROM Customers WHERE UserID = ?').get(userId).count;
    const totalSales = db.prepare(`SELECT COALESCE(SUM(TotalPrice), 0) AS total FROM Orders WHERE UserID = ? AND Status != 'ملغي'`).get(userId).total;

    const bestSelling = db.prepare(`
        SELECT Products.ProductName, SUM(Orders.Quantity) AS TotalSold
        FROM Orders
        JOIN Products ON Products.ProductID = Orders.ProductID
        WHERE Orders.UserID = ?
        GROUP BY Orders.ProductID
        ORDER BY TotalSold DESC
        LIMIT 1
    `).get(userId);

    res.json({ productsCount, ordersCount, customersCount, totalSales, bestSelling });
});

module.exports = router;
