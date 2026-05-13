/**
 * Migration Helper: Create Conversations for Existing Matches
 * 
 * This script creates conversation records for existing matches that don't have them yet.
 * Run this once to migrate existing matches to the new messaging system.
 */

import { collection, getDocs, query } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { getUserProfile } from '../lib/userAPI';
import { getOrCreateConversation } from '../lib/messagingAPI';
import { COLLECTIONS } from '../constants/firestore';
import type { Match } from '../types/matching';

/**
 * Migrate all existing matches to create conversations
 */
export async function migrateMatchesToConversations(currentUserId: string): Promise<number> {
  console.log('🔄 Starting migration: Creating conversations for existing matches...');
  
  try {
    // Get all matches for the current user
    const matchesRef = collection(db, COLLECTIONS.MATCHES);
    const matchesSnapshot = await getDocs(matchesRef);
    
    let migratedCount = 0;
    let skippedCount = 0;
    let errorCount = 0;
    
    for (const matchDoc of matchesSnapshot.docs) {
      const matchData = matchDoc.data() as Match;
      const matchId = matchDoc.id;
      
      // Only process matches involving the current user
      if (matchData.user1Id !== currentUserId && matchData.user2Id !== currentUserId) {
        continue;
      }
      
      try {
        const otherUserId = matchData.user1Id === currentUserId 
          ? matchData.user2Id 
          : matchData.user1Id;
        
        console.log(`📋 Processing match: ${matchId}`);
        
        // Fetch both users' profiles
        const [user1Profile, user2Profile] = await Promise.all([
          getUserProfile(matchData.user1Id),
          getUserProfile(matchData.user2Id),
        ]);
        
        if (!user1Profile || !user2Profile) {
          console.warn(`⚠️ Skipping match ${matchId} - missing user profiles`);
          skippedCount++;
          continue;
        }
        
        // Create conversation
        const conversationId = await getOrCreateConversation(
          matchData.user1Id,
          matchData.user2Id,
          {
            name: user1Profile.name,
            photoURL: user1Profile.photoURL || '',
            skills: user1Profile.skills || [],
          },
          {
            name: user2Profile.name,
            photoURL: user2Profile.photoURL || '',
            skills: user2Profile.skills || [],
          }
        );
        
        console.log(`✅ Created conversation ${conversationId} for match ${matchId}`);
        migratedCount++;
        
      } catch (error) {
        console.error(`❌ Error processing match ${matchId}:`, error);
        errorCount++;
      }
    }
    
    console.log('\n📊 Migration Summary:');
    console.log(`   ✅ Created: ${migratedCount} conversations`);
    console.log(`   ⚠️ Skipped: ${skippedCount} matches`);
    console.log(`   ❌ Errors: ${errorCount} matches`);
    console.log('🎉 Migration complete!\n');
    
    return migratedCount;
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  }
}

/**
 * Create conversation for a specific match
 */
export async function createConversationForMatch(
  user1Id: string,
  user2Id: string
): Promise<string | null> {
  try {
    console.log(`🔄 Creating conversation for match: ${user1Id} <-> ${user2Id}`);
    
    // Fetch both users' profiles
    const [user1Profile, user2Profile] = await Promise.all([
      getUserProfile(user1Id),
      getUserProfile(user2Id),
    ]);
    
    if (!user1Profile || !user2Profile) {
      console.error('❌ Cannot create conversation - missing user profiles');
      return null;
    }
    
    const conversationId = await getOrCreateConversation(
      user1Id,
      user2Id,
      {
        name: user1Profile.name,
        photoURL: user1Profile.photoURL || '',
        skills: user1Profile.skills || [],
      },
      {
        name: user2Profile.name,
        photoURL: user2Profile.photoURL || '',
        skills: user2Profile.skills || [],
      }
    );
    
    console.log(`✅ Conversation created: ${conversationId}`);
    return conversationId;
    
  } catch (error) {
    console.error('❌ Error creating conversation:', error);
    return null;
  }
}
