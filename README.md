# 🧩 ДЗ 66.1 — Інтеграція MongoDB Atlas та реалізація CRUD

## 🚀 Опис проєкту
Цей проєкт — Express-сервер із підключенням до **MongoDB Atlas**, підтримкою **автентифікації через Passport** і реалізацією **CRUD-операцій** над колекцією користувачів.

---

## 🛠 Технології
- Node.js + Express
- MongoDB Atlas + Mongoose
- Passport.js (Local Strategy)
- Pug (шаблонізатор)
- Session + Cookie Parser

---

## ⚙️ Запуск проєкту

1. Клонувати або розпакувати репозиторій  https://github.com/Yuorgos/66.git
2. Встановити залежності:
   ```bash
   npm install



Тестування через Thunder Client

1.Відкрити вкладку Thunder Client у VSCode
2.Створити запит, наприклад:
   GET http://localhost:3000/api/users
   POST http://localhost:3000/api/users
   json:
   { "username": "test", "password": "12345" }
3.Перевірити відповіді сервера (JSON, статус 200 / 201)