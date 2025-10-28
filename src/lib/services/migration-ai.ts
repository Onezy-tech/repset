import { logger } from '../logger';
import { OpenAIService } from './openai';

interface FileData {
  id: string;
  originalFileName: string;
  fileUrl: string;
  fileType: string;
  mimeType: string;
  description?: string;
  containsMembers?: boolean;
  containsPlans?: boolean;
  containsPayments?: boolean;
  containsClasses?: boolean;
}

// Flexible data structure for any type of gym data
interface ExtractedDataItem {
  id: string;
  type: string; // e.g., 'member', 'staff', 'equipment', 'class', 'plan', 'payment', etc.
  data: Record<string, any>; // Flexible data structure
  confidence?: number;
  source?: string; // Which file this came from
}

interface ExtractedDataCategory {
  category: string; // e.g., 'Members', 'Staff', 'Equipment', 'Classes', etc.
  description: string;
  items: ExtractedDataItem[];
  totalCount: number;
  confidence: number;
}

interface ProcessingResult {
  success: boolean;
  message: string;
  extractedData?: {
    categories: ExtractedDataCategory[];
    summary: {
      totalItems: number;
      categoriesFound: string[];
      overallConfidence: number;
      processingNotes?: string[];
    };
  };
  confidence?: number;
  processingTime?: number;
}

/**
 * Download and read file content from URL
 */
async function downloadFileContent(fileUrl: string, mimeType: string): Promise<string | { type: 'image'; url: string }> {
  try {
    const response = await fetch(fileUrl);
    if (!response.ok) {
      throw new Error(`Failed to download file: ${response.statusText}`);
    }

    // Handle different file types
    if (mimeType.includes('image/')) {
      // For images, return the URL for vision processing
      return { type: 'image', url: fileUrl };
    } else if (mimeType.includes('text/') || mimeType.includes('application/json')) {
      return await response.text();
    } else if (mimeType.includes('application/vnd.ms-excel') || mimeType.includes('text/csv')) {
      // For CSV/Excel files, we'll get the raw text content
      return await response.text();
    } else {
      throw new Error(`Unsupported file type: ${mimeType}`);
    }
  } catch (error) {
    logger.error('Failed to download file content', error, { fileUrl, mimeType });
    throw error;
  }
}

/**
 * Repair truncated or malformed JSON with aggressive truncation handling
 */
function repairTruncatedJSON(jsonString: string): string {
  let repaired = jsonString.trim();

  // Remove markdown code blocks
  if (repaired.startsWith('```json')) {
    repaired = repaired.replace(/^```json\s*/, '').replace(/\s*```$/, '');
  } else if (repaired.startsWith('```')) {
    repaired = repaired.replace(/^```\s*/, '').replace(/\s*```$/, '');
  }

  // Extract JSON from mixed content
  if (repaired.includes('{') && repaired.includes('}')) {
    const jsonStart = repaired.indexOf('{');
    const jsonEnd = repaired.lastIndexOf('}') + 1;
    if (jsonStart !== -1 && jsonEnd > jsonStart) {
      repaired = repaired.substring(jsonStart, jsonEnd);
    }
  }

  // Strategy 1: Find the last complete item and truncate there
  // Look for patterns that indicate complete JSON structures
  const completeItemPatterns = [
    /}\s*,\s*\{/g,  // Between items in array
    /}\s*\]/g,      // End of array
    /}\s*,\s*"[^"]+"\s*:/g, // End of object property
    /"\s*,\s*"[^"]+"\s*:/g, // Between string properties
    /\d+\s*,\s*"[^"]+"\s*:/g, // Between number and next property
  ];

  let lastCompletePosition = -1;

  for (const pattern of completeItemPatterns) {
    pattern.lastIndex = 0; // Reset regex state
    let match;
    while ((match = pattern.exec(repaired)) !== null) {
      if (match[0].includes('}')) {
        lastCompletePosition = Math.max(lastCompletePosition, match.index + match[0].indexOf('}'));
      }
    }
  }

  // If we found a complete item, truncate there and add proper closing
  if (lastCompletePosition > 0) {
    repaired = repaired.substring(0, lastCompletePosition + 1);

    // Count unclosed structures after truncation
    const openBraces = (repaired.match(/\{/g) || []).length;
    const closeBraces = (repaired.match(/\}/g) || []).length;
    const openBrackets = (repaired.match(/\[/g) || []).length;
    const closeBrackets = (repaired.match(/\]/g) || []).length;

    // Add missing closing brackets/braces
    for (let i = 0; i < openBrackets - closeBrackets; i++) {
      repaired += ']';
    }
    for (let i = 0; i < openBraces - closeBraces; i++) {
      repaired += '}';
    }

    return repaired;
  }

  // Strategy 2: If no complete items found, try to salvage what we can
  // Remove any incomplete trailing content
  const truncationPatterns = [
    /,\s*"[^"]*":\s*"[^"]*$/,  // Incomplete field at end
    /,\s*"[^"]*":\s*[^,}\]]*$/,  // Incomplete value at end
    /,\s*"[^"]*$/,  // Incomplete key at end
    /,\s*\{[^}]*$/,  // Incomplete object at end
    /"[^"]*$/,  // Incomplete string at end
  ];

  for (const pattern of truncationPatterns) {
    repaired = repaired.replace(pattern, '');
  }

  // Remove trailing commas
  repaired = repaired.replace(/,(\s*[}\]])/g, '$1');

  // Ensure proper JSON structure closure
  const openBraces = (repaired.match(/\{/g) || []).length;
  const closeBraces = (repaired.match(/\}/g) || []).length;
  const openBrackets = (repaired.match(/\[/g) || []).length;
  const closeBrackets = (repaired.match(/\]/g) || []).length;

  // Add missing closing braces/brackets
  for (let i = 0; i < openBraces - closeBraces; i++) {
    repaired += '}';
  }
  for (let i = 0; i < openBrackets - closeBrackets; i++) {
    repaired += ']';
  }

  return repaired;
}

