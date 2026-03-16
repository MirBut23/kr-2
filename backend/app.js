const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { nanoid } = require('nanoid');
const cors = require('cors');

const app = express();
const port = 3000;

// ============= КОНФИГУРАЦИЯ JWT =============
const JWT_ACCESS_SECRET = 'your-access-secret-key';
const JWT_REFRESH_SECRET = 'your-refresh-secret-key';
const ACCESS_EXPIRES_IN = '15m';
const REFRESH_EXPIRES_IN = '7d';

// Хранилище refresh-токенов
let refreshTokens = new Set();

// ============= MIDDLEWARE =============
app.use(express.json());
app.use(cors());

// Логирование запросов
app.use((req, res, next) => {
    res.on('finish', () => {
        console.log(`[${new Date().toISOString()}] ${req.method} ${res.statusCode} ${req.path}`);
    });
    next();
});

// ============= БАЗЫ ДАННЫХ =============
let users = [];
let products = [
    { id: nanoid(6), title: "Ноутбук ASUS", category: "Ноутбуки", description: "Intel Core i5, 8GB RAM", price: 50000 },
    { id: nanoid(6), title: "Смартфон Samsung", category: "Смартфоны", description: "128GB, 6.5 экран", price: 30000 },
    { id: nanoid(6), title: "Наушники Sony", category: "Аудио", description: "Беспроводные", price: 5000 },
    { id: nanoid(6), title: "Планшет iPad", category: "Планшеты", description: "10.2, 64GB", price: 40000 },
    { id: nanoid(6), title: "Клавиатура Logitech", category: "Аксессуары", description: "Проводная", price: 2000 }
];

// ============= ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ =============
function findUserByEmail(email) {
    return users.find(u => u.email === email);
}

function findUserById(id) {
    return users.find(u => u.id === id);
}

function findProductOr404(id, res) {
    const product = products.find(p => p.id === id);
    if (!product) {
        res.status(404).json({ error: "Товар не найден" });
        return null;
    }
    return product;
}

// ============= ФУНКЦИИ ДЛЯ ТОКЕНОВ =============
function generateAccessToken(user) {
    return jwt.sign(
        {
            sub: user.id,
            email: user.email,
            first_name: user.first_name,
            last_name: user.last_name,
            role: user.role
        },
        JWT_ACCESS_SECRET,
        { expiresIn: ACCESS_EXPIRES_IN }
    );
}

function generateRefreshToken(user) {
    return jwt.sign(
        { sub: user.id },
        JWT_REFRESH_SECRET,
        { expiresIn: REFRESH_EXPIRES_IN }
    );
}

// ============= MIDDLEWARE ДЛЯ JWT =============
function authMiddleware(req, res, next) {
    const header = req.headers.authorization || "";
    const [scheme, token] = header.split(" ");

    if (scheme !== "Bearer" || !token) {
        return res.status(401).json({ error: "Отсутствует или неверный токен авторизации" });
    }

    try {
        const payload = jwt.verify(token, JWT_ACCESS_SECRET);
        req.user = payload;
        next();
    } catch (err) {
        return res.status(401).json({ error: "Токен недействителен или истек" });
    }
}

// ============= MIDDLEWARE ДЛЯ РОЛЕЙ =============
function roleMiddleware(allowedRoles) {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ error: "Не авторизован" });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({ error: "Доступ запрещен" });
        }

        next();
    };
}

// ============= МАРШРУТЫ АУТЕНТИФИКАЦИИ =============

