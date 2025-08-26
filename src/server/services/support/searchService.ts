import { PrismaClient } from "@prisma/client";
import { TicketStatus, TicketPriority, GymRole } from "@/types/support";

export interface SearchFilters {
  query?: string;
  status?: TicketStatus;
  priority?: TicketPriority;
  originatingRole?: GymRole;
  dashboardContext?: string;
  assignedToSuperAdminUserId?: string;
  createdByAdminProfileId?: string;
  dateRange?: {
    start: Date;
    end: Date;
  };
  page?: number;
  limit?: number;
  sortBy?: "newest" | "oldest" | "updated" | "priority" | "role";
}

export interface SearchResult {
  tickets: any[];
  total: number;
  page: number;
  limit: number;
  pages: number;
  highlights?: {
    [ticketId: string]: {
      subject?: string[];
      content?: string[];
    };
  };
}

export class SearchService {
  constructor(private prisma: PrismaClient) {}

  async searchTickets(
    userId: string,
    filters: SearchFilters,
    userRole: "SUPERADMIN" | GymRole
  ): Promise<SearchResult> {
    const {
      query = "",
      status,
      priority,
      originatingRole,
      dashboardContext,
      assignedToSuperAdminUserId,
      createdByAdminProfileId,
      dateRange,
      page = 1,
      limit = 20,
      sortBy = "newest"
    } = filters;

    const skip = (page - 1) * limit;

    // Build base where clause
    let where: any = {
      deletedAt: null,
    };

    // Apply role-based access control
    if (userRole !== "SUPERADMIN") {
      // Regular users can only see their own tickets from their dashboard context
      where.createdByAdminProfile = {
        userId: userId,
      };
      
      if (dashboardContext) {
        where.dashboardContext = dashboardContext;
      }
    }

    // Apply filters
    if (status) {
      where.status = status;
    }

    if (priority) {
      where.priority = priority;
    }

    if (originatingRole) {
      where.originatingRole = originatingRole;
    }

    if (dashboardContext && userRole === "SUPERADMIN") {
      where.dashboardContext = dashboardContext;
    }

    if (assignedToSuperAdminUserId) {
      where.assignedToSuperAdminUserId = assignedToSuperAdminUserId;
    }

    if (createdByAdminProfileId) {
      where.createdByAdminProfileId = createdByAdminProfileId;
    }

    if (dateRange) {
      where.createdAt = {
        gte: dateRange.start,
        lte: dateRange.end,
      };
    }

    // Apply search query
    if (query.trim()) {
      const searchTerms = query.trim().split(/\s+/);
      const searchConditions = [];

      // Search in ticket fields
      searchConditions.push({
        OR: [
          { subject: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
          { ticketNumber: { contains: query, mode: 'insensitive' } },
          { category: { contains: query, mode: 'insensitive' } },
        ]
      });

      // Search in messages
      searchConditions.push({
        messages: {
          some: {
            content: { contains: query, mode: 'insensitive' }
          }
        }
      });

      // Search in user information (for super admins)
      if (userRole === "SUPERADMIN") {
        searchConditions.push({
          createdByAdminProfile: {
            user: {
              OR: [
                { name: { contains: query, mode: 'insensitive' } },
                { email: { contains: query, mode: 'insensitive' } },
              ]
            }
          }
        });
      }

      where.OR = searchConditions;
    }

    // Build order by clause
    let orderBy: any[] = [];
    switch (sortBy) {
      case "newest":
        orderBy = [{ createdAt: 'desc' }];
        break;
      case "oldest":
        orderBy = [{ createdAt: 'asc' }];
        break;
      case "updated":
        orderBy = [{ updatedAt: 'desc' }];
        break;
      case "priority":
        orderBy = [
          { priority: 'desc' },
          { createdAt: 'desc' }
        ];
        break;
      case "role":
        orderBy = [
          { originatingRole: 'asc' },
          { createdAt: 'desc' }
        ];
        break;
      default:
        orderBy = [{ createdAt: 'desc' }];
    }

    // Execute search
    const [tickets, total] = await Promise.all([
      this.prisma.ticket.findMany({
        where,
        include: {
          createdByAdminProfile: {
            include: { user: true }
          },
          assignedToSuperAdminUser: true,
          messages: {
            take: 1,
            orderBy: { createdAt: 'desc' },
            include: { sender: true }
          },
          _count: {
            select: {
              messages: true,
            }
          }
        },
        orderBy,
        skip,
        take: limit,
      }),
      this.prisma.ticket.count({ where })
    ]);

    // Generate highlights for search results
    const highlights = query.trim() ? this.generateHighlights(tickets, query) : undefined;

    return {
      tickets,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
      highlights,
    };
  }

  async searchMessages(
    userId: string,
    ticketId: string,
    query: string,
    userRole: "SUPERADMIN" | GymRole,
    dashboardContext?: string
  ): Promise<any[]> {
    // First verify user has access to the ticket
    const ticket = await this.prisma.ticket.findFirst({
      where: {
        id: ticketId,
        ...(userRole !== "SUPERADMIN" && {
          createdByAdminProfile: {
            userId: userId,
          },
          ...(dashboardContext && { dashboardContext })
        })
      }
    });

    if (!ticket) {
      throw new Error("Ticket not found or access denied");
    }

    // Search messages within the ticket
    const messages = await this.prisma.message.findMany({
      where: {
        ticketId,
        content: { contains: query, mode: 'insensitive' },
        messageType: { not: 'INTERNAL' }, // Exclude internal notes for non-super admins
      },
      include: {
        sender: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 50, // Limit results
    });

    return messages.map(message => ({
      ...message,
      highlights: this.highlightText(message.content, query),
    }));
  }

  async getSearchSuggestions(
    userId: string,
    query: string,
    userRole: "SUPERADMIN" | GymRole,
    dashboardContext?: string
  ): Promise<string[]> {
    if (query.length < 2) return [];

    // Build where clause for suggestions
    let where: any = {
      deletedAt: null,
    };

    if (userRole !== "SUPERADMIN") {
      where.createdByAdminProfile = {
        userId: userId,
      };
      
      if (dashboardContext) {
        where.dashboardContext = dashboardContext;
      }
    }

    // Get suggestions from ticket subjects and categories
    const tickets = await this.prisma.ticket.findMany({
      where: {
        ...where,
        OR: [
          { subject: { contains: query, mode: 'insensitive' } },
          { category: { contains: query, mode: 'insensitive' } },
        ]
      },
      select: {
        subject: true,
        category: true,
        tags: true,
      },
      take: 10,
    });

    const suggestions = new Set<string>();

    tickets.forEach(ticket => {
      // Add subject words
      const subjectWords = ticket.subject.toLowerCase().split(/\s+/);
      subjectWords.forEach(word => {
        if (word.includes(query.toLowerCase()) && word.length > 2) {
          suggestions.add(word);
        }
      });

      // Add category
      if (ticket.category && ticket.category.toLowerCase().includes(query.toLowerCase())) {
        suggestions.add(ticket.category);
      }

      // Add tags
      ticket.tags.forEach(tag => {
        if (tag.toLowerCase().includes(query.toLowerCase())) {
          suggestions.add(tag);
        }
      });
    });

    return Array.from(suggestions).slice(0, 5);
  }

  private generateHighlights(tickets: any[], query: string): { [ticketId: string]: { subject?: string[]; content?: string[] } } {
    const highlights: { [ticketId: string]: { subject?: string[]; content?: string[] } } = {};

    tickets.forEach(ticket => {
      const ticketHighlights: { subject?: string[]; content?: string[] } = {};

      // Highlight in subject
      if (ticket.subject.toLowerCase().includes(query.toLowerCase())) {
        ticketHighlights.subject = this.highlightText(ticket.subject, query);
      }

      // Highlight in description
      if (ticket.description.toLowerCase().includes(query.toLowerCase())) {
        ticketHighlights.content = this.highlightText(ticket.description, query);
      }

      if (Object.keys(ticketHighlights).length > 0) {
        highlights[ticket.id] = ticketHighlights;
      }
    });

    return highlights;
  }

  private highlightText(text: string, query: string): string[] {
    const regex = new RegExp(`(${query})`, 'gi');
    const parts = text.split(regex);
    
    return parts.map((part, index) => {
      if (part.toLowerCase() === query.toLowerCase()) {
        return `<mark>${part}</mark>`;
      }
      return part;
    });
  }

  async getPopularSearchTerms(
    userRole: "SUPERADMIN" | GymRole,
    dashboardContext?: string,
    limit: number = 10
  ): Promise<string[]> {
    // This would typically be implemented with a search analytics table
    // For now, return common terms based on ticket categories and tags
    
    let where: any = {
      deletedAt: null,
    };

    if (userRole !== "SUPERADMIN" && dashboardContext) {
      where.dashboardContext = dashboardContext;
    }

    const tickets = await this.prisma.ticket.findMany({
      where,
      select: {
        category: true,
        tags: true,
      },
      take: 100,
    });

    const termCounts = new Map<string, number>();

    tickets.forEach(ticket => {
      if (ticket.category) {
        const count = termCounts.get(ticket.category) || 0;
        termCounts.set(ticket.category, count + 1);
      }

      ticket.tags.forEach(tag => {
        const count = termCounts.get(tag) || 0;
        termCounts.set(tag, count + 1);
      });
    });

    return Array.from(termCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([term]) => term);
  }
}