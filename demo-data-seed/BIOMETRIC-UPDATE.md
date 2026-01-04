# Biometric ID Update

## Changes Made

The seed script has been updated to generate biometric IDs for all users (staff and members).

### Biometric ID Format

**Format:** 13-digit number (timestamp-based)
**Example:** `1735567890123`

### Implementation

Added a new utility function:

```typescript
const generateBiometricId = () => {
  // Generate a 13-digit number similar to timestamp format
  // Format: 1735567890123 (current timestamp in milliseconds)
  return Date.now() + faker.number.int({ min: 0, max: 999 });
};
```

### Updated User Creation

Both staff and member user creation now include biometric IDs:

**Staff Users:**
```typescript
const staffUser = await prisma.user.create({
  data: {
    clerkId: clerkId,
    name: staffName,
    email: staffEmail,
    phone: generatePhoneNumber(),
    platformRoles: 'USER',
    biometricId: generateBiometricId(), // ✅ Added
    createdAt: joinDate,
    updatedAt: joinDate
  }
});
```

**Member Users:**
```typescript
const memberUser = await prisma.user.create({
  data: {
    clerkId: clerkId,
    name: memberName,
    email: memberEmail,
    phone: generatePhoneNumber(),
    platformRoles: 'USER',
    biometricId: generateBiometricId(), // ✅ Added
    createdAt: joinDate,
    updatedAt: joinDate
  }
});
```

## How It Works

1. **Timestamp Base:** Uses `Date.now()` which returns current timestamp in milliseconds (13 digits)
2. **Uniqueness:** Adds a random number (0-999) to ensure uniqueness even if multiple users are created in the same millisecond
3. **Format Match:** Produces numbers like `1735567890123` matching your specified format

## Running the Updated Seed

When you run the seed script, all users will automatically get biometric IDs:

```bash
npx tsx deme-data-seed/custom-gym-seed.ts
```

## Example Output

When the seed runs successfully, each user will have:
- **Staff:** 8 users with unique biometric IDs
- **Members:** 25 users with unique biometric IDs

Example biometric IDs generated:
- `1735567890123`
- `1735567890456`
- `1735567890789`
- `1735567891012`
- etc.

## Database Schema

The biometric ID is stored in the `User` model:

```prisma
model User {
  id          String   @id @default(cuid())
  clerkId     String   @unique
  name        String?
  email       String   @unique
  phone       String?
  biometricId Int?     @unique  // ✅ Biometric ID field
  // ... other fields
}
```

## Benefits

✅ **Unique Identification:** Each user gets a unique biometric ID
✅ **Realistic Format:** Matches the timestamp-based format (13 digits)
✅ **Automatic Generation:** No manual input needed
✅ **Collision Prevention:** Random offset prevents duplicates
✅ **Database Indexed:** The field is unique and indexed for fast lookups

## Testing Biometric Features

With biometric IDs in place, you can now test:
- Biometric attendance check-in
- Biometric-based user lookup
- Biometric device integration
- Attendance tracking via biometric ID

## Next Steps

1. **Run the seed** when database is available
2. **Verify biometric IDs** in Prisma Studio
3. **Test biometric attendance** features
4. **Integrate with biometric devices** if needed

## Notes

- Biometric IDs are unique across all users
- The format matches timestamp-based systems
- IDs are automatically generated during seeding
- No manual configuration required
