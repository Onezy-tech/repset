-- Add external ID mapping for bridge devices
-- This allows mapping fingerprint IDs, RFID card numbers, etc. to members

-- Add to your Prisma schema:
model MemberExternalId {
  id              String @id @default(cuid())
  memberProfileId String
  memberProfile   MemberProfile @relation(fields: [memberProfileId], references: [id], onDelete: Cascade)
  externalId      String @db.VarChar(100) // Fingerprint ID, RFID card number, etc.
  idType          ExternalIdType
  bridgeDeviceId  String?
  bridgeDevice    BridgeDevice? @relation(fields: [bridgeDeviceId], references: [id])
  isActive        Boolean @default(true)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@unique([externalId, idType, bridgeDeviceId])
  @@index([memberProfileId])
  @@index([externalId])
}

enum ExternalIdType {
  FINGERPRINT
  RFID_CARD
  FACE_ID
  PIN_CODE
  QR_CODE
}

-- Add pair code support to Gym
model GymPairCode {
  id        String   @id @default(cuid())
  gymId     String
  gym       Gym      @relation(fields: [gymId], references: [id], onDelete: Cascade)
  code      String   @unique @db.VarChar(20)
  isActive  Boolean  @default(true)
  expiresAt DateTime?
  createdAt DateTime @default(now())
  
  @@index([gymId])
  @@index([code])
}

-- Update AttendanceSource enum to include BRIDGE
enum AttendanceSource {
  MANUAL
  CLASS
  BRIDGE // Add this
}
