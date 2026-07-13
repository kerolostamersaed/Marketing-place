const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const upload = require('../config/upload');

router.use(requireAuth);

// ============ عرض جميع منتجات المستخدم الحالي فقط ============
router.get('/', (req, res) => {
    const products = db.prepare('SELECT * FROM Products WHERE UserID = ? ORDER BY CreatedAt DESC')
        .all(req.session.userId);
    res.render('products', { products, error: null });
});

// ============ صفحة إضافة منتج جديد ============
router.get('/add', (req, res) => {
    res.render('product-form', { product: null, error: null, mode: 'add' });
});

router.post('/add', upload.single('image'), (req, res) => {
    try {
        const { name, description, price, category, quantity, status } = req.body;

        if (!name || !price) {
            return res.render('product-form', { product: req.body, error: 'اسم المنتج والسعر مطلوبان', mode: 'add' });
        }

        const imagePath = req.file ? '/uploads/' + req.file.filename : null;

        db.prepare(`INSERT INTO Products (UserID, ProductName, Description, Price, Category, Image, Quantity, Status)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
            .run(req.session.userId, name, description || '', parseFloat(price), category || '', imagePath,
                 parseInt(quantity) || 0, status || 'متوفر');

        res.redirect('/products');
    } catch (err) {
        console.error(err);
        res.render('product-form', { product: req.body, error: 'حدث خطأ أثناء إضافة المنتج', mode: 'add' });
    }
});

// ============ صفحة تعديل منتج (يتأكد أن المنتج ملك المستخدم الحالي) ============
router.get('/edit/:id', (req, res) => {
    const product = db.prepare('SELECT * FROM Products WHERE ProductID = ? AND UserID = ?')
        .get(req.params.id, req.session.userId);

    if (!product) {
        return res.status(404).send('المنتج غير موجود أو لا تملك صلاحية الوصول إليه');
    }
    res.render('product-form', { product, error: null, mode: 'edit' });
});

router.post('/edit/:id', upload.single('image'), (req, res) => {
    try {
        const product = db.prepare('SELECT * FROM Products WHERE ProductID = ? AND UserID = ?')
            .get(req.params.id, req.session.userId);

        if (!product) {
            return res.status(404).send('المنتج غير موجود أو لا تملك صلاحية الوصول إليه');
        }

        const { name, description, price, category, quantity, status } = req.body;
        const imagePath = req.file ? '/uploads/' + req.file.filename : product.Image;

        db.prepare(`UPDATE Products SET ProductName=?, Description=?, Price=?, Category=?, Image=?, Quantity=?, Status=?
                    WHERE ProductID=? AND UserID=?`)
            .run(name, description || '', parseFloat(price), category || '', imagePath,
                 parseInt(quantity) || 0, status || 'متوفر', req.params.id, req.session.userId);

        res.redirect('/products');
    } catch (err) {
        console.error(err);
        res.render('product-form', { product: req.body, error: 'حدث خطأ أثناء تعديل المنتج', mode: 'edit' });
    }
});

// ============ حذف منتج ============
router.post('/delete/:id', (req, res) => {
    db.prepare('DELETE FROM Products WHERE ProductID = ? AND UserID = ?')
        .run(req.params.id, req.session.userId);
    res.redirect('/products');
});

module.exports = router;
