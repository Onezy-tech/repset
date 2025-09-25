import OpenAI from 'openai';
import { OpenAIService } from './openai';
import { logger } from '../logger';
import { db } from '@/server/db';
import { MigrationFileType } from '@prisma/client';
import { MigrationNotificationService } from './migration-notifications';

// Types for extracted data
export interface ExtractedMemberData {
  name: string;
  email?: string;
  phone?: string;
  membershipType?: string;
  joinDate?: string;
  status?: string;
  address?: string;
  emergencyContact?: string;
  emergencyPhone?: string;
  notes?: string;
}

export interface ExtractedPlanData {
  name: string;
  price: number;
  duration?: number;
  durationType?: 'days' | 'weeks' | 'months';
  description?: string;
  benefits?: string[];
  category?: string;
  isActive?: boolean;
}

export interface ExtractedPaymentData {
  memberName?: string;
  memberEmail?: string;
  amount: number;
  date: string;
  method?: string;
  status?: string;
  description?: string;
  planName?: string;
}

export interface ExtractedClassData {
  name: string;
  instructor?: string;
  schedule?: string;
  duration?: number;
  capacity?: number;
  description?: string;
  category?: string;
}

export interface ExtractedGymData {
  members: ExtractedMemberData[];
  plans: ExtractedPlanData[];
  payments: ExtractedPaymentData[];
  classes: ExtractedClassData[];
  confidence: number;
  summary: string;
  warnings: string[];
}

export class MigrationAIService {
  private openaiService: OpenAIService;

  constructor() {
    this.openaiService = new OpenAIService();
  }

