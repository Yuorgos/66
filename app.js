import express from "express";
import session from "express-session";
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import cookieParser from "cookie-parser";
import path from "path";
import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config();

// 🔹 Підключення до MongoDB Atlas
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("✅ Підключено до MongoDB Atlas"))
  .catch((err) => console.error("❌ Помилка підключення до MongoDB:", err));

const app = express();
const PORT = process.env.PORT || 3000;
const __dirname = path.resolve();

// 🔹 Налаштування шаблонів і middleware
app.set("view engine", "pug");
app.set("views", path.join(__dirname, "views"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, "public")));

// 🔹 Middleware для теми
app.use((req, res, next) => {
  res.locals.theme = req.cookies.theme || "light";
  next();
});

// 🔹 Сесії
app.use(
  session({
    secret: process.env.SESSION_SECRET || "superSecretSessionKey",
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, secure: false, maxAge: 1000 * 60 * 60 },
  })
);

// 🔹 Passport (аутентифікація)
app.use(passport.initialize());
app.use(passport.session());

// 🔹 Модель користувача
const userSchema = new mongoose.Schema({
  username: String,
  password: String,
});
const User = mongoose.model("User", userSchema);

// 🔹 Стратегія Passport
passport.use(
  new LocalStrategy(async (username, password, done) => {
    try {
      const user = await User.findOne({ username, password });
      if (!user) {
        return done(null, false, { message: "Невірне ім’я користувача або пароль" });
      }
      return done(null, user);
    } catch (err) {
      return done(err);
    }
  })
);

passport.serializeUser((user, done) => done(null, user.id));
passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (err) {
    done(err);
  }
});

// 🔹 Головна сторінка
app.get("/", (req, res) => {
  res.render("index", { user: req.user });
});

// 🔹 Зміна теми
app.post("/set-theme", (req, res) => {
  const { theme } = req.body;
  res.cookie("theme", theme, { maxAge: 7 * 24 * 3600000 });
  res.redirect(req.get("referer") || "/");
});

// 🔹 Реєстрація (через форму)
app.get("/register", (req, res) => res.render("register"));
app.post("/register", async (req, res) => {
  const { username, password } = req.body;
  const existingUser = await User.findOne({ username });
  if (existingUser) {
    return res.status(400).send("Користувач уже існує");
  }
  const newUser = new User({ username, password });
  await newUser.save();
  res.redirect("/login");
});

// 🔹 Логін
app.get("/login", (req, res) => {
  res.render("login", { query: req.query });
});
app.post(
  "/login",
  passport.authenticate("local", {
    successRedirect: "/dashboard",
    failureRedirect: "/login?error=true",
  })
);

// 🔹 Вихід
app.get("/logout", (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    res.redirect("/");
  });
});

// ===================================================================
// ✅ API-версія маршруту для реєстрації (Thunder Client)
// ===================================================================
app.post("/api/register", async (req, res) => {
  try {
    const { username, password } = req.body;

    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(400).json({ message: "Користувач уже існує" });
    }

    const newUser = new User({ username, password });
    await newUser.save();

    res.status(201).json({ message: "User registered successfully" });
  } catch (error) {
    console.error("Помилка при реєстрації:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// ===================================================================
// 🔹 Middleware для захисту приватних сторінок
// ===================================================================
function ensureAuthenticated(req, res, next) {
  if (req.isAuthenticated()) return next();
  res.status(401).send("Неавторизовано. Увійдіть у систему.");
}

// 🔹 Приватна сторінка
app.get("/dashboard", ensureAuthenticated, (req, res) => {
  res.render("dashboard", { user: req.user });
});

// ===================================================================
// 🔹 CRUD API для MongoDB (ДЗ 66.1)
// ===================================================================

// ✅ GET — Отримати користувачів
app.get("/api/users", async (req, res) => {
  try {
    const filter = req.query.filter ? JSON.parse(req.query.filter) : {};
    const projection = req.query.projection ? JSON.parse(req.query.projection) : {};
    const users = await User.find(filter, projection);
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ✅ POST — Додати користувача / користувачів
app.post("/api/users", async (req, res) => {
  try {
    const data = req.body;
    if (Array.isArray(data)) {
      const result = await User.insertMany(data);
      res.json({ message: "✅ Користувачів додано", count: result.length });
    } else {
      const user = new User(data);
      await user.save();
      res.json({ message: "✅ Користувача додано", id: user._id });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ✅ PATCH — Оновити одного користувача
app.patch("/api/users/updateOne", async (req, res) => {
  try {
    const { filter, update } = req.body;
    const result = await User.updateOne(filter, { $set: update });
    res.json({ message: "✅ Оновлено 1 документ", modifiedCount: result.modifiedCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ✅ PATCH — Оновити кілька користувачів
app.patch("/api/users/updateMany", async (req, res) => {
  try {
    const { filter, update } = req.body;
    const result = await User.updateMany(filter, { $set: update });
    res.json({ message: "✅ Оновлено кілька документів", modifiedCount: result.modifiedCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ✅ PUT — Повна заміна користувача
app.put("/api/users/replaceOne", async (req, res) => {
  try {
    const { filter, replacement } = req.body;
    const result = await User.replaceOne(filter, replacement);
    res.json({ message: "✅ Документ замінено", modifiedCount: result.modifiedCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ✅ DELETE — Видалити одного користувача
app.delete("/api/users/deleteOne", async (req, res) => {
  try {
    const { filter } = req.body;
    const result = await User.deleteOne(filter);
    res.json({ message: "🗑️ Видалено 1 документ", deletedCount: result.deletedCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ✅ DELETE — Видалити кількох користувачів
app.delete("/api/users/deleteMany", async (req, res) => {
  try {
    const { filter } = req.body;
    const result = await User.deleteMany(filter);
    res.json({ message: "🗑️ Видалено кілька документів", deletedCount: result.deletedCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===================================================================
// 🔹 Запуск сервера
// ===================================================================
app.listen(PORT, () => console.log(`✅ Сервер запущено на порту ${PORT}`));
