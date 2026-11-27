const express = require("express");

const router = express.Router();

const {
  create_expense,
  get_expenses,
  get_expense_by_id,
  update_expense,
  delete_expense,
  expense_summary,
  get_monthly_summary,
} = require("./../controllers/expense_controller");

router.post("/", create_expense);
router.get("/", get_expenses);
router.get("/summary", expense_summary);
router.get("/monthly-summary", get_monthly_summary);
router.get("/:id", get_expense_by_id);
router.put("/:id", update_expense);
router.delete("/:id", delete_expense);
module.exports = router;
