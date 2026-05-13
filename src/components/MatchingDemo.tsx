// Demo Component - Shows how to integrate the matching system
// This component demonstrates the basic integration of Milestone 1
// Can be used as reference for building Milestone 2 UI components

import { useState } from 'react';
import { MatchProvider, useMatch } from '../context/MatchContext';
import { runAlgorithmTests } from '../lib/matchingAlgorithm.test';
import { UserProfile } from '../types/matching';

/**
 * Sample component showing how to use the matching system
 */
function MatchingDemo() {
  const {
    cardStack,
    currentCardIndex,
    isLoadingStack,
    matches,
    newMatchId,
    swipe,
    getRemainingCards,
    dailyLikeCount,
    canLikeMore,
    dismissMatch,
  } = useMatch();

  const [profiles, setProfiles] = useState<Record<string, UserProfile>>({});

  // Current card being shown
  const currentCardId = cardStack[currentCardIndex];
  const currentProfile = currentCardId ? profiles[currentCardId] : null;

  // Handle like button
  const handleLike = async () => {
    if (!currentCardId) return;

    try {
      const result = await swipe(currentCardId, 'like');
      console.log('Swipe result:', result);

      if (result.isMatch) {
        console.log("🎉 It's a Match!", result.matchId);
      }
    } catch (error: any) {
      if (error.message === 'DAILY_LIMIT_REACHED') {
        alert('Daily limit reached! Upgrade to BayaniPro for unlimited likes.');
      } else {
        console.error('Swipe error:', error);
      }
    }
  };

  // Handle pass button
  const handlePass = async () => {
    if (!currentCardId) return;

    try {
      await swipe(currentCardId, 'pass');
      console.log('Passed on:', currentCardId);
    } catch (error) {
      console.error('Pass error:', error);
    }
  };

  // Handle super like button
  const handleSuperLike = async () => {
    if (!currentCardId) return;

    try {
      const result = await swipe(currentCardId, 'superlike');
      console.log('Super like result:', result);

      if (result.isMatch) {
        console.log("🎉 It's a Super Match!", result.matchId);
      }
    } catch (error: any) {
      if (error.message === 'DAILY_LIMIT_REACHED') {
        alert('Daily limit reached! Upgrade to BayaniPro for unlimited likes.');
      } else {
        console.error('Super like error:', error);
      }
    }
  };

  return (
    <div style={{ padding: '20px', maxWidth: '600px', margin: '0 auto' }}>
      <h1>🔥 BayaniHire Matching Demo</h1>

      {/* Status Bar */}
      <div
        style={{
          background: '#f0f0f0',
          padding: '10px',
          borderRadius: '8px',
          marginBottom: '20px',
        }}
      >
        <p>
          <strong>Remaining Cards:</strong> {getRemainingCards()}
        </p>
        <p>
          <strong>Daily Likes:</strong> {dailyLikeCount}/10
        </p>
        <p>
          <strong>Can Like More:</strong> {canLikeMore() ? '✅' : '❌'}
        </p>
        <p>
          <strong>Total Matches:</strong> {matches.length}
        </p>
      </div>

      {/* Loading State */}
      {isLoadingStack && (
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <p>Loading card stack...</p>
        </div>
      )}

      {/* Card Display */}
      {!isLoadingStack && currentProfile && (
        <div
          style={{
            border: '2px solid #16A696',
            borderRadius: '16px',
            padding: '20px',
            marginBottom: '20px',
            boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
          }}
        >
          <div style={{ marginBottom: '16px' }}>
            {currentProfile.photoURL && (
              <img
                src={currentProfile.photoURL}
                alt={currentProfile.name}
                style={{
                  width: '100%',
                  height: '300px',
                  objectFit: 'cover',
                  borderRadius: '12px',
                }}
              />
            )}
          </div>

          <h2>{currentProfile.name}</h2>

          <div style={{ marginBottom: '12px' }}>
            <strong>Skills:</strong> {currentProfile.skills.join(', ')}
          </div>

          {currentProfile.location.address && (
            <div style={{ marginBottom: '12px' }}>
              <strong>Location:</strong> {currentProfile.location.address}
            </div>
          )}

          {currentProfile.rating && (
            <div style={{ marginBottom: '12px' }}>
              <strong>Rating:</strong> {'⭐'.repeat(Math.round(currentProfile.rating))} (
              {currentProfile.rating.toFixed(1)})
            </div>
          )}

          {currentProfile.verificationTier && (
            <div style={{ marginBottom: '12px' }}>
              <strong>Verification:</strong> Tier {currentProfile.verificationTier} ✓
            </div>
          )}

          {currentProfile.completionRate && (
            <div style={{ marginBottom: '12px' }}>
              <strong>Completion Rate:</strong> {currentProfile.completionRate}%
            </div>
          )}
        </div>
      )}

      {/* No More Cards */}
      {!isLoadingStack && !currentProfile && getRemainingCards() === 0 && (
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <h2>🎯 No more profiles!</h2>
          <p>Check back later for new matches</p>
        </div>
      )}

      {/* Action Buttons */}
      {currentProfile && (
        <div
          style={{
            display: 'flex',
            gap: '12px',
            justifyContent: 'center',
            marginBottom: '20px',
          }}
        >
          <button
            onClick={handlePass}
            style={{
              padding: '16px 32px',
              fontSize: '24px',
              borderRadius: '50%',
              border: '2px solid #ccc',
              background: 'white',
              cursor: 'pointer',
              width: '70px',
              height: '70px',
            }}
            title="Pass"
          >
            ✕
          </button>

          <button
            onClick={handleSuperLike}
            disabled={!canLikeMore()}
            style={{
              padding: '16px 32px',
              fontSize: '24px',
              borderRadius: '50%',
              border: '2px solid #FF6B6B',
              background: 'white',
              cursor: canLikeMore() ? 'pointer' : 'not-allowed',
              width: '70px',
              height: '70px',
              opacity: canLikeMore() ? 1 : 0.5,
            }}
            title="Super Like"
          >
            ⭐
          </button>

          <button
            onClick={handleLike}
            disabled={!canLikeMore()}
            style={{
              padding: '16px 32px',
              fontSize: '24px',
              borderRadius: '50%',
              border: '2px solid #51CF66',
              background: 'white',
              cursor: canLikeMore() ? 'pointer' : 'not-allowed',
              width: '70px',
              height: '70px',
              opacity: canLikeMore() ? 1 : 0.5,
            }}
            title="Like"
          >
            ♥
          </button>
        </div>
      )}

      {/* Match Notification Modal */}
      {newMatchId && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.8)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
        >
          <div
            style={{
              background: 'white',
              padding: '40px',
              borderRadius: '16px',
              textAlign: 'center',
              maxWidth: '400px',
            }}
          >
            <div style={{ fontSize: '64px', marginBottom: '20px' }}>🎉</div>
            <h2>It's a Match!</h2>
            <p>You and {currentProfile?.name} liked each other!</p>
            <button
              onClick={dismissMatch}
              style={{
                padding: '12px 24px',
                background: '#16A696',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '16px',
                marginTop: '20px',
              }}
            >
              Send Message
            </button>
          </div>
        </div>
      )}

      {/* Matches List */}
      {matches.length > 0 && (
        <div style={{ marginTop: '40px' }}>
          <h3>Your Matches ({matches.length})</h3>
          <div style={{ display: 'grid', gap: '12px' }}>
            {matches.map((match) => (
              <div
                key={match.id}
                style={{
                  padding: '12px',
                  border: '1px solid #ddd',
                  borderRadius: '8px',
                }}
              >
                <p>Match ID: {match.id}</p>
                <p>Matched: {match.matchedAt.toLocaleDateString()}</p>
                <p>Mode: {match.mode}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Test Button */}
      <div style={{ marginTop: '40px', textAlign: 'center' }}>
        <button
          onClick={() => {
            runAlgorithmTests();
            alert('Check console for test results!');
          }}
          style={{
            padding: '12px 24px',
            background: '#6C757D',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
          }}
        >
          🧪 Run Algorithm Tests
        </button>
      </div>
    </div>
  );
}

/**
 * Wrapper component that provides the MatchProvider
 * In your real app, this would be at a higher level
 */
export default function MatchingDemoWrapper() {
  // Mock current user - in real app, get from auth context
  const mockCurrentUser: UserProfile = {
    id: 'demo_user_001',
    name: 'Demo User',
    skills: ['Carpentry'],
    location: {
      lat: 10.3157,
      lng: 123.8854,
      address: 'Cebu City',
    },
    type: 'client', // Legacy field for backward compatibility
    accountType: 'hiring-manager', // New field: hiring manager looking for workers
    createdAt: new Date(),
  };

  return (
    <MatchProvider currentUser={mockCurrentUser} premiumTier="free">
      <MatchingDemo />
    </MatchProvider>
  );
}

/**
 * Usage in your main App.tsx:
 *
 * import MatchingDemo from './components/MatchingDemo';
 *
 * function App() {
 *   return (
 *     <div>
 *       <MatchingDemo />
 *     </div>
 *   );
 * }
 */
