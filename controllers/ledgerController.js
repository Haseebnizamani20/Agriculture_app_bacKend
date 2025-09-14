const Ledger = require('../models/Ledger');
const Farmer = require('../models/Farmer');

const getFarmerLedger = async (req, res) => {
  try {
    const { farmerId } = req.params;
    const ledger = await Ledger.find({ farmerId })
      .sort({ date: -1 });
    res.json(ledger);
  } catch (error) {
    res.status(500).json({ error: 'Error fetching ledger' });
  }
};

// Add a new ledger entry
const addLedgerEntry = async (req, res) => {
  try {
    const { farmerId, transactionType, amount, description } = req.body;

    // Get previous balance
    const lastEntry = await Ledger.findOne({ farmerId })
      .sort({ date: -1 });
    
    const previousBalance = lastEntry ? lastEntry.balanceAfterTransaction : 0;
    
    // Calculate new balance
    let balanceAfterTransaction = previousBalance;
    if (transactionType === 'advance' || transactionType === 'deposit') {
      balanceAfterTransaction += amount;
    } else if (transactionType === 'expense') {
      balanceAfterTransaction -= amount;
    }

    const ledgerEntry = new Ledger({
      farmerId,
      transactionType,
      amount,
      description,
      balanceAfterTransaction
    });

    await ledgerEntry.save();
    res.status(201).json(ledgerEntry);
  } catch (error) {
    res.status(500).json({ error: 'Error adding ledger entry' });
  }
};

// Delete a ledger entry
const deleteLedgerEntry = async (req, res) => {
  try {
    const { entryId } = req.params;
    await Ledger.findByIdAndDelete(entryId);
    
    // Recalculate balances for all subsequent entries
    const entry = await Ledger.findById(entryId);
    if (entry) {
      const subsequentEntries = await Ledger.find({
        farmerId: entry.farmerId,
        date: { $gt: entry.date }
      }).sort({ date: 1 });

      let currentBalance = entry.balanceAfterTransaction;
      for (const entry of subsequentEntries) {
        if (entry.transactionType === 'advance' || entry.transactionType === 'deposit') {
          currentBalance += entry.amount;
        } else if (entry.transactionType === 'expense') {
          currentBalance -= entry.amount;
        }
        entry.balanceAfterTransaction = currentBalance;
        await entry.save();
      }
    }

    res.json({ message: 'Entry deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Error deleting ledger entry' });
  }
};

module.exports = {
  getFarmerLedger,
  addLedgerEntry,
  deleteLedgerEntry
};