// Регистрация (доступно всем - гость)
app.post('/api/auth/register', async (req, res) => {
    const { email, first_name, last_name, password } = req.body;

    if (!email || !first_name || !last_name || !password) {
        return res.status(400).json({ error: "Все поля обязательны" });
    }

    if (findUserByEmail(email)) {
        return res.status(400).json({ error: "Пользователь с таким email уже существует" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    
    const newUser = {
        id: nanoid(6),
        email,
        first_name,
        last_name,
        hashedPassword,
        role: 'user'
    };

    users.push(newUser);
    
    res.status(201).json({
        id: newUser.id,
        email: newUser.email,
        first_name: newUser.first_name,
        last_name: newUser.last_name,
        role: newUser.role
    });
});

// Вход (доступно всем - гость)
app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: "Email и пароль обязательны" });
    }

    const user = findUserByEmail(email);
    if (!user) {
        return res.status(401).json({ error: "Неверный email или пароль" });
    }

    const isValid = await bcrypt.compare(password, user.hashedPassword);
    if (!isValid) {
        return res.status(401).json({ error: "Неверный email или пароль" });
    }

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);
    
    refreshTokens.add(refreshToken);

    res.json({
        accessToken,
        refreshToken,
        user: {
            id: user.id,
            email: user.email,
            first_name: user.first_name,
            last_name: user.last_name,
            role: user.role
        }
    });
});

// Обновление токенов (доступно всем - гость)
app.post('/api/auth/refresh', (req, res) => {
    const { refreshToken } = req.body;

    if (!refreshToken) {
        return res.status(400).json({ error: "refreshToken обязателен" });
    }

    if (!refreshTokens.has(refreshToken)) {
        return res.status(401).json({ error: "Недействительный refresh-токен" });
    }

    try {
        const payload = jwt.verify(refreshToken, JWT_REFRESH_SECRET);
        
        const user = findUserById(payload.sub);
        if (!user) {
            return res.status(401).json({ error: "Пользователь не найден" });
        }

        refreshTokens.delete(refreshToken);

        const newAccessToken = generateAccessToken(user);
        const newRefreshToken = generateRefreshToken(user);
        
        refreshTokens.add(newRefreshToken);

        res.json({
            accessToken: newAccessToken,
            refreshToken: newRefreshToken
        });
    } catch (err) {
        return res.status(401).json({ error: "Недействительный или истекший refresh-токен" });
    }
});

// Информация о текущем пользователе (доступно user, seller, admin)
app.get('/api/auth/me', authMiddleware, (req, res) => {
    const userId = req.user.sub;
    const user = findUserById(userId);
    
    if (!user) {
        return res.status(404).json({ error: "Пользователь не найден" });
    }

    res.json({
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        role: user.role
    });
});

// ============= МАРШРУТЫ ДЛЯ ПОЛЬЗОВАТЕЛЕЙ (ТОЛЬКО АДМИН) =============

// Получить всех пользователей (только admin)
app.get('/api/users', authMiddleware, roleMiddleware(['admin']), (req, res) => {
    const safeUsers = users.map(u => ({
        id: u.id,
        email: u.email,
        first_name: u.first_name,
        last_name: u.last_name,
        role: u.role
    }));
    res.json(safeUsers);
});

// Получить пользователя по ID (только admin)
app.get('/api/users/:id', authMiddleware, roleMiddleware(['admin']), (req, res) => {
    const user = findUserById(req.params.id);
    if (!user) {
        return res.status(404).json({ error: "Пользователь не найден" });
    }
    res.json({
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        role: user.role
    });
});

// Обновить пользователя (только admin)
app.put('/api/users/:id', authMiddleware, roleMiddleware(['admin']), async (req, res) => {
    const user = findUserById(req.params.id);
    if (!user) {
        return res.status(404).json({ error: "Пользователь не найден" });
    }

    const { email, first_name, last_name, role, password } = req.body;

    if (email) user.email = email;
    if (first_name) user.first_name = first_name;
    if (last_name) user.last_name = last_name;
    if (role) user.role = role;
    if (password) {
        user.hashedPassword = await bcrypt.hash(password, 10);
    }

    res.json({
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        role: user.role
    });
});

// Удалить (заблокировать) пользователя (только admin)
app.delete('/api/users/:id', authMiddleware, roleMiddleware(['admin']), (req, res) => {
    const index = users.findIndex(u => u.id === req.params.id);
    if (index === -1) {
        return res.status(404).json({ error: "Пользователь не найден" });
    }
    
    users.splice(index, 1);
    res.status(204).send();
});

