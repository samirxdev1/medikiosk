require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../src/config/db');

// Explicitly require models to ensure all defined schemas are registered
require('../src/models/Patient');
require('../src/models/Visit');
require('../src/models/Conversation');
require('../src/models/Document');
require('../src/models/Summary');
require('../src/models/Physician');
require('../src/models/User');

const { seedDemoPhysicianAccount } = require('../src/controllers/physicianController');

/**
  Safely mask database credentials from URI string for logging.
 */
function getMaskedUri(uri) {
  if (!uri) return 'N/A';
  try {
    return uri.replace(/\/\/(.*?)@/, '//<credentials>@');
  } catch (err) {
    return 'MASKED_URI';
  }
}

async function run() {
  const isConfirm = process.argv.includes('--confirm');
  const rawUri = process.env.MONGODB_URI || '';
  const maskedUri = getMaskedUri(rawUri);

  console.log('====================================================');
  console.log('        MEDIKIOSK DATABASE CLEAR & RESET SCRIPT     ');
  console.log('====================================================');
  console.log(` Target Database URI : ${maskedUri}`);
  console.log(` Mode                : ${isConfirm ? '🚨 EXECUTE DELETE (--confirm)' : '🔍 DRY-RUN (No changes will be made)'}`);
  console.log('====================================================\n');

  try {
    // 1. Connect using existing connection logic
    await connectDB();
    console.log(` Connected Host  : ${mongoose.connection.host}`);
    console.log(` Database Name   : ${mongoose.connection.name}\n`);

    // 2. Discover all existing and registered collections
    const dbCollections = (await mongoose.connection.db.listCollections().toArray()).map(c => c.name);
    const modelCollections = Object.keys(mongoose.models).map(m => mongoose.models[m].collection.name);
    const allCollectionNames = Array.from(new Set([...dbCollections, ...modelCollections])).sort();

    console.log(`Found ${allCollectionNames.length} collection(s) to inspect:`);
    allCollectionNames.forEach((name, i) => console.log(`  ${i + 1}. ${name}`));
    console.log('\n----------------------------------------------------');

    let totalDocsDeleted = 0;
    let collectionsClearedCount = 0;

    // 3. Process each collection safely
    for (const collName of allCollectionNames) {
      try {
        const collection = mongoose.connection.db.collection(collName);
        const docCount = await collection.countDocuments().catch(() => 0);

        if (!isConfirm) {
          console.log(`[DRY-RUN] ${collName}: ${docCount} documents currently stored`);
        } else {
          const deleteResult = await collection.deleteMany({});
          console.log(`[CLEAR] ${collName}: ${deleteResult.deletedCount} documents deleted (was ${docCount})`);
          totalDocsDeleted += deleteResult.deletedCount;
          collectionsClearedCount++;
        }
      } catch (err) {
        console.error(`❌ Error processing collection "${collName}":`, err.message);
      }
    }

    console.log('----------------------------------------------------');

    // 4. Print Summary & Handle Re-seeding
    if (!isConfirm) {
      console.log('\n🔍 [DRY-RUN SUMMARY]');
      console.log('No documents were deleted from any collection.');
      console.log('To perform actual deletion and re-seed demo account, run:');
      console.log('  npm run db:clear   (or node scripts/clearAllData.js --confirm)\n');
    } else {
      console.log('\n✨ [CLEAR SUMMARY]');
      console.log(`  • Collections processed : ${collectionsClearedCount} / ${allCollectionNames.length}`);
      console.log(`  • Total documents wiped : ${totalDocsDeleted}`);

      // 5. Re-seed demo physician account
      console.log('\n🌱 Re-seeding demo physician account...');
      await seedDemoPhysicianAccount();
      console.log('  ✓ Demo physician account re-seeded (staffId: DEMO001)');
      console.log('\n🎉 Clean-slate reset complete! System is ready for fresh demo runs.\n');
    }
  } catch (error) {
    console.error('Fatal error in clearAllData script:', error);
  } finally {
    await mongoose.connection.close();
    console.log('MongoDB connection closed cleanly.');
    process.exit(0);
  }
}

run();
