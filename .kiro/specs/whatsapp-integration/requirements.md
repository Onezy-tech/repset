# WhatsApp Integration Requirements Document

## Introduction

This feature enables gym administrators to integrate WhatsApp messaging capabilities into their gym management system. The integration allows admins to generate their own WhatsApp API credentials, connect their WhatsApp account via QR code, and send both individual and bulk messages to gym members directly from the admin dashboard. The system will handle phone number format conversion (database stores +91 format, API requires 91 format) and provide a seamless messaging experience for member communication.

## Requirements

### Requirement 1: Admin WhatsApp Client Setup

**User Story:** As a gym administrator, I want to set up my WhatsApp API credentials so that I can connect my WhatsApp account to send messages to members.

#### Acceptance Criteria

1. WHEN an admin clicks the "Connect WhatsApp" button in the admin header THEN the system SHALL display a modal for WhatsApp setup
2. IF the admin has not generated API credentials THEN the system SHALL show a form to generate client ID and API key
3. WHEN the admin submits the credential generation form THEN the system SHALL authenticate with the WhatsApp BaaS using admin credentials from environment variables
4. WHEN authentication is successful THEN the system SHALL create a new API client and return the client ID and API key
5. WHEN credentials are generated THEN the system SHALL save the client ID and API key to the admin's profile in the database
6. IF credential generation fails THEN the system SHALL display an appropriate error message and allow retry

### Requirement 2: WhatsApp Account Connection

**User Story:** As a gym administrator, I want to connect my WhatsApp account using a QR code so that I can send messages through the API.

#### Acceptance Criteria

1. WHEN admin credentials are saved THEN the system SHALL check the WhatsApp connection status using the saved credentials
2. IF WhatsApp is not connected THEN the system SHALL fetch and display a QR code for WhatsApp connection
3. WHEN the QR code is displayed THEN the system SHALL provide instructions for scanning with WhatsApp mobile app
4. WHEN the admin scans the QR code THEN the system SHALL poll the connection status every 5 seconds
5. WHEN WhatsApp connection is established THEN the system SHALL display "WhatsApp Connected" status and hide the QR code
6. WHEN connection is successful THEN the system SHALL redirect the admin to the members page
7. IF connection fails or times out THEN the system SHALL display an error message and option to retry

### Requirement 3: WhatsApp Connection Status Management

**User Story:** As a gym administrator, I want to see my WhatsApp connection status so that I know when I can send messages to members.

#### Acceptance Criteria

1. WHEN admin has saved credentials THEN the system SHALL display current WhatsApp connection status in the admin header
2. IF WhatsApp is connected THEN the system SHALL show a green indicator with "WhatsApp Connected" text
3. IF WhatsApp is not connected THEN the system SHALL show a red indicator with "WhatsApp Disconnected" text
4. WHEN admin clicks on the WhatsApp status indicator THEN the system SHALL open the connection modal
5. IF credentials exist but connection is lost THEN the system SHALL allow reconnection without regenerating credentials
6. WHEN admin wants to disconnect THEN the system SHALL provide a disconnect option that calls the disconnect API

### Requirement 4: Single Message Sending

**User Story:** As a gym administrator, I want to send individual WhatsApp messages to specific members so that I can communicate important information personally.

#### Acceptance Criteria

1. WHEN admin is on the members page THEN the system SHALL display a WhatsApp message button for each member
2. WHEN admin clicks the message button for a member THEN the system SHALL open a message composition modal
3. WHEN admin enters a message and clicks send THEN the system SHALL convert the member's phone number from +91 format to 91 format
4. WHEN the message is sent THEN the system SHALL call the WhatsApp API with the admin's credentials and formatted phone number
5. IF the message is sent successfully THEN the system SHALL display a success notification
6. IF the message fails to send THEN the system SHALL display an error message with the failure reason
7. WHEN sending a message THEN the system SHALL validate that WhatsApp is connected before attempting to send

### Requirement 5: Bulk Message Sending

**User Story:** As a gym administrator, I want to send WhatsApp messages to multiple members at once so that I can efficiently communicate announcements or updates.

#### Acceptance Criteria

1. WHEN admin is on the members page THEN the system SHALL provide a bulk message option
2. WHEN admin selects multiple members THEN the system SHALL enable a "Send Bulk WhatsApp Message" button
3. WHEN admin clicks the bulk message button THEN the system SHALL open a bulk message composition modal
4. WHEN admin enters a message and clicks send THEN the system SHALL convert all selected members' phone numbers from +91 format to 91 format
5. WHEN bulk message is sent THEN the system SHALL call the WhatsApp bulk API with the admin's credentials and formatted phone numbers
6. IF all messages are sent successfully THEN the system SHALL display a success notification with count of messages sent
7. IF some messages fail THEN the system SHALL display a partial success notification with details of failed messages
8. WHEN sending bulk messages THEN the system SHALL validate that WhatsApp is connected before attempting to send

