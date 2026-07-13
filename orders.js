const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);

// ============ عرض جميع الطلبات الخاصة بالمستخدم الحالي ============
router.get('/', (req, res) => {
    const orders = db.prepare(`
        SELECT Orders.*, Products.ProductName
        FROM Orders
        JOIN Products ON Orders.ProductID = Products.ProductID
        WHERE Orders.UserID = ?
        ORDER BY Orders.OrderDate DESC
    `).all(req.session.userId);

    res.render('orders', { orders, error: null });
});

// ============ صفحة إضافة طلب جديد ============
router.get('/add', (req, res) => {
    const products = db.prepare('SELECT * FROM Products WHERE UserID = ?').all(req.session.userId);
    res.render('order-form', { products, error: null });
});

router.post('/add', (req, res) => {
    try {
        const { productId, customerName, customerPhone, customerEmail, quantity } = req.body;

        const product = db.prepare('SELECT * FROM Products WHERE ProductID = ? AND UserID = ?')
            .get(productId, req.session.userId);

        if (!product) {
            const products = db.prepare('SELECT * FROM Products WHERE UserID = ?').all(req.session.userId);
            return res.render('order-form', { products, error: 'المنتج المحدد غير موجود' });
        }

        const qty = parseInt(quantity) || 1;
        const totalPrice = product.Price * qty;

        // إيجاد أو إنشاء عميل جديد لهذا البائع
        let customer = db.prepare('SELECT * FROM Customers WHERE UserID = ? AND Phone = ?')
            .get(req.session.userId, customerPhone);

        let customerId;
        if (customer) {
            customerId = customer.CustomerID;
        } else {
            const info = db.prepare('INSERT INTO Customers (UserID, Name, Phone, Email) VALUES (?, ?, ?, ?)')
                .run(req.session.userId, customerName, customerPhone || '', customerEmail || '');
            customerId = info.lastInsertRowid;
        }

        db.prepare(`INSERT INTO Orders (ProductID, UserID, CustomerID, CustomerName, CustomerPhone, Quantity, TotalPrice, Status)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
            .run(productId, req.session.userId, customerId, customerName, customerPhone || '', qty, totalPrice, 'قيد الانتظار');

        // تحديث كمية المنتج المتبقية
        db.prepare('UPDATE Products SET Quantity = MAX(Quantity - ?, 0) WHERE ProductID = ?')
            .run(qty, productId);

        res.redirect('/orders');
    } catch (err) {
        console.error(err);
        const products = db.prepare('SELECT * FROM Products WHERE UserID = ?').all(req.session.userId);
        res.render('order-form', { products, error: 'حدث خطأ أثناء إضافة الطلب' });
    }
});

// ============ تحديث حالة الطلب ============
router.post('/status/:id', (req, res) => {
    const { status } = req.body;
    db.prepare('UPDATE Orders SET Status = ? WHERE OrderID = ? AND UserID = ?')
        .run(status, req.params.id, req.session.userId);
    res.redirect('/orders');
});

// ============ حذف طلب ============
router.post('/delete/:id', (req, res) => {
    db.prepare('DELETE FROM Orders WHERE OrderID = ? AND UserID = ?')
        .run(req.params.id, req.session.userId);
    res.redirect('/orders');
});

module.exports = router;
