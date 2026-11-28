const assert = require("node:assert/strict");
const { after, test } = require("node:test");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");

process.env.JWT_SECRET = "test-only-secret-with-more-than-32-bytes";
process.env.FRONTEND_URL = "http://localhost:3001";
process.env.NODE_ENV = "test";

const app = require("../src/app");
const User = require("../src/models/user_model");
const Expense = require("../src/models/expense_model");

const originalUserMethods = {
  findOne: User.findOne,
  findById: User.findById,
  create: User.create,
};
const originalExpenseMethods = {
  find: Expense.find,
  findOne: Expense.findOne,
  create: Expense.create,
  aggregate: Expense.aggregate,
};

after(() => {
  Object.assign(User, originalUserMethods);
  Object.assign(Expense, originalExpenseMethods);
});

test("keeps historical expenses valid while requiring owners for new records", async () => {
  const legacyExpense = Expense.hydrate({
    _id: new mongoose.Types.ObjectId(),
    title: "Historical expense",
    amount: 10,
    category: "Food",
  });
  await assert.doesNotReject(() => legacyExpense.validate());

  const unownedExpense = new Expense({
    title: "Unowned expense",
    amount: 10,
    category: "Food",
  });
  await assert.rejects(unownedExpense.validate(), (error) =>
    Boolean(error.errors.userId)
  );
});

