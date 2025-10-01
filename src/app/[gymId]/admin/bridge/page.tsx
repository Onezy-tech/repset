import { Metadata } from 'next';
import ResponsiveBridgeManagement from '@/components/admin/bridge/ResponsiveBridgeManagement';

interface Props {
  params: Promise<{
    gymId: string;
  }>;
}

export const metadata: Metadata = {
  title: 'Bridge Management | RepSet Admin',
  description: 'Comprehensive bridge management dashboard with device monitoring, analytics, and remote control',
};

export default async function BridgeManagementPage({ params }: Props) {
  const { gymId } = await params;

  return <ResponsiveBridgeManagement gymId={gymId} />;
}
