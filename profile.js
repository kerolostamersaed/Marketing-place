const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const upload = require('../config/upload');

router.use(requireAuth);

// ============ عرض الملف الشخصي ============
router.get('/', (req, res) => {
    const user = db.prepare('SELECT UserID, Name, Email, Phone, ProfileImage, CreatedAt FROM Users WHERE UserID = ?')
        .get(req.session.userId);
    res.render('profile', { user, error: null, message: null });
});

// ============ تعديل البيانات الشخصية (الاسم، البريد، الهاتف، الصورة) ============
router.post('/update', upload.single('profileImage'), (req, res) => {
    try {
        const { name, email, phone } = req.body;
        const userId = req.session.userId;

        // التأكد أن البريد الجديد غير مستخدم من مستخدم آخر
        const existing = db.prepare('SELECT UserID FROM Users WHERE Email = ? AND UserID != ?').get(email, userId);
        if (existing) {
            const user = db.prepare('SELECT * FROM Users WHERE UserID = ?').get(userId);
            return res.render('profile', { user, error: 'هذا البريد الإلكتروني مستخدم بالفعل من حساب آخر', message: null });
        }

        if (req.file) {
            const imagePath = '/uploads/' + req.file.filename;
            db.prepare('UPDATE Users SET Name=?, Email=?, Phone=?, ProfileImage=? WHERE UserID=?')
                .run(name, email, phone, imagePath, userId);
        } else {
            db.prepare('UPDATE Users SET Name=?, Email=?, Phone=? WHERE UserID=?')
                .run(name, email, phone, userId);
        }

        req.session.userName = name;

        const user = db.prepare('SELECT UserID, Name, Email, Phone, ProfileImage, CreatedAt FROM Users WHERE UserID = ?').get(userId);
        res.render('profile', { user, error: null, message: 'تم تحديث بياناتك بنجاح' });
    } catch (err) {
        console.error(err);
        const user = db.prepare('SELECT * FROM Users WHERE UserID = ?').get(req.session.userId);
        res.render('profile', { user, error: 'حدث خطأ أثناء تحديث البيانات', message: null });
    }
});

// ============ تغيير كلمة المرور ============
router.post('/change-password', async (req, res) => {
    try {
        const { currentPassword, newPassword, confirmNewPassword } = req.body;
        const userId = req.session.userId;
        const user = db.prepare('SELECT * FROM Users WHERE UserID = ?').get(userId);

        const match = await bcrypt.compare(currentPassword, user.Password);
        if (!match) {
            return res.render('profile', { user, error: 'كلمة المرور الحالية غير صحيحة', message: null });
        }
        if (newPassword.length < 6) {
            return res.render('profile', { user, error: 'يجب أن تكون كلمة المرور الجديدة 6 أحرف على الأقل', message: null });
        }
        if (newPassword !== confirmNewPassword) {
            return res.render('profile', { user, error: 'كلمتا المرور الجديدتان غير متطابقتين', message: null });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);
        db.prepare('UPDATE Users SET Password = ? WHERE UserID = ?').run(hashedPassword, userId);

        res.render('profile', { user, error: null, message: 'تم تغيير كلمة المرور بنجاح' });
    } catch (err) {
        console.error(err);
        const user = db.prepare('SELECT * FROM Users WHERE UserID = ?').get(req.session.userId);
        res.render('profile', { user, error: 'حدث خطأ أثناء تغيير كلمة المرور', message: null });
    }
});

module.exports = router;