/**
 * Fallback data extraction using simple pattern matching
 */
function extractFallbackData(content: string, fileName: string): {
  categories: ExtractedDataCategory[];
  summary: {
    totalItems: number;
    categoriesFound: string[];
    overallConfidence: number;
    processingNotes?: string[];
  };
} {
  const categories: ExtractedDataCategory[] = [];

  // Try to extract any recognizable patterns from the content
  const patterns = {
    emails: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
    names: /"name":\s*"([^"]+)"/g,
    plans: /"plan":\s*"([^"]+)"/g,
    status: /"status":\s*"([^"]+)"/g,
  };

  const extractedEmails = [...content.matchAll(patterns.emails)];
  const extractedNames = [...content.matchAll(patterns.names)];

  if (extractedEmails.length > 0 || extractedNames.length > 0) {
    const items: ExtractedDataItem[] = [];

    // Create basic items from extracted patterns
    for (let i = 0; i < Math.min(extractedNames.length, 5); i++) {
      const name = extractedNames[i]?.[1];
      const email = extractedEmails[i]?.[0];

      if (name || email) {
        items.push({
          id: `fallback-${i + 1}`,
          type: 'member',
          data: {
            name: name || 'Unknown',
            email: email || 'unknown@example.com'
          },
          confidence: 0.6
        });
      }
    }

    if (items.length > 0) {
      categories.push({
        category: 'Members',
        description: 'Extracted member information (fallback)',
        items,
        totalCount: items.length,
        confidence: 0.6
      });
    }
  }

  return {
    categories,
    summary: {
      totalItems: categories.reduce((sum, cat) => sum + cat.totalCount, 0),
      categoriesFound: categories.map(cat => cat.category),
      overallConfidence: 0.6,
      processingNotes: ['Used fallback pattern extraction']
    }
  };
}
/**

 * Extract data from images using chunked approach when response is too large
 */
