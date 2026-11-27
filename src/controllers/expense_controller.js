const mongoose = require("mongoose");
const Expense = require("../models/expense_model");

// Allowed schema fields for update (prevents unknown-field updates)
const ALLOWED_UPDATE_FIELDS = ["title", "amount", "category", "notes", "date"];
const ALLOWED_CREATE_FIELDS = ["title", "amount", "category", "notes", "date"];

// Allowed categories — mirrors the model enum exactly
const ALLOWED_CATEGORIES = [
  "Food",
  "Travel",
  "Shopping",
  "Bills",
  "Entertainment",
  "Others",
];

// ---------------------------------------------------------------------------
// Helper: validate a MongoDB ObjectId and reply 400 if invalid
// ---------------------------------------------------------------------------
const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);
const isValidDate = (date) =>
  (typeof date === "string" || typeof date === "number") &&
  !Number.isNaN(new Date(date).getTime());

// ---------------------------------------------------------------------------
// POST /api/expenses
// ---------------------------------------------------------------------------
const create_expense = async (req, res) => {
  try {
    if (
      !req.body ||
      typeof req.body !== "object" ||
      Array.isArray(req.body) ||
      Object.keys(req.body).some((field) => !ALLOWED_CREATE_FIELDS.includes(field))
    ) {
      return res.status(400).json({
        success: false,
        message: "Request contains invalid fields",
      });
    }

    const { title, amount, category, notes, date } = req.body;

    // Validate required fields
    if (typeof title !== "string" || title.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Title is required",
      });
    }

    if (
      (typeof amount !== "number" && typeof amount !== "string") ||
      amount === ""
    ) {
      return res.status(400).json({
        success: false,
        message: "Amount is required",
      });
    }

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Amount must be a positive number",
      });
    }

    if (typeof category !== "string" || category.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Category is required",
      });
    }

    if (!ALLOWED_CATEGORIES.includes(category)) {
      return res.status(400).json({
        success: false,
        message: `Invalid category. Allowed values: ${ALLOWED_CATEGORIES.join(", ")}`,
      });
    }

    if (notes !== undefined && typeof notes !== "string") {
      return res.status(400).json({
        success: false,
        message: "Notes must be a string",
      });
    }
    if (date !== undefined && !isValidDate(date)) {
      return res.status(400).json({
        success: false,
        message: "Date must be valid",
      });
    }

    const expense = await Expense.create({
      userId: req.user._id, // ← scoped to the authenticated user
      title: title.trim(),
      amount: parsedAmount,
      category,
      ...(notes !== undefined && { notes }),
      ...(date !== undefined && { date }),
    });

    return res.status(201).json({
      success: true,
      message: "Expense created successfully",
      data: expense,
    });
  } catch (error) {
    if (error.name === "ValidationError" || error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Please provide valid expense details",
      });
    }

    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred. Please try again later.",
    });
  }
};

// ---------------------------------------------------------------------------
// GET /api/expenses
// Supports: ?category=  ?minAmount=  ?maxAmount=
// ---------------------------------------------------------------------------
const get_expenses = async (req, res) => {
  try {
    const { category, minAmount, maxAmount } = req.query;

    // Always scope to the authenticated user
    const filter = { userId: req.user._id };

    // --- Category filter ---
    if (category !== undefined) {
      if (typeof category !== "string" || category.trim() === "") {
        return res.status(400).json({
          success: false,
          message: "category filter cannot be empty",
        });
      }
      if (!ALLOWED_CATEGORIES.includes(category)) {
        return res.status(400).json({
          success: false,
          message: `Invalid category. Allowed values: ${ALLOWED_CATEGORIES.join(", ")}`,
        });
      }
      filter.category = category;
    }

    // --- Amount filter validation helpers ---
    const hasMin = minAmount !== undefined;
    const hasMax = maxAmount !== undefined;

    if (hasMin) {
      if (typeof minAmount !== "string" || minAmount.trim() === "") {
        return res.status(400).json({
          success: false,
          message: "minAmount cannot be empty",
        });
      }
      const min = Number(minAmount);
      if (!Number.isFinite(min)) {
        return res.status(400).json({
          success: false,
          message: "minAmount must be a valid number",
        });
      }
      if (min < 0) {
        return res.status(400).json({
          success: false,
          message: "minAmount cannot be negative",
        });
      }
      filter.amount = { ...filter.amount, $gte: min };
    }

    if (hasMax) {
      if (typeof maxAmount !== "string" || maxAmount.trim() === "") {
        return res.status(400).json({
          success: false,
          message: "maxAmount cannot be empty",
        });
      }
      const max = Number(maxAmount);
      if (!Number.isFinite(max)) {
        return res.status(400).json({
          success: false,
          message: "maxAmount must be a valid number",
        });
      }
      if (max < 0) {
        return res.status(400).json({
          success: false,
          message: "maxAmount cannot be negative",
        });
      }
      filter.amount = { ...filter.amount, $lte: max };
    }

    // --- Cross-param validation: minAmount must not exceed maxAmount ---
    if (hasMin && hasMax) {
      const min = Number(minAmount);
      const max = Number(maxAmount);
      if (min > max) {
        return res.status(400).json({
          success: false,
          message: "minAmount cannot be greater than maxAmount",
        });
      }
    }

    const expenses = await Expense.find(filter).sort({ date: -1 });

    return res.status(200).json({
      success: true,
      count: expenses.length,
      data: expenses,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred. Please try again later.",
    });
  }
};

