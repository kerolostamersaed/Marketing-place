const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);

// عرض جميع العملاء الخاصين بالمستخدم الحالي مع عدد طلباتهم وإجمالي مشترياتهم
router.get('/', (req, res) => {
    const customers = db.prepare(`
        SELECT Customers.*,
               COUNT(Orders.OrderID) AS OrdersCount,
               COALESCE(SUM(Orders.TotalPrice), 0) AS TotalSpent
        FROM Customers
        LEFT JOIN Orders ON Orders.CustomerID = Customers.CustomerID
        WHERE Customers.UserID = ?
        GROUP BY Customers.CustomerID
        ORDER BY Customers.CreatedAt DESC
    `).all(req.session.userId);

    res.render('customers', { customers });
});

module.exports = router;