### Requirement 6: Phone Number Format Handling

**User Story:** As a system administrator, I want phone numbers to be automatically converted between database and API formats so that WhatsApp messaging works correctly regardless of storage format.

#### Acceptance Criteria

1. WHEN retrieving member phone numbers from database THEN the system SHALL handle numbers stored in +91 format, 91 format, or without country code
2. WHEN sending messages via WhatsApp API THEN the system SHALL convert phone numbers to 91 format (removing the + prefix)
3. IF a phone number doesn't start with +91 or 91 THEN the system SHALL assume it's an Indian number and add 91 prefix for API calls
4. IF a phone number starts with +91 THEN the system SHALL remove the + prefix to get 91 format for API calls
5. IF a phone number starts with 91 THEN the system SHALL use it as-is for API calls
6. IF a phone number is 10 digits without country code THEN the system SHALL prepend 91 for API calls
7. WHEN phone number conversion fails or number is invalid THEN the system SHALL log the error and skip that number in bulk operations
8. IF a member doesn't have a phone number THEN the system SHALL exclude them from messaging operations
9. WHEN displaying phone numbers in UI THEN the system SHALL show them in a consistent +91 format regardless of how they were stored

### Requirement 7: Credential Management and Security

**User Story:** As a gym administrator, I want my WhatsApp API credentials to be securely stored and managed so that my account remains protected.

#### Acceptance Criteria

1. WHEN admin generates credentials THEN the system SHALL store only the client ID and API key in the admin profile
2. WHEN storing credentials THEN the system SHALL not store the admin's WhatsApp BaaS username or password
3. WHEN accessing stored credentials THEN the system SHALL retrieve them from the admin's profile in the database
4. IF credentials are missing or invalid THEN the system SHALL prompt the admin to regenerate them
5. WHEN admin wants to regenerate credentials THEN the system SHALL allow creating new credentials and update the stored values
6. WHEN credentials are updated THEN the system SHALL invalidate any cached connection status

### Requirement 8: Error Handling and User Feedback

**User Story:** As a gym administrator, I want clear error messages and feedback when WhatsApp operations fail so that I can understand and resolve issues.

#### Acceptance Criteria

1. WHEN any WhatsApp API call fails THEN the system SHALL display a user-friendly error message
2. IF authentication fails THEN the system SHALL prompt the admin to check their setup and regenerate credentials
3. IF WhatsApp is not connected THEN the system SHALL prevent message sending and show connection instructions
4. WHEN network errors occur THEN the system SHALL provide retry options for failed operations
5. IF rate limits are exceeded THEN the system SHALL inform the admin and suggest waiting before retrying
6. WHEN bulk operations partially fail THEN the system SHALL provide detailed feedback on successful and failed messages
7. IF invalid phone numbers are detected THEN the system SHALL list the problematic numbers and continue with valid ones

### Requirement 9: Environment Configuration

**User Story:** As a system administrator, I want WhatsApp BaaS credentials to be configurable via environment variables so that the system can authenticate with the service.

#### Acceptance Criteria

1. WHEN the system starts THEN it SHALL read WhatsApp BaaS admin credentials from environment variables
2. WHEN authenticating with WhatsApp BaaS THEN the system SHALL use ADMIN_USERNAME and ADMIN_PASSWORD from environment
3. WHEN generating JWT tokens THEN the system SHALL use JWT_SECRET, JWT_EXPIRES_IN, JWT_ISSUER, and JWT_AUDIENCE from environment
4. IF required environment variables are missing THEN the system SHALL log an error and disable WhatsApp functionality
5. WHEN environment variables are updated THEN the system SHALL use the new values without requiring code changes
6. IF environment credentials are invalid THEN the system SHALL provide clear error messages to administrators

### Requirement 10: Integration with Existing Architecture

**User Story:** As a developer, I want the WhatsApp integration to follow the existing project architecture so that it maintains consistency and is maintainable.

#### Acceptance Criteria

1. WHEN implementing WhatsApp services THEN the system SHALL follow the existing tRPC router pattern
2. WHEN creating WhatsApp components THEN the system SHALL use the established component structure in src/components
3. WHEN adding database fields THEN the system SHALL extend the existing AdminProfile model
4. WHEN implementing API calls THEN the system SHALL use the existing service layer pattern in src/server/services
5. WHEN creating UI components THEN the system SHALL use the existing UI component library and styling patterns
6. WHEN handling errors THEN the system SHALL use the existing error handling and notification systems
7. WHEN adding new routes THEN the system SHALL follow the existing Next.js App Router structure