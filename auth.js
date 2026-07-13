const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const db = require('../config/db');
const { redirectIfAuth } = require('../middleware/auth');

// ============ صفحة تسجيل حساب جديد ============
router.get('/register', redirectIfAuth, (req, res) => {
    res.render('register', { error: null, old: {} });
});

router.post('/register', redirectIfAuth, async (req, res) => {
    try {
        const { name, email, phone, password, confirmPassword } = req.body;

        if (!name || !email || !phone || !password || !confirmPassword) {
            return res.render('register', { error: 'الرجاء تعبئة جميع الحقول', old: req.body });
        }
        if (password !== confirmPassword) {
            return res.render('register', { error: 'كلمتا المرور غير متطابقتين', old: req.body });
        }
        if (password.length < 6) {
            return res.render('register', { error: 'يجب أن تكون كلمة المرور 6 أحرف على الأقل', old: req.body });
        }

        const existing = db.prepare('SELECT UserID FROM Users WHERE Email = ?').get(email);
        if (existing) {
            return res.render('register', { error: 'هذا البريد الإلكتروني مسجل بالفعل', old: req.body });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const stmt = db.prepare(
            'INSERT INTO Users (Name, Email, Phone, Password) VALUES (?, ?, ?, ?)'
        );
        const info = stmt.run(name, email, phone, hashedPassword);

        // تسجيل دخول تلقائي بعد التسجيل
        req.session.userId = info.lastInsertRowid;
        req.session.userName = name;

        res.redirect('/dashboard');
    } catch (err) {
        console.error(err);
        res.render('register', { error: 'حدث خطأ أثناء إنشاء الحساب، حاول مرة أخرى', old: req.body });
    }
});

// ============ صفحة تسجيل الدخول ============
router.get('/login', redirectIfAuth, (req, res) => {
    res.render('login', { error: null, old: {} });
});

router.post('/login', redirectIfAuth, async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = db.prepare('SELECT * FROM Users WHERE Email = ?').get(email);

        if (!user) {
            return res.render('login', { error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة', old: req.body });
        }

        const match = await bcrypt.compare(password, user.Password);
        if (!match) {
            return res.render('login', { error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة', old: req.body });
        }

        req.session.userId = user.UserID;
        req.session.userName = user.Name;

        res.redirect('/dashboard');
    } catch (err) {
        console.error(err);
        res.render('login', { error: 'حدث خطأ ما، حاول مرة أخرى', old: req.body });
    }
});

// ============ تسجيل الخروج ============
router.post('/logout', (req, res) => {
    req.session.destroy(() => {
        res.redirect('/login');
    });
});

// ============ استرجاع كلمة المرور - خطوة 1: طلب رابط الاسترجاع ============
router.get('/forgot-password', redirectIfAuth, (req, res) => {
    res.render('forgot-password', { error: null, message: null });
});

router.post('/forgot-password', redirectIfAuth, (req, res) => {
    const { email } = req.body;
    const user = db.prepare('SELECT * FROM Users WHERE Email = ?').get(email);

    // رسالة عامة دومًا (لا نكشف إن كان البريد موجودًا أم لا، لأسباب أمنية)
    const genericMessage = 'إذا كان البريد الإلكتروني مسجلاً لدينا، فسيتم إرسال رابط استرجاع كلمة المرور إليه.';

    if (user) {
        const token = crypto.randomBytes(32).toString('hex');
        const expires = Date.now() + 1000 * 60 * 30; // صالح لمدة 30 دقيقة

        db.prepare('UPDATE Users SET ResetToken = ?, ResetTokenExpires = ? WHERE UserID = ?')
            .run(token, expires, user.UserID);

        // ملاحظة: في هذا المشروع التجريبي لا يوجد خادم بريد إلكتروني فعلي متصل،
        // لذلك نعرض الرابط مباشرة هنا. في الإنتاج يجب إرسال هذا الرابط عبر بريد إلكتروني (مثلاً باستخدام nodemailer).
        const resetLink = `/reset-password/${token}`;
        return res.render('forgot-password', { error: null, message: `${genericMessage} (رابط تجريبي: <a href="${resetLink}">${resetLink}</a>)` });
    }

    res.render('forgot-password', { error: null, message: genericMessage });
});

// ============ استرجاع كلمة المرور - خطوة 2: تعيين كلمة مرور جديدة ============
router.get('/reset-password/:token', redirectIfAuth, (req, res) => {
    const { token } = req.params;
    const user = db.prepare('SELECT * FROM Users WHERE ResetToken = ? AND ResetTokenExpires > ?')
        .get(token, Date.now());

    if (!user) {
        return res.render('reset-password', { error: 'رابط الاسترجاع غير صالح أو منتهي الصلاحية', token: null });
    }

    res.render('reset-password', { error: null, token });
});

router.post('/reset-password/:token', redirectIfAuth, async (req, res) => {
    const { token } = req.params;
    const { password, confirmPassword } = req.body;

    const user = db.prepare('SELECT * FROM Users WHERE ResetToken = ? AND ResetTokenExpires > ?')
        .get(token, Date.now());

    if (!user) {
        return res.render('reset-password', { error: 'رابط الاسترجاع غير صالح أو منتهي الصلاحية', token: null });
    }

    if (!password || password.length < 6) {
        return res.render('reset-password', { error: 'يجب أن تكون كلمة المرور 6 أحرف على الأقل', token });
    }
    if (password !== confirmPassword) {
        return res.render('reset-password', { error: 'كلمتا المرور غير متطابقتين', token });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    db.prepare('UPDATE Users SET Password = ?, ResetToken = NULL, ResetTokenExpires = NULL WHERE UserID = ?')
        .run(hashedPassword, user.UserID);

    res.redirect('/login');
});

module.exports = router;