async function extractDataWithChunking(
  fileContent: { type: 'image'; url: string },
  fileName: string,
  fileType: string,
  openaiService: OpenAIService
): Promise<{
  categories: ExtractedDataCategory[];
  summary: {
    totalItems: number;
    categoriesFound: string[];
    overallConfidence: number;
    processingNotes?: string[];
  };
}> {
  // For images, we'll ask the AI to focus on different sections or data types
  const dataTypes = ['Members', 'Staff', 'Plans', 'Payments', 'Classes', 'Equipment'];
  const allCategories: Map<string, ExtractedDataCategory> = new Map();
  const processingNotes: string[] = [];

  for (const dataType of dataTypes) {
    try {
      const focusedPrompt = `You are extracting ${dataType} data from a gym management screenshot. 

FOCUS ONLY ON: ${dataType} information
IGNORE: Other data types not related to ${dataType}

Extract ONLY ${dataType} data in this JSON format:
{
  "categories": [
    {
      "category": "${dataType}",
      "description": "${dataType} information",
      "items": [
        // Extract ALL ${dataType} items you can see
      ],
      "totalCount": 0,
      "confidence": 0.9
    }
  ],
  "summary": {
    "totalItems": 0,
    "categoriesFound": ["${dataType}"],
    "overallConfidence": 0.9
  }
}

Return ONLY valid JSON. If no ${dataType} data found, return empty items array.`;

      const messages: any[] = [
        { role: 'system', content: focusedPrompt },
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: `Extract ${dataType} data from: ${fileName}`
            },
            {
              type: 'image_url',
              image_url: {
                url: fileContent.url,
                detail: 'high' // Use high detail for better extraction
              }
            }
          ]
        }
      ];

      const response = await openaiService.chatCompletion({
        model: 'gpt-4o',
        messages,
        temperature: 0,
        maxTokens: 4000, // Smaller chunks
      });

      if (response.success && response.data?.choices[0]?.message.content) {
        const content = response.data.choices[0].message.content;
        const cleanedContent = repairTruncatedJSON(content);

        try {
          const extractedData = JSON.parse(cleanedContent);
          if (extractedData.categories && extractedData.categories.length > 0) {
            const category = extractedData.categories[0];
            if (category.items && category.items.length > 0) {
              allCategories.set(dataType, category);
              processingNotes.push(`✓ ${dataType}: ${category.items.length} items`);
              logger.info(`Extracted ${dataType} data`, { fileName, itemCount: category.items.length });
            }
          }
        } catch (parseError) {
          logger.warn(`Failed to parse ${dataType} data`, { fileName, error: parseError });
          processingNotes.push(`✗ ${dataType}: Parse error`);
        }
      }
    } catch (error) {
      logger.warn(`Failed to extract ${dataType} data`, { fileName, error });
      processingNotes.push(`✗ ${dataType}: Extraction error`);
    }
  }

  const finalCategories = Array.from(allCategories.values());
  const totalItems = finalCategories.reduce((sum, cat) => sum + cat.totalCount, 0);

  return {
    categories: finalCategories,
    summary: {
      totalItems,
      categoriesFound: finalCategories.map(cat => cat.category),
      overallConfidence: finalCategories.length > 0 ? 0.85 : 0.1,
      processingNotes: [...processingNotes, 'Used chunked extraction strategy']
    }
  };
}

/**
 * Extract data from text files in chunks when content is too large
 */
