-- جدول المستخدمين (أصحاب المتاجر)
CREATE TABLE IF NOT EXISTS Users (
    UserID INTEGER PRIMARY KEY AUTOINCREMENT,
    Name TEXT NOT NULL,
    Email TEXT NOT NULL UNIQUE,
    Phone TEXT NOT NULL,
    Password TEXT NOT NULL,
    ProfileImage TEXT DEFAULT NULL,
    ResetToken TEXT DEFAULT NULL,
    ResetTokenExpires INTEGER DEFAULT NULL,
    CreatedAt TEXT DEFAULT (datetime('now'))
);

-- جدول المنتجات
CREATE TABLE IF NOT EXISTS Products (
    ProductID INTEGER PRIMARY KEY AUTOINCREMENT,
    UserID INTEGER NOT NULL,
    ProductName TEXT NOT NULL,
    Description TEXT,
    Price REAL NOT NULL,
    Category TEXT,
    Image TEXT DEFAULT NULL,
    Quantity INTEGER DEFAULT 0,
    Status TEXT DEFAULT 'متوفر', -- متوفر / غير متوفر
    CreatedAt TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE
);

-- جدول العملاء (خاص بكل بائع)
CREATE TABLE IF NOT EXISTS Customers (
    CustomerID INTEGER PRIMARY KEY AUTOINCREMENT,
    UserID INTEGER NOT NULL,
    Name TEXT NOT NULL,
    Phone TEXT,
    Email TEXT,
    CreatedAt TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE
);

-- جدول الطلبات
CREATE TABLE IF NOT EXISTS Orders (
    OrderID INTEGER PRIMARY KEY AUTOINCREMENT,
    ProductID INTEGER NOT NULL,
    UserID INTEGER NOT NULL,
    CustomerID INTEGER,
    CustomerName TEXT NOT NULL,
    CustomerPhone TEXT,
    Quantity INTEGER NOT NULL,
    TotalPrice REAL NOT NULL,
    Status TEXT DEFAULT 'قيد الانتظار', -- قيد الانتظار / قيد التنفيذ / تم التسليم / ملغي
    OrderDate TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (ProductID) REFERENCES Products(ProductID) ON DELETE CASCADE,
    FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE,
    FOREIGN KEY (CustomerID) REFERENCES Customers(CustomerID) ON DELETE SET NULL
);
