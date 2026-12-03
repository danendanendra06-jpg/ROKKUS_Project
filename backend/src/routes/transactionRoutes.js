const express = require('express');
const router = express.Router();
const { getAllTransactions, createTransaction } = require('../controllers/transactionController');
const { authenticateToken, authorizeRoles } = require('../middlewares/authMiddleware');
const validate = require('../middlewares/validateMiddleware');
const { createTransactionSchema } = require('../validations/schemas');

router.get(
  '/',
  authenticateToken,
  authorizeRoles('pemilik', 'manajer'),
  getAllTransactions
);

router.post(
  '/',
  authenticateToken,
  authorizeRoles('pemilik'),
  validate(createTransactionSchema),
  createTransaction
);

module.exports = router;