// Migration-related TypeScript interfaces

export interface MigrationData {
    title: string;
    previousSoftware: string;
    memberCount: string;
    planCount: string;
    urgency: 'low' | 'medium' | 'high' | 'urgent';
    dataDescription: string;
    additionalNotes: string;
}

export interface UploadedFile {
    id: string | number;
    file: File;
    name: string;
    size: number;
    type: string;
    url: string;
    status: 'uploaded' | 'pending' | 'error';
    description: string;
}

export interface MigrationPlan {
    estimatedTime: string;
    complexity: string;
    dataEntities: DataEntity[];
    steps: MigrationStep[];
    risks: Risk[];
}

export interface DataEntity {
    name: string;
    count: string | number;
    status: 'ready' | 'analyzing' | 'pending';
}

export interface MigrationStep {
    step: number;
    title: string;
    description: string;
    duration: string;
    status: 'pending' | 'in-progress' | 'completed';
}

export interface Risk {
    level: 'low' | 'medium' | 'high';
    message: string;
}

export interface FormErrors {
    title?: string;
    previousSoftware?: string;
    memberCount?: string;
    planCount?: string;
    dataDescription?: string;
    [key: string]: string | undefined;
}

// Component Props Interfaces
export interface FileUploadStepProps {
    migrationData: MigrationData;
    onFilesUpload: (files: UploadedFile[]) => void;
    onBack: () => void;
    existingFiles?: UploadedFile[];
}

export interface MigrationRequestFormProps {
    onSubmit: (data: MigrationData) => void;
    initialData?: MigrationData | null;
    gymId?: string;
}

export interface MigrationPlanStepProps {
    migrationData: MigrationData;
    uploadedFiles: UploadedFile[];
    onBack: () => void;
}

export interface RequestSubmissionStepProps {
    migrationData: MigrationData;
    uploadedFiles: UploadedFile[];
    onBack: () => void;
    migrationRequestId: string;
    onComplete?: () => void;
}