// ---------------------------------------------------------------------------
// GET /api/expenses/:id
// ---------------------------------------------------------------------------
const get_expense_by_id = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid expense ID format",
      });
    }

    // findOne scopes by both _id AND userId — prevents cross-user access
    const expense = await Expense.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!expense) {
      return res.status(404).json({
        success: false,
        message: "Expense not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: expense,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred. Please try again later.",
    });
  }
};

// ---------------------------------------------------------------------------
// PUT /api/expenses/:id
// ---------------------------------------------------------------------------
const update_expense = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid expense ID format",
      });
    }

    const body = req.body;

    // Reject empty update body
    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      Object.keys(body).length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Request body cannot be empty",
      });
    }

    // Reject unknown fields
    const unknownFields = Object.keys(body).filter(
      (key) => !ALLOWED_UPDATE_FIELDS.includes(key)
    );
    if (unknownFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Unknown field(s): ${unknownFields.join(", ")}. Allowed fields: ${ALLOWED_UPDATE_FIELDS.join(", ")}`,
      });
    }

    // Validate fields if present
    if (body.title !== undefined) {
      if (typeof body.title !== "string" || body.title.trim() === "") {
        return res.status(400).json({
          success: false,
          message: "Title cannot be empty",
        });
      }
    }

    if (body.amount !== undefined) {
      if (typeof body.amount !== "number" && typeof body.amount !== "string") {
        return res.status(400).json({
          success: false,
          message: "Amount must be a positive number",
        });
      }
      const parsedAmount = Number(body.amount);
      if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
        return res.status(400).json({
          success: false,
          message: "Amount must be a positive number",
        });
      }
    }

    if (body.category !== undefined) {
      if (
        typeof body.category !== "string" ||
        !ALLOWED_CATEGORIES.includes(body.category)
      ) {
        return res.status(400).json({
          success: false,
          message: `Invalid category. Allowed values: ${ALLOWED_CATEGORIES.join(", ")}`,
        });
      }
    }

    if (body.notes !== undefined && typeof body.notes !== "string") {
      return res.status(400).json({
        success: false,
        message: "Notes must be a string",
      });
    }

    if (body.date !== undefined && !isValidDate(body.date)) {
      return res.status(400).json({
        success: false,
        message: "Date must be valid",
      });
    }

    // findOne scopes by both _id AND userId — prevents cross-user access
    const expense = await Expense.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!expense) {
      return res.status(404).json({
        success: false,
        message: "Expense not found",
      });
    }

    if (body.title !== undefined) expense.title = body.title.trim();
    if (body.amount !== undefined) expense.amount = Number(body.amount);
    if (body.category !== undefined) expense.category = body.category;
    if (body.notes !== undefined) expense.notes = body.notes;
    if (body.date !== undefined) expense.date = body.date;

    await expense.save();

    return res.status(200).json({
      success: true,
      message: "Expense updated successfully",
      data: expense,
    });
  } catch (error) {
    if (error.name === "ValidationError" || error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Please provide valid expense details",
      });
    }

    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred. Please try again later.",
    });
  }
};

// ---------------------------------------------------------------------------
// DELETE /api/expenses/:id
// ---------------------------------------------------------------------------
const delete_expense = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid expense ID format",
      });
    }

    // findOne scopes by both _id AND userId — prevents cross-user access
    const expense = await Expense.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!expense) {
      return res.status(404).json({
        success: false,
        message: "Expense not found",
      });
    }

    await expense.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Expense deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred. Please try again later.",
    });
  }
};

// ---------------------------------------------------------------------------
// GET /api/expenses/summary
// ---------------------------------------------------------------------------
const expense_summary = async (req, res) => {
  try {
    const summary = await Expense.aggregate([
      {
        // Scope aggregation to the authenticated user's expenses only
        $match: { userId: req.user._id },
      },
      {
        $group: {
          _id: null,
          total_expenses: { $sum: "$amount" },
          expense_count: { $sum: 1 },
        },
      },
    ]);

    const result = summary[0] || {
      total_expenses: 0,
      expense_count: 0,
    };

    return res.status(200).json({
      success: true,
      total_expenses: result.total_expenses,
      expense_count: result.expense_count,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred. Please try again later.",
    });
  }
};

// ---------------------------------------------------------------------------
// GET /api/expenses/monthly-summary?month=
// ---------------------------------------------------------------------------
const get_monthly_summary = async (req, res) => {
  try {
    const { month: monthParam } = req.query;

    if (monthParam === undefined || String(monthParam).trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid month (1-12)",
      });
    }

    const month = Number(monthParam);

    if (!Number.isInteger(month) || month < 1 || month > 12) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid month (1-12)",
      });
    }

    const year = new Date().getFullYear();

    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 1);

    const summary = await Expense.aggregate([
      {
        $match: {
          userId: req.user._id, // ← scoped to the authenticated user
          date: {
            $gte: startDate,
            $lt: endDate,
          },
        },
      },
      {
        $group: {
          _id: null,
          total_expenses: { $sum: "$amount" },
          expense_count: { $sum: 1 },
        },
      },
    ]);

    const result = summary[0] || {
      total_expenses: 0,
      expense_count: 0,
    };

    return res.status(200).json({
      success: true,
      month,
      year,
      total_expenses: result.total_expenses,
      expense_count: result.expense_count,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred. Please try again later.",
    });
  }
};

module.exports = {
  create_expense,
  get_expenses,
  get_expense_by_id,
  update_expense,
  delete_expense,
  expense_summary,
  get_monthly_summary,
};