test("authenticates users and scopes expense operations to their account", async (t) => {
  const userId = new mongoose.Types.ObjectId();
  const user = {
    _id: userId,
    name: "Test User",
    email: "test@example.com",
    tokenVersion: 0,
    comparePassword: async (password) => password === "password123",
    save: async function () {
      return this;
    },
  };
  let createdExpense;
  let queriedExpenses;
  let queriedExpense;
  let aggregatePipeline;

  User.findOne = () => ({
    select: async () => user,
    then: (resolve, reject) => Promise.resolve(null).then(resolve, reject),
  });
  User.findById = () => ({
    select: async () => user,
  });
  User.create = async (newUser) => {
    assert.equal(newUser.email, user.email);
    return user;
  };

  Expense.find = (filter) => {
    queriedExpenses = filter;
    return { sort: async () => [] };
  };
  Expense.findOne = async (filter) => {
    queriedExpense = filter;
    return null;
  };
  Expense.create = async (expense) => {
    createdExpense = expense;
    return { ...expense, _id: new mongoose.Types.ObjectId() };
  };
  Expense.aggregate = async (pipeline) => {
    aggregatePipeline = pipeline;
    return [];
  };

  const server = app.listen(0);
  t.after(
    () =>
      new Promise((resolve) => {
        server.close(resolve);
        server.closeAllConnections();
      })
  );
  await new Promise((resolve) => server.once("listening", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const request = (path, options = {}) =>
    fetch(`${baseUrl}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(options.headers || {}),
      },
    });
  const frontendHeaders = { Origin: process.env.FRONTEND_URL };
  const cookieFrom = (response) => {
    const cookie = response.headers.get("set-cookie");
    assert.ok(cookie && cookie.includes("HttpOnly"));
    return cookie.match(/auth_token=([^;]+)/)[1];
  };
  const withNodeEnv = async (nodeEnv, operation) => {
    const originalNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = nodeEnv;
    try {
      return await operation();
    } finally {
      process.env.NODE_ENV = originalNodeEnv;
    }
  };

  const unauthenticated = await request("/api/expenses");
  assert.equal(unauthenticated.status, 401);

  const preflight = await request("/api/auth/login", {
    method: "OPTIONS",
    headers: {
      Origin: process.env.FRONTEND_URL,
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "content-type",
    },
  });
  assert.equal(preflight.status, 204);
  assert.equal(
    preflight.headers.get("access-control-allow-origin"),
    process.env.FRONTEND_URL
  );
  assert.equal(preflight.headers.get("access-control-allow-credentials"), "true");

  const crossOrigin = await request("/api/auth/register", {
    method: "POST",
    headers: { Origin: "https://attacker.example", "Content-Type": "application/json" },
    body: JSON.stringify({
      name: user.name,
      email: user.email,
      password: "password123",
    }),
  });
  assert.equal(crossOrigin.status, 403);
  assert.equal(crossOrigin.headers.get("access-control-allow-origin"), null);

  const injection = await request("/api/auth/register", {
    method: "POST",
    headers: frontendHeaders,
    body: JSON.stringify({
      name: user.name,
      email: user.email,
      password: "password123",
      $where: "true",
    }),
  });
  assert.equal(injection.status, 400);

  const registration = await withNodeEnv("production", () =>
    request("/api/auth/register", {
      method: "POST",
      headers: frontendHeaders,
      body: JSON.stringify({
        name: user.name,
        email: user.email,
        password: "password123",
      }),
    })
  );
  assert.equal(registration.status, 201);
  assert.match(registration.headers.get("set-cookie"), /SameSite=None/i);
  assert.match(registration.headers.get("set-cookie"), /Secure/i);
  assert.match(registration.headers.get("set-cookie"), /Path=\//i);
  const registrationBody = await registration.json();
  assert.equal("password" in registrationBody.data, false);
  const registrationCookie = cookieFrom(registration);

  const me = await request("/api/auth/me", {
    headers: { Cookie: `auth_token=${registrationCookie}` },
  });
  assert.equal(me.status, 200);

  const login = await withNodeEnv("production", () =>
    request("/api/auth/login", {
      method: "POST",
      headers: frontendHeaders,
      body: JSON.stringify({ email: user.email, password: "password123" }),
    })
  );
  assert.equal(login.status, 200);
  assert.match(login.headers.get("set-cookie"), /SameSite=None/i);
  assert.match(login.headers.get("set-cookie"), /Secure/i);
  assert.match(login.headers.get("set-cookie"), /Path=\//i);
  const loginCookie = cookieFrom(login);
  const authHeaders = {
    ...frontendHeaders,
    Cookie: `auth_token=${loginCookie}`,
  };
  const anotherUsersId = new mongoose.Types.ObjectId();

  const massAssignment = await request("/api/expenses", {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({
      title: "Lunch",
      amount: 12,
      category: "Food",
      userId: String(anotherUsersId),
    }),
  });
  assert.equal(massAssignment.status, 400);

  const create = await request("/api/expenses", {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({
      title: "Lunch",
      amount: 12,
      category: "Food",
    }),
  });
  assert.equal(create.status, 201);
  assert.equal(String(createdExpense.userId), String(userId));

  const list = await request(
    "/api/expenses?category=Food&minAmount=2&maxAmount=25",
    { headers: { Cookie: `auth_token=${loginCookie}` } }
  );
  assert.equal(list.status, 200);
  assert.equal(String(queriedExpenses.userId), String(userId));
  assert.equal(queriedExpenses.category, "Food");
  assert.deepEqual(queriedExpenses.amount, { $gte: 2, $lte: 25 });

  const byId = await request(`/api/expenses/${anotherUsersId}`, {
    headers: { Cookie: `auth_token=${loginCookie}` },
  });
  assert.equal(byId.status, 404);
  assert.equal(String(queriedExpense.userId), String(userId));

  const summary = await request("/api/expenses/summary", {
    headers: { Cookie: `auth_token=${loginCookie}` },
  });
  assert.equal(summary.status, 200);
  assert.equal(String(aggregatePipeline[0].$match.userId), String(userId));

  const monthlySummary = await request("/api/expenses/monthly-summary?month=1", {
    headers: { Cookie: `auth_token=${loginCookie}` },
  });
  assert.equal(monthlySummary.status, 200);
  assert.equal(String(aggregatePipeline[0].$match.userId), String(userId));

  const update = await request(`/api/expenses/${anotherUsersId}`, {
    method: "PUT",
    headers: authHeaders,
    body: JSON.stringify({ title: "Not mine" }),
  });
  assert.equal(update.status, 404);
  assert.equal(String(queriedExpense.userId), String(userId));

  const updateMassAssignment = await request(`/api/expenses/${anotherUsersId}`, {
    method: "PUT",
    headers: authHeaders,
    body: JSON.stringify({ title: "Not mine", userId: String(userId) }),
  });
  assert.equal(updateMassAssignment.status, 400);

  const remove = await request(`/api/expenses/${anotherUsersId}`, {
    method: "DELETE",
    headers: authHeaders,
  });
  assert.equal(remove.status, 404);
  assert.equal(String(queriedExpense.userId), String(userId));

  const logout = await withNodeEnv("production", () =>
    request("/api/auth/logout", {
      method: "POST",
      headers: authHeaders,
    })
  );
  assert.equal(logout.status, 200);
  assert.match(logout.headers.get("set-cookie"), /SameSite=None/i);
  assert.match(logout.headers.get("set-cookie"), /Secure/i);
  assert.match(logout.headers.get("set-cookie"), /Path=\//i);
  user.tokenVersion += 1;

  const invalidatedSession = await request("/api/auth/me", {
    headers: { Cookie: `auth_token=${loginCookie}` },
  });
  assert.equal(invalidatedSession.status, 401);

  const expiredCookie = jwt.sign(
    { userId: String(userId), tokenVersion: user.tokenVersion },
    process.env.JWT_SECRET,
    { expiresIn: -1 }
  );
  const expiredSession = await request("/api/auth/me", {
    headers: { Cookie: `auth_token=${expiredCookie}` },
  });
  assert.equal(expiredSession.status, 401);
});