// ============= МАРШРУТЫ ДЛЯ ТОВАРОВ =============

// Создать товар (только seller и admin)
app.post('/api/products', authMiddleware, roleMiddleware(['seller', 'admin']), (req, res) => {
    const { title, category, description, price } = req.body;

    if (!title || !category || !description || !price) {
        return res.status(400).json({ error: "Все поля обязательны" });
    }

    const newProduct = {
        id: nanoid(6),
        title: title.trim(),
        category: category.trim(),
        description: description.trim(),
        price: Number(price)
    };

    products.push(newProduct);
    res.status(201).json(newProduct);
});

// Получить все товары (доступно всем авторизованным - user, seller, admin)
app.get('/api/products', authMiddleware, (req, res) => {
    res.json(products);
});

// Получить товар по ID (доступно всем авторизованным)
app.get('/api/products/:id', authMiddleware, (req, res) => {
    const product = findProductOr404(req.params.id, res);
    if (!product) return;
    res.json(product);
});

// Обновить товар (только seller и admin)
app.put('/api/products/:id', authMiddleware, roleMiddleware(['seller', 'admin']), (req, res) => {
    const product = findProductOr404(req.params.id, res);
    if (!product) return;

    const { title, category, description, price } = req.body;

    if (title) product.title = title.trim();
    if (category) product.category = category.trim();
    if (description) product.description = description.trim();
    if (price) product.price = Number(price);

    res.json(product);
});

// Удалить товар (только admin)
app.delete('/api/products/:id', authMiddleware, roleMiddleware(['admin']), (req, res) => {
    const index = products.findIndex(p => p.id === req.params.id);
    if (index === -1) {
        return res.status(404).json({ error: "Товар не найден" });
    }
    
    products.splice(index, 1);
    res.status(204).send();
});

// ============= ТЕСТОВЫЕ АККАУНТЫ =============
(async () => {
    if (users.length === 0) {
        console.log('🔄 Создание тестовых аккаунтов...');
        
        const userPassword = await bcrypt.hash('123456', 10);
        users.push({
            id: nanoid(6),
            email: 'user@test.ru',
            first_name: 'Обычный',
            last_name: 'Пользователь',
            hashedPassword: userPassword,
            role: 'user'
        });

        const sellerPassword = await bcrypt.hash('123456', 10);
        users.push({
            id: nanoid(6),
            email: 'seller@test.ru',
            first_name: 'Тестовый',
            last_name: 'Продавец',
            hashedPassword: sellerPassword,
            role: 'seller'
        });

        const adminPassword = await bcrypt.hash('123456', 10);
        users.push({
            id: nanoid(6),
            email: 'admin@test.ru',
            first_name: 'Главный',
            last_name: 'Админ',
            hashedPassword: adminPassword,
            role: 'admin'
        });

        console.log('✅ Тестовые аккаунты созданы:');
        console.log('   👤 user@test.ru / 123456 (обычный пользователь)');
        console.log('   👤 seller@test.ru / 123456 (продавец)');
        console.log('   👤 admin@test.ru / 123456 (администратор)');
    }
})();

// 404 для остальных маршрутов
app.use((req, res) => {
    res.status(404).json({ error: "Маршрут не найден" });
});

// Запуск сервера
app.listen(port, () => {
    console.log(`=================================`);
    console.log(`🚀 Сервер KR-2 запущен на http://localhost:${port}`);
    console.log(`=================================`);
    console.log(`📋 Роли и доступ:`);
    console.log(`   👤 Гость: регистрация, вход`);
    console.log(`   👤 Пользователь: просмотр товаров, профиль`);
    console.log(`   👤 Продавец: + создание и редактирование товаров`);
    console.log(`   👤 Админ: + управление пользователями, удаление товаров`);
    console.log(`=================================`);
});