async function extractTextDataInChunks(
  textContent: string,
  fileName: string,
  fileType: string,
  openaiService: OpenAIService
): Promise<{
  categories: ExtractedDataCategory[];
  summary: {
    totalItems: number;
    categoriesFound: string[];
    overallConfidence: number;
    processingNotes?: string[];
  };
}> {
  const lines = textContent.split('\n');
  const chunkSize = 100; // Process 100 lines at a time
  const allCategories: Map<string, ExtractedDataCategory> = new Map();
  const processingNotes: string[] = [];

  // If it's a CSV, keep the header for each chunk
  const isCSV = fileType.includes('csv') || textContent.includes(',');
  const header = isCSV && lines.length > 0 ? lines[0] : '';

  for (let i = isCSV ? 1 : 0; i < lines.length; i += chunkSize) {
    const chunkLines = lines.slice(i, i + chunkSize);
    const chunkContent = isCSV ? [header, ...chunkLines].join('\n') : chunkLines.join('\n');

    if (chunkContent.trim().length === 0) continue;

    try {
      const systemPrompt = `Extract gym data from this text chunk. Return ONLY valid JSON with all data found.

{
  "categories": [
    {
      "category": "DataType",
      "description": "Description",
      "items": [
        // ALL items from this chunk
      ],
      "totalCount": 0,
      "confidence": 0.9
    }
  ],
  "summary": {
    "totalItems": 0,
    "categoriesFound": [],
    "overallConfidence": 0.9
  }
}`;

      const messages: any[] = [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Extract data from chunk ${Math.floor(i / chunkSize) + 1}:\n\n${chunkContent}` }
      ];

      const response = await openaiService.chatCompletion({
        model: 'gpt-4',
        messages,
        temperature: 0,
        maxTokens: 6000,
      });

      if (response.success && response.data?.choices[0]?.message.content) {
        const content = response.data.choices[0].message.content;
        const cleanedContent = repairTruncatedJSON(content);

        try {
          const extractedData = JSON.parse(cleanedContent);
          if (extractedData.categories) {
            extractedData.categories.forEach((category: ExtractedDataCategory) => {
              if (category.items && category.items.length > 0) {
                if (allCategories.has(category.category)) {
                  // Merge with existing category
                  const existing = allCategories.get(category.category)!;
                  existing.items.push(...category.items);
                  existing.totalCount += category.totalCount;
                } else {
                  // Add new category
                  allCategories.set(category.category, { ...category });
                }
              }
            });
            processingNotes.push(`✓ Chunk ${Math.floor(i / chunkSize) + 1}: ${extractedData.summary.totalItems} items`);
          }
        } catch (parseError) {
          logger.warn(`Failed to parse chunk ${Math.floor(i / chunkSize) + 1}`, { fileName, error: parseError });
          processingNotes.push(`✗ Chunk ${Math.floor(i / chunkSize) + 1}: Parse error`);
        }
      }
    } catch (error) {
      logger.warn(`Failed to process chunk ${Math.floor(i / chunkSize) + 1}`, { fileName, error });
      processingNotes.push(`✗ Chunk ${Math.floor(i / chunkSize) + 1}: Processing error`);
    }
  }

  const finalCategories = Array.from(allCategories.values());
  const totalItems = finalCategories.reduce((sum, cat) => sum + cat.totalCount, 0);

  return {
    categories: finalCategories,
    summary: {
      totalItems,
      categoriesFound: finalCategories.map(cat => cat.category),
      overallConfidence: finalCategories.length > 0 ? 0.85 : 0.1,
      processingNotes: [...processingNotes, `Processed ${Math.ceil(lines.length / chunkSize)} chunks`]
    }
  };
}

/**
 * Use AI to extract structured data from file content or images
 */
async function extractDataWithAI(
  fileContent: string | { type: 'image'; url: string },
  fileName: string,
  fileType: string,
  openaiService: OpenAIService
): Promise<{
  categories: ExtractedDataCategory[];
  summary: {
    totalItems: number;
    categoriesFound: string[];
    overallConfidence: number;
    processingNotes?: string[];
  };
}> {

  const isImage = typeof fileContent === 'object' && fileContent.type === 'image';

  const systemPrompt = `You are an advanced data extraction AI specialized in gym/fitness center data migration. Your job is to intelligently analyze ${isImage ? 'images and' : ''} content and extract ANY type of gym-related data.

${isImage ? `
ADVANCED IMAGE ANALYSIS:
- Examine the entire image systematically
- Identify the TYPE of data (members, staff, equipment, schedules, payments, etc.)
- Extract text from tables, forms, handwritten notes, screenshots
- Read headers and labels to understand data context
- Recognize different data formats (lists, tables, forms, charts)
- Pay attention to visual cues and organizational structure
` : ''}

INTELLIGENT EXTRACTION APPROACH:
1. IDENTIFY what type of data this is (don't assume it's members/plans)
2. UNDERSTAND the context and purpose of the data
3. EXTRACT all visible information accurately
4. CATEGORIZE data appropriately based on content
5. PRESERVE original structure and relationships
6. GENERATE appropriate field names based on the data

SUPPORTED DATA TYPES (but not limited to):
- Members/Customers (names, contacts, memberships, etc.)
- Staff/Employees (names, roles, schedules, salaries, etc.)
- Equipment (names, brands, purchase dates, maintenance, etc.)
- Classes/Sessions (names, instructors, schedules, capacity, etc.)
- Membership Plans (names, prices, durations, features, etc.)
- Payments/Transactions (amounts, dates, methods, etc.)
- Schedules (class times, staff shifts, maintenance, etc.)
- Inventory (supplements, merchandise, supplies, etc.)
- Facilities (rooms, areas, capacity, equipment, etc.)
- Expenses (utilities, rent, supplies, maintenance, etc.)
- Reports (attendance, revenue, performance metrics, etc.)

RESPONSE FORMAT - FLEXIBLE CATEGORIZATION:
Return ONLY valid JSON with this structure:

{
  "categories": [
    {
      "category": "Members",
      "description": "Customer/member information",
      "items": [
        {
          "id": "member-1",
          "type": "member",
          "data": {
            "name": "John Doe",
            "email": "john@email.com",
            "phone": "1234567890",
            "membershipType": "Premium",
            "joinDate": "2024-01-15",
            "status": "Active"
          },
          "confidence": 0.95
        }
      ],
      "totalCount": 1,
      "confidence": 0.95
    }
  ],
  "summary": {
    "totalItems": 1,
    "categoriesFound": ["Members"],
    "overallConfidence": 0.95,
    "processingNotes": ["Extracted member data from table format"]
  }
}

CRITICAL REQUIREMENTS:
- Analyze WHAT TYPE of data this actually is
- Don't force data into predefined categories
- Create appropriate categories based on actual content
- Extract ALL visible data accurately
- Use descriptive field names that match the data
- Response must be ONLY valid JSON
- NO markdown, explanations, or extra text
- If unclear, return empty categories with low confidence
- IMPORTANT: LIMIT TO MAXIMUM 5 ITEMS PER CATEGORY to prevent truncation
- Keep individual data objects concise with only essential fields
- Prioritize data quality over quantity
- If you see many items, extract the first 5 most complete ones only`;

  let messages: any[];
  let model: 'gpt-4' | 'gpt-4o';

  if (isImage) {
    // Handle image processing with GPT-4o Vision
    messages = [
      { role: 'system', content: systemPrompt },
      {
        role: 'user',
        content: [
          {
            type: 'text',
            text: `Extract gym data from image: ${fileName}

Find members, plans, payments, classes. Return JSON only.`
          },
          {
            type: 'image_url',
            image_url: {
              url: fileContent.url,
              detail: 'auto' // Auto detail for faster processing
            }
          }
        ]
      }
    ];
    model = 'gpt-4o'; // Use GPT-4o which supports vision
  } else {
    // Handle text/document processing
    const textContent = fileContent as string;
    const contentPreview = textContent.substring(0, 1000);
    const isCSV = fileType.includes('csv') || contentPreview.includes(',') || contentPreview.includes(';');
    const isJSON = fileType.includes('json') || contentPreview.trim().startsWith('{') || contentPreview.trim().startsWith('[');

    let processedContent = textContent;

    // For large files, take a more strategic sample
    if (textContent.length > 15000) {
      const lines = textContent.split('\n');
      if (isCSV && lines.length > 100) {
        // For CSV: Take header + first 50 rows + sample from middle and end
        const header = lines[0];
        const firstRows = lines.slice(1, 51);
        const middleRows = lines.slice(Math.floor(lines.length / 2), Math.floor(lines.length / 2) + 25);
        const lastRows = lines.slice(-25);
        processedContent = [header, ...firstRows, ...middleRows, ...lastRows].join('\n');
      } else {
        processedContent = textContent.substring(0, 15000);
      }
    }

    const userPrompt = `EXTRACT DATA FROM: ${fileName}
TYPE: ${fileType}
FORMAT: ${isCSV ? 'CSV/Tabular' : isJSON ? 'JSON' : 'Text'}

DATA:
${processedContent}

Extract all gym data into the required JSON format.`;

    messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ];
    model = 'gpt-4'; // Use GPT-4 for text processing
  }

  try {
    // Create a custom OpenAI service with extended timeout for migration processing
    const migrationOpenAI = new OpenAIService({
      timeout: 120000, // 2 minutes timeout for complex image processing
    });

    const response = await migrationOpenAI.chatCompletion({
      model,
      messages,
      temperature: 0, // Zero temperature for maximum consistency
      maxTokens: isImage ? 6000 : 8000, // Further increased tokens to prevent truncation
    });

    if (!response.success) {
      throw new Error(`AI extraction failed: ${response.error?.userMessage}`);
    }

    const content = response.data?.choices[0]?.message.content;
    if (!content) {
      throw new Error('No content returned from AI');
    }

    // Check if response was truncated due to token limits
    const finishReason = response.data?.choices[0]?.finishReason;
    if (finishReason === 'length') {
      logger.warn('AI response was truncated, trying chunked approach', { fileName, finishReason });

      // Try chunked extraction for images or large text files
      if (isImage) {
        return await extractDataWithChunking(fileContent, fileName, fileType, openaiService);
      } else if (typeof fileContent === 'string' && fileContent.length > 10000) {
        return await extractTextDataInChunks(fileContent, fileName, fileType, openaiService);
      }
    }

    // Clean and repair the JSON response
    const cleanedContent = repairTruncatedJSON(content);

    // If AI says it can't process, return empty structure
    if (cleanedContent.toLowerCase().includes("i'm unable") ||
      cleanedContent.toLowerCase().includes("cannot") ||
      cleanedContent.toLowerCase().includes("sorry")) {
      logger.warn('AI unable to process file, returning empty structure', { fileName, content: cleanedContent.substring(0, 200) });
      return {
        categories: [],
        summary: {
          totalItems: 0,
          categoriesFound: [],
          overallConfidence: 0.1,
          processingNotes: ['AI unable to process file']
        }
      };
    }

    let extractedData;
    try {
      // Parse the JSON response
      extractedData = JSON.parse(cleanedContent);
    } catch (parseError) {
      logger.error('JSON parsing failed', {
        fileName,
        originalContent: content.substring(0, 1000),
        cleanedContent: cleanedContent.substring(0, 1000),
        error: parseError instanceof Error ? parseError.message : String(parseError),
        stack: parseError instanceof Error ? parseError.stack : undefined
      });

      // Try a more aggressive repair
      const repairedContent = repairTruncatedJSON(content);

      try {
        extractedData = JSON.parse(repairedContent);
        logger.info('JSON parsing succeeded after aggressive repair', { fileName });
      } catch (secondParseError) {
        logger.error('JSON parsing failed even after repairs', {
          fileName,
          repairedContent: repairedContent.substring(0, 500),
          secondError: secondParseError instanceof Error ? secondParseError.message : String(secondParseError)
        });

        // Last resort: Try to extract any recognizable data patterns from the raw content
        const fallbackData = extractFallbackData(content, fileName);
        if (fallbackData.categories.length > 0) {
          logger.info('Fallback data extraction succeeded', { fileName, itemsFound: fallbackData.summary.totalItems });
          return fallbackData;
        }

        // Return empty structure if all parsing attempts fail
        return {
          categories: [],
          summary: {
            totalItems: 0,
            categoriesFound: [],
            overallConfidence: 0.1,
            processingNotes: ['JSON parsing failed after multiple repair attempts']
          }
        };
      }
    }

    // Validate the structure and provide defaults
    if (!extractedData || typeof extractedData !== 'object') {
      throw new Error('Invalid data structure returned from AI');
    }

    // Validate and return the flexible structure
    if (!extractedData.categories || !Array.isArray(extractedData.categories)) {
      // Fallback: try to convert old format to new format
      const categories: ExtractedDataCategory[] = [];

      if (extractedData.members?.length > 0) {
        categories.push({
          category: 'Members',
          description: 'Customer/member information',
          items: extractedData.members.map((member: any, index: number) => ({
            id: member.id || `member-${index + 1}`,
            type: 'member',
            data: member,
            confidence: 0.8
          })),
          totalCount: extractedData.members.length,
          confidence: 0.8
        });
      }

      if (extractedData.plans?.length > 0) {
        categories.push({
          category: 'Plans',
          description: 'Membership plans and packages',
          items: extractedData.plans.map((plan: any, index: number) => ({
            id: plan.id || `plan-${index + 1}`,
            type: 'plan',
            data: plan,
            confidence: 0.8
          })),
          totalCount: extractedData.plans.length,
          confidence: 0.8
        });
      }

      if (extractedData.payments?.length > 0) {
        categories.push({
          category: 'Payments',
          description: 'Payment and transaction records',
          items: extractedData.payments.map((payment: any, index: number) => ({
            id: payment.id || `payment-${index + 1}`,
            type: 'payment',
            data: payment,
            confidence: 0.8
          })),
          totalCount: extractedData.payments.length,
          confidence: 0.8
        });
      }

      if (extractedData.classes?.length > 0) {
        categories.push({
          category: 'Classes',
          description: 'Fitness classes and sessions',
          items: extractedData.classes.map((classItem: any, index: number) => ({
            id: classItem.id || `class-${index + 1}`,
            type: 'class',
            data: classItem,
            confidence: 0.8
          })),
          totalCount: extractedData.classes.length,
          confidence: 0.8
        });
      }

      return {
        categories,
        summary: {
          totalItems: categories.reduce((sum, cat) => sum + cat.totalCount, 0),
          categoriesFound: categories.map(cat => cat.category),
          overallConfidence: extractedData.confidence || 0.8,
          processingNotes: ['Converted from legacy format']
        }
      };
    }

    return {
      categories: extractedData.categories || [],
      summary: extractedData.summary || {
        totalItems: 0,
        categoriesFound: [],
        overallConfidence: 0.1,
        processingNotes: ['No data extracted']
      }
    };

  } catch (error) {
    logger.error('AI extraction failed', error, { fileName, fileType });
    throw error;
  }
}
/**

 * Process migration files and extract structured data using AI
 */
// Helper function to save individual file results to localStorage
function saveFileResultToLocalStorage(fileName: string, result: any) {
  if (typeof window !== 'undefined') {
    try {
      const storageKey = `migration_file_${fileName.replace(/[^a-zA-Z0-9]/g, '_')}`;
      localStorage.setItem(storageKey, JSON.stringify({
        fileName,
        timestamp: new Date().toISOString(),
        result
      }));
      logger.info('File result saved to localStorage', { fileName, storageKey });
    } catch (error) {
      logger.warn('Failed to save to localStorage', { fileName, error });
    }
  }
}

export async function processMigrationFiles(
  files: FileData[]
): Promise<ProcessingResult> {
  const startTime = Date.now();

  try {
    logger.info('Starting AI migration processing', { fileCount: files.length });

    if (!files || files.length === 0) {
      return {
        success: false,
        message: 'No files provided for processing'
      };
    }

    // Clear previous results from localStorage
    if (typeof window !== 'undefined') {
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('migration_file_')) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach(key => localStorage.removeItem(key));
    }

    // Initialize aggregated results with flexible structure
    const allCategories: Map<string, ExtractedDataCategory> = new Map();
    const confidenceScores: number[] = [];
    const processingNotes: string[] = [];
    const successfulFiles: string[] = [];
    const failedFiles: string[] = [];

    // Process each file individually with complete error isolation
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!file) {
        logger.warn('Skipping undefined file at index', { index: i });
        continue;
      }

      const fileNumber = i + 1;

      try {
        logger.info('Processing file', {
          fileName: file.originalFileName,
          fileType: file.fileType,
          progress: `${fileNumber}/${files.length}`
        });

        // Process this file completely independently
        const fileResult = await processIndividualFile(file);

        if (fileResult.success && fileResult.extractedData) {
          // Save successful result to localStorage immediately
          saveFileResultToLocalStorage(file.originalFileName, fileResult.extractedData);

          // Merge categories from this file
          fileResult.extractedData.categories.forEach((category: ExtractedDataCategory) => {
            if (allCategories.has(category.category)) {
              // Merge with existing category
              const existing = allCategories.get(category.category)!;
              existing.items.push(...category.items);
              existing.totalCount += category.totalCount;
              existing.confidence = (existing.confidence + category.confidence) / 2;
            } else {
              // Add new category
              allCategories.set(category.category, { ...category });
            }
          });

          confidenceScores.push(fileResult.extractedData.summary.overallConfidence);
          processingNotes.push(`✓ ${file.originalFileName}: ${fileResult.extractedData.summary.totalItems} items`);
          successfulFiles.push(file.originalFileName);

          logger.info('File processed successfully', {
            fileName: file.originalFileName,
            categoriesFound: fileResult.extractedData.categories.map((c: any) => `${c.category}(${c.totalCount})`).join(', '),
            totalItems: fileResult.extractedData.summary.totalItems,
            confidence: fileResult.extractedData.summary.overallConfidence
          });
        } else {
          // File failed but continue with others
          failedFiles.push(file.originalFileName);
          processingNotes.push(`✗ ${file.originalFileName}: ${fileResult.message || 'Processing failed'}`);

          logger.warn('File processing failed, continuing with others', {
            fileName: file.originalFileName,
            error: fileResult.message
          });
        }
      } catch (fileError) {
        // Individual file error - log and continue
        failedFiles.push(file.originalFileName);
        processingNotes.push(`✗ ${file.originalFileName}: ${fileError instanceof Error ? fileError.message : 'Unknown error'}`);

        logger.error('Failed to process file', {
          fileName: file.originalFileName,
          error: fileError instanceof Error ? fileError.message : String(fileError),
          stack: fileError instanceof Error ? fileError.stack : undefined
        });

        // Continue processing other files
        continue;
      }
    }

    // Convert map to array
    const finalCategories = Array.from(allCategories.values());
    const totalItems = finalCategories.reduce((sum, cat) => sum + cat.totalCount, 0);
    const overallConfidence = confidenceScores.length > 0
      ? confidenceScores.reduce((sum, score) => sum + score, 0) / confidenceScores.length
      : 0;

    const processingTime = Date.now() - startTime;

    // Determine success based on whether we got any data
    const success = totalItems > 0;
    const message = success
      ? `Successfully processed ${successfulFiles.length}/${files.length} files. Extracted ${totalItems} items across ${finalCategories.length} categories.`
      : `Failed to extract data from any files. ${failedFiles.length} files failed processing.`;

    logger.info('AI migration processing completed', {
      totalFiles: files.length,
      successfulFiles: successfulFiles.length,
      failedFiles: failedFiles.length,
      totalItems,
      categoriesFound: finalCategories.map(c => `${c.category}(${c.totalCount})`).join(', '),
      overallConfidence,
      processingTime
    });

    return {
      success,
      message,
      extractedData: success ? {
        categories: finalCategories,
        summary: {
          totalItems,
          categoriesFound: finalCategories.map(cat => cat.category),
          overallConfidence,
          processingNotes: [
            ...processingNotes,
            `Processed ${successfulFiles.length}/${files.length} files successfully`,
            `Total processing time: ${(processingTime / 1000).toFixed(1)}s`
          ]
        }
      } : undefined,
      confidence: overallConfidence,
      processingTime
    };

  } catch (error) {
    const processingTime = Date.now() - startTime;
    logger.error('AI migration processing failed', {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      processingTime
    });

    return {
      success: false,
      message: `Processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      processingTime
    };
  }
}

// New function to process individual files with complete isolation
async function processIndividualFile(file: FileData): Promise<{
  success: boolean;
  message?: string;
  extractedData?: any;
}> {
  try {
    // Create individual OpenAI service for this file
    const openaiService = new OpenAIService();

    // Download file content with timeout
    const fileContent = await Promise.race([
      downloadFileContent(file.fileUrl, file.mimeType),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('File download timeout')), 60000)
      )
    ]) as string | { type: 'image'; url: string };

    // Validate content based on type
    if (!fileContent) {
      return { success: false, message: 'File content is null' };
    }

    if (typeof fileContent === 'string' && fileContent.trim().length === 0) {
      return { success: false, message: 'File is empty' };
    }

    if (typeof fileContent === 'object' && fileContent.type === 'image' && !fileContent.url) {
      return { success: false, message: 'Image URL is missing' };
    }

    // Extract data using AI with timeout
    const extractedData = await Promise.race([
      extractDataWithAI(
        fileContent,
        file.originalFileName,
        file.fileType,
        openaiService
      ),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('AI extraction timeout')), 90000)
      )
    ]) as {
      categories: ExtractedDataCategory[];
      summary: {
        totalItems: number;
        categoriesFound: string[];
        overallConfidence: number;
        processingNotes?: string[];
      };
    };

    if (!extractedData || !extractedData.categories || extractedData.categories.length === 0) {
      return { success: false, message: 'No data extracted from file' };
    }

    return {
      success: true,
      extractedData
    };

  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error processing file'
    };
  }
}