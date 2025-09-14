const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { getFarmerLedger, addLedgerEntry, deleteLedgerEntry } = require('../controllers/ledgerController');

// Get ledger entries for a farmer
router.get('/farmer/:farmerId', protect, getFarmerLedger);

// Add a new ledger entry
router.post('/', protect, addLedgerEntry);

// Delete a ledger entry
router.delete('/:entryId', protect, deleteLedgerEntry);

module.exports = router;