  /**
   * Process migration files using AI to extract structured data
   */
  async processMigrationFiles(migrationRequestId: string): Promise<{
    success: boolean;
    data?: ExtractedGymData;
    error?: string;
  }> {
    try {
      logger.info('Starting AI processing for migration request', { migrationRequestId });

      // Get all files for this migration request
      const migrationRequest = await db.migrationRequest.findUnique({
        where: { id: migrationRequestId },
        include: {
          uploadedFiles: {
            where: { aiProcessed: false },
            orderBy: { uploadedAt: 'asc' }
          }
        }
      });

      if (!migrationRequest) {
        return { success: false, error: 'Migration request not found' };
      }

      const files = migrationRequest.uploadedFiles;
      if (files.length === 0) {
        return { success: false, error: 'No files to process' };
      }

      // Update migration status to processing
      await db.migrationRequest.update({
        where: { id: migrationRequestId },
        data: {
          aiProcessingStartedAt: new Date(),
          status: 'PROCESSING'
        }
      });

      const allExtractedData: ExtractedGymData = {
        members: [],
        plans: [],
        payments: [],
        classes: [],
        confidence: 0,
        summary: '',
        warnings: []
      };

      // Process each file
      for (const file of files) {
        try {
          const fileData = await this.processIndividualFile(file);
          if (fileData.success && fileData.data) {
            // Merge data
            allExtractedData.members.push(...fileData.data.members);
            allExtractedData.plans.push(...fileData.data.plans);
            allExtractedData.payments.push(...fileData.data.payments);
            allExtractedData.classes.push(...fileData.data.classes);
            allExtractedData.warnings.push(...fileData.data.warnings);

            // Update file as processed
            await db.migrationFile.update({
              where: { id: file.id },
              data: {
                aiProcessed: true,
                aiProcessedAt: new Date(),
                aiExtractedData: fileData.data as any,
                aiConfidence: fileData.data.confidence,
                aiExtractedText: fileData.extractedText
              }
            });
          } else {
            await db.migrationFile.update({
              where: { id: file.id },
              data: {
                aiProcessed: true,
                aiProcessedAt: new Date(),
                aiErrors: fileData.error || 'Failed to process file'
              }
            });
            allExtractedData.warnings.push(`Failed to process file ${file.originalFileName}: ${fileData.error}`);
          }
        } catch (error) {
          logger.error('Error processing individual file', { fileId: file.id, error });
          allExtractedData.warnings.push(`Error processing file ${file.originalFileName}: ${error}`);
        }
      }

      // Calculate overall confidence and generate summary
      const confidence = this.calculateOverallConfidence(allExtractedData, files);
      const summary = await this.generateSummary(allExtractedData, migrationRequest);

      allExtractedData.confidence = confidence;
      allExtractedData.summary = summary;

      const finalStatus = confidence > 0.7 ? 'REVIEWING' : 'FAILED';
      
      // Update migration request with AI results
      await db.migrationRequest.update({
        where: { id: migrationRequestId },
        data: {
          aiProcessingEndedAt: new Date(),
          aiExtractedData: allExtractedData as any,
          aiConfidence: confidence,
          aiSummary: summary,
          status: finalStatus
        }
      });

      // Send notifications
      const notificationService = new MigrationNotificationService();
      
      if (finalStatus === 'REVIEWING') {
        await notificationService.sendProcessingCompleteNotification(
          migrationRequestId,
          summary,
          confidence
        );
      } else {
        await notificationService.sendMigrationFailedNotification(
          migrationRequestId,
          'AI processing confidence was too low to proceed automatically. Manual review required.'
        );
      }

      logger.info('AI processing completed', {
        migrationRequestId,
        confidence,
        status: finalStatus,
        membersFound: allExtractedData.members.length,
        plansFound: allExtractedData.plans.length,
        paymentsFound: allExtractedData.payments.length,
        classesFound: allExtractedData.classes.length
      });

      return { success: true, data: allExtractedData };

    } catch (error) {
      logger.error('Error in AI migration processing', { migrationRequestId, error });
      
      // Update migration request as failed
      await db.migrationRequest.update({
        where: { id: migrationRequestId },
        data: {
          status: 'FAILED',
          errorMessage: error instanceof Error ? error.message : 'Unknown error occurred'
        }
      }).catch(dbError => logger.error('Failed to update migration status', { dbError }));

      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  /**
   * Process an individual file
   */
  private async processIndividualFile(file: any): Promise<{
    success: boolean;
    data?: ExtractedGymData;
    extractedText?: string;
    error?: string;
  }> {
    try {
      // First, extract text content from the file based on its type
      const extractedText = await this.extractTextFromFile(file);
      if (!extractedText) {
        return { success: false, error: 'Could not extract text from file' };
      }

      // Use AI to analyze and extract structured data
      const structuredData = await this.analyzeWithAI(extractedText, file);
      
      return { 
        success: true, 
        data: structuredData,
        extractedText 
      };

    } catch (error) {
      logger.error('Error processing individual file', { fileId: file.id, error });
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  /**
   * Extract text content from different file types
   */
  private async extractTextFromFile(file: any): Promise<string | null> {
    try {
      // For now, we'll simulate text extraction
      // In a real implementation, you would use libraries like:
      // - pdf-parse for PDFs
      // - mammoth for Word docs
      // - xlsx for Excel files
      // - sharp/tesseract for image OCR
      
      if (file.fileType === MigrationFileType.IMAGE) {
        // For images, you'd use OCR (Tesseract.js or cloud OCR)
        return `[Image file: ${file.originalFileName}. OCR extraction would be implemented here.]`;
      } else if (file.fileType === MigrationFileType.PDF) {
        // For PDFs, extract text using pdf-parse
        return `[PDF file: ${file.originalFileName}. PDF text extraction would be implemented here.]`;
      } else if (file.fileType === MigrationFileType.SPREADSHEET) {
        // For spreadsheets, extract cell data
        return `[Spreadsheet file: ${file.originalFileName}. Excel/CSV parsing would be implemented here.]`;
      } else {
        // For other file types, try to read as text
        return `[File: ${file.originalFileName}. Text extraction would be implemented here.]`;
      }

    } catch (error) {
      logger.error('Error extracting text from file', { fileId: file.id, error });
      return null;
    }
  }

  /**
   * Use AI to analyze text and extract structured gym data
   */
  private async analyzeWithAI(extractedText: string, file: any): Promise<ExtractedGymData> {
    const prompt = this.buildAnalysisPrompt(extractedText, file);

    const response = await this.openaiService.chatCompletion({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are an expert at analyzing gym management data and extracting structured information from various document formats.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.3, // Lower temperature for more consistent extraction
      maxTokens: 4000,
      stream: false
    }, 'migration-ai');

    if (!response.success || !response.data?.choices[0]?.message?.content) {
      throw new Error('Failed to analyze file with AI');
    }

    try {
      // Parse the AI response as JSON
      const aiResponse = JSON.parse(response.data.choices[0].message.content);
      return this.validateAndCleanExtractedData(aiResponse);
    } catch (error) {
      logger.error('Error parsing AI response', { error, aiResponse: response.data.choices[0]?.message?.content });
      return {
        members: [],
        plans: [],
        payments: [],
        classes: [],
        confidence: 0.1,
        summary: 'Failed to parse AI response',
        warnings: ['Could not parse AI analysis results']
      };
    }
  }

  /**
   * Build the analysis prompt for AI
   */
  private buildAnalysisPrompt(extractedText: string, file: any): string {
    const basePrompt = `
Analyze the following gym management data and extract structured information.

File Information:
- Name: ${file.originalFileName}
- Type: ${file.fileType}
- Description: ${file.description || 'No description'}
- Contains Members: ${file.containsMembers}
- Contains Plans: ${file.containsPlans}
- Contains Payments: ${file.containsPayments}
- Contains Classes: ${file.containsClasses}

Raw Data:
${extractedText.substring(0, 8000)} ${extractedText.length > 8000 ? '...[truncated]' : ''}

Please extract and return ONLY a valid JSON object with the following structure:
{
  "members": [
    {
      "name": "string",
      "email": "string (optional)",
      "phone": "string (optional)",
      "membershipType": "string (optional)",
      "joinDate": "YYYY-MM-DD (optional)",
      "status": "active|inactive|suspended (optional)",
      "address": "string (optional)",
      "emergencyContact": "string (optional)",
      "emergencyPhone": "string (optional)",
      "notes": "string (optional)"
    }
  ],
  "plans": [
    {
      "name": "string",
      "price": number,
      "duration": number (optional),
      "durationType": "days|weeks|months (optional)",
      "description": "string (optional)",
      "benefits": ["string"] (optional),
      "category": "string (optional)",
      "isActive": boolean (optional)
    }
  ],
  "payments": [
    {
      "memberName": "string (optional)",
      "memberEmail": "string (optional)",
      "amount": number,
      "date": "YYYY-MM-DD",
      "method": "cash|card|bank_transfer|other (optional)",
      "status": "paid|pending|failed (optional)",
      "description": "string (optional)",
      "planName": "string (optional)"
    }
  ],
  "classes": [
    {
      "name": "string",
      "instructor": "string (optional)",
      "schedule": "string (optional)",
      "duration": number (optional, minutes)",
      "capacity": number (optional)",
      "description": "string (optional)",
      "category": "string (optional)"
    }
  ],
  "confidence": number (0-1, how confident you are in the extraction),
  "summary": "Brief summary of what was extracted",
  "warnings": ["Any issues or concerns about the data quality"]
}

Rules:
1. Only extract data that you can clearly identify
2. Use null for missing optional fields
3. Be conservative with confidence scores
4. Include warnings for ambiguous or potentially incorrect data
5. Return valid JSON only, no additional text
`;

    return basePrompt;
  }

  /**
   * Validate and clean extracted data
   */
  private validateAndCleanExtractedData(data: any): ExtractedGymData {
    const cleaned: ExtractedGymData = {
      members: [],
      plans: [],
      payments: [],
      classes: [],
      confidence: 0,
      summary: '',
      warnings: []
    };

    // Validate members
    if (Array.isArray(data.members)) {
      cleaned.members = data.members
        .filter((member: any) => member && typeof member.name === 'string' && member.name.trim())
        .map((member: any) => ({
          name: member.name.trim(),
          email: member.email && typeof member.email === 'string' ? member.email.trim() : undefined,
          phone: member.phone && typeof member.phone === 'string' ? member.phone.trim() : undefined,
          membershipType: member.membershipType && typeof member.membershipType === 'string' ? member.membershipType.trim() : undefined,
          joinDate: member.joinDate && typeof member.joinDate === 'string' ? member.joinDate : undefined,
          status: member.status && typeof member.status === 'string' ? member.status.trim() : undefined,
          address: member.address && typeof member.address === 'string' ? member.address.trim() : undefined,
          emergencyContact: member.emergencyContact && typeof member.emergencyContact === 'string' ? member.emergencyContact.trim() : undefined,
          emergencyPhone: member.emergencyPhone && typeof member.emergencyPhone === 'string' ? member.emergencyPhone.trim() : undefined,
          notes: member.notes && typeof member.notes === 'string' ? member.notes.trim() : undefined,
        }));
    }

    // Validate plans
    if (Array.isArray(data.plans)) {
      cleaned.plans = data.plans
        .filter((plan: any) => plan && typeof plan.name === 'string' && plan.name.trim() && typeof plan.price === 'number')
        .map((plan: any) => ({
          name: plan.name.trim(),
          price: plan.price,
          duration: typeof plan.duration === 'number' ? plan.duration : undefined,
          durationType: plan.durationType && ['days', 'weeks', 'months'].includes(plan.durationType) ? plan.durationType : undefined,
          description: plan.description && typeof plan.description === 'string' ? plan.description.trim() : undefined,
          benefits: Array.isArray(plan.benefits) ? plan.benefits.filter((b: any) => typeof b === 'string') : undefined,
          category: plan.category && typeof plan.category === 'string' ? plan.category.trim() : undefined,
          isActive: typeof plan.isActive === 'boolean' ? plan.isActive : undefined,
        }));
    }

    // Validate payments
    if (Array.isArray(data.payments)) {
      cleaned.payments = data.payments
        .filter((payment: any) => payment && typeof payment.amount === 'number' && typeof payment.date === 'string')
        .map((payment: any) => ({
          memberName: payment.memberName && typeof payment.memberName === 'string' ? payment.memberName.trim() : undefined,
          memberEmail: payment.memberEmail && typeof payment.memberEmail === 'string' ? payment.memberEmail.trim() : undefined,
          amount: payment.amount,
          date: payment.date,
          method: payment.method && typeof payment.method === 'string' ? payment.method.trim() : undefined,
          status: payment.status && typeof payment.status === 'string' ? payment.status.trim() : undefined,
          description: payment.description && typeof payment.description === 'string' ? payment.description.trim() : undefined,
          planName: payment.planName && typeof payment.planName === 'string' ? payment.planName.trim() : undefined,
        }));
    }

    // Validate classes
    if (Array.isArray(data.classes)) {
      cleaned.classes = data.classes
        .filter((cls: any) => cls && typeof cls.name === 'string' && cls.name.trim())
        .map((cls: any) => ({
          name: cls.name.trim(),
          instructor: cls.instructor && typeof cls.instructor === 'string' ? cls.instructor.trim() : undefined,
          schedule: cls.schedule && typeof cls.schedule === 'string' ? cls.schedule.trim() : undefined,
          duration: typeof cls.duration === 'number' ? cls.duration : undefined,
          capacity: typeof cls.capacity === 'number' ? cls.capacity : undefined,
          description: cls.description && typeof cls.description === 'string' ? cls.description.trim() : undefined,
          category: cls.category && typeof cls.category === 'string' ? cls.category.trim() : undefined,
        }));
    }

    // Validate other fields
    cleaned.confidence = typeof data.confidence === 'number' ? Math.max(0, Math.min(1, data.confidence)) : 0;
    cleaned.summary = typeof data.summary === 'string' ? data.summary.trim() : 'No summary available';
    cleaned.warnings = Array.isArray(data.warnings) ? data.warnings.filter((w: any) => typeof w === 'string') : [];

    return cleaned;
  }

  /**
   * Calculate overall confidence based on extracted data and file quality
   */
  private calculateOverallConfidence(data: ExtractedGymData, files: any[]): number {
    let totalConfidence = 0;
    let weights = 0;

    // Base confidence from file processing
    const avgFileConfidence = files.length > 0 ? 
      files.reduce((sum, file) => sum + (file.aiConfidence || 0), 0) / files.length : 0;
    
    totalConfidence += avgFileConfidence * 0.4;
    weights += 0.4;

    // Data completeness factor
    const totalDataPoints = data.members.length + data.plans.length + data.payments.length + data.classes.length;
    if (totalDataPoints > 0) {
      const completenessScore = Math.min(1, totalDataPoints / 10); // Normalize to 0-1
      totalConfidence += completenessScore * 0.3;
      weights += 0.3;
    }

    // Data quality factor
    const membersWithEmail = data.members.filter(m => m.email).length;
    const membersWithPhone = data.members.filter(m => m.phone).length;
    const qualityScore = data.members.length > 0 ? 
      (membersWithEmail + membersWithPhone) / (data.members.length * 2) : 0;
    
    totalConfidence += qualityScore * 0.3;
    weights += 0.3;

    return weights > 0 ? totalConfidence / weights : 0;
  }

  /**
   * Generate a summary of the extracted data
   */
  private async generateSummary(data: ExtractedGymData, migrationRequest: any): Promise<string> {
    const summaryPrompt = `
Generate a concise summary of the gym data migration analysis:

Migration Request: ${migrationRequest.title}
Previous Software: ${migrationRequest.previousSoftwareName || 'Unknown'}

Extracted Data:
- Members: ${data.members.length}
- Membership Plans: ${data.plans.length}
- Payment Records: ${data.payments.length}
- Classes: ${data.classes.length}

Data Quality Issues:
${data.warnings.join('\n')}

Please provide a 2-3 sentence summary of what was successfully extracted and any important considerations for the migration.
`;

    try {
      const response = await this.openaiService.chatCompletion({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'You are a migration specialist providing concise summaries of gym data analysis results.'
          },
          {
            role: 'user',
            content: summaryPrompt
          }
        ],
        temperature: 0.5,
        maxTokens: 300,
        stream: false
      }, 'migration-summary');

      if (response.success && response.data?.choices[0]?.message?.content) {
        return response.data.choices[0].message.content.trim();
      }
    } catch (error) {
      logger.error('Error generating summary', { error });
    }

    // Fallback summary
    return `Processed ${data.members.length} members, ${data.plans.length} plans, ${data.payments.length} payments, and ${data.classes.length} classes from uploaded files. ${data.warnings.length > 0 ? `${data.warnings.length} issues identified that may need attention.` : 'No major issues detected.'}`;
  }
}