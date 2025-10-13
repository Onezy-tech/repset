# Invite System Fix Summary

## Problem
Both staff and member invite systems were failing with "Unique constraint failed on the fields: (email)" error because they were trying to create new User records without checking if a user with that email already existed.

## Root Cause
The code was directly calling `tx.user.create()` without first checking if a user with the given email already exists in the database.

## Solution Applied

### Member Invite System (`src/server/services/gym/member/invites/createMemberInvite.ts`)
1. Added helper function `findOrCreateUserForMemberInvite()` that:
   - First checks if user exists with `findUnique({ where: { email } })`
   - If user doesn't exist, creates new user with temporary Clerk ID
   - If user exists, validates they're not already a member of the gym
   - Throws error if user is already a member of the gym

2. Updated both user creation flows (pre-population and subscription creation) to use the helper function

### Staff Invite System (`src/server/services/gym/staff/invites/staffInviteDatabaseOperations.ts`)
1. Modified `createUserWithTempClerkId()` function to:
   - First check if user exists with `findUnique({ where: { email } })`
   - If user doesn't exist, create new user with temporary Clerk ID
   - If user exists, validate they're not already a staff member of the gym
   - Throws error if user is already a staff member of the gym

## Expected Behavior After Fix
- ✅ Inviting a new user (email doesn't exist) → Creates new user and invite
- ✅ Inviting existing user to different gym → Uses existing user, creates new gym relationship
- ❌ Inviting existing user to same gym → Throws descriptive error message
- ✅ No more "Unique constraint failed" database errors

## Files Modified
1. `src/server/services/gym/member/invites/createMemberInvite.ts`
2. `src/server/services/gym/staff/invites/staffInviteDatabaseOperations.ts`

## Testing Recommendations
1. Test inviting a completely new user (should work)
2. Test inviting an existing user to a different gym (should work)
3. Test inviting an existing user to the same gym (should show proper error message)
4. Test the error logs to ensure they're more descriptive now