# Requirements Document

## Introduction

This feature adds official Meta WhatsApp Business API integration to the existing gym management platform. The system will support both the current unofficial/free WhatsApp method and the new official Meta WhatsApp Business API, allowing gym administrators to toggle between methods based on their needs and verification status.

## Glossary

- **Meta_WhatsApp_Business_API**: The official WhatsApp Business API provided by Meta for verified business accounts
- **WABA_ID**: WhatsApp Business Account ID - unique identifier for a WhatsApp Business Account
- **Phone_ID**: Phone Number ID - unique identifier for a phone number registered with WhatsApp Business
- **System_User_Token**: A permanent access token generated from Meta Business Manager for API authentication
- **Template_Message**: Pre-approved message templates required by Meta for sending notifications
- **Credential_Portal**: User interface where gym administrators input their Meta API credentials
- **Template_Builder**: User interface for creating and managing WhatsApp message templates
- **Notification_Trigger**: Database mapping between gym events and WhatsApp templates
- **Message_Queue**: Background processing system for sending WhatsApp messages asynchronously
- **Unofficial_WhatsApp**: The existing free WhatsApp integration using BaaS
- **Official_WhatsApp**: The new Meta WhatsApp Business API integration
- **WhatsApp_Method**: The selected integration method (unofficial or official)
- **Template_Status**: The approval status of a template (PENDING, APPROVED, REJECTED)
- **Business_Management_API**: Meta's API for managing WhatsApp Business accounts and templates

## Requirements

### Requirement 1: Dual WhatsApp Method Support

**User Story:** As a gym administrator, I want to choose between unofficial and official WhatsApp integration methods, so that I can use the free method initially and upgrade to the official method when verified.

#### Acceptance Criteria

1. WHEN a gym administrator accesses WhatsApp settings, THE System SHALL display both unofficial and official WhatsApp options
2. WHEN a gym administrator selects a WhatsApp method, THE System SHALL save the preference and use that method for all outgoing messages
3. WHEN switching between methods, THE System SHALL preserve credentials for both methods independently
4. WHEN the official method is selected but not configured, THE System SHALL display setup instructions
5. WHEN the unofficial method is selected, THE System SHALL use the existing BaaS integration

### Requirement 2: Meta Credentials Onboarding

**User Story:** As a gym administrator, I want to input my Meta WhatsApp Business API credentials, so that I can connect my verified business account to the platform.

#### Acceptance Criteria

1. WHEN a gym administrator accesses the Credential Portal, THE System SHALL display input fields for WABA_ID, Phone_ID, and System_User_Token
2. WHEN credentials are submitted, THE System SHALL validate the format of each credential field
3. WHEN credentials are submitted, THE System SHALL send a test "Hello World" message to verify connectivity
4. IF the test message succeeds, THEN THE System SHALL save the credentials and mark the official WhatsApp as connected
5. IF the test message fails, THEN THE System SHALL display a specific error message indicating the issue
6. WHEN credentials are invalid, THE System SHALL provide actionable feedback such as "Token lacks whatsapp_business_messaging permission"
7. THE System SHALL encrypt and securely store all Meta API credentials in the database

### Requirement 3: Template Creation Interface

**User Story:** As a gym administrator, I want to create WhatsApp message templates through the platform, so that I can send approved notifications to members.

#### Acceptance Criteria

1. WHEN a gym administrator accesses the Template Builder, THE System SHALL display a form with category selection, body text area, and variable insertion options
2. WHEN creating a template, THE System SHALL support categories: Utility, Marketing, and Authentication
3. WHEN typing template body text, THE System SHALL provide a button to insert variable tags {{1}}, {{2}}, etc.
4. WHEN a template is submitted, THE System SHALL send a POST request to Meta's Business Management API
5. WHEN a template is submitted, THE System SHALL save the template with status PENDING in the database
6. THE System SHALL display all created templates with their current approval status
7. WHEN a template is created, THE System SHALL validate that it follows Meta's template guidelines

### Requirement 4: Template Status Synchronization

**User Story:** As a gym administrator, I want to see the approval status of my templates, so that I know which templates are ready to use.

#### Acceptance Criteria

1. THE System SHALL run a background job every 60 minutes to check template approval status
2. WHEN checking template status, THE System SHALL query Meta's API for all PENDING templates
3. WHEN a template status changes to APPROVED, THE System SHALL update the database and display it in the "Active Templates" list
4. WHEN a template status changes to REJECTED, THE System SHALL update the database and display the rejection reason
5. WHEN a template is APPROVED, THE System SHALL make it available for event-trigger mapping
6. THE System SHALL display the last sync timestamp for template statuses

### Requirement 5: Event-Trigger Mapping

**User Story:** As a gym administrator, I want to map gym events to WhatsApp templates, so that automated notifications are sent when specific events occur.

#### Acceptance Criteria

1. WHEN a gym administrator accesses event-trigger settings, THE System SHALL display all available gym events
2. WHEN configuring an event trigger, THE System SHALL display only APPROVED templates for selection
3. WHEN mapping an event to a template, THE System SHALL allow specification of which data fields map to template variables
4. WHEN an event trigger is saved, THE System SHALL create a Notification_Trigger record in the database
5. THE System SHALL support events including: Membership_Expiry, Payment_Received, Subscription_Renewal, Member_Invitation, Staff_Invitation
6. WHEN an event trigger is configured, THE System SHALL validate that all required template variables have data field mappings

### Requirement 6: Automated Event Processing

**User Story:** As a gym administrator, I want WhatsApp messages to be sent automatically when events occur, so that members receive timely notifications without manual intervention.

#### Acceptance Criteria

1. WHEN a mapped event occurs, THE System SHALL look up the corresponding Notification_Trigger for that gym
2. WHEN processing an event, THE System SHALL extract the required data fields from the database
3. WHEN processing an event, THE System SHALL substitute data values into template variables
4. WHEN an event is processed, THE System SHALL add the message to the Message_Queue
5. WHEN processing membership expiry events, THE System SHALL trigger notifications 72 hours before the expiry date
6. WHEN a payment is confirmed, THE System SHALL process payment received events within 60 seconds
7. WHEN the official WhatsApp method is not configured, THE System SHALL skip automated notifications for that gym

### Requirement 7: Message Queue System

**User Story:** As a system administrator, I want WhatsApp messages to be sent asynchronously through a queue, so that the main application remains responsive and messages are sent reliably.

#### Acceptance Criteria

1. WHEN a message is queued, THE System SHALL store it in a Messages table with status PENDING
2. THE System SHALL run a background worker process to process queued messages
3. WHEN processing a message, THE Worker SHALL retrieve the gym's official WhatsApp credentials
4. WHEN sending a message, THE Worker SHALL use the gym's System_User_Token for authentication
5. WHEN a message is sent successfully, THE Worker SHALL update the message status to SENT
6. IF a message fails to send, THEN THE Worker SHALL update the status to FAILED and log the error
7. THE System SHALL implement retry logic with exponential backoff for failed messages

### Requirement 8: Rate Limiting

**User Story:** As a system administrator, I want to enforce Meta's rate limits, so that the platform doesn't exceed API quotas and cause service disruptions.

#### Acceptance Criteria

1. THE System SHALL limit outgoing messages to 80 messages per second per gym
2. WHEN the rate limit is approached, THE System SHALL queue additional messages for delayed sending
3. WHEN a 429 Too Many Requests error is received, THE System SHALL implement exponential backoff
4. THE System SHALL track message sending rate per gym in memory or cache
5. WHEN rate limits are exceeded, THE System SHALL log the event for monitoring
6. THE System SHALL display rate limit status in the admin dashboard

### Requirement 9: Template Variable Validation

**User Story:** As a gym administrator, I want the system to validate template variables before sending, so that messages are not sent with missing or incorrect data.

#### Acceptance Criteria

1. WHEN preparing to send a template message, THE System SHALL verify all required variables have values
2. IF any required variable is missing, THEN THE System SHALL mark the message as FAILED and log the missing variable
3. WHEN a variable value exceeds Meta's character limits, THE System SHALL truncate or reject the message
4. THE System SHALL validate that variable values do not contain prohibited content
5. WHEN validation fails, THE System SHALL provide clear error messages indicating which variable failed and why

### Requirement 10: WhatsApp Method Toggle UI

**User Story:** As a gym administrator, I want a clear toggle interface to switch between unofficial and official WhatsApp methods, so that I can easily manage which integration is active.

#### Acceptance Criteria

1. WHEN accessing WhatsApp settings, THE System SHALL display a toggle switch or radio buttons for method selection
2. WHEN the unofficial method is selected, THE System SHALL display the existing QR code connection interface
3. WHEN the official method is selected, THE System SHALL display the Credential Portal and Template Builder
4. WHEN switching methods, THE System SHALL show a confirmation dialog explaining the change
5. THE System SHALL display the current connection status for the selected method
6. WHEN both methods are configured, THE System SHALL clearly indicate which method is currently active

### Requirement 11: Setup Guide and Documentation

**User Story:** As a gym administrator, I want step-by-step instructions for setting up Meta WhatsApp Business API, so that I can complete the configuration without external support.

#### Acceptance Criteria

1. WHEN accessing official WhatsApp setup, THE System SHALL display a "1-minute guide" for creating a Meta App
2. THE Guide SHALL include steps for: creating a Meta Business Account, creating a Meta App, generating a System User Token, and obtaining WABA_ID and Phone_ID
3. THE Guide SHALL include screenshots or visual aids for each step
4. THE Guide SHALL explain required permissions: whatsapp_business_messaging, whatsapp_business_management
5. WHEN credentials are being entered, THE System SHALL display tooltips explaining where to find each credential
6. THE System SHALL provide a link to Meta's official documentation for detailed reference

### Requirement 12: Error Handling and Feedback

**User Story:** As a gym administrator, I want clear error messages when WhatsApp operations fail, so that I can understand and resolve issues quickly.

#### Acceptance Criteria

1. WHEN a test message fails, THE System SHALL display the specific error from Meta's API
2. WHEN credentials are invalid, THE System SHALL explain which credential is incorrect and why
3. WHEN a template is rejected, THE System SHALL display Meta's rejection reason
4. WHEN rate limits are exceeded, THE System SHALL inform the administrator and suggest waiting
5. WHEN the System_User_Token expires, THE System SHALL prompt the administrator to generate a new token
6. THE System SHALL log all errors with sufficient context for debugging

### Requirement 13: Migration Support

**User Story:** As a gym administrator currently using unofficial WhatsApp, I want to migrate to official WhatsApp without losing functionality, so that I can upgrade seamlessly.

#### Acceptance Criteria

1. WHEN switching from unofficial to official method, THE System SHALL preserve all historical message data
2. WHEN official WhatsApp is configured, THE System SHALL continue to support the unofficial method as a fallback
3. THE System SHALL allow testing official WhatsApp without disabling unofficial WhatsApp
4. WHEN migration is complete, THE System SHALL provide a summary of what was migrated
5. THE System SHALL maintain backward compatibility with existing invitation and notification features

### Requirement 14: Template Management

**User Story:** As a gym administrator, I want to edit, delete, and duplicate templates, so that I can maintain my message templates efficiently.

#### Acceptance Criteria

1. WHEN viewing templates, THE System SHALL provide options to edit, delete, and duplicate each template
2. WHEN editing a template, THE System SHALL submit it as a new template to Meta (templates cannot be edited after submission)
3. WHEN deleting a template, THE System SHALL remove it from the database and unmap any event triggers using it
4. WHEN duplicating a template, THE System SHALL create a copy with a new name for modification
5. THE System SHALL prevent deletion of templates that are currently mapped to active event triggers without confirmation
6. WHEN a template is deleted from Meta, THE System SHALL sync the deletion and update the local database

### Requirement 15: Bulk Template Operations

**User Story:** As a gym administrator, I want to create multiple templates at once, so that I can set up all my notifications efficiently.

#### Acceptance Criteria

1. WHEN accessing template creation, THE System SHALL provide an option to create multiple templates in batch
2. WHEN creating templates in batch, THE System SHALL validate each template before submission
3. WHEN batch creating templates, THE System SHALL display progress for each template submission
4. IF any template in a batch fails, THEN THE System SHALL continue processing remaining templates
5. WHEN batch creation completes, THE System SHALL display a summary of successful and failed templates

### Requirement 16: Analytics and Monitoring

**User Story:** As a gym administrator, I want to see statistics on WhatsApp message delivery, so that I can monitor the effectiveness of my notifications.

#### Acceptance Criteria

1. THE System SHALL track and display total messages sent per day, week, and month
2. THE System SHALL display success rate and failure rate for message delivery
3. THE System SHALL show which templates are used most frequently
4. THE System SHALL display rate limit usage and remaining quota
5. WHEN viewing analytics, THE System SHALL allow filtering by date range and template
6. THE System SHALL display message delivery status: PENDING, SENT, DELIVERED, READ, FAILED

### Requirement 17: Security and Compliance

**User Story:** As a system administrator, I want all WhatsApp credentials and messages to be handled securely, so that user data is protected and compliant with regulations.

#### Acceptance Criteria

1. THE System SHALL encrypt System_User_Token, WABA_ID, and Phone_ID at rest in the database
2. THE System SHALL use HTTPS for all API communications with Meta
3. THE System SHALL validate that System_User_Token has only required permissions
4. THE System SHALL log all credential access and modifications for audit purposes
5. THE System SHALL implement role-based access control for WhatsApp settings
6. THE System SHALL comply with Meta's WhatsApp Business API policies and terms of service
7. THE System SHALL provide an option to revoke and regenerate credentials
