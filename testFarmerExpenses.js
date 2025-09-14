const mongoose = require('mongoose');
require('dotenv').config();

// Import models
const FarmerExpense = require('./models/FarmerExpense');
const Expense = require('./models/Expense');

async function testFarmerExpenses() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('✅ Connected to MongoDB');

    // Check all farmer expenses
    const allFarmerExpenses = await FarmerExpense.find({}).populate('farmerId', 'name').populate('cropId', 'name');
    console.log('\n📊 All Farmer Expenses:', allFarmerExpenses.length);
    
    allFarmerExpenses.forEach((expense, index) => {
      console.log(`${index + 1}. ${expense.farmerId?.name || 'Unknown'} - Rs.${expense.amount} - ${expense.type} - Crop: ${expense.cropId?.name || 'No Crop'}`);
    });

    // Check crop-specific farmer expenses
    const cropSpecificExpenses = await FarmerExpense.find({ type: 'crop_specific' }).populate('farmerId', 'name').populate('cropId', 'name');
    console.log('\n🌾 Crop-Specific Farmer Expenses:', cropSpecificExpenses.length);
    
    cropSpecificExpenses.forEach((expense, index) => {
      console.log(`${index + 1}. ${expense.farmerId?.name || 'Unknown'} - Rs.${expense.amount} - Crop: ${expense.cropId?.name || 'No Crop'} - Category: ${expense.category}`);
    });

    // Check regular expenses
    const regularExpenses = await Expense.find({}).populate('cropId', 'name');
    console.log('\n💰 Regular Crop Expenses:', regularExpenses.length);
    
    regularExpenses.slice(0, 5).forEach((expense, index) => {
      console.log(`${index + 1}. ${expense.title} - Rs.${expense.amount} - Crop: ${expense.cropId?.name || 'No Crop'}`);
    });

    // Test the expense retrieval function for a specific crop
    if (cropSpecificExpenses.length > 0) {
      const testCropId = cropSpecificExpenses[0].cropId?._id;
      if (testCropId) {
        console.log('\n🔍 Testing expense retrieval for crop:', testCropId);
        
        const cropExpenses = await Expense.find({ cropId: testCropId });
        const farmerExpenses = await FarmerExpense.find({ cropId: testCropId, type: 'crop_specific' });
        
        console.log('Regular crop expenses found:', cropExpenses.length);
        console.log('Farmer crop expenses found:', farmerExpenses.length);
      }
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\n✅ Disconnected from MongoDB');
  }
}

testFarmerExpenses